import connectToDatabase from "@/lib/mongodb";
import SalesPerson from "@/models/sales";
import { verifyRefreshToken, generateTokenPair } from "@/lib/jwt";
import { validateBody } from "@/lib/validation";
import { z } from "zod";
import {
  successResponse,
  badRequestResponse,
  unauthorizedResponse,
  handleApiError,
} from "@/lib/api-response";

const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token is required"),
});

/**
 * POST /api/auth/sales/refresh
 * Refresh access token using refresh token
 */
export async function POST(req: Request) {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(refreshTokenSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const { refreshToken } = validation.data!;

    // Verify refresh token
    const decoded = verifyRefreshToken(refreshToken);
    if (!decoded) {
      return unauthorizedResponse("Invalid or expired refresh token");
    }

    // Find user and verify refresh token matches
    const salesPerson = await SalesPerson.findOne({
      _id: decoded.userId,
      refreshToken,
      isActive: true,
    });

    if (!salesPerson) {
      return unauthorizedResponse("Invalid refresh token");
    }

    // Generate new token pair
    const tokenPayload = {
      userId: salesPerson._id.toString(),
      role: salesPerson.role,
      deviceId: salesPerson.deviceId,
    };
    const tokens = generateTokenPair(tokenPayload);

    // Update refresh token in database
    salesPerson.refreshToken = tokens.refreshToken;
    await salesPerson.save();

    return successResponse(
      {
        ...tokens,
      },
      "Token refreshed successfully"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
