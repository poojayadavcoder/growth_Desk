/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
export const dynamic = "force-dynamic";
import Lead from "@/models/lead";
import LeadSource from "@/models/leadsource";
import SalesPerson from "@/models/sales";
import LeadStage from "@/models/leadstage";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody, validateQuery, createLeadSchema, leadFilterSchema, objectIdSchema } from "@/lib/validation";
import {
  successResponse,
  createdResponse,
  paginatedResponse,
  badRequestResponse,
  notFoundResponse,
  handleApiError,
} from "@/lib/api-response";
import mongoose, { Types } from "mongoose";

/**
 * POST /api/admin/leads
 * Create a new lead (admin can assign to any sales person)
 */
export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();
    
    console.log(`Initializing leads API. Models: ${LeadSource.modelName}, ${SalesPerson.modelName},${LeadStage.modelName}`);

    const body = await req.json();

    // Validate request body
    const validation = validateBody(createLeadSchema.extend({
      assignedTo: objectIdSchema.optional(),
    }), body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const leadData = validation.data!;

    // Check for duplicate phone number
    let isDuplicate = false;
    if (leadData.phone && leadData.phone.length > 0) {
      const existingLead = await Lead.findOne({
        phone: { $in: leadData.phone },
        isDeleted: false,
      });
      isDuplicate = !!existingLead;
    }

    // Create lead
    const lead = await Lead.create({
      ...leadData,
      assignedTo: leadData.assignedTo ? new Types.ObjectId(leadData.assignedTo) : undefined,
      isDuplicate,
    });

    // Populate for response
    await lead.populate([
      { path: "source", select: "name" },
      { path: "statusTag", select: "name color" },
      { path: "stage", select: "name", strictPopulate: false },
      { path: "assignedTo", select: "name phone" },
    ]);

    return createdResponse(lead, "Lead created successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * GET /api/admin/leads
 * List all leads with filters, search, pagination
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);

    // Validate query params
    const validation = validateQuery(leadFilterSchema, searchParams);
    if (!validation.success) {
      return badRequestResponse("Invalid query parameters", validation.errors);
    }

    const {
      page = 1,
      limit = 10,
      search,
      source,
      stage,
      temperature,
      statusTag,
      assignedTo,
      startDate,
      endDate,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = validation.data!;

    // Build query
    const query: any = {
      isDeleted: false,
    };

    // Search by name or phone
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    // Filters
    if (source) {
      query.source = new Types.ObjectId(source);
    }
    if (stage) {
      query.stage = new Types.ObjectId(stage);
    }
    if (temperature) {
      if (temperature === 'won') {
        query.isWon = true;
      } else {
        query.temperature = temperature;
        query.isWon = { $ne: true };
      }
    }
    if (statusTag) {
      query.statusTag = new Types.ObjectId(statusTag);
    }
    if (assignedTo) {
      query.assignedTo = new Types.ObjectId(assignedTo);
    }
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = startDate;
      }
      if (endDate) {
        query.createdAt.$lte = endDate;
      }
    }

    // Execute query with pagination
    const [leads, total] = await Promise.all([
      Lead.find(query)
        .populate("source", "name")
        .populate("statusTag", "name color")
        .populate({ path: "stage", select: "name", strictPopulate: false })
        .populate("assignedTo", "name phone")
        .populate("createdBy", "name")
        .sort({ [sortBy]: sortOrder === "asc" ? 1 : -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Lead.countDocuments(query),
    ]);

    return paginatedResponse(leads, { total, page, limit });
  } catch (error) {
    return handleApiError(error);
  }
});
