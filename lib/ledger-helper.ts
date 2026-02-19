import Ledger from "@/models/ledger";
import { Types } from "mongoose";

interface LedgerEntry {
  type: "income" | "expense";
  source: "project" | "salary" | "office" | "vendor" | "refund" | "investment" | "misc";
  sourceId?: string | Types.ObjectId;
  category: string;
  amount: number | Types.Decimal128;
  mode: "cash" | "bank" | "upi" | "online";
  referenceId?: string | Types.ObjectId;
  remark?: string;
  proofUrls?: string[];
  date?: Date;
}

export async function createLedgerEntry(data: LedgerEntry) {
  const amount = typeof data.amount === "number" 
    ? Types.Decimal128.fromString(data.amount.toFixed(2)) 
    : data.amount;

  return await Ledger.create({
    ...data,
    amount,
    sourceId: data.sourceId ? new Types.ObjectId(data.sourceId) : undefined,
    referenceId: data.referenceId ? new Types.ObjectId(data.referenceId) : undefined,
  });
}
