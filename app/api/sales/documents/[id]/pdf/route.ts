import connectToDatabase from "@/lib/mongodb";
import { GeneratedDocument } from "@/models/document";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import { objectIdSchema } from "@/lib/validation";
import {
  successResponse,
  badRequestResponse,
  notFoundResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * GET /api/sales/documents/[id]/pdf
 * Generate PDF for a document
 * NOTE: Actual PDF generation requires puppeteer or pdfkit library
 */
export const GET = withSalesAuth(async (
  req: AuthenticatedRequest,
  context?: { params: Promise<Record<string, string>> }
) => {
  try {
    await connectToDatabase();

    const params = await context?.params;
    const id = params?.id;

    // Validate ID
    const idValidation = objectIdSchema.safeParse(id);
    if (!idValidation.success) {
      return badRequestResponse("Invalid document ID");
    }

    const userId = getUserIdFromRequest(req);

    // Find document
    const document = await GeneratedDocument.findOne({
      _id: id,
      createdBy: new Types.ObjectId(userId!),
    })
      .populate("lead", "name phone email")
      .populate("template", "name contentJson brand");

    if (!document) {
      return notFoundResponse("Document not found");
    }

    // For now, return the document data ready for PDF generation
    // Actual PDF generation would happen here with puppeteer/pdfkit
    return successResponse({
      document,
      pdfReady: false,
      message: "PDF generation requires puppeteer or pdfkit library. Document data is ready for rendering.",
      // If pdfUrl was already generated, return it
      pdfUrl: document.pdfUrl || null,
    });
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * POST /api/sales/documents/[id]/pdf
 * Mark document as sent (updates status and pdfUrl if provided)
 */
export const POST = withSalesAuth(async (
  req: AuthenticatedRequest,
  context?: { params: Promise<Record<string, string>> }
) => {
  try {
    await connectToDatabase();

    const params = await context?.params;
    const id = params?.id;
    const body = await req.json();

    // Validate ID
    const idValidation = objectIdSchema.safeParse(id);
    if (!idValidation.success) {
      return badRequestResponse("Invalid document ID");
    }

    const userId = getUserIdFromRequest(req);

    // Update document status
    const document = await GeneratedDocument.findOneAndUpdate(
      {
        _id: id,
        createdBy: new Types.ObjectId(userId!),
      },
      {
        $set: {
          status: "sent",
          sentAt: new Date(),
          pdfUrl: body.pdfUrl || undefined,
        },
      },
      { new: true }
    );

    if (!document) {
      return notFoundResponse("Document not found");
    }

    return successResponse(document, "Document marked as sent");
  } catch (error) {
    return handleApiError(error);
  }
});
