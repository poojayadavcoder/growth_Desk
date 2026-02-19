/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
import Lead from "@/models/lead";
import LeadSource from "@/models/leadsource";
// import SalesPerson from "@/models/sales";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import { validateBody, validateQuery, createLeadSchema, leadFilterSchema } from "@/lib/validation";
import {
  createdResponse,
  paginatedResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";
import mongoose, { Types } from "mongoose";
import LeadStage from "@/models/leadstage";

/**
 * POST /api/sales/leads
 * Quick add lead with duplicate detection
 */
export const POST = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();
    
    const body = await req.json();

    // Validate request body
    const validation = validateBody(createLeadSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const userId = getUserIdFromRequest(req);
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

    // Standard isWon initialization
    (leadData as any).isWon = (leadData as any).isWon || false;

    // Create lead
    const lead = await Lead.create({
      ...leadData,
      assignedTo: userId ? new Types.ObjectId(userId) : undefined,
      createdBy: userId ? new Types.ObjectId(userId) : undefined,
      isDuplicate,
    });

    // Populate for response (Safe cast for lint)
    await (lead as any).populate([
      { path: "source", select: "name" },
      { path: "statusTag", select: "name color" },
      { path: "stage", select: "name", strictPopulate: false },
    ]);

    return createdResponse(
      {
        lead,
        isDuplicate,
        message: isDuplicate ? "Lead created but phone number already exists in system" : undefined,
      },
      "Lead created successfully"
    );
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * GET /api/sales/leads
 * List leads with filters, search, pagination
 */
export const GET = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const userId = getUserIdFromRequest(req);

    console.log(LeadSource.modelName)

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
      startDate,
      endDate,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = validation.data!;

    // Build query
    const query: any = {
      assignedTo: new Types.ObjectId(userId!),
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
    if (temperature === "won") {
      query.isWon = true;
    } else if (temperature) {
      query.temperature = temperature;
      query.isWon = false;
    }
    // If no temperature is specified, we show everything (isWon true and false)
    
    if (statusTag) {
      query.statusTag = new Types.ObjectId(statusTag);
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
