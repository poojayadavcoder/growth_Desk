import connectToDatabase from "@/lib/mongodb";
import FollowUp from "@/models/followsup";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * GET /api/sales/followups/overdue
 * Get overdue follow-ups
 */
export const GET = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const userId = getUserIdFromRequest(req);
    const now = new Date();

    // Find overdue follow-ups
    const followups = await FollowUp.find({
      createdBy: new Types.ObjectId(userId!),
      completed: false,
      scheduledAt: { $lt: now },
      $or: [
        { snoozeUntil: { $exists: false } },
        { snoozeUntil: null },
        { snoozeUntil: { $lt: now } },
      ],
    })
      .populate("lead", "name phone temperature statusTag")
      .sort({ scheduledAt: 1 });

    return successResponse({
      count: followups.length,
      followups,
    });
  } catch (error) {
    return handleApiError(error);
  }
});
