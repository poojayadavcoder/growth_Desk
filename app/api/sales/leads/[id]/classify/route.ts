import connectToDatabase from "@/lib/mongodb";
import Lead from "@/models/lead";
import LeadInteraction from "@/models/leadinteraction";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import { validateBody, classifyLeadSchema, objectIdSchema } from "@/lib/validation";
import {
  successResponse,
  badRequestResponse,
  notFoundResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * PATCH /api/sales/leads/[id]/classify
 * Quick temperature classification (hot/warm/cold)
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
      return badRequestResponse("Invalid lead ID");
    }

    // Validate body
    const validation = validateBody(classifyLeadSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const userId = getUserIdFromRequest(req);
    const { temperature } = validation.data!;

    // Get current lead for comparison
    const currentLead = await Lead.findOne({
      _id: id,
      assignedTo: new Types.ObjectId(userId!),
      isDeleted: false,
    });

    if (!currentLead) {
      return notFoundResponse("Lead not found or access denied");
    }

    if (currentLead.isWon) {
      return badRequestResponse("Cannot change temperature of a WON lead. Please 'Unwon' it first.");
    }

    const previousTemperature = currentLead.temperature;

    // Update temperature
    const lead = await Lead.findByIdAndUpdate(
      id,
      { $set: { temperature } },
      { new: true }
    )
      .populate("source", "name")
      .populate("statusTag", "name color");

    // Log the status change as an interaction
    if (previousTemperature !== temperature) {
      await LeadInteraction.create({
        lead: id,
        type: "status-change",
        message: `Temperature changed from ${previousTemperature} to ${temperature}`,
        createdBy: new Types.ObjectId(userId!),
        meta: {
          field: "temperature",
          from: previousTemperature,
          to: temperature,
        },
      });
    }

    return successResponse(lead, `Lead classified as ${temperature}`);
  } catch (error) {
    return handleApiError(error);
  }
});
