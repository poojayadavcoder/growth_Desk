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
 * GET /api/admin/analytics/conversion
 * Conversion reports by source, manager, period
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const groupBy = searchParams.get("groupBy") || "source";
    const periodParam = searchParams.get("period") || "month";

    // Find the "Deal Closed" stage ID
    const dealClosedStage = await LeadStage.findOne({ name: /deal closed/i }).select("_id");
    const dealClosedStageId = dealClosedStage?._id;

    const now = new Date();
    let startDate: Date;

    switch (periodParam) {
      case "week":
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case "month":
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case "quarter":
        startDate = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
        break;
      case "year":
      default:
        startDate = new Date(now.getFullYear(), 0, 1);
    }

    let groupField: string;
    let lookupConfig: { from: string; localField: string; foreignField: string; as: string };
    let nameField: string;

    switch (groupBy) {
      case "manager":
        groupField = "$assignedTo";
        lookupConfig = { from: "salespersons", localField: "_id", foreignField: "_id", as: "info" };
        nameField = "$info.name";
        break;
      case "source":
      default:
        groupField = "$source";
        lookupConfig = { from: "leadsources", localField: "_id", foreignField: "_id", as: "info" };
        nameField = "$info.name";
    }

    // Get conversion data
    const conversionData = await Lead.aggregate([
      {
        $match: {
          isDeleted: false,
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: groupField,
          totalLeads: { $sum: 1 },
          hotLeads: { $sum: { $cond: [{ $eq: ["$temperature", "hot"] }, 1, 0] } },
          warmLeads: { $sum: { $cond: [{ $eq: ["$temperature", "warm"] }, 1, 0] } },
          coldLeads: { $sum: { $cond: [{ $eq: ["$temperature", "cold"] }, 1, 0] } },
        },
      },
      { $lookup: lookupConfig },
      { $unwind: { path: "$info", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          name: { $ifNull: [nameField, "Unknown"] },
          totalLeads: 1,
          hotLeads: 1,
          warmLeads: 1,
          coldLeads: 1,
          hotRate: {
            $cond: [
              { $gt: ["$totalLeads", 0] },
              { $multiply: [{ $divide: ["$hotLeads", "$totalLeads"] }, 100] },
              0,
            ],
          },
        },
      },
      { $sort: { totalLeads: -1 } },
    ]);

    // Get won deals per group (based on Deal Closed stage)
    const wonDeals = await Lead.aggregate([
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
          _id: groupBy === "manager" ? "$assignedTo" : "$source",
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

    // Merge won deals data
    const wonDealsMap = new Map(
      wonDeals.map((w: { _id: string; wonDeals: number; revenue: number }) => [
        w._id?.toString(),
        { wonDeals: w.wonDeals, revenue: w.revenue },
      ])
    );

    const result = conversionData.map((item) => {
      const wonData = wonDealsMap.get(item._id?.toString()) || { wonDeals: 0, revenue: 0 };
      return {
        ...item,
        wonDeals: wonData.wonDeals,
        revenue: wonData.revenue,
        conversionRate: item.totalLeads > 0
          ? Math.round((wonData.wonDeals / item.totalLeads) * 100)
          : 0,
      };
    });

    return successResponse({
      groupBy,
      period: periodParam,
      startDate,
      data: result,
    });
  } catch (error) {
    return handleApiError(error);
  }
});
