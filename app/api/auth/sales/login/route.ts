import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import connectToDatabase from "@/lib/mongodb";
import SalesPerson from "@/models/sales";
import { generateTokenPair } from "@/lib/jwt";
import { validateBody, salesLoginSchema } from "@/lib/validation";
import {
  successResponse,
  badRequestResponse,
  unauthorizedResponse,
  handleApiError,
} from "@/lib/api-response";

/**
 * POST /api/auth/sales/login
 * Login sales person via phone+password OR deviceId
 */
export async function POST(req: Request) {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(salesLoginSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const { phone, password, deviceId } = validation.data!;

    let salesPerson;

    // Login via deviceId (auto-login)
    if (deviceId && !phone) {
      salesPerson = await SalesPerson.findOne({ deviceId, isActive: true });

      if (!salesPerson) {
        return unauthorizedResponse("Device not registered");
      }
    }
    // Login via phone + password
    else if (phone && password) {
      salesPerson = await SalesPerson.findOne({ phone, isActive: true });

      if (!salesPerson) {
        return unauthorizedResponse("Invalid credentials");
      }

      const isMatch = await bcrypt.compare(password, salesPerson.password);
      if (!isMatch) {
        return unauthorizedResponse("Invalid credentials");
      }

      // Update deviceId if provided during phone login
      if (deviceId && salesPerson.deviceId !== deviceId) {
        salesPerson.deviceId = deviceId;
      }
    } else {
      return badRequestResponse("Either phone+password or deviceId is required");
    }

    // Generate tokens
    const tokenPayload = {
      userId: salesPerson._id.toString(),
      role: salesPerson.role,
      deviceId: salesPerson.deviceId,
    };
    const tokens = generateTokenPair(tokenPayload);

    // Update last login and refresh token
    salesPerson.lastLoginAt = new Date();
    salesPerson.refreshToken = tokens.refreshToken;
    await salesPerson.save();

    return successResponse(
      {
        user: {
          id: salesPerson._id,
          name: salesPerson.name,
          phone: salesPerson.phone,
          email: salesPerson.email,
          role: salesPerson.role,
        },
        ...tokens,
      },
      "Login successful"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
