import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface ILedger extends Document {
  type: "income" | "expense";
  source: "project" | "salary" | "office" | "vendor" | "refund" | "investment" | "misc";
  sourceId?: Types.ObjectId; // projectId, employeeId, etc.
  category: string; // rent, travel, salary, software, client_payment, etc.
  amount: Types.Decimal128;
  mode: "cash" | "bank" | "upi" | "online";
  referenceId?: Types.ObjectId; // paymentId, salaryPaymentId, expenseId
  remark?: string;
  proofUrls: string[];
  date: Date;
  createdAt?: Date;
}

const LedgerSchema: Schema<ILedger> = new Schema(
  {
    type: { type: String, enum: ["income", "expense"], required: true },
    source: { 
      type: String, 
      enum: ["project", "salary", "office", "vendor", "refund", "investment", "misc"], 
      required: true 
    },
    sourceId: { type: Schema.Types.ObjectId },
    category: { type: String, required: true },
    amount: { type: Schema.Types.Decimal128, required: true },
    mode: { type: String, enum: ["cash", "bank", "upi", "online"], default: "cash" },
    referenceId: { type: Schema.Types.ObjectId },
    remark: { type: String },
    proofUrls: [{ type: String }],
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Index for faster queries
LedgerSchema.index({ date: -1, type: 1 });
LedgerSchema.index({ source: 1, sourceId: 1 });

const Ledger: Model<ILedger> =
  mongoose.models.Ledger || mongoose.model<ILedger>("Ledger", LedgerSchema);

export default Ledger;
