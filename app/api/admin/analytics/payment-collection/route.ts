import connectToDatabase from "@/lib/mongodb";
import Payment from "@/models/payment";
import Project from "@/models/project";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  handleApiError,
} from "@/lib/api-response";

/**
 * GET /api/admin/analytics/payment-collection
 * Payment collection rate analytics
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const periodParam = searchParams.get("period") || "year";

    const now = new Date();
    let startDate: Date;

    switch (periodParam) {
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

    // Get overall collection metrics
    const [totalBilled, totalCollected, projectStats] = await Promise.all([
      // Total billed amount
      Project.aggregate([
        { $match: { createdAt: { $gte: startDate }, status: { $ne: "cancelled" } } },
        { $group: { _id: null, total: { $sum: { $toDouble: "$totalAmount" } } } },
      ]),

      // Total collected
      Payment.aggregate([
        { $match: { paymentDate: { $gte: startDate } } },
        { $group: { _id: null, total: { $sum: { $toDouble: "$amount" } } } },
      ]),

      // By project status
      Project.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            totalBilled: { $sum: { $toDouble: "$totalAmount" } },
            totalReceived: { $sum: { $toDouble: "$receivedAmount" } },
            totalPending: { $sum: { $toDouble: "$leftAmount" } },
          },
        },
      ]),
    ]);

    const billedAmount = totalBilled[0]?.total || 0;
    const collectedAmount = totalCollected[0]?.total || 0;
    const collectionRate = billedAmount > 0 ? (collectedAmount / billedAmount) * 100 : 0;

    // Get monthly collection trend
    const monthlyTrend = await Payment.aggregate([
      { $match: { paymentDate: { $gte: startDate } } },
      {
        $group: {
          _id: {
            year: { $year: "$paymentDate" },
            month: { $month: "$paymentDate" },
          },
          collected: { $sum: { $toDouble: "$amount" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]);

    // Get collection by sales person
    const byPerson = await Payment.aggregate([
      { $match: { paymentDate: { $gte: startDate } } },
      {
        $group: {
          _id: "$receivedBy",
          collected: { $sum: { $toDouble: "$amount" } },
          payments: { $sum: 1 },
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
          collected: 1,
          payments: 1,
        },
      },
      { $sort: { collected: -1 } },
    ]);

    return successResponse({
      period: periodParam,
      startDate,
      summary: {
        totalBilled: billedAmount,
        totalCollected: collectedAmount,
        pendingAmount: billedAmount - collectedAmount,
        collectionRate: Math.round(collectionRate * 10) / 10,
      },
      byStatus: projectStats,
      monthlyTrend,
      byPerson,
    });
  } catch (error) {
    return handleApiError(error);
  }
});
