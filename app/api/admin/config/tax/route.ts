import connectToDatabase from "@/lib/mongodb";
import TaxConfig, { setAsDefaultTaxConfig } from "@/models/taxConfig";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody, createTaxConfigSchema, objectIdSchema } from "@/lib/validation";
import {
  successResponse,
  createdResponse,
  badRequestResponse,
  notFoundResponse,
  conflictResponse,
  handleApiError,
} from "@/lib/api-response";

/**
 * POST /api/admin/config/tax
 * Create a new tax configuration
 */
export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(createTaxConfigSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const { name, rate, isDefault } = validation.data!;

    // Check for duplicate
    const existing = await TaxConfig.findOne({ name });
    if (existing) {
      return conflictResponse("Tax config with this name already exists");
    }

    const taxConfig = await TaxConfig.create({ name, rate, isDefault });

    // If this is set as default, update other configs
    if (isDefault) {
      await setAsDefaultTaxConfig(taxConfig._id.toString());
    }

    return createdResponse(taxConfig, "Tax configuration created successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * GET /api/admin/config/tax
 * List all tax configurations
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const taxConfigs = await TaxConfig.find({ isActive: true }).sort({ name: 1 });

    return successResponse(taxConfigs);
  } catch (error) {
    return handleApiError(error);
  }
});
