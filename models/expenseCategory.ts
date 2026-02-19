import mongoose, { Document, Model, Schema } from "mongoose";

export interface IExpenseCategory extends Document {
  name: string;
  monthlyBudget: number;
  description?: string;
  isActive: boolean;
}

const ExpenseCategorySchema: Schema<IExpenseCategory> = new Schema(
  {
    name: { type: String, required: true, unique: true },
    monthlyBudget: { type: Number, default: 0 },
    description: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const ExpenseCategory: Model<IExpenseCategory> =
  mongoose.models.ExpenseCategory || mongoose.model<IExpenseCategory>("ExpenseCategory", ExpenseCategorySchema);

export default ExpenseCategory;
