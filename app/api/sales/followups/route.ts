/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
import FollowUp from "@/models/followsup";
import Lead from "@/models/lead";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import { validateBody, validateQuery, createFollowUpSchema, paginationSchema } from "@/lib/validation";
import {
  createdResponse,
  paginatedResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * POST /api/sales/followups
 * Schedule a follow-up
 */
export const POST = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(createFollowUpSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const userId = getUserIdFromRequest(req);
    const followUpData = validation.data!;

    // Check if lead is won
    const lead = await Lead.findById(followUpData.lead);
    if (!lead) return badRequestResponse("Lead not found");
    if (lead.isWon) {
      return badRequestResponse("Cannot schedule follow-up for a WON lead. Please 'Unwon' it first.");
    }

    // Create follow-up
    const followUp = await FollowUp.create({
      ...followUpData,
      lead: new Types.ObjectId(followUpData.lead),
      createdBy: new Types.ObjectId(userId!),
    });

    // Update lead's nextFollowUpAt
    await Lead.findByIdAndUpdate(followUpData.lead, {
      nextFollowUpAt: followUpData.scheduledAt,
    });

    // Populate for response
    await followUp.populate([
      { path: "lead", select: "name phone temperature isWon" },
    ]);

    return createdResponse(followUp, "Follow-up scheduled successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * GET /api/sales/followups
 * List all follow-ups with filters
 */
export const GET = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const userId = getUserIdFromRequest(req);

    // Validate query params
    const validation = validateQuery(paginationSchema, searchParams);
    if (!validation.success) {
      return badRequestResponse("Invalid query parameters", validation.errors);
    }

    const {
      page = 1,
      limit = 10,
      sortBy = "scheduledAt",
      sortOrder = "asc",
    } = validation.data!;

    // Get additional filter params
    const completed = searchParams.get("completed");
    const leadId = searchParams.get("lead");

    // Build query
    const query: any = {
      createdBy: new Types.ObjectId(userId!),
    };

    if (completed !== null) {
      query.completed = completed === "true";
    }

    if (leadId) {
      query.lead = new Types.ObjectId(leadId);
    }

    // Execute query with pagination
    const [followups, total] = await Promise.all([
      FollowUp.find(query)
        .populate("lead", "name phone temperature statusTag isWon")
        .sort({ [sortBy]: sortOrder === "asc" ? 1 : -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      FollowUp.countDocuments(query),
    ]);

    return paginatedResponse(followups, { total, page, limit });
  } catch (error) {
    return handleApiError(error);
  }
});
