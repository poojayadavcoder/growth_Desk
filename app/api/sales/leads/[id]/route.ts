import connectToDatabase from "@/lib/mongodb";
import Lead from "@/models/lead";
import LeadInteraction from "@/models/leadinteraction";
// Import models required for populate to work
import "@/models/leadsource";
import "@/models/statusTag";
import "@/models/sales";
import "@/models/user";
import "@/models/leadstage";
import LeadStage from "@/models/leadstage";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import { validateBody, updateLeadSchema, objectIdSchema } from "@/lib/validation";
import {
  successResponse,
  badRequestResponse,
  notFoundResponse,
  forbiddenResponse,
  handleApiError,
} from "@/lib/api-response";
import mongoose, { Types } from "mongoose";

/**
 * GET /api/sales/leads/[id]
 * Get lead details with timeline
 */
export const GET = withSalesAuth(async (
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
      return badRequestResponse("Invalid lead ID");
    }

    const userId = getUserIdFromRequest(req);

    // Find lead
    const lead = await Lead.findOne({
      _id: id,
      isDeleted: false,
    })
      .populate("source", "name")
      .populate("statusTag", "name color")
      .populate({ path: "stage", select: "name", strictPopulate: false })
      .populate("assignedTo", "name phone")
      .populate("createdBy", "name");

    if (!lead) {
      return notFoundResponse("Lead not found");
    }

    console.log(`DEBUG: Lead ${id} callCount from DB:`, lead.callCount);

    // Check if user has access (assigned to them)
    if (lead.assignedTo && lead.assignedTo._id.toString() !== userId) {
      return forbiddenResponse("You don't have access to this lead");
    }

    // Get lead interaction history
    const interactions = await LeadInteraction.find({ lead: id })
      .populate("createdBy", "name")
      .sort({ createdAt: -1 })
      .limit(50);

    return successResponse({
      lead,
      interactions,
    });
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * PUT /api/sales/leads/[id]
 * Update lead
 */
export const PUT = withSalesAuth(async (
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
    const validation = validateBody(updateLeadSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const userId = getUserIdFromRequest(req);
    const updateData = { ...validation.data };

    // Find and update lead
    const lead = await Lead.findOneAndUpdate(
      {
        _id: id,
        assignedTo: new Types.ObjectId(userId!),
        isDeleted: false,
      },
      { $set: updateData },
      { new: true }
    )
      .populate("source", "name")
      .populate("statusTag", "name color")
      .populate({ path: "stage", select: "name", strictPopulate: false });

    if (!lead) {
      return notFoundResponse("Lead not found or access denied");
    }

    return successResponse(lead, "Lead updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * DELETE /api/sales/leads/[id]
 * Soft delete lead
 */
export const DELETE = withSalesAuth(async (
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
      return badRequestResponse("Invalid lead ID");
    }

    const userId = getUserIdFromRequest(req);

    // Soft delete lead
    const lead = await Lead.findOneAndUpdate(
      {
        _id: id,
        assignedTo: new Types.ObjectId(userId!),
        isDeleted: false,
      },
      {
        $set: {
          isDeleted: true,
          deletedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!lead) {
      return notFoundResponse("Lead not found or access denied");
    }

    return successResponse({ id }, "Lead deleted successfully");
  } catch (error) {
    return handleApiError(error);
  }
});
