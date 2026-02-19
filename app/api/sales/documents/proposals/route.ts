/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
import DocumentTemplate, { GeneratedDocument } from "@/models/document";
import Lead from "@/models/lead";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import { validateBody, validateQuery, objectIdSchema, paginationSchema } from "@/lib/validation";
import { z } from "zod";
import {
  successResponse,
  createdResponse,
  paginatedResponse,
  badRequestResponse,
  notFoundResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

const createProposalSchema = z.object({
  lead: objectIdSchema,
  template: objectIdSchema.optional(),
  contentJson: z.record(z.string(), z.unknown()).optional(),
});

/**
 * POST /api/sales/documents/proposals
 * Generate a proposal for a lead
 */
export const POST = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(createProposalSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const userId = getUserIdFromRequest(req);
    const { lead, template, contentJson } = validation.data!;

    // Verify lead exists
    const leadDoc = await Lead.findById(lead);
    if (!leadDoc) {
      return notFoundResponse("Lead not found");
    }

    // Get template if specified
    let templateDoc = null;
    if (template) {
      templateDoc = await DocumentTemplate.findById(template);
    }

    // Create generated document
    const proposal = await GeneratedDocument.create({
      lead: new Types.ObjectId(lead),
      template: template ? new Types.ObjectId(template) : undefined,
      type: "proposal",
      contentJson: contentJson || templateDoc?.contentJson,
      status: "draft",
      createdBy: new Types.ObjectId(userId!),
    });

    await proposal.populate([
      { path: "lead", select: "name phone email" },
      { path: "template", select: "name" },
    ]);

    return createdResponse(proposal, "Proposal created successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * GET /api/sales/documents/proposals
 * List proposals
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

    const { page = 1, limit = 10 } = validation.data!;
    const leadId = searchParams.get("lead");
    const status = searchParams.get("status");

    // Build query
    const query: any = {
      createdBy: new Types.ObjectId(userId!),
      type: "proposal",
    };

    if (leadId) {
      query.lead = new Types.ObjectId(leadId);
    }
    if (status) {
      query.status = status;
    }

    const [proposals, total] = await Promise.all([
      GeneratedDocument.find(query)
        .populate("lead", "name phone")
        .populate("template", "name")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      GeneratedDocument.countDocuments(query),
    ]);

    return paginatedResponse(proposals, { total, page, limit });
  } catch (error) {
    return handleApiError(error);
  }
});
