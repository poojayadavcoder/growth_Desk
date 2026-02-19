import connectToDatabase from "@/lib/mongodb";
import SalesPerson from "@/models/sales";
import { NextResponse } from "next/server";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ phone: string }> }
) {
  try {
    await connectToDatabase();
    const { phone } = await params;
    const body = await req.json();
    const { fcmToken } = body;

    if (!phone) {
      return NextResponse.json(
        { success: false, message: "Phone number is required" },
        { status: 400 }
      );
    }

    const updatedUser = await SalesPerson.findOneAndUpdate(
      { phone },
      { fcmToken },
      { new: true }
    );

    if (!updatedUser) {
      return NextResponse.json(
        { success: false, message: "User not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Profile updated successfully",
      data: updatedUser,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
