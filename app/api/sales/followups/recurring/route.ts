import connectToDatabase from "@/lib/mongodb";
import FollowUp from "@/models/followsup";
import Lead from "@/models/lead";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import { validateBody, recurringFollowUpSchema } from "@/lib/validation";
import {
  createdResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * POST /api/sales/followups/recurring
 * Schedule recurring follow-ups (weekly/monthly)
 */
export const POST = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(recurringFollowUpSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const userId = getUserIdFromRequest(req);
    const { lead, scheduledAt, notes, frequency, count } = validation.data!;

    // Calculate recurring dates
    const dates: Date[] = [];
    let currentDate = new Date(scheduledAt);

    for (let i = 0; i < count; i++) {
      dates.push(new Date(currentDate));

      if (frequency === "weekly") {
        currentDate.setDate(currentDate.getDate() + 7);
      } else if (frequency === "monthly") {
        currentDate.setMonth(currentDate.getMonth() + 1);
      }
    }

    // Create follow-ups
    const followUps = await FollowUp.insertMany(
      dates.map((date) => ({
        lead: new Types.ObjectId(lead),
        scheduledAt: date,
        notes,
        followupType: "auto-recurring",
        createdBy: new Types.ObjectId(userId!),
      }))
    );

    // Update lead's nextFollowUpAt with the first follow-up
    await Lead.findByIdAndUpdate(lead, {
      nextFollowUpAt: dates[0],
    });

    return createdResponse(
      {
        count: followUps.length,
        followUps,
        frequency,
        startDate: dates[0],
        endDate: dates[dates.length - 1],
      },
      `${followUps.length} recurring follow-ups scheduled`
    );
  } catch (error) {
    return handleApiError(error);
  }
});
