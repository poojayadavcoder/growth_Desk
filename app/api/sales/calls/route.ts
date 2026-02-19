import connectToDatabase from "@/lib/mongodb";
import CallLog from "@/models/communicate";
import LeadInteraction from "@/models/leadinteraction";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import { validateBody, createCallLogSchema } from "@/lib/validation";
import {
  createdResponse,
  successResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * POST /api/sales/calls
 * Log a call with duration
 */
export const POST = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(createCallLogSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const userId = getUserIdFromRequest(req);
    const callData = validation.data!;

    // Create call log
    const callLog = await CallLog.create({
      ...callData,
      lead: new Types.ObjectId(callData.lead),
      user: new Types.ObjectId(userId!),
      callTime: new Date(),
    });

    // Also create a lead interaction
    await LeadInteraction.create({
      lead: new Types.ObjectId(callData.lead),
      type: "call",
      message: `${callData.callDirection === "outbound" ? "Outbound" : "Inbound"} call - ${Math.floor(callData.durationSeconds / 60)}m ${callData.durationSeconds % 60}s`,
      durationSeconds: callData.durationSeconds,
      createdBy: new Types.ObjectId(userId!),
    });

    return createdResponse(callLog, "Call logged successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * GET /api/sales/calls
 * Get call history for user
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

    const calls = await CallLog.find(query)
      .populate("lead", "name phone")
      .sort({ callTime: -1 })
      .limit(limit);

    return successResponse(calls);
  } catch (error) {
    return handleApiError(error);
  }
});
