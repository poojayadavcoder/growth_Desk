/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
import DocumentTemplate, { GeneratedDocument } from "@/models/document";
import Lead from "@/models/lead";
import ServiceItem from "@/models/serviceitem";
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

const quotationItemSchema = z.object({
  serviceItem: objectIdSchema.optional(),
  description: z.string(),
  quantity: z.number().min(1).default(1),
  unitPrice: z.number().min(0),
  taxRate: z.number().min(0).max(100).default(0),
});

const createQuotationSchema = z.object({
  lead: objectIdSchema,
  template: objectIdSchema.optional(),
  items: z.array(quotationItemSchema).min(1, "At least one item is required"),
  notes: z.string().optional(),
  validUntil: z.coerce.date().optional(),
});

/**
 * POST /api/sales/documents/quotations
 * Generate a quotation for a lead
 */
export const POST = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(createQuotationSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const userId = getUserIdFromRequest(req);
    const { lead, template, items, notes, validUntil } = validation.data!;

    // Verify lead exists
    const leadDoc = await Lead.findById(lead);
    if (!leadDoc) {
      return notFoundResponse("Lead not found");
    }

    // Calculate totals
    let subtotal = 0;
    let totalTax = 0;
    const processedItems = items.map((item) => {
      const lineTotal = item.quantity * item.unitPrice;
      const lineTax = lineTotal * (item.taxRate / 100);
      subtotal += lineTotal;
      totalTax += lineTax;
      return {
        ...item,
        lineTotal,
        lineTax,
      };
    });

    const grandTotal = subtotal + totalTax;

    // Create generated document
    const quotation = await GeneratedDocument.create({
      lead: new Types.ObjectId(lead),
      template: template ? new Types.ObjectId(template) : undefined,
      type: "quotation",
      contentJson: {
        items: processedItems,
        subtotal,
        totalTax,
        grandTotal,
        notes,
        validUntil,
      },
      status: "draft",
      createdBy: new Types.ObjectId(userId!),
    });

    await quotation.populate([
      { path: "lead", select: "name phone email" },
    ]);

    return createdResponse(
      {
        ...quotation.toObject(),
        calculated: { subtotal, totalTax, grandTotal },
      },
      "Quotation created successfully"
    );
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * GET /api/sales/documents/quotations
 * List quotations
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
      type: "quotation",
    };

    if (leadId) {
      query.lead = new Types.ObjectId(leadId);
    }
    if (status) {
      query.status = status;
    }

    const [quotations, total] = await Promise.all([
      GeneratedDocument.find(query)
        .populate("lead", "name phone")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      GeneratedDocument.countDocuments(query),
    ]);

    return paginatedResponse(quotations, { total, page, limit });
  } catch (error) {
    return handleApiError(error);
  }
});
