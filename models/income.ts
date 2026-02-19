import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IIncome extends Document {
  source: "project" | "refund" | "investment" | "misc";
  sourceId?: Types.ObjectId; // projectId, etc.
  amount: Types.Decimal128;
  receivedDate: Date;
  mode: "cash" | "bank" | "upi" | "online";
  remark?: string;
  proofUrls: string[];
  linkedLedgerId?: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const IncomeSchema: Schema<IIncome> = new Schema(
  {
    source: { type: String, enum: ["project", "refund", "investment", "misc"], required: true },
    sourceId: { type: Schema.Types.ObjectId },
    amount: { type: Schema.Types.Decimal128, required: true },
    receivedDate: { type: Date, default: Date.now },
    mode: { type: String, enum: ["cash", "bank", "upi", "online"], default: "cash" },
    remark: { type: String },
    proofUrls: [{ type: String }],
    linkedLedgerId: { type: Schema.Types.ObjectId, ref: "Ledger" },
  },
  { timestamps: true }
);

const Income: Model<IIncome> =
  mongoose.models.Income || mongoose.model<IIncome>("Income", IncomeSchema);

export default Income;
