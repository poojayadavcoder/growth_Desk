import connectToDatabase from "@/lib/mongodb";
import StatusTag from "@/models/statusTag";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody, createStatusTagSchema, objectIdSchema } from "@/lib/validation";
import {
  successResponse,
  createdResponse,
  badRequestResponse,
  notFoundResponse,
  conflictResponse,
  handleApiError,
} from "@/lib/api-response";

/**
 * POST /api/admin/config/status-tags
 * Create a new status tag
 */
export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(createStatusTagSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const { name, color, order } = validation.data!;

    // Check for duplicate
    const existing = await StatusTag.findOne({ name });
    if (existing) {
      return conflictResponse("Status tag with this name already exists");
    }

    const statusTag = await StatusTag.create({ name, color, order });

    return createdResponse(statusTag, "Status tag created successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * GET /api/admin/config/status-tags
 * List all status tags
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const statusTags = await StatusTag.find({ isActive: true }).sort({ order: 1, name: 1 });

    return successResponse(statusTags);
  } catch (error) {
    return handleApiError(error);
  }
});
