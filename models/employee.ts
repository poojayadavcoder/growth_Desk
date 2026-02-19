import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IEmployee extends Document {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  designation: string;
  department: string;
  joinDate: Date;
  status: "active" | "inactive" | "terminated";
  salaryStructure: {
    baseSalary: number;
    hra: number;
    allowances: number;
    pfDeduction: number; // Provident Fund
    otherDeductions: number;
  };
  bankDetails?: {
    accountNumber: string;
    bankName: string;
    ifscCode: string;
  };
  salaryHistory: Array<{
    salaryStructure: {
      baseSalary: number;
      hra: number;
      allowances: number;
      pfDeduction: number;
      otherDeductions: number;
    };
    revisedAt: Date;
    remark?: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
  advanceBalance: number;
  advanceRepaymentAmount: number;
  advanceHistory: Array<{
    date: Date;
    amount: number;
    type: 'given' | 'recovered';
    mode?: 'cash' | 'bank' | 'upi' | 'online' | 'payroll';
    remark?: string;
  }>;
}

const EmployeeSchema: Schema<IEmployee> = new Schema(
  {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, required: true },
    designation: { type: String, required: true },
    department: { type: String, required: true },
    joinDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ["active", "inactive", "terminated"],
      default: "active",
    },
    salaryStructure: {
      baseSalary: { type: Number, default: 0 },
      hra: { type: Number, default: 0 },
      allowances: { type: Number, default: 0 },
      pfDeduction: { type: Number, default: 0 },
      otherDeductions: { type: Number, default: 0 },
    },
    bankDetails: {
      accountNumber: { type: String },
      bankName: { type: String },
      ifscCode: { type: String },
    },
    salaryHistory: [
      {
        salaryStructure: {
          baseSalary: { type: Number },
          hra: { type: Number },
          allowances: { type: Number },
          pfDeduction: { type: Number },
          otherDeductions: { type: Number },
        },
        revisedAt: { type: Date, default: Date.now },
        remark: { type: String },
      },
    ],
    advanceBalance: { type: Number, default: 0 },
    advanceRepaymentAmount: { type: Number, default: 0 },
    advanceHistory: [
      {
        date: { type: Date, default: Date.now },
        amount: { type: Number, required: true },
        type: { type: String, enum: ['given', 'recovered'], required: true },
        mode: { type: String, enum: ['cash', 'bank', 'upi', 'online', 'payroll'] },
        remark: { type: String }
      }
    ],
  },
  { timestamps: true }
);

const Employee: Model<IEmployee> =
  mongoose.models.Employee || mongoose.model<IEmployee>("Employee", EmployeeSchema);

export default Employee;
