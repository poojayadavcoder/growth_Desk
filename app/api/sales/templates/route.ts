import connectToDatabase from "@/lib/mongodb";
import MessageTemplate from "@/models/messageTemplate";
import { withSalesAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  handleApiError,
} from "@/lib/api-response";

/**
 * GET /api/sales/templates
 * Get message templates (SMS, WhatsApp, Email)
 */
export const GET = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type"); // "sms", "whatsapp", "email"

    // Build query
    const query: Record<string, unknown> = {
      isActive: true,
    };

    if (type && ["sms", "whatsapp", "email"].includes(type)) {
      query.type = type;
    }

    const templates = await MessageTemplate.find(query)
      .select("name type content variables")
      .sort({ name: 1 });

    // Group by type if no specific type requested
    if (!type) {
      const grouped = {
        sms: templates.filter((t) => t.type === "sms"),
        whatsapp: templates.filter((t) => t.type === "whatsapp"),
        email: templates.filter((t) => t.type === "email"),
      };
      return successResponse(grouped);
    }

    return successResponse(templates);
  } catch (error) {
    return handleApiError(error);
  }
});
