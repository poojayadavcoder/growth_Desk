/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
import LeadSource from "@/models/leadsource";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody, createLeadSourceSchema, objectIdSchema } from "@/lib/validation";
import {
  successResponse,
  createdResponse,
  badRequestResponse,
  notFoundResponse,
  conflictResponse,
  handleApiError,
} from "@/lib/api-response";

/**
 * POST /api/admin/config/sources
 * Create a new lead source
 */
export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(createLeadSourceSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const { name, meta } = validation.data!;

    // Check for duplicate
    const existing = await LeadSource.findOne({ name });
    if (existing) {
      return conflictResponse("Lead source with this name already exists");
    }

    const source = await LeadSource.create({ name, meta });

    return createdResponse(source, "Lead source created successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * GET /api/admin/config/sources
 * List all lead sources
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const sources = await LeadSource.find().sort({ name: 1 });

    return successResponse(sources);
  } catch (error) {
    return handleApiError(error);
  }
});
