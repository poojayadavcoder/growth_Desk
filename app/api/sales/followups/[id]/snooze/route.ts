import connectToDatabase from "@/lib/mongodb";
import FollowUp from "@/models/followsup";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import { validateBody, snoozeFollowUpSchema, objectIdSchema } from "@/lib/validation";
import {
  successResponse,
  badRequestResponse,
  notFoundResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * Calculate snooze time based on option
 */
function calculateSnoozeTime(option: string): Date {
  const now = new Date();

  switch (option) {
    case "15_min":
      return new Date(now.getTime() + 15 * 60 * 1000);
    case "1_hour":
      return new Date(now.getTime() + 60 * 60 * 1000);
    case "2_hours":
      return new Date(now.getTime() + 2 * 60 * 60 * 1000);
    case "tomorrow_same_time":
      return new Date(now.getTime() + 24 * 60 * 60 * 1000);
    default:
      return new Date(now.getTime() + 15 * 60 * 1000);
  }
}

/**
 * PATCH /api/sales/followups/[id]/snooze
 * Snooze a follow-up
 */
export const PATCH = withSalesAuth(async (
  req: AuthenticatedRequest,
  context?: { params: Promise<Record<string, string>> }
) => {
  try {
    await connectToDatabase();

    const params = await context?.params;
    const id = params?.id;
    const body = await req.json();

    // Validate ID
    const idValidation = objectIdSchema.safeParse(id);
    if (!idValidation.success) {
      return badRequestResponse("Invalid follow-up ID");
    }

    // Validate body
    const validation = validateBody(snoozeFollowUpSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const userId = getUserIdFromRequest(req);
    const { snoozeOption } = validation.data!;

    const snoozeUntil = calculateSnoozeTime(snoozeOption);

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
      return badRequestResponse("Cannot snooze follow-up for a WON lead. Please 'Unwon' it first.");
    }

    const updatedFollowUp = await FollowUp.findByIdAndUpdate(
      id,
      {
        $set: {
          snoozeUntil,
          scheduledAt: snoozeUntil, // Also update scheduled time
        },
      },
      { new: true }
    ).populate("lead", "name phone temperature");

    if (!updatedFollowUp) {
      return notFoundResponse("Failed to snooze follow-up");
    }

    return successResponse(
      updatedFollowUp,
      `Follow-up snoozed until ${snoozeUntil.toLocaleString()}`
    );
  } catch (error) {
    return handleApiError(error);
  }
});
