import connectToDatabase from "@/lib/mongodb";
import PaymentTerms, { setAsDefaultPaymentTerms } from "@/models/paymentTerms";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody, createPaymentTermsSchema } from "@/lib/validation";
import {
  successResponse,
  createdResponse,
  badRequestResponse,
  conflictResponse,
  handleApiError,
} from "@/lib/api-response";

/**
 * POST /api/admin/config/payment-terms
 * Create payment terms template
 */
export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(createPaymentTermsSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const { name, description, milestones, isDefault } = validation.data!;

    // Check for duplicate
    const existing = await PaymentTerms.findOne({ name });
    if (existing) {
      return conflictResponse("Payment terms with this name already exists");
    }

    // Create payment terms
    const paymentTerms = await PaymentTerms.create({
      name,
      description,
      milestones,
      isDefault,
    });

    // If this is set as default, update other terms
    if (isDefault) {
      await setAsDefaultPaymentTerms(paymentTerms._id.toString());
    }

    return createdResponse(paymentTerms, "Payment terms created successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * GET /api/admin/config/payment-terms
 * List all payment terms
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const paymentTerms = await PaymentTerms.find({ isActive: true }).sort({ name: 1 });

    return successResponse(paymentTerms);
  } catch (error) {
    return handleApiError(error);
  }
});
