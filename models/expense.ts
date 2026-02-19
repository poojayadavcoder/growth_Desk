import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IExpense extends Document {
  title: string;
  category: Types.ObjectId; // Reference to ExpenseCategory
  amount: Types.Decimal128;
  vendor?: string;
  paymentDate: Date;
  mode: "cash" | "bank" | "upi" | "online";
  remark?: string;
  proofUrls: string[];
  linkedLedgerId?: Types.ObjectId;
  incurredBy?: Types.ObjectId; // Employee reference
  project?: Types.ObjectId;
  status: "pending" | "approved" | "rejected";
  createdAt?: Date;
  updatedAt?: Date;
}

const ExpenseSchema: Schema<IExpense> = new Schema(
  {
    title: { type: String, required: true },
    category: { type: Schema.Types.ObjectId, ref: "ExpenseCategory", required: true },
    amount: { type: Schema.Types.Decimal128, required: true },
    vendor: { type: String },
    paymentDate: { type: Date, default: Date.now },
    mode: { type: String, enum: ["cash", "bank", "upi", "online"], default: "cash" },
    remark: { type: String },
    proofUrls: [{ type: String }],
    linkedLedgerId: { type: Schema.Types.ObjectId, ref: "Ledger" },
    incurredBy: { type: Schema.Types.ObjectId, ref: "SalesPerson" },
    project: { type: Schema.Types.ObjectId, ref: "Project" },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

const Expense: Model<IExpense> =
  mongoose.models.Expense || mongoose.model<IExpense>("Expense", ExpenseSchema);

export default Expense;
