import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
import connectToDatabase from "@/lib/mongodb";
import Ledger from "@/models/ledger";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateQuery, validateBody, paginationSchema, createLedgerSchema } from "@/lib/validation";
import {
  paginatedResponse,
  createdResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";
import { safeParseDecimal } from "@/lib/utils";
import { createLedgerEntry } from "@/lib/ledger-helper";

export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);

    const validation = validateQuery(paginationSchema, searchParams);
    if (!validation.success) {
      return badRequestResponse("Invalid query", validation.errors);
    }

    const { page, limit, sortOrder, search } = validation.data!;
    
    const type = searchParams.get("type"); 
    const source = searchParams.get("source");
    const category = searchParams.get("category"); 
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    const query: any = {};
    if (type && type !== "all") query.type = type;
    if (source && source !== "all") query.source = source;
    if (category && category !== "all") query.category = category; 
    
    if (search) {
      query.$or = [
        { category: { $regex: search, $options: "i" } },
        { remark: { $regex: search, $options: "i" } }
      ];
    }

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    // Aggregation for Transaction List with Employee Names
    const [ledgerCount, ledgerData] = await Promise.all([
      Ledger.countDocuments(query),
      Ledger.aggregate([
        { $match: query },
        { $sort: { date: sortOrder === "asc" ? 1 : -1 } },
        { $skip: (page - 1) * limit },
        { $limit: limit },
        {
          $lookup: {
            from: "employees",
            localField: "sourceId",
            foreignField: "_id",
            as: "employee"
          }
        },
        {
          $addFields: {
            employee: { $arrayElemAt: ["$employee", 0] }
          }
        }
      ])
    ]);

    const total = ledgerCount;
    const formattedLedger = ledgerData.map((item: any) => ({
      ...item,
      amount: safeParseDecimal(item.amount),
      employeeName: item.employee ? `${item.employee.firstName} ${item.employee.lastName}` : null
    }));

    // Summary Query (ignores type filter for global context, but respects source, search, and date)
    const summaryQuery: any = {};
    if (source && source !== "all") summaryQuery.source = source;
    if (search) {
      summaryQuery.$or = [
        { category: { $regex: search, $options: "i" } },
        { remark: { $regex: search, $options: "i" } }
      ];
    }
    if (startDate || endDate) {
      summaryQuery.date = {};
      if (startDate) summaryQuery.date.$gte = new Date(startDate);
      if (endDate) summaryQuery.date.$lte = new Date(endDate);
    } else {
      // DEFAULT: Match Revenue Dashboard (Current Year)
      const now = new Date();
      summaryQuery.date = { $gte: new Date(now.getFullYear(), 0, 1) };
    }

    // Calculate Summary Totals
    const summary = await Ledger.aggregate([
      { $match: summaryQuery },
      {
        $group: {
          _id: null,
          totalRevenue: {
            $sum: { $cond: [{ $eq: ["$type", "income"] }, { $toDouble: "$amount" }, 0] }
          },
          totalExpenditure: {
            $sum: { 
              $cond: [
                { $and: [{ $eq: ["$type", "expense"] }, { $ne: ["$source", "salary"] }] }, 
                { $toDouble: "$amount" }, 
                0
              ] 
            }
          },
          totalSalary: {
            $sum: { 
              $cond: [
                { $and: [{ $eq: ["$type", "expense"] }, { $eq: ["$source", "salary"] }] }, 
                { $toDouble: "$amount" }, 
                0
              ] 
            }
          }
        }
      }
    ]);

    const stats = summary[0] || { totalRevenue: 0, totalExpenditure: 0, totalSalary: 0 };

    // Aggregation pipeline for charts (Monthly/Daily Breakdown)
    const breakdownQuery = { ...summaryQuery };
    let groupId: any = {};
    
    // Determine grouping based on period
    let isDaily = false;
    if (startDate && endDate) {
       const start = new Date(startDate);
       const end = new Date(endDate);
       const diffTime = Math.abs(end.getTime() - start.getTime());
       const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
       if (diffDays <= 32) isDaily = true;
    }

    if (isDaily) {
        groupId = {
            year: { $year: "$date" },
            month: { $month: "$date" },
            day: { $dayOfMonth: "$date" }
        };
    } else {
        groupId = {
            year: { $year: "$date" },
            month: { $month: "$date" }
        };
    }

    const chartData = await Ledger.aggregate([
        { $match: breakdownQuery },
        {
            $group: {
                _id: groupId,
                income: { 
                    $sum: { $cond: [{ $eq: ["$type", "income"] }, { $toDouble: "$amount" }, 0] } 
                },
                expense: { 
                    $sum: { $cond: [{ $eq: ["$type", "expense"] }, { $toDouble: "$amount" }, 0] } 
                },
            }
        },
        { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 } }
    ]);

    return NextResponse.json({
      success: true,
      data: formattedLedger,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
      summary: {
        totalRevenue: safeParseDecimal(stats.totalRevenue),
        totalExpenditure: safeParseDecimal(stats.totalExpenditure),
        totalSalary: safeParseDecimal(stats.totalSalary),
      },
      chartData
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      }
    });
  } catch (error) {
    return handleApiError(error);
  }
});

export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();
    const body = await req.json();

    const validation = validateBody(createLedgerSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const ledgerEntry = await createLedgerEntry(validation.data!);

    return createdResponse(ledgerEntry, "Transaction recorded in ledger");
  } catch (error) {
    return handleApiError(error);
  }
});
