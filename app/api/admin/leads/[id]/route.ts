import connectToDatabase from "@/lib/mongodb";
import Lead from "@/models/lead";
import LeadInteraction from "@/models/leadinteraction";
// Ensure models are registered for populate
import "@/models/sales";
import "@/models/leadsource";
import "@/models/statusTag";
import "@/models/user";
import "@/models/leadstage";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody, updateLeadSchema, objectIdSchema } from "@/lib/validation";
import {
  successResponse,
  badRequestResponse,
  notFoundResponse,
  handleApiError,
} from "@/lib/api-response";
import mongoose, { Types } from "mongoose";

/**
 * GET /api/admin/leads/[id]
 * Get lead details with full history
 */
export const GET = withAdminAuth(async (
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

    // Find lead
    const lead = await Lead.findOne({
      _id: id,
      isDeleted: false,
    })
      .populate("source", "name")
      .populate("statusTag", "name color")
      .populate({ path: "stage", select: "name", strictPopulate: false })
      .populate("assignedTo", "name phone email")
      .populate("createdBy", "name");

    if (!lead) {
      return notFoundResponse("Lead not found");
    }

    // Get lead interaction history
    const interactions = await LeadInteraction.find({ lead: id })
      .populate("createdBy", "name")
      .sort({ createdAt: -1 })
      .limit(100);

    return successResponse({
      lead,
      interactions,
    });
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * PUT /api/admin/leads/[id]
 * Update lead (admin can update any lead)
 */
export const PUT = withAdminAuth(async (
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
    const validation = validateBody(updateLeadSchema.extend({
      assignedTo: objectIdSchema.optional(),
    }), body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    // Update assignedTo if provided
    const updateData = { ...validation.data };
    if (updateData.assignedTo) {
      (updateData as Record<string, unknown>).assignedTo = new Types.ObjectId(updateData.assignedTo);
    }

    const lead = await Lead.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { $set: updateData },
      { new: true }
    )
      .populate("source", "name")
      .populate("statusTag", "name color")
      .populate({ path: "stage", select: "name", strictPopulate: false })
      .populate("assignedTo", "name phone");

    if (!lead) {
      return notFoundResponse("Lead not found");
    }

    return successResponse(lead, "Lead updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * DELETE /api/admin/leads/[id]
 * Soft delete lead
 */
export const DELETE = withAdminAuth(async (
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

    const lead = await Lead.findOneAndUpdate(
      { _id: id, isDeleted: false },
      {
        $set: {
          isDeleted: true,
          deletedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!lead) {
      return notFoundResponse("Lead not found");
    }

    return successResponse({ id }, "Lead deleted successfully");
  } catch (error) {
    return handleApiError(error);
  }
});
