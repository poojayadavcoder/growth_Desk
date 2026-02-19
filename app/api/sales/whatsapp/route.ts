import connectToDatabase from "@/lib/mongodb";
import WhatsAppLog from "@/models/communicate";
import LeadInteraction from "@/models/leadinteraction";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import { validateBody, createWhatsAppLogSchema } from "@/lib/validation";
import {
  createdResponse,
  successResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

// Import the correct model
import mongoose from "mongoose";
const WhatsAppLogModel = mongoose.models.WhatsAppLog || mongoose.model("WhatsAppLog", new mongoose.Schema({
  lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead" },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "SalesPerson" },
  templateUsed: { type: String },
  content: { type: String },
  sentAt: { type: Date, default: Date.now },
}, { timestamps: true }));

/**
 * POST /api/sales/whatsapp
 * Log WhatsApp message
 */
export const POST = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(createWhatsAppLogSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const userId = getUserIdFromRequest(req);
    const messageData = validation.data!;

    // Create WhatsApp log
    const whatsAppLog = await WhatsAppLogModel.create({
      lead: new Types.ObjectId(messageData.lead),
      user: new Types.ObjectId(userId!),
      content: messageData.content,
      templateUsed: messageData.templateUsed,
      sentAt: new Date(),
    });

    // Also create a lead interaction
    await LeadInteraction.create({
      lead: new Types.ObjectId(messageData.lead),
      type: "whatsapp",
      message: messageData.content.substring(0, 200), // First 200 chars
      createdBy: new Types.ObjectId(userId!),
      meta: {
        templateUsed: messageData.templateUsed,
      },
    });

    return createdResponse(whatsAppLog, "WhatsApp message logged");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * GET /api/sales/whatsapp
 * Get WhatsApp message history
 */
export const GET = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const userId = getUserIdFromRequest(req);
    const leadId = searchParams.get("lead");
    const limit = parseInt(searchParams.get("limit") || "20");

    // Build query
    const query: Record<string, unknown> = {
      user: new Types.ObjectId(userId!),
    };

    if (leadId) {
      query.lead = new Types.ObjectId(leadId);
    }

    const messages = await WhatsAppLogModel.find(query)
      .populate("lead", "name phone")
      .sort({ sentAt: -1 })
      .limit(limit);

    return successResponse(messages);
  } catch (error) {
    return handleApiError(error);
  }
});
