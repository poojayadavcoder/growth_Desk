/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
import Expense from "@/models/expense";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody, updateExpenseSchema } from "@/lib/validation";
import {
  successResponse,
  badRequestResponse,
  notFoundResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";
import { safeParseDecimal } from "@/lib/utils";
import Ledger from "@/models/ledger";

export const PUT = withAdminAuth(async (req: AuthenticatedRequest, context: any) => {
  try {
    await connectToDatabase();
    const { id } = await context.params;
    const body = await req.json();

    const validation = validateBody(updateExpenseSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const updateData: any = { ...validation.data };
    
    // Convert numbers to Decimal128 for Mongoose
    if (updateData.amount !== undefined) {
      const amountNum = parseFloat(updateData.amount.toString());
      updateData.amount = Types.Decimal128.fromString(amountNum.toFixed(2));
    }

    const expense = await Expense.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true }
    );

    if (!expense) {
      return notFoundResponse("Expense not found");
    }

    // IF LINKED LEDGER EXISTS, SYNC IT
    if (expense.linkedLedgerId) {
        await Ledger.findByIdAndUpdate(expense.linkedLedgerId, {
            $set: {
                amount: expense.amount,
                remark: expense.remark || expense.title,
                date: expense.paymentDate,
                mode: expense.mode,
                proofUrls: expense.proofUrls
            }
        });
    }

    // Format for JSON response
    const formattedExpense = {
      ...(expense as any).toObject(),
      amount: safeParseDecimal(expense.amount),
    };

    return successResponse(formattedExpense, "Expense updated and ledger synced");
  } catch (error) {
    return handleApiError(error);
  }
});

export const DELETE = withAdminAuth(async (req: AuthenticatedRequest, context: any) => {
  try {
    await connectToDatabase();
    const { id } = await context.params;

    const expense = await Expense.findById(id);
    if (!expense) {
      return notFoundResponse("Expense not found");
    }

    // DELETE LINKED LEDGER
    if (expense.linkedLedgerId) {
        await Ledger.findByIdAndDelete(expense.linkedLedgerId);
    }

    await Expense.findByIdAndDelete(id);

    return successResponse(null, "Expense and linked ledger entry deleted successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

export const GET = withAdminAuth(async (req: AuthenticatedRequest, context: any) => {
    try {
      await connectToDatabase();
      const { id } = await context.params;
  
      const expense = await Expense.findById(id)
        .populate("category", "name")
        .populate("incurredBy", "name")
        .populate("project", "projectName");
  
      if (!expense) {
        return notFoundResponse("Expense not found");
      }
  
      const obj = (expense as any).toObject();
      const formattedExpense = {
        ...obj,
        amount: safeParseDecimal(expense.amount),
        paymentDate: obj.paymentDate || obj.date,
      };
  
      return successResponse(formattedExpense);
    } catch (error) {
      return handleApiError(error);
    }
  });
