import connectToDatabase from "@/lib/mongodb";
import FollowUp from "@/models/followsup";
import Lead from "@/models/lead";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import { objectIdSchema } from "@/lib/validation";
import {
  successResponse,
  badRequestResponse,
  notFoundResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * PATCH /api/sales/followups/[id]/complete
 * Mark follow-up as completed
 */
export const PATCH = withSalesAuth(async (
  req: AuthenticatedRequest,
  context?: { params: Promise<Record<string, string>> }
) => {
  try {
    await connectToDatabase();

    const params = await context?.params;
    const id = params?.id;

    // Validate ID
    const idValidation = objectIdSchema.safeParse(id);
    if (!idValidation.success) {
      return badRequestResponse("Invalid follow-up ID");
    }

    const userId = getUserIdFromRequest(req);

    const followUp = await FollowUp.findOne({
      _id: id,
      createdBy: new Types.ObjectId(userId!),
      completed: false,
    }).populate("lead");

    if (!followUp) {
      return notFoundResponse("Follow-up not found or already completed");
    }

    const lead = followUp.lead as any;
    if (lead?.isWon) {
      return badRequestResponse("Cannot complete follow-up for a WON lead. Please 'Unwon' it first.");
    }

    const updatedFollowUp = await FollowUp.findByIdAndUpdate(
      id,
      {
        $set: {
          completed: true,
          completedAt: new Date(),
        },
      },
      { new: true }
    ).populate("lead", "name phone");

    if (!updatedFollowUp) {
       return notFoundResponse("Failed to update follow-up");
    }

    // Find next upcoming follow-up for this lead and update lead's nextFollowUpAt
    const nextFollowUp = await FollowUp.findOne({
      lead: updatedFollowUp.lead,
      completed: false,
      scheduledAt: { $gt: new Date() },
    }).sort({ scheduledAt: 1 });

    await Lead.findByIdAndUpdate(updatedFollowUp.lead, {
      nextFollowUpAt: nextFollowUp?.scheduledAt || null,
    });

    return successResponse(updatedFollowUp, "Follow-up marked as completed");
  } catch (error) {
    return handleApiError(error);
  }
});
