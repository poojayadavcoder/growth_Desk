import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { withAdminAuth } from "@/lib/auth-middleware";
import { successResponse, handleApiError } from "@/lib/api-response";

/**
 * POST /api/admin/upload
 * Handles file uploads and returns the public URL
 */
export const POST = withAdminAuth(async (req: NextRequest) => {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ success: false, message: "No file uploaded" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Create a unique filename
    const filename = `${Date.now()}-${file.name.replaceAll(" ", "_")}`;
    const publicUrl = `/uploads/${filename}`;
    
    // Ensure the directory exists
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    try {
      await mkdir(uploadDir, { recursive: true });
    } catch (e) {
      // Ignore if exists
    }

    const filePath = path.join(uploadDir, filename);
    await writeFile(filePath, buffer);

    return successResponse({ url: publicUrl }, "File uploaded successfully");
  } catch (error) {
    return handleApiError(error);
  }
});
