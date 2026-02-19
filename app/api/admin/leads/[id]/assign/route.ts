import connectToDatabase from "@/lib/mongodb";
import Lead from "@/models/lead";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody, objectIdSchema } from "@/lib/validation";
import { z } from "zod";
import {
  successResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

const assignLeadSchema = z.object({
  salesPersonId: objectIdSchema,
});

/**
 * PATCH /api/admin/leads/[id]/assign
 * Assign or reassign lead to a sales person
 */
export const PATCH = withAdminAuth(async (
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
    const validation = validateBody(assignLeadSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const { salesPersonId } = validation.data!;

    const lead = await Lead.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { $set: { assignedTo: new Types.ObjectId(salesPersonId) } },
      { new: true }
    )
      .populate("source", "name")
      .populate("statusTag", "name color")
      .populate("assignedTo", "name phone");

    if (!lead) {
      return badRequestResponse("Lead not found");
    }

    return successResponse(lead, "Lead assigned successfully");
  } catch (error) {
    return handleApiError(error);
  }
});
