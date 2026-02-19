import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import mongoose from "mongoose";

// Schema for Showcase page data
const ShowcasePageSchema = new mongoose.Schema({
  backgroundColor: { type: String, default: "#F4C332" },
  images: [{
    src: { type: String, required: true },
    alt: { type: String, required: true },
    type: { type: String, enum: ['phone', 'character', 'wide'], required: true }
  }],
  updatedAt: { type: Date, default: Date.now }
});

const ShowcasePage = mongoose.models.ShowcasePage || mongoose.model("ShowcasePage", ShowcasePageSchema);

// GET - Retrieve showcase page data
export async function GET() {
  try {
    await connectDB();
    let showcasePage = await ShowcasePage.findOne();
    
    // If no data exists, create default
    if (!showcasePage) {
      showcasePage = await ShowcasePage.create({
        backgroundColor: "#F4C332",
        images: [
          { src: "/gato_app.png", alt: "Gato App", type: "phone" },
          { src: "/phone.png", alt: "Character", type: "character" },
          { src: "/gato.png", alt: "Bottom Image", type: "wide" }
        ]
      });
    }

    return NextResponse.json({
      success: true,
      data: showcasePage
    });
  } catch (error: any) {
    console.error("Error fetching showcase data:", error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}

// POST - Update showcase page data
export async function POST(req: Request) {
  try {
    await connectDB();
    const body = await req.json();
    const { backgroundColor, images } = body;

    // Validate images array
    if (!images || !Array.isArray(images)) {
      return NextResponse.json(
        { success: false, message: "Images array is required" },
        { status: 400 }
      );
    }

    let showcasePage = await ShowcasePage.findOne();

    if (showcasePage) {
      // Update existing
      if (backgroundColor) showcasePage.backgroundColor = backgroundColor;
      if (images) showcasePage.images = images;
      showcasePage.updatedAt = new Date();
      await showcasePage.save();
    } else {
      // Create new
      showcasePage = await ShowcasePage.create({
        backgroundColor: backgroundColor || "#F4C332",
        images: images || []
      });
    }

    return NextResponse.json({
      success: true,
      message: "Showcase page updated successfully",
      data: showcasePage
    });
  } catch (error: any) {
    console.error("Error updating showcase data:", error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
