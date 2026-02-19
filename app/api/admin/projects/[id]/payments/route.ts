// @ts-nocheck
/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
import Payment from "@/models/payment";
import Project from "@/models/project";
import SalesPerson from "@/models/sales";
import { withAdminAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import { validateBody, objectIdSchema } from "@/lib/validation";
import { z } from "zod";
import {
  successResponse,
  createdResponse,
  badRequestResponse,
  notFoundResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";
import { safeParseDecimal } from "@/lib/utils";
import { createLedgerEntry } from "@/lib/ledger-helper";

const createPaymentSchema = z.object({
  amount: z.number().min(0.01, "Amount must be greater than 0"),
  paymentMethod: z.string().optional(),
  notes: z.string().optional(),
  paymentDate: z.coerce.date().optional(),
  proofImages: z.array(z.string()).optional(),
});

/**
 * POST /api/admin/projects/[id]/payments
 * Record a payment for a project
 */
export const POST = withAdminAuth(async (
  req: AuthenticatedRequest,
  context?: { params: Promise<Record<string, string>> }
) => {
  try {
    await connectToDatabase();

    const params = await context?.params;
    const projectId = params?.id;
    const body = await req.json();

    // Validate project ID
    const idValidation = objectIdSchema.safeParse(projectId);
    if (!idValidation.success) {
      return badRequestResponse("Invalid project ID");
    }

    // Validate body
    const validation = validateBody(createPaymentSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const userId = getUserIdFromRequest(req);
    const { amount, paymentMethod, notes, paymentDate, proofImages } = validation.data!;

    // Get project
    const project = await Project.findById(projectId);
    if (!project) {
      return notFoundResponse("Project not found");
    }

    const currentReceived = safeParseDecimal(project.receivedAmount);
    const totalAmount = safeParseDecimal(project.totalAmount);
    const remainingAmount = Math.max(0, totalAmount - currentReceived);

    if (amount > Number((remainingAmount + 0.01).toFixed(2))) { // Small buffer for precision
       return badRequestResponse(`Payment exceeds project value. Maximum allowed: ₹${remainingAmount.toLocaleString()}`);
    }

    // Create payment
    const payment = await Payment.create({
      project: new Types.ObjectId(projectId),
      lead: project.lead,
      amount: Types.Decimal128.fromString(amount.toFixed(2)),
      paymentMethod,
      notes,
      paymentDate: paymentDate || new Date(), // EXPLICIT: Use provided date or Today. DO NOT use project start/creation dates.
      receivedBy: new Types.ObjectId(userId!),
      proofImages: proofImages || [],
      attachmentPhoto: proofImages && proofImages.length > 0 ? proofImages[0] : undefined, // Legacy support
    });

    // Update project amounts
    const newReceived = currentReceived + amount;
    const newLeft = totalAmount - newReceived;

    const updateData: any = {
      receivedAmount: Types.Decimal128.fromString(newReceived.toFixed(2)),
      leftAmount: Types.Decimal128.fromString(Math.max(0, newLeft).toFixed(2)),
    };

    // Auto-complete project if fully paid
    if (newReceived >= totalAmount && project.status !== "completed" && project.status !== "cancelled") {
      updateData.status = "completed";
    }

    await Project.findByIdAndUpdate(projectId, {
      $set: updateData,
    });

    // HIT LEDGER
    await createLedgerEntry({
      type: "income",
      source: "project",
      sourceId: projectId,
      category: "client_payment",
      amount: amount,
      mode: (paymentMethod?.toLowerCase() === "cash" || paymentMethod?.toLowerCase() === "upi") ? paymentMethod.toLowerCase() as any : "bank",
      referenceId: payment._id as any,
      remark: notes || `Payment for ${project.projectName}`,
      proofUrls: proofImages,
      date: paymentDate || new Date(),
    });

    await payment.populate("receivedBy", "name");

    const formattedPayment = {
      ...(payment as any).toObject(),
      amount: (payment as any).amount ? parseFloat((payment as any).amount.toString()) : 0
    };

    return createdResponse(formattedPayment, "Payment recorded successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * GET /api/admin/projects/[id]/payments
 * Get payment history for a project
 */
export const GET = withAdminAuth(async (
  req: AuthenticatedRequest,
  context?: { params: Promise<Record<string, string>> }
) => {
  try {
    await connectToDatabase();

    const params = await context?.params;
    const projectId = params?.id;

    // Validate project ID
    const idValidation = objectIdSchema.safeParse(projectId);
    if (!idValidation.success) {
      return badRequestResponse("Invalid project ID");
    }

    const payments = await Payment.find({ project: projectId })
      .populate("receivedBy", "name")
      .sort({ paymentDate: -1 })
      .lean();

    // Calculate totals and format for JSON
    let totalReceived = 0;
    const formattedPayments = payments.map((p: any) => {
      const amt = p.amount ? parseFloat(p.amount.toString()) : 0;
      totalReceived += amt;
      return {
        ...p,
        amount: amt
      };
    });

    return successResponse({
      payments: formattedPayments,
      totalReceived,
      count: formattedPayments.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
});
