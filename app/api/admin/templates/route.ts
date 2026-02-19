import connectToDatabase from "@/lib/mongodb";
import DocumentTemplate from "@/models/document";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody, validateQuery, paginationSchema } from "@/lib/validation";
import { z } from "zod";
import {
  successResponse,
  createdResponse,
  paginatedResponse,
  badRequestResponse,
  conflictResponse,
  handleApiError,
} from "@/lib/api-response";

const createTemplateSchema = z.object({
  type: z.enum(["proposal", "quotation", "contract"]),
  name: z.string().min(1, "Template name is required"),
  contentJson: z.record(z.string(), z.unknown()).optional(),
  brand: z.record(z.string(), z.unknown()).optional(),
});

/**
 * POST /api/admin/templates
 * Create a document template
 */
export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(createTemplateSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const { type, name, contentJson, brand } = validation.data!;

    // Check for duplicate
    const existing = await DocumentTemplate.findOne({ type, name });
    if (existing) {
      return conflictResponse("Template with this name and type already exists");
    }

    const template = await DocumentTemplate.create({
      type,
      name,
      contentJson,
      brand,
    });

    return createdResponse(template, "Template created successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * GET /api/admin/templates
 * List document templates
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);

    // Validate query params
    const validation = validateQuery(paginationSchema, searchParams);
    if (!validation.success) {
      return badRequestResponse("Invalid query parameters", validation.errors);
    }

    const { page = 1, limit = 20 } = validation.data!;
    const type = searchParams.get("type");

    // Build query
    const query: Record<string, unknown> = {};
    if (type && ["proposal", "quotation", "contract"].includes(type)) {
      query.type = type;
    }

    const [templates, total] = await Promise.all([
      DocumentTemplate.find(query)
        .select("type name createdAt updatedAt")
        .sort({ type: 1, name: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      DocumentTemplate.countDocuments(query),
    ]);

    return paginatedResponse(templates, { total, page, limit });
  } catch (error) {
    return handleApiError(error);
  }
});
