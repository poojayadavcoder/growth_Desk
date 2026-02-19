import connectToDatabase from "@/lib/mongodb";
import LeadInteraction from "@/models/leadinteraction";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * GET /api/sales/dashboard/activity
 * Daily activity log for sales person
 */
export const GET = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const userId = getUserIdFromRequest(req);
    const userObjId = new Types.ObjectId(userId!);

    // Get date range from query params
    const daysParam = searchParams.get("days");
    const days = daysParam ? parseInt(daysParam) : 7;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    // Get daily activity breakdown
    const activityByDay = await LeadInteraction.aggregate([
      {
        $match: {
          createdBy: userObjId,
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            type: "$type",
          },
          count: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: "$_id.date",
          activities: {
            $push: {
              type: "$_id.type",
              count: "$count",
            },
          },
          total: { $sum: "$count" },
        },
      },
      { $sort: { _id: -1 } },
    ]);

    // Get recent activity (last 20)
    const recentActivity = await LeadInteraction.find({
      createdBy: userObjId,
    })
      .populate("lead", "name phone")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    return successResponse({
      byDay: activityByDay,
      recent: recentActivity,
    });
  } catch (error) {
    return handleApiError(error);
  }
});
