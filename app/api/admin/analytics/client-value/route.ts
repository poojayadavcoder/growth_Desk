import connectToDatabase from "@/lib/mongodb";
import Project from "@/models/project";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  handleApiError,
} from "@/lib/api-response";

/**
 * GET /api/admin/analytics/client-value
 * Client lifetime value analytics
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    // Get client value metrics
    const clientMetrics = await Project.aggregate([
      { $match: { status: { $ne: "cancelled" } } },
      {
        $group: {
          _id: "$lead",
          projectCount: { $sum: 1 },
          totalValue: { $sum: { $toDouble: "$totalAmount" } },
          receivedValue: { $sum: { $toDouble: "$receivedAmount" } },
          avgProjectValue: { $avg: { $toDouble: "$totalAmount" } },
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
      { $unwind: { path: "$leadInfo", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          name: "$leadInfo.name",
          clientPhone: "$leadInfo.phone",
          clientEmail: "$leadInfo.email",
          source: "$leadInfo.source",
          projectsCount: "$projectCount",
          totalValue: 1,
          receivedValue: 1,
          avgProjectValue: 1,
          pendingValue: { $subtract: ["$totalValue", "$receivedValue"] },
        },
      },
      { $sort: { totalValue: -1 } },
      { $limit: 50 },
    ]);

    // Populate source names
    const { default: LeadSource } = await import("@/models/leadsource");
    const populatedClients = await Promise.all(
      clientMetrics.map(async (client) => {
        if (client.source) {
          const source = await LeadSource.findById(client.source).select("name");
          return { ...client, sourceName: source?.name || "Unknown" };
        }
        return { ...client, sourceName: "Unknown" };
      })
    );

    // Calculate overall stats
    const totalClients = clientMetrics.length;
    const totalLifetimeValue = clientMetrics.reduce((sum, c) => sum + c.totalValue, 0);
    const avgClientValue = totalClients > 0 ? totalLifetimeValue / totalClients : 0;

    // Segment clients by value
    const highValue = clientMetrics.filter((c) => c.totalValue >= 100000);
    const mediumValue = clientMetrics.filter(
      (c) => c.totalValue >= 25000 && c.totalValue < 100000
    );
    const lowValue = clientMetrics.filter((c) => c.totalValue < 25000);

    return successResponse({
      summary: {
        totalClients,
        totalLifetimeValue,
        avgClientValue: Math.round(avgClientValue),
        avgProjectsPerClient:
          totalClients > 0
            ? Math.round(
                (clientMetrics.reduce((sum, c) => sum + (c.projectsCount || 0), 0) / totalClients) * 10
              ) / 10
            : 0,
      },
      segments: {
        highValue: { count: highValue.length, totalValue: highValue.reduce((s, c) => s + c.totalValue, 0) },
        mediumValue: { count: mediumValue.length, totalValue: mediumValue.reduce((s, c) => s + c.totalValue, 0) },
        lowValue: { count: lowValue.length, totalValue: lowValue.reduce((s, c) => s + c.totalValue, 0) },
      },
      topClients: populatedClients.slice(0, 20),
    });
  } catch (error) {
    return handleApiError(error);
  }
});
