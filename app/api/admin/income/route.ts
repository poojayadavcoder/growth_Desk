import connectToDatabase from "@/lib/mongodb";
import Income from "@/models/income";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody, createIncomeSchema } from "@/lib/validation";
import {
  successResponse,
  createdResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";
import { createLedgerEntry } from "@/lib/ledger-helper";
import { Types } from "mongoose";
import { safeParseDecimal } from "@/lib/utils";

export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();
    const body = await req.json();

    const validation = validateBody(createIncomeSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const { amount, source, sourceId, mode, remark, proofUrls, receivedDate } = validation.data!;

    const income = await Income.create({
      source,
      sourceId,
      amount: Types.Decimal128.fromString(amount.toFixed(2)),
      receivedDate,
      mode,
      remark,
      proofUrls,
    });

    // HIT LEDGER
    const ledger = await createLedgerEntry({
      type: "income",
      source: source as any,
      sourceId: sourceId,
      category: source === "project" ? "client_payment" : source,
      amount: amount,
      mode: mode as any,
      referenceId: income._id as any,
      remark: remark || `Income from ${source}`,
      proofUrls: proofUrls,
      date: receivedDate,
    });

    // LINK LEDGER TO INCOME
    income.linkedLedgerId = ledger._id as Types.ObjectId;
    await income.save();

    return createdResponse(income, "Income logged and ledger updated");
  } catch (error) {
    return handleApiError(error);
  }
});

export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const source = searchParams.get("source");
    
    const query: any = {};
    if (source) query.source = source;

    const income = await Income.find(query).sort({ receivedDate: -1 }).lean();
    
    const formatted = income.map((i: any) => ({
      ...i,
      amount: safeParseDecimal(i.amount),
    }));

    return successResponse(formatted);
  } catch (error) {
    return handleApiError(error);
  }
});
