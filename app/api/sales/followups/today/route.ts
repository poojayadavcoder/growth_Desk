import connectToDatabase from "@/lib/mongodb";
import FollowUp from "@/models/followsup";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * GET /api/sales/followups/today
 * Get today's follow-ups
 */
export const GET = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const userId = getUserIdFromRequest(req);

    // Get start and end of today
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

    // Find today's follow-ups
    const followups = await FollowUp.find({
      createdBy: new Types.ObjectId(userId!),
      completed: false,
      $or: [
        // Scheduled for today
        {
          scheduledAt: { $gte: startOfDay, $lt: endOfDay },
        },
        // Snoozed until today
        {
          snoozeUntil: { $gte: startOfDay, $lt: endOfDay },
        },
        // Overdue (scheduled before today)
        {
          scheduledAt: { $lt: startOfDay },
        },
      ],
    })
      .populate("lead", "name phone temperature statusTag")
      .sort({ scheduledAt: 1 });

    // Categorize follow-ups
    const overdue = followups.filter(
      (f) => f.scheduledAt < startOfDay
    );
    const scheduled = followups.filter(
      (f) => f.scheduledAt >= startOfDay && f.scheduledAt < endOfDay
    );

    return successResponse({
      total: followups.length,
      overdue: {
        count: overdue.length,
        items: overdue,
      },
      scheduled: {
        count: scheduled.length,
        items: scheduled,
      },
      all: followups,
    });
  } catch (error) {
    return handleApiError(error);
  }
});
