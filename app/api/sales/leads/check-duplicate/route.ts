import connectToDatabase from "@/lib/mongodb";
import Lead from "@/models/lead";
import { withSalesAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody, checkDuplicateSchema, phoneSchema } from "@/lib/validation";
import { z } from "zod";
import {
  successResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";

/**
 * POST /api/sales/leads/check-duplicate
 * Check if phone number already exists
 */
export const POST = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(z.object({
      phone: z.union([phoneSchema, z.array(phoneSchema)])
        .transform((val: string | string[]) => (Array.isArray(val) ? val : [val])),
    }), body);
    
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const { phone } = validation.data!;

    // Check for existing lead with this phone
    const existingLead = await Lead.findOne({
      phone: { $in: phone },
      isDeleted: false,
    })
      .populate("assignedTo", "name")
      .populate("statusTag", "name color")
      .select("name phone temperature statusTag assignedTo createdAt");

    if (existingLead) {
      return successResponse(
        {
          isDuplicate: true,
          existingLead: {
            id: existingLead._id,
            name: existingLead.name,
            phone: existingLead.phone,
            temperature: existingLead.temperature,
            statusTag: existingLead.statusTag,
            assignedTo: existingLead.assignedTo,
            createdAt: existingLead.createdAt,
          },
        },
        "Phone number already exists in system"
      );
    }

    return successResponse(
      { isDuplicate: false },
      "Phone number is available"
    );
  } catch (error) {
    return handleApiError(error);
  }
});
