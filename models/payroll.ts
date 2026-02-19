import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IPayroll extends Document {
  employee: Types.ObjectId;
  month: string; // Format: "YYYY-MM"
  totalDays: number;
  presentDays: number;
  leaveDays: number;
  absentDays: number;
  calculatedSalary: Types.Decimal128;
  paidAmount: Types.Decimal128;
  pendingAmount: Types.Decimal128;
  advanceDeduction: Types.Decimal128;
  status: "pending" | "partially_paid" | "paid";
  note?: string;
  generatedAt: Date;
  
  paymentHistory: Array<{
    amount: Types.Decimal128;
    date: Date;
    mode: "cash" | "bank" | "upi";
    transactionId?: string;
    remark?: string;
    proofUrls?: string[];
  }>;
  
  createdAt: Date;
  updatedAt: Date;
}

const PayrollSchema: Schema<IPayroll> = new Schema(
  {
    employee: { type: Schema.Types.ObjectId, ref: "Employee", required: true },
    month: { type: String, required: true, index: true }, // "YYYY-MM"
    
    totalDays: { type: Number, required: true },
    presentDays: { type: Number, required: true },
    leaveDays: { type: Number, default: 0 },
    absentDays: { type: Number, default: 0 },

    calculatedSalary: { type: Schema.Types.Decimal128, required: true },
    paidAmount: { type: Schema.Types.Decimal128, default: 0 },
    pendingAmount: { type: Schema.Types.Decimal128, required: true },
    advanceDeduction: { type: Schema.Types.Decimal128, default: 0 },

    status: {
      type: String,
      enum: ["pending", "partially_paid", "paid"],
      default: "pending",
    },
    
    note: { type: String },

    paymentHistory: [
      {
        amount: { type: Schema.Types.Decimal128, required: true },
        date: { type: Date, default: Date.now },
        mode: { type: String, enum: ["cash", "bank", "upi"], required: true },
        transactionId: { type: String },
        remark: { type: String },
        proofUrls: [{ type: String }],
      }
    ],
    
    generatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Prevent duplicate payroll generation for same employee and month
PayrollSchema.index({ employee: 1, month: 1 }, { unique: true });

const Payroll: Model<IPayroll> =
  mongoose.models.Payroll || mongoose.model<IPayroll>("Payroll", PayrollSchema);

export default Payroll;
