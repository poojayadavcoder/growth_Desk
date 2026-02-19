import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import SalesPerson from "@/models/sales";
import bcrypt from "bcryptjs";

/**
 * POST /api/admin/seed
 * 
 * Creates the first admin if no admin exists.
 * This endpoint only works when there are no existing admin users.
 * 
 * Body:
 * - name: string (required)
 * - email: string (required)
 * - phone: string (required)
 * - password: string (required, min 6 chars)
 */
export async function POST(request: Request) {
  try {
    await connectDB();

    // Check if any admin already exists
    const existingAdmin = await SalesPerson.findOne({ role: "admin" });
    
    if (existingAdmin) {
      return NextResponse.json(
        { 
          success: false,
          error: "An admin already exists. Use the admin login to access and create more admins via /api/admin/team." 
        },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, email, phone, password } = body;

    // Validate required fields
    if (!name || !email || !phone || !password) {
      return NextResponse.json(
        { success: false, error: "Name, email, phone, and password are required" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    // Check for existing user with same email or phone
    const existingUser = await SalesPerson.findOne({
      $or: [{ email }, { phone }]
    });

    if (existingUser) {
      return NextResponse.json(
        { success: false, error: "User with this email or phone already exists" },
        { status: 409 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create the first admin
    const admin = await SalesPerson.create({
      name,
      email,
      phone,
      password: hashedPassword,
      role: "admin",
      isActive: true,
    });

    return NextResponse.json(
      {
        success: true,
        message: "First admin created successfully! You can now login at /api/auth/admin/login",
        data: {
          id: admin._id,
          name: admin.name,
          email: admin.email,
          role: admin.role,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error seeding admin:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create admin" },
      { status: 500 }
    );
  }
}

// GET endpoint to check if seed is needed
export async function GET() {
  try {
    await connectDB();
    
    const adminCount = await SalesPerson.countDocuments({ role: "admin" });
    
    return NextResponse.json({
      success: true,
      needsSeed: adminCount === 0,
      message: adminCount === 0 
        ? "No admin exists. POST to this endpoint to create the first admin."
        : "Admin already exists. Use /api/auth/admin/login to authenticate."
    });
  } catch (error) {
    console.error("Error checking admin:", error);
    return NextResponse.json(
      { success: false, error: "Failed to check admin status" },
      { status: 500 }
    );
  }
}
