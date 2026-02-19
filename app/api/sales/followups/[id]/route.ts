import connectToDatabase from "@/lib/mongodb";
import FollowUp from "@/models/followsup";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import { validateBody, updateFollowUpSchema, objectIdSchema } from "@/lib/validation";
import {
  successResponse,
  badRequestResponse,
  notFoundResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * GET /api/sales/followups/[id]
 * Get follow-up details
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
      return badRequestResponse("Invalid follow-up ID");
    }

    const userId = getUserIdFromRequest(req);

    const followUp = await FollowUp.findOne({
      _id: id,
      createdBy: new Types.ObjectId(userId!),
    }).populate("lead", "name phone temperature statusTag");

    if (!followUp) {
      return notFoundResponse("Follow-up not found");
    }

    return successResponse(followUp);
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * PUT /api/sales/followups/[id]
 * Update follow-up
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
      return badRequestResponse("Invalid follow-up ID");
    }

    // Validate body
    const validation = validateBody(updateFollowUpSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const userId = getUserIdFromRequest(req);

    const followUp = await FollowUp.findOneAndUpdate(
      {
        _id: id,
        createdBy: new Types.ObjectId(userId!),
      },
      { $set: validation.data },
      { new: true }
    ).populate("lead", "name phone temperature");

    if (!followUp) {
      return notFoundResponse("Follow-up not found");
    }

    return successResponse(followUp, "Follow-up updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * DELETE /api/sales/followups/[id]
 * Delete follow-up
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
      return badRequestResponse("Invalid follow-up ID");
    }

    const userId = getUserIdFromRequest(req);

    const followUp = await FollowUp.findOneAndDelete({
      _id: id,
      createdBy: new Types.ObjectId(userId!),
    });

    if (!followUp) {
      return notFoundResponse("Follow-up not found");
    }

    return successResponse({ id }, "Follow-up deleted successfully");
  } catch (error) {
    return handleApiError(error);
  }
});
