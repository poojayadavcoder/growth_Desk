import connectToDatabase from "@/lib/mongodb";
import Lead from "@/models/lead";
import LeadInteraction from "@/models/leadinteraction";
import {
  withSalesAuth,
  AuthenticatedRequest,
  getUserIdFromRequest,
} from "@/lib/auth-middleware";
import { objectIdSchema } from "@/lib/validation";
import {
  successResponse,
  badRequestResponse,
  notFoundResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * POST /api/sales/leads/[id]/call
 * Log a call initiation and increment call count
 */
export const POST = withSalesAuth(
  async (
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
      const userObjId = new Types.ObjectId(userId!);

      // Find lead
      const existingLead = await Lead.findOne({
        _id: id,
        assignedTo: userObjId,
        isDeleted: false,
      });

      if (!existingLead) {
        return notFoundResponse("Lead not found or access denied");
      }

      // Increment callCount
      const lead = await Lead.findOneAndUpdate(
        { _id: id },
        { $inc: { callCount: 1 } },
        { new: true }
      );

      console.log(`DEBUG: Lead ${id} callCount AFTER increment:`, lead?.callCount);

      // Create an interaction record
      await LeadInteraction.create({
        lead: id,
        type: "note",
        message: "Call initiated from mobile app",
        createdBy: userObjId,
      });

      return successResponse(lead, "Call tracked successfully");
    } catch (error) {
      return handleApiError(error);
    }
  }
);
