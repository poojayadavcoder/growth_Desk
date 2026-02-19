import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Employee from "@/models/employee";
import Expense from "@/models/expense";
import ExpenseCategory from "@/models/expenseCategory";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";
import { z } from "zod";
import { validateBody } from "@/lib/validation";
import { createLedgerEntry } from "@/lib/ledger-helper";

const advanceSchema = z.object({
    amount: z.number().min(1, "Amount must be greater than 0"),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format"),
    remark: z.string().optional(),
    repaymentAmount: z.number().min(0).optional(),
    mode: z.enum(["cash", "bank", "upi", "online"]).default("cash")
});

export const POST = withAdminAuth(async (req: AuthenticatedRequest, { params }: any) => {
  try {
    await connectToDatabase();
    const { id } = await params;
    const body = await req.json();

    const validation = validateBody(advanceSchema, body);
    if (!validation.success) {
        return badRequestResponse("Invalid input", validation.errors);
    }
    const { amount, date, remark, repaymentAmount, mode } = validation.data!;

    const employee = await Employee.findById(id);
    if (!employee) return badRequestResponse("Employee not found");

    // Update Employee Balance
    employee.advanceBalance = (employee.advanceBalance || 0) + amount;
    if (repaymentAmount !== undefined) {
        employee.advanceRepaymentAmount = repaymentAmount;
    }

    if (!employee.advanceHistory) employee.advanceHistory = [];
    employee.advanceHistory.push({
        date: new Date(date),
        amount,
        type: 'given',
        mode: mode as any,
        remark: remark || "Advance Given"
    });

    await employee.save();

    // Sync with Global Ledger
    await createLedgerEntry({
        type: "expense",
        source: "salary",
        sourceId: employee._id as any,
        category: "Advance Payment",
        amount,
        mode,
        remark: remark || `Advance payment to ${employee.firstName} ${employee.lastName}`,
        date: new Date(date)
    });

    // Create Expense automatically
    let expenseCategory = await ExpenseCategory.findOne({ name: "Advance Payment" });
    if (!expenseCategory) {
        expenseCategory = await ExpenseCategory.create({
            name: "Advance Payment",
            description: "Advance payments given to employees",
            monthlyBudget: 0
        });
    }

    await Expense.create({
        title: `Advance to ${employee.firstName} ${employee.lastName}`,
        category: expenseCategory._id,
        amount: amount,
        paymentDate: new Date(date),
        mode: mode,
        remark: remark || "Auto-generated from Employee Advance",
        status: "approved",
        proofUrls: []
    });

    return successResponse(employee, "Advance recorded successfully");
  } catch (error) {
    return handleApiError(error);
  }
});
