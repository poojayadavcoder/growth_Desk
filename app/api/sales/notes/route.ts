import connectToDatabase from "@/lib/mongodb";
import LeadInteraction from "@/models/leadinteraction";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import { validateBody, objectIdSchema } from "@/lib/validation";
import { z } from "zod";
import {
  successResponse,
  createdResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

const createNoteSchema = z.object({
  lead: objectIdSchema,
  message: z.string().min(1, "Note content is required"),
});

/**
 * POST /api/sales/notes
 * Add collaboration note to a lead
 */
export const POST = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(createNoteSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const userId = getUserIdFromRequest(req);
    const { lead, message } = validation.data!;

    // Create note as lead interaction
    const note = await LeadInteraction.create({
      lead: new Types.ObjectId(lead),
      type: "note",
      message,
      createdBy: new Types.ObjectId(userId!),
    });

    await note.populate("createdBy", "name");

    return createdResponse(note, "Note added successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * GET /api/sales/notes
 * Get notes for a lead
 */
export const GET = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const leadId = searchParams.get("lead");

    if (!leadId) {
      return badRequestResponse("Lead ID is required");
    }

    // Validate lead ID
    const idValidation = objectIdSchema.safeParse(leadId);
    if (!idValidation.success) {
      return badRequestResponse("Invalid lead ID");
    }

    const notes = await LeadInteraction.find({
      lead: new Types.ObjectId(leadId),
      type: "note",
    })
      .populate("createdBy", "name")
      .sort({ createdAt: -1 });

    return successResponse(notes);
  } catch (error) {
    return handleApiError(error);
  }
});
