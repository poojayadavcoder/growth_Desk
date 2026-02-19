import connectToDatabase from "@/lib/mongodb";
import LeadInteraction from "@/models/leadinteraction";
import Lead from "@/models/lead";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  handleApiError,
} from "@/lib/api-response";

/**
 * GET /api/admin/analytics/response-time
 * Response time analytics - time to first contact
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const periodParam = searchParams.get("period") || "month";

    const now = new Date();
    let startDate: Date;

    switch (periodParam) {
      case "week":
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case "quarter":
        startDate = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
        break;
      case "year":
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
      case "month":
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    // Get first interaction for each lead
    const responseTimeData = await LeadInteraction.aggregate([
      {
        $match: {
          type: { $in: ["call", "whatsapp", "meeting"] },
          createdAt: { $gte: startDate },
        },
      },
      { $sort: { lead: 1, createdAt: 1 } },
      {
        $group: {
          _id: "$lead",
          firstInteraction: { $first: "$createdAt" },
          createdBy: { $first: "$createdBy" },
        },
      },
      {
        $lookup: {
          from: "leads",
          localField: "_id",
          foreignField: "_id",
          as: "leadInfo",
        },
      },
      { $unwind: "$leadInfo" },
      {
        $project: {
          leadCreatedAt: "$leadInfo.createdAt",
          firstInteraction: 1,
          createdBy: 1,
          responseTimeMs: {
            $subtract: ["$firstInteraction", "$leadInfo.createdAt"],
          },
        },
      },
      {
        $project: {
          createdBy: 1,
          responseTimeHours: {
            $divide: ["$responseTimeMs", 3600000],
          },
        },
      },
    ]);

    // Calculate stats by sales person
    const byPerson = await LeadInteraction.aggregate([
      {
        $match: {
          type: { $in: ["call", "whatsapp", "meeting"] },
          createdAt: { $gte: startDate },
        },
      },
      { $sort: { lead: 1, createdAt: 1 } },
      {
        $group: {
          _id: { lead: "$lead", createdBy: "$createdBy" },
          firstInteraction: { $first: "$createdAt" },
        },
      },
      {
        $lookup: {
          from: "leads",
          localField: "_id.lead",
          foreignField: "_id",
          as: "leadInfo",
        },
      },
      { $unwind: "$leadInfo" },
      {
        $project: {
          createdBy: "$_id.createdBy",
          responseTimeMs: {
            $subtract: ["$firstInteraction", "$leadInfo.createdAt"],
          },
        },
      },
      {
        $group: {
          _id: "$createdBy",
          avgResponseTimeMs: { $avg: "$responseTimeMs" },
          leadsContacted: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: "salespersons",
          localField: "_id",
          foreignField: "_id",
          as: "personInfo",
        },
      },
      { $unwind: { path: "$personInfo", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          name: "$personInfo.name",
          avgResponseTimeHours: { $divide: ["$avgResponseTimeMs", 3600000] },
          leadsContacted: 1,
        },
      },
      { $sort: { avgResponseTimeHours: 1 } },
    ]);

    // Overall stats
    const totalLeads = responseTimeData.length;
    const avgResponseHours =
      totalLeads > 0
        ? responseTimeData.reduce((sum, r) => sum + (r.responseTimeHours || 0), 0) / totalLeads
        : 0;

    // Categorize response times
    const under1Hour = responseTimeData.filter((r) => r.responseTimeHours < 1).length;
    const under4Hours = responseTimeData.filter(
      (r) => r.responseTimeHours >= 1 && r.responseTimeHours < 4
    ).length;
    const under24Hours = responseTimeData.filter(
      (r) => r.responseTimeHours >= 4 && r.responseTimeHours < 24
    ).length;
    const over24Hours = responseTimeData.filter((r) => r.responseTimeHours >= 24).length;

    return successResponse({
      period: periodParam,
      startDate,
      overall: {
        totalLeadsContacted: totalLeads,
        avgResponseTimeHours: Math.round(avgResponseHours * 10) / 10,
      },
      distribution: {
        under1Hour: { count: under1Hour, percentage: (under1Hour / totalLeads) * 100 },
        under4Hours: { count: under4Hours, percentage: (under4Hours / totalLeads) * 100 },
        under24Hours: { count: under24Hours, percentage: (under24Hours / totalLeads) * 100 },
        over24Hours: { count: over24Hours, percentage: (over24Hours / totalLeads) * 100 },
      },
      byPerson,
    });
  } catch (error) {
    return handleApiError(error);
  }
});
