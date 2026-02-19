/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
import { GeneratedDocument } from "@/models/document";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateQuery, paginationSchema } from "@/lib/validation";
import {
  paginatedResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * GET /api/admin/documents
 * Document library - list all generated documents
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

    const { page = 1, limit = 20, sortBy = "createdAt", sortOrder = "desc" } = validation.data!;

    // Get filter params
    const type = searchParams.get("type");
    const status = searchParams.get("status");
    const leadId = searchParams.get("lead");

    // Build query
    const query: any = {};
    if (type && ["proposal", "quotation", "contract"].includes(type)) {
      query.type = type;
    }
    if (status && ["draft", "sent", "approved", "rejected"].includes(status)) {
      query.status = status;
    }
    if (leadId) {
      query.lead = new Types.ObjectId(leadId);
    }

    const [documents, total] = await Promise.all([
      GeneratedDocument.find(query)
        .populate("lead", "name phone")
        .populate("template", "name type")
        .populate("createdBy", "name")
        .sort({ [sortBy]: sortOrder === "asc" ? 1 : -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      GeneratedDocument.countDocuments(query),
    ]);

    return paginatedResponse(documents, { total, page, limit });
  } catch (error) {
    return handleApiError(error);
  }
});
