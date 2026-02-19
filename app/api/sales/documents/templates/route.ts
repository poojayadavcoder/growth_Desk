import connectToDatabase from "@/lib/mongodb";
import DocumentTemplate from "@/models/document";
import { withSalesAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { successResponse, handleApiError } from "@/lib/api-response";

/**
 * GET /api/sales/documents/templates
 * List document templates for sales users
 */
export const GET = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type"); // "proposal", "quotation", "contract"

    const query: Record<string, unknown> = {};
    if (type && ["proposal", "quotation", "contract"].includes(type)) {
      query.type = type;
    }

    const templates = await DocumentTemplate.find(query)
      .select("type name createdAt updatedAt")
      .sort({ type: 1, name: 1 })
      .lean();

    return successResponse(templates);
  } catch (error) {
    return handleApiError(error);
  }
});
