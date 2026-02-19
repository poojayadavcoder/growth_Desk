import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
export const dynamic = "force-dynamic";
import Project from "@/models/project";
import Ledger from "@/models/ledger";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  handleApiError,
} from "@/lib/api-response";

/**
 * GET /api/admin/revenue
 * Revenue analytics including Projects and Tax
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const periodParam = searchParams.get("period") || "year";
    const yearParam = searchParams.get("year"); 
    const monthParam = searchParams.get("month");

    const now = new Date();
    let startDate: Date;
    let reqEndDate: Date = now; // Default end date
    let periodLabel: string;

    switch (periodParam) {
      case "week":
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        periodLabel = "Last 7 Days";
        break;
      case "month":
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        periodLabel = "This Month";
        break;
      case "quarter":
        startDate = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
        periodLabel = "This Quarter";
        break;
      case "custom-month":
          if (yearParam && monthParam) {
              const y = parseInt(yearParam);
              const m = parseInt(monthParam); 
              startDate = new Date(y, m - 1, 1);
              reqEndDate = new Date(y, m, 1); // 1st of next month
              const mName = startDate.toLocaleString('default', { month: 'long' });
              periodLabel = `${mName} ${y}`;
          } else {
              startDate = new Date(now.getFullYear(), now.getMonth(), 1); // Fallback
              periodLabel = "This Month";
          }
          break;
      case "custom-year":
          if (yearParam) {
              const y = parseInt(yearParam);
              startDate = new Date(y, 0, 1);
              reqEndDate = new Date(y + 1, 0, 1);
              periodLabel = `${y}`;
          } else {
              startDate = new Date(now.getFullYear(), 0, 1);
              periodLabel = "This Year";
          }
          break;
      case "custom-range":
          const startYear = searchParams.get("startYear");
          const startMonth = searchParams.get("startMonth") || "1";
          const endYear = searchParams.get("endYear");
          const endMonth = searchParams.get("endMonth") || "12";

          if (startYear && endYear) {
              const sY = parseInt(startYear);
              const sM = parseInt(startMonth);
              const eY = parseInt(endYear);
              const eM = parseInt(endMonth);
              startDate = new Date(sY, sM - 1, 1);
              reqEndDate = new Date(eY, eM, 1); // 1st of the month AFTER the end month
              
              const sLabel = startDate.toLocaleString('default', { month: 'short', year: 'numeric' });
              const eLabel = new Date(eY, eM - 1, 1).toLocaleString('default', { month: 'short', year: 'numeric' });
              periodLabel = `${sLabel} - ${eLabel}`;
          } else {
              startDate = new Date(now.getFullYear(), 0, 1);
              periodLabel = "This Year";
          }
          break;
      case "all":
        startDate = new Date(2000, 0, 1); // Effectively all time
        periodLabel = "All Time";
        break;
      case "year":
      default:
        startDate = new Date(now.getFullYear(), 0, 1);
        periodLabel = "This Year";
    }

    // --- CLEANUP ORPHANED DATA ---
    // Identify all existing project IDs
    const activeProjects = await Project.find({}).select("_id").lean();
    const activeProjectIds = activeProjects.map(p => p._id);
    const activeProjectStrings = activeProjectIds.map(id => id.toString());
    const allValidProjectRefs = [...activeProjectIds, ...activeProjectStrings];

    // Delete any ledger entry marked as "project" source that doesn't point to an existing project
    // This fixes the issue where deleted projects leave behind ghost "Total Received" values
    await Ledger.deleteMany({
      source: "project",
      sourceId: { $nin: allValidProjectRefs }
    });

    // Get all metrics
    const [
      totalRevenue,
      pendingRevenue,
      monthlyRevenue,
      paymentsByMethod,
      topProjects,
      gstBreakdownData,
      totalProjectsData,
      actualReceivedGstData
    ] = await Promise.all([
      // 1. Total received in period (Income from Ledger - only Project source)
      Ledger.aggregate([
        { $match: { type: "income", source: "project", date: { $gte: startDate, $lt: reqEndDate } } },
        { $group: { _id: null, total: { $sum: { $toDouble: "$amount" } } } },
      ]),

      // 2. Pending (unpaid amounts)
      Project.aggregate([
        { $match: { startDate: { $gte: startDate, $lt: reqEndDate }, status: { $ne: "cancelled" } } },
        { $group: { _id: null, total: { $sum: { $toDouble: "$leftAmount" } } } },
      ]),

      // 3. Time-based Income breakdown (from Ledger - only Project source)
      // For week & month & custom-month: group by day, for quarter & year: group by month
      Ledger.aggregate([
        { $match: { type: "income", source: "project", date: { $gte: startDate, $lt: reqEndDate } } },
        {
          $group: (periodParam === "week" || periodParam === "month" || periodParam === "custom-month") ? {
            _id: {
              year: { $year: "$date" },
              month: { $month: "$date" },
              day: { $dayOfMonth: "$date" },
              dayOfWeek: { $dayOfWeek: "$date" },
            },
            total: { $sum: { $toDouble: "$amount" } },
            count: { $sum: 1 },
            date: { $first: "$date" },
          } : {
            _id: {
              year: { $year: "$date" },
              month: { $month: "$date" },
            },
            total: { $sum: { $toDouble: "$amount" } },
            count: { $sum: 1 },
            date: { $first: "$date" },
          },
        },
        { $sort: (periodParam === "week" || periodParam === "month" || periodParam === "custom-month") ? { "date": 1 } : { "_id.year": 1, "_id.month": 1 } },
      ]),

      // 4. By payment method (from Ledger - only Project source)
      Ledger.aggregate([
        { $match: { type: "income", source: "project", date: { $gte: startDate, $lt: reqEndDate } } },
        {
          $group: {
            _id: { $ifNull: ["$mode", "Other"] },
            total: { $sum: { $toDouble: "$amount" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: -1 } },
      ]),

      // 5. Top projects with Tax info
      Project.aggregate([
        { $match: { status: { $ne: "cancelled" } } },
        {
          $project: {
            projectName: 1,
            lead: 1,
            leads: 1,
            totalAmount: { $toDouble: "$totalAmount" },
            receivedAmount: { $toDouble: "$receivedAmount" },
            leftAmount: { $toDouble: "$leftAmount" },
            gstAmount: { $toDouble: "$gstAmount" },
            status: 1,
          },
        },
        { $sort: { receivedAmount: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: "leads",
            localField: "leads",
            foreignField: "_id",
            as: "leadsInfo",
          },
        },
        {
          $lookup: {
            from: "leads",
            localField: "lead",
            foreignField: "_id",
            as: "leadInfo",
          },
        },
        {
          $addFields: {
            allLeads: {
              $cond: [
                { $gt: [{ $size: "$leadsInfo" }, 0] },
                "$leadsInfo",
                "$leadInfo"
              ]
            }
          }
        },
        {
          $project: {
            projectName: 1,
            clientName: {
              $cond: [
                { $gt: [{ $size: "$allLeads" }, 1] },
                {
                  $concat: [
                    { $arrayElemAt: ["$allLeads.name", 0] },
                    " +",
                    { $toString: { $subtract: [{ $size: "$allLeads" }, 1] } },
                    " more"
                  ]
                },
                { $arrayElemAt: ["$allLeads.name", 0] }
              ]
            },
            totalAmount: 1,
            receivedAmount: 1,
            leftAmount: 1,
            gstAmount: 1,
            status: 1,
            collectionRate: {
              $cond: [
                { $gt: ["$totalAmount", 0] },
                { $multiply: [{ $divide: ["$receivedAmount", "$totalAmount"] }, 100] },
                0,
              ],
            },
          },
        },
      ]),

      // 6. GST Breakdown (Booked)
      Project.aggregate([
        { $match: { startDate: { $gte: startDate, $lt: reqEndDate }, status: { $ne: "cancelled" } } },
        {
          $project: {
            gstAmount: { $toDouble: "$gstAmount" },
            totalAmount: { $toDouble: "$totalAmount" },
          }
        },
        {
          $group: {
            _id: null,
            totalGst: { $sum: "$gstAmount" },
          }
        },
      ]),

      // 7. Total Project Amount in period
      Project.aggregate([
        { $match: { startDate: { $gte: startDate, $lt: reqEndDate }, status: { $ne: "cancelled" } } },
        { $group: { _id: null, total: { $sum: { $toDouble: "$totalAmount" } } } },
      ]),

      // 8. Actual GST Received (based on PAYMENTS in this period)
      // This calculates GST from the actual money that hit the bank account in this period
      Ledger.aggregate([
        { $match: { type: "income", source: "project", date: { $gte: startDate, $lt: reqEndDate } } },
        { 
          $lookup: {
            from: "projects",
            localField: "sourceId",
            foreignField: "_id",
            as: "project"
          }
        },
        { $unwind: "$project" },
        {
          $addFields: {
             amountNum: { $toDouble: "$amount" },
             gstRate: { $ifNull: ["$project.gstRate", 0] }
          }
        },
        {
           $addFields: {
             // GST Portion = Amount - (Amount / (1 + Rate/100))
             gstPortion: {
               $subtract: [
                 "$amountNum",
                 { $divide: ["$amountNum", { $add: [1, { $divide: ["$gstRate", 100] }] }] }
               ]
             }
           }
        },
        {
          $group: {
             _id: null,
             totalReceivedGst: { $sum: "$gstPortion" }
          }
        }
      ]),
    ]);

    const totalIncome = totalRevenue[0]?.total || 0;
    const bookedGst = gstBreakdownData[0]?.totalGst || 0;
    const receivedGst = actualReceivedGstData[0]?.totalReceivedGst || 0;

    return NextResponse.json({
      success: true,
      data: {
        period: periodLabel,
        startDate,
        endDate: now,
        summary: {
          totalReceived: totalIncome, // Gross Amount
          netReceived: Math.max(0, totalIncome - receivedGst), // Amount after cutting GST
          pendingAmount: pendingRevenue[0]?.total || 0,
          totalGstCollected: bookedGst,
          receivedGst: receivedGst,
          pendingGst: Math.max(0, bookedGst - receivedGst),
          totalProjectValue: totalProjectsData[0]?.total || 0,
        },
        monthlyBreakdown: monthlyRevenue,
        byPaymentMethod: paymentsByMethod,
        topProjects,
      }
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
