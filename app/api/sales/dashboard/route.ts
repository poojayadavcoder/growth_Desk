import connectToDatabase from "@/lib/mongodb";
import Lead from "@/models/lead";
import FollowUp from "@/models/followsup";
import LeadInteraction from "@/models/leadinteraction";
import Project from "@/models/project";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

import LeadStage from "@/models/leadstage";

/**
 * GET /api/sales/dashboard
 * Complete dashboard data for sales person
 */
export const GET = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    // Find the "Deal Closed" stage ID
    const dealClosedStage = await LeadStage.findOne({ name: /deal closed/i }).select("_id");
    const dealClosedStageId = dealClosedStage?._id;

    const userId = getUserIdFromRequest(req);
    const userObjId = new Types.ObjectId(userId!);

    // Get date boundaries
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Run all queries in parallel
    const [
      totalLeads,
      leadsByTemperature,
      todayFollowups,
      overdueFollowups,
      todayActivity,
      monthlyRevenue,
      wonDeals,
      wonLeadsThisMonth,
      recentWonLeads,
    ] = await Promise.all([
      // Total leads assigned
      Lead.countDocuments({ assignedTo: userObjId, isDeleted: false }),

      // Leads by temperature
      Lead.aggregate([
        { $match: { assignedTo: userObjId, isDeleted: false } },
        { $group: { _id: "$temperature", count: { $sum: 1 } } },
      ]),

      // Today's follow-ups
      FollowUp.countDocuments({
        createdBy: userObjId,
        completed: false,
        scheduledAt: { $gte: startOfDay, $lt: endOfDay },
      }),

      // Overdue follow-ups
      FollowUp.countDocuments({
        createdBy: userObjId,
        completed: false,
        scheduledAt: { $lt: startOfDay },
      }),

      // Today's activity
      LeadInteraction.aggregate([
        {
          $match: {
            createdBy: userObjId,
            createdAt: { $gte: startOfDay, $lt: endOfDay },
          },
        },
        { $group: { _id: "$type", count: { $sum: 1 } } },
      ]),

      // Monthly revenue from projects
      Project.aggregate([
        {
          $match: {
            assignedTo: userObjId,
            status: "completed",
            updatedAt: { $gte: startOfMonth },
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: { $toDouble: "$receivedAmount" } },
          },
        },
      ]),

      // Won deals this month (based on Deal Closed stage)
      Lead.countDocuments({
        assignedTo: userObjId,
        isDeleted: false,
        ...(dealClosedStageId ? { stage: dealClosedStageId } : { isWon: true }),
        updatedAt: { $gte: startOfMonth },
      }),

      // Won leads this month (count) based on "Deal Closed" stage
      Lead.countDocuments({
        assignedTo: userObjId,
        isDeleted: false,
        ...(dealClosedStageId ? { stage: dealClosedStageId } : { isWon: true }),
        updatedAt: { $gte: startOfMonth },
      }),

      // Recent won leads (last 10)
      Lead.find({
        assignedTo: userObjId,
        isDeleted: false,
        ...(dealClosedStageId ? { stage: dealClosedStageId } : { isWon: true }),
      })
        .select("name phone wonAt updatedAt")
        .sort({ updatedAt: -1 })
        .limit(10)
        .lean(),
    ]);

    // Format temperature counts
    const temperatureCounts = {
      hot: 0,
      warm: 0,
      cold: 0,
    };
    leadsByTemperature.forEach((item: { _id: string; count: number }) => {
      if (item._id in temperatureCounts) {
        temperatureCounts[item._id as keyof typeof temperatureCounts] = item.count;
      }
    });

    // Format activity log
    const activityLog = {
      calls: 0,
      meetings: 0,
      whatsapp: 0,
      notes: 0,
    };
    todayActivity.forEach((item: { _id: string; count: number }) => {
      if (item._id === "call") activityLog.calls = item.count;
      if (item._id === "meeting") activityLog.meetings = item.count;
      if (item._id === "whatsapp") activityLog.whatsapp = item.count;
      if (item._id === "note") activityLog.notes = item.count;
    });

    return successResponse({
      leads: {
        total: totalLeads,
        byTemperature: temperatureCounts,
      },
      followups: {
        today: todayFollowups,
        overdue: overdueFollowups,
        total: todayFollowups + overdueFollowups,
      },
      activity: activityLog,
      revenue: {
        monthly: monthlyRevenue[0]?.total || 0,
        wonDeals,
      },
      wonLeads: {
        monthlyCount: wonLeadsThisMonth,
        recentWonLeads,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
});
