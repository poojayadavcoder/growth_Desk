import connectToDatabase from "@/lib/mongodb";
import DocumentTemplate from "@/models/document";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody, objectIdSchema } from "@/lib/validation";
import { z } from "zod";
import {
  successResponse,
  badRequestResponse,
  notFoundResponse,
  handleApiError,
} from "@/lib/api-response";

const updateTemplateSchema = z.object({
  name: z.string().min(1).optional(),
  contentJson: z.record(z.string(), z.unknown()).optional(),
  brand: z.record(z.string(), z.unknown()).optional(),
});

/**
 * GET /api/admin/templates/[id]
 * Get template details
 */
export const GET = withAdminAuth(async (
  req: AuthenticatedRequest,
  context?: { params: Promise<Record<string, string>> }
) => {
  try {
    await connectToDatabase();

    const params = await context?.params;
    const id = params?.id;

    // Validate ID
    const idValidation = objectIdSchema.safeParse(id);
    if (!idValidation.success) {
      return badRequestResponse("Invalid template ID");
    }

    const template = await DocumentTemplate.findById(id);

    if (!template) {
      return notFoundResponse("Template not found");
    }

    return successResponse(template);
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * PUT /api/admin/templates/[id]
 * Update template
 */
export const PUT = withAdminAuth(async (
  req: AuthenticatedRequest,
  context?: { params: Promise<Record<string, string>> }
) => {
  try {
    await connectToDatabase();

    const params = await context?.params;
    const id = params?.id;
    const body = await req.json();

    // Validate ID
    const idValidation = objectIdSchema.safeParse(id);
    if (!idValidation.success) {
      return badRequestResponse("Invalid template ID");
    }

    // Validate body
    const validation = validateBody(updateTemplateSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const template = await DocumentTemplate.findByIdAndUpdate(
      id,
      { $set: validation.data },
      { new: true }
    );

    if (!template) {
      return notFoundResponse("Template not found");
    }

    return successResponse(template, "Template updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * DELETE /api/admin/templates/[id]
 * Delete template
 */
export const DELETE = withAdminAuth(async (
  req: AuthenticatedRequest,
  context?: { params: Promise<Record<string, string>> }
) => {
  try {
    await connectToDatabase();

    const params = await context?.params;
    const id = params?.id;

    // Validate ID
    const idValidation = objectIdSchema.safeParse(id);
    if (!idValidation.success) {
      return badRequestResponse("Invalid template ID");
    }

    const template = await DocumentTemplate.findByIdAndDelete(id);

    if (!template) {
      return notFoundResponse("Template not found");
    }

    return successResponse({ id }, "Template deleted successfully");
  } catch (error) {
    return handleApiError(error);
  }
});
