/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
import Expense from "@/models/expense";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import {
  validateBody,
  validateQuery,
  createExpenseSchema,
  paginationSchema,
} from "@/lib/validation";
import {
  successResponse,
  createdResponse,
  paginatedResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";
import { safeParseDecimal } from "@/lib/utils";
import { createLedgerEntry } from "@/lib/ledger-helper";
import ExpenseCategory from "@/models/expenseCategory";
import SalesPerson from "@/models/sales";
import Project from "@/models/project";
import Lead from "@/models/lead";

/**
 * POST /api/admin/expenses
 * Create a new expense log
 */
export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();
    const body = await req.json();

    const validation = validateBody(createExpenseSchema, body);
    if (!validation.success) {
      console.log("Expense Validation Failed:", validation.errors);
      return badRequestResponse("Validation failed", validation.errors);
    }

    const { amount, category, mode, paymentDate, remark, proofUrls, incurredBy, project, title, vendor } = validation.data!;
    
    // Check if category exists
    const categoryDoc = await ExpenseCategory.findById(category);
    if (!categoryDoc) return badRequestResponse("Invalid Category");

    const expense = await Expense.create({
        title,
        category: new Types.ObjectId(category),
        amount: Types.Decimal128.fromString(amount.toFixed(2)),
        vendor,
        paymentDate,
        mode,
        remark,
        proofUrls,
        incurredBy: incurredBy ? new Types.ObjectId(incurredBy) : undefined,
        project: project ? new Types.ObjectId(project) : undefined,
        status: "approved",
    });

    // HIT LEDGER
    const ledger = await createLedgerEntry({
      type: "expense",
      source: project ? "project" : "office",
      sourceId: project || undefined,
      category: categoryDoc.name,
      amount: amount,
      mode: mode as any,
      referenceId: expense._id as any,
      remark: remark || title,
      proofUrls: proofUrls,
      date: paymentDate,
    });

    expense.linkedLedgerId = ledger._id as Types.ObjectId;
    await expense.save();

    return createdResponse(expense, "Expense logged and ledger updated");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * GET /api/admin/expenses
 * List expenses
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);

    const validation = validateQuery(paginationSchema, searchParams);
    if (!validation.success) {
      return badRequestResponse("Invalid query parameters", validation.errors);
    }

    const { page, limit, search, sortBy, sortOrder } = validation.data!;
    const category = searchParams.get("category");

    const query: any = {};
    if (search) query.title = { $regex: search, $options: "i" };
    if (category && Types.ObjectId.isValid(category)) {
      query.category = new Types.ObjectId(category);
    }

    const [expenses, total] = await Promise.all([
      Expense.find(query)
        .populate("category", "name")
        .populate("incurredBy", "name")
        .populate("project", "projectName")
        .sort({ [sortBy || "paymentDate"]: sortOrder === "asc" ? 1 : -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Expense.countDocuments(query),
    ]);

    const formattedExpenses = expenses.map((e: any) => ({
      ...e,
      amount: safeParseDecimal(e.amount),
      paymentDate: e.paymentDate || e.date, // Backward compatibility
    }));

    return paginatedResponse(formattedExpenses, { total, page, limit });
  } catch (error) {
    console.error("EXPENSE_GET_ERROR:", error);
    return handleApiError(error);
  }
});
