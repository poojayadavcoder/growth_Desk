import bcrypt from "bcryptjs";
import connectToDatabase from "@/lib/mongodb";
import SalesPerson from "@/models/sales";
import { generateTokenPair } from "@/lib/jwt";
import { validateBody, adminLoginSchema } from "@/lib/validation";
import {
  successResponse,
  badRequestResponse,
  unauthorizedResponse,
  handleApiError,
} from "@/lib/api-response";
// import { cookies } from "next/headers";

/**
 * POST /api/auth/admin/login
 * Admin login via email + password
 */
export async function POST(req: Request) {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(adminLoginSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const { email, password } = validation.data!;

    // Find admin user
    const admin = await SalesPerson.findOne({
      email,
      role: "admin",
      isActive: true,
    });

    if (!admin) {
      return unauthorizedResponse("Invalid credentials");
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return unauthorizedResponse("Invalid credentials");
    }

    // Generate tokens
    const tokenPayload = {
      userId: admin._id.toString(),
      role: admin.role,
    };
    const tokens = generateTokenPair(tokenPayload);

    // Update last login and refresh token
    admin.lastLoginAt = new Date();
    admin.refreshToken = tokens.refreshToken;
    await admin.save();

    // Set cookie for Server Actions
    // const cookieStore = await cookies();
    // cookieStore.set("accessToken", tokens.accessToken, {
    //   httpOnly: true,
    //   secure: process.env.NODE_ENV === "production",
    //   sameSite: "strict",
    //   path: "/",
    //   maxAge: 24 * 60 * 60, // 1 day
    // });

    return successResponse(
      {
        user: {
          id: admin._id,
          name: admin.name,
          email: admin.email,
          role: admin.role,
        },
        ...tokens,
      },
      "Login successful"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
