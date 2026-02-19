/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
import Payroll from "@/models/payroll";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  badRequestResponse,
  notFoundResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";
import { z } from "zod";
import { safeParseDecimal } from "@/lib/utils";

const updatePaymentSchema = z.object({
  payrollId: z.string(),
  transactionId: z.string(), // This is the _id of the subdocument
  amount: z.coerce.number().min(0, "Amount must be positive"),
  date: z.string().or(z.date()),
  mode: z.string(),
  reference: z.string().optional(),
  remark: z.string().optional(),
  proofUrls: z.array(z.string()).optional()
});

/**
 * PATCH /api/admin/payroll/transaction
 * Update a specific payment transaction
 */
export const PATCH = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();
    const body = await req.json();

    const validation = updatePaymentSchema.safeParse(body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.error.flatten().fieldErrors);
    }

    const { payrollId, transactionId, amount, date, mode, reference, remark, proofUrls } = validation.data;

    const payroll = await Payroll.findById(payrollId);
    if (!payroll) {
        return notFoundResponse("Payroll record not found");
    }

    // Find the specific transaction subdocument
    const transaction = payroll.paymentHistory.find((t: any) => t._id.toString() === transactionId);
    if (!transaction) {
        return notFoundResponse("Payment transaction not found");
    }

    // Calculate difference
    const oldAmount = safeParseDecimal(transaction.amount);
    const newAmount = amount;
    const diff = newAmount - oldAmount;

    // Check if new total paid exceeds calculated salary (optional, but good for consistency)
    // Actually, usually we allow overpayment or we clamp it. 
    // Let's check:
    const currentTotalPaid = safeParseDecimal(payroll.paidAmount);
    const currentPending = safeParseDecimal(payroll.pendingAmount);
    const calculated = safeParseDecimal(payroll.calculatedSalary);
    
    // Validate bounds if strictly enforcing (optional)
    // For now, let's allow update and adjust pending accordingly.

    // Update Transaction
    transaction.amount = Types.Decimal128.fromString(newAmount.toFixed(2));
    transaction.date = new Date(date);
    transaction.mode = mode as any;
    transaction.transactionId = reference; 
    transaction.remark = remark;
    if (proofUrls) transaction.proofUrls = proofUrls;

    // Recalculate Payroll Totals
    const newTotalPaid = currentTotalPaid + diff;
    const newPending = Math.max(0, calculated - newTotalPaid); // Ensure not negative for pending

    payroll.paidAmount = Types.Decimal128.fromString(newTotalPaid.toFixed(2));
    payroll.pendingAmount = Types.Decimal128.fromString(newPending.toFixed(2));

    // Update Status
    if (newPending <= 0.01) {
        payroll.status = "paid";
    } else if (newTotalPaid > 0) {
        payroll.status = "partially_paid";
    } else {
        payroll.status = "pending";
    }

    await payroll.save();

    return successResponse({ 
        payrollId, 
        transactionId, 
        updatedPayment: transaction,
        totals: {
            paid: newTotalPaid,
            pending: newPending,
            status: payroll.status
        }
    }, "Payment transaction updated successfully");

  } catch (error) {
    return handleApiError(error);
  }
});
