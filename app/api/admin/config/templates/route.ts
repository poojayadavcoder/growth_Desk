import connectToDatabase from "@/lib/mongodb";
import MessageTemplate from "@/models/messageTemplate";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody, createMessageTemplateSchema, objectIdSchema } from "@/lib/validation";
import {
  successResponse,
  createdResponse,
  badRequestResponse,
  notFoundResponse,
  conflictResponse,
  handleApiError,
} from "@/lib/api-response";

/**
 * POST /api/admin/config/templates
 * Create a new message template
 */
export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(createMessageTemplateSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const { type, name, content } = validation.data!;

    // Check for duplicate
    const existing = await MessageTemplate.findOne({ type, name });
    if (existing) {
      return conflictResponse("Template with this name and type already exists");
    }

    const template = await MessageTemplate.create({ type, name, content });

    return createdResponse(template, "Message template created successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * GET /api/admin/config/templates
 * List all message templates
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");

    // Build query
    const query: Record<string, unknown> = { isActive: true };
    if (type && ["sms", "whatsapp", "email"].includes(type)) {
      query.type = type;
    }

    const templates = await MessageTemplate.find(query).sort({ type: 1, name: 1 });

    return successResponse(templates);
  } catch (error) {
    return handleApiError(error);
  }
});
