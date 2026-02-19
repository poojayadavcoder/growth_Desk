import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
export const dynamic = "force-dynamic";
import Lead from "@/models/lead";
import SalesPerson from "@/models/sales";
import FollowUp from "@/models/followsup";
import Project from "@/models/project";
import Ledger from "@/models/ledger";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  handleApiError,
} from "@/lib/api-response";

import LeadStage from "@/models/leadstage";

/**
 * GET /api/admin/dashboard
 * Complete dashboard data for admin
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    // Find the "Deal Closed" stage ID
    const dealClosedStage = await LeadStage.findOne({ name: /deal closed/i }).select("_id");
    const dealClosedStageId = dealClosedStage?._id;

    // Parse query parameters for date filtering
    const { searchParams } = new URL(req.url || "", "http://localhost");
    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");

    // Get date boundaries
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    
    // Use custom date range if provided, otherwise default to current month for revenue
    const filterStartDate = startDateParam ? new Date(startDateParam) : null;
    const filterEndDate = endDateParam ? new Date(endDateParam) : endOfDay;
    
    // For revenue, use filter dates if provided, otherwise current month
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const revenueStartDate = filterStartDate || startOfMonth;
    const revenueEndDate = filterEndDate;

    // Run all queries in parallel
    const [
      totalLeads,
      leadsByTemperature,
      totalSalesPersons,
      activeSalesPersons,
      todayLeads,
      todayFollowups,
      pendingFollowups,
      completedProjects,
      monthlyRevenue,
      topPerformers,
      dealsWon,
    ] = await Promise.all([
      // Total leads
      Lead.countDocuments({ 
        isDeleted: false,
        createdAt: { $gte: revenueStartDate, $lt: revenueEndDate }
      }),

      // Leads by temperature
      Lead.aggregate([
        { $match: { 
          isDeleted: false,
          createdAt: { $gte: revenueStartDate, $lt: revenueEndDate }
        } },
        { $group: { _id: "$temperature", count: { $sum: 1 } } },
      ]),

      // Total sales persons
      SalesPerson.countDocuments({ role: "sales" }),

      // Active sales persons
      SalesPerson.countDocuments({ role: "sales", isActive: true }),

      // Today's new leads
      Lead.countDocuments({
        isDeleted: false,
        createdAt: { $gte: startOfDay, $lt: endOfDay },
      }),

      // Today's follow-ups
      FollowUp.countDocuments({
        completed: false,
        scheduledAt: { $gte: startOfDay, $lt: endOfDay },
      }),

      // Total pending follow-ups
      FollowUp.countDocuments({
        completed: false,
        scheduledAt: { $lt: endOfDay },
      }),

      // Completed projects in date range
      Project.countDocuments({
        status: "completed",
        ...(filterStartDate && { updatedAt: { $gte: revenueStartDate, $lt: revenueEndDate } }),
        ...(!filterStartDate && { updatedAt: { $gte: startOfMonth } }),
      }),

      // Revenue in date range (from Ledger - Matches Revenue Page Logic)
      Ledger.aggregate([
        {
          $match: {
            type: "income",
            source: "project",
            date: { $gte: revenueStartDate, $lt: revenueEndDate },
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: { $toDouble: "$amount" } },
          },
        },
      ]),

      // Top performers (by won deals / Deal Closed stage)
      Lead.aggregate([
        { $match: { 
          isDeleted: false, 
          assignedTo: { $exists: true },
          ...(dealClosedStageId ? { stage: dealClosedStageId } : { isWon: true }),
          updatedAt: { $gte: revenueStartDate, $lt: revenueEndDate }
        } },
        { $group: { _id: "$assignedTo", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: "salespersons",
            localField: "_id",
            foreignField: "_id",
            as: "user",
          },
        },
        { $unwind: "$user" },
        {
          $project: {
            name: "$user.name",
            phone: "$user.phone",
            completedDeals: "$count",
            revenue: { $literal: 0 },
          },
        },
      ]),

      // Deals won (leads with Deal Closed stage) in date range
      Lead.countDocuments({
        isDeleted: false,
        ...(dealClosedStageId ? { stage: dealClosedStageId } : { isWon: true }),
        updatedAt: { $gte: revenueStartDate, $lt: revenueEndDate }
      }),
    ]);

    // Format temperature counts
    const temperatureCounts = {
      hot: 0,
      warm: 0,
      cold: 0,
    };
    leadsByTemperature.forEach((item: { _id: string; count: number }) => {
      const key = (item._id || "").toLowerCase();
      if (key in temperatureCounts) {
        temperatureCounts[key as keyof typeof temperatureCounts] += item.count;
      }
    });

    return NextResponse.json({
      success: true,
      data: {
        leads: {
          total: totalLeads,
          today: todayLeads,
          byTemperature: temperatureCounts,
        },
        team: {
          total: totalSalesPersons,
          active: activeSalesPersons,
        },
        followups: {
          today: todayFollowups,
          pending: pendingFollowups,
        },
        revenue: {
          monthly: monthlyRevenue[0]?.total || 0,
          completedProjects,
        },
        dealsWon,
        topPerformers,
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
