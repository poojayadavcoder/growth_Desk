import connectToDatabase from "@/lib/mongodb";
import { GeneratedDocument } from "@/models/document";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";
import { uploadImage } from "@/uploadImage";
import { Types } from "mongoose";
import { objectIdSchema } from "@/lib/validation";

/**
 * GET /api/sales/documents?leadId=...
 * Fetch all documents for a specific lead
 */
export const GET = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();
    
    const { searchParams } = new URL(req.url);
    const leadId = searchParams.get("leadId");

    if (!leadId) {
      return badRequestResponse("Lead ID is required");
    }

    const idValidation = objectIdSchema.safeParse(leadId);
    if (!idValidation.success) {
      return badRequestResponse("Invalid Lead ID format");
    }

    // Fetch all documents for this lead
    const documents = await GeneratedDocument.find({ lead: new Types.ObjectId(leadId) })
      .populate("template", "name")
      .sort({ createdAt: -1 });

    return successResponse(documents);
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * POST /api/sales/documents
 * Upload a new PDF document for a lead
 */
export const POST = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const leadId = formData.get("leadId") as string | null;
    const customName = formData.get("name") as string | null;

    if (!file || !leadId) {
      return badRequestResponse("File and Lead ID are required");
    }

    // Strict PDF only validation
    if (file.type !== "application/pdf") {
      return badRequestResponse("Only PDF files are allowed");
    }

    const idValidation = objectIdSchema.safeParse(leadId);
    if (!idValidation.success) {
      return badRequestResponse("Invalid Lead ID format");
    }

    await connectToDatabase();
    const userId = getUserIdFromRequest(req);

    // Upload to Firebase (Helper handles collisions)
    const folder = "sales_documents/" + leadId;
    const pdfUrl = await uploadImage(file, folder);

    // Create document record
    const document = await GeneratedDocument.create({
      lead: new Types.ObjectId(leadId),
      name: customName || file.name,
      type: "attachment",
      pdfUrl: pdfUrl,
      status: "approved",
      createdBy: new Types.ObjectId(userId!),
      meta: {
        originalName: file.name,
        size: file.size,
        uploadedAt: new Date(),
      }
    });

    return successResponse(document, "Document uploaded successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

