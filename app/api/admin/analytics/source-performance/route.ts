import connectToDatabase from "@/lib/mongodb";
import Lead from "@/models/lead";
import LeadStage from "@/models/leadstage";
import Project from "@/models/project";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  handleApiError,
} from "@/lib/api-response";

/**
 * GET /api/admin/analytics/source-performance
 * Lead source performance analytics
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const periodParam = searchParams.get("period") || "all";

    // Find the "Deal Closed" stage ID
    const dealClosedStage = await LeadStage.findOne({ name: /deal closed/i }).select("_id");
    const dealClosedStageId = dealClosedStage?._id;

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
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case "all":
      default:
        startDate = new Date(0); // All time
        break;
    }

    // Get source performance
    const sourcePerformance = await Lead.aggregate([
      {
        $match: {
          isDeleted: false,
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: "$source",
          totalLeads: { $sum: 1 },
          hotLeads: { $sum: { $cond: [{ $eq: [{ $toLower: "$temperature" }, "hot"] }, 1, 0] } },
          warmLeads: { $sum: { $cond: [{ $eq: [{ $toLower: "$temperature" }, "warm"] }, 1, 0] } },
          coldLeads: { $sum: { $cond: [{ $eq: [{ $toLower: "$temperature" }, "cold"] }, 1, 0] } },
        },
      },
      {
        $lookup: {
          from: "leadsources",
          localField: "_id",
          foreignField: "_id",
          as: "sourceInfo",
        },
      },
      { $unwind: { path: "$sourceInfo", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          name: { $ifNull: ["$sourceInfo.name", "Direct / Organic"] },
          totalLeads: 1,
          hotLeads: 1,
          warmLeads: 1,
          coldLeads: 1,
          qualityScore: {
            $cond: [
              { $gt: ["$totalLeads", 0] },
              {
                $add: [
                  { $multiply: [{ $divide: ["$hotLeads", "$totalLeads"] }, 100] },
                  { $multiply: [{ $divide: ["$warmLeads", "$totalLeads"] }, 50] },
                ],
              },
              0,
            ],
          },
        },
      },
      { $sort: { qualityScore: -1 } },
    ]);

    // Get won deals and revenue by source (based on Deal Closed stage)
    const revenueBySource = await Lead.aggregate([
      { 
        $match: { 
          isDeleted: false,
          ...(dealClosedStageId ? { stage: dealClosedStageId } : { isWon: true }),
          updatedAt: { $gte: startDate }
        } 
      },
      {
        $lookup: {
          from: "projects",
          localField: "_id",
          foreignField: "lead",
          as: "projectInfo",
        },
      },
      {
        $group: {
          _id: "$source",
          wonDeals: { $sum: 1 },
          revenue: { 
            $sum: { 
              $toDouble: { 
                $ifNull: [
                  { $arrayElemAt: ["$projectInfo.receivedAmount", 0] }, 
                  0
                ] 
              } 
            } 
          },
        },
      },
    ]);

    // Merge revenue data
    const revenueMap = new Map(
      revenueBySource.map((r: { _id: string; wonDeals: number; revenue: number }) => [
        r._id?.toString(),
        { wonDeals: r.wonDeals, revenue: r.revenue },
      ])
    );

    const result = sourcePerformance.map((source) => {
      const revenueData = revenueMap.get(source._id?.toString()) || { wonDeals: 0, revenue: 0 };
      return {
        ...source,
        wonDeals: revenueData.wonDeals,
        revenue: revenueData.revenue,
        conversionRate: source.totalLeads > 0
          ? Math.round((revenueData.wonDeals / source.totalLeads) * 100)
          : 0,
        averageDealValue: revenueData.wonDeals > 0
          ? Math.round(revenueData.revenue / revenueData.wonDeals)
          : 0,
      };
    });

    // Calculate totals
    const totals = result.reduce(
      (acc, s) => ({
        totalLeads: acc.totalLeads + s.totalLeads,
        wonDeals: acc.wonDeals + s.wonDeals,
        revenue: acc.revenue + s.revenue,
      }),
      { totalLeads: 0, wonDeals: 0, revenue: 0 }
    );

    return successResponse({
      period: periodParam,
      startDate,
      sources: result,
      totals: {
        ...totals,
        overallConversionRate: totals.totalLeads > 0
          ? Math.round((totals.wonDeals / totals.totalLeads) * 100)
          : 0,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
});
