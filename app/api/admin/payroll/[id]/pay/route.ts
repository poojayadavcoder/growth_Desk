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
import { validateBody, paySalarySchema } from "@/lib/validation";
import { createLedgerEntry } from "@/lib/ledger-helper";
import { safeParseDecimal } from "@/lib/utils";
import Expense from "@/models/expense";
import ExpenseCategory from "@/models/expenseCategory";

/**
 * POST /api/admin/payroll/[id]/pay
 * Record a salary payment (salary_payments interaction)
 */
export const POST = withAdminAuth(async (req: AuthenticatedRequest, context: any) => {
  try {
    await connectToDatabase();
    const { id } = await context.params;
    const body = await req.json();

    const validation = validateBody(paySalarySchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const { amount, mode, date, transactionId, note, proofUrls } = validation.data!;

    const payroll = await Payroll.findById(id).populate("employee", "firstName lastName");
    if (!payroll) {
      return notFoundResponse("Salary record (salary_records) not found");
    }

    const currentPending = safeParseDecimal(payroll.pendingAmount);
    if (amount > currentPending + 0.01) {
        return badRequestResponse(`Payment exceeds pending balance. Max allowed: ₹${currentPending}`);
    }

    // 1. Update salary_records (Payroll model)
    const newPaidAmount = safeParseDecimal(payroll.paidAmount) + amount;
    const newPendingAmount = Math.max(0, safeParseDecimal(payroll.calculatedSalary) - newPaidAmount);
    
    let newStatus: "paid" | "partially_paid" | "pending" = "pending";
    if (newPendingAmount <= 0.01) {
        newStatus = "paid";
    } else if (newPaidAmount > 0.01) {
        newStatus = "partially_paid";
    }

    payroll.paidAmount = Types.Decimal128.fromString(newPaidAmount.toFixed(2));
    payroll.pendingAmount = Types.Decimal128.fromString(newPendingAmount.toFixed(2));
    payroll.status = newStatus;
    
    // Add to payment history (salary_payments concept)
    payroll.paymentHistory.push({
        amount: Types.Decimal128.fromString(amount.toFixed(2)),
        date: date || new Date(),
        mode: mode as "cash" | "bank" | "upi",
        transactionId,
        remark: note, // remarked as per user requirement
        proofUrls: proofUrls || []
    } as any);

    await payroll.save();

    // 2. Sync with Global Ledger (Accounting)
    await createLedgerEntry({
        type: "expense",
        source: "salary",
        sourceId: (payroll.employee as any)._id,
        category: "Salary Payment",
        amount: amount,
        mode: mode as any,
        referenceId: payroll._id as any,
        remark: note || `Salary payment for ${payroll.month} to ${(payroll.employee as any).firstName} ${(payroll.employee as any).lastName}`,
        date: date || new Date(),
        proofUrls: proofUrls || []
    });

    // 3. Sync with Expense Management
    let expenseCategory = await ExpenseCategory.findOne({ name: "Salary Payment" });
    if (!expenseCategory) {
        expenseCategory = await ExpenseCategory.create({
            name: "Salary Payment",
            description: "Employee salary payments",
            monthlyBudget: 0
        });
    }

    await Expense.create({
        title: `Salary Payment - ${payroll.month} - ${(payroll.employee as any).firstName} ${(payroll.employee as any).lastName}`,
        category: expenseCategory._id,
        amount: amount,
        paymentDate: date || new Date(),
        mode: mode as any,
        remark: note || `Auto-generated from Payroll Payment (${payroll.month})`,
        status: "approved",
        proofUrls: proofUrls || []
    });

    return successResponse(payroll, "Salary payment recorded successfully");
  } catch (error) {
    return handleApiError(error);
  }
});
