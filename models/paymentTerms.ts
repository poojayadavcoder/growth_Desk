import mongoose, { Document, Model, Schema } from "mongoose";

export interface IPaymentMilestone {
  percentage: number;
  description: string;
}

export interface IPaymentTerms extends Document {
  name: string;
  description?: string;
  milestones: IPaymentMilestone[];
  isDefault: boolean;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const PaymentTermsSchema: Schema<IPaymentTerms> = new Schema(
  {
    name: { type: String, required: true, unique: true },

    description: { type: String },

    milestones: {
      type: [
        {
          percentage: { type: Number, required: true, min: 0, max: 100 },
          description: { type: String, required: true },
        },
      ],
      default: [],
      validate: {
        validator: function (milestones: IPaymentMilestone[]) {
          const total = milestones.reduce((sum, m) => sum + m.percentage, 0);
          return total <= 100;
        },
        message: "Total milestones percentage cannot exceed 100%",
      },
    },

    isDefault: { type: Boolean, default: false },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Index for fast queries
PaymentTermsSchema.index({ isActive: 1 });

const PaymentTerms: Model<IPaymentTerms> =
  mongoose.models.PaymentTerms ||
  mongoose.model<IPaymentTerms>("PaymentTerms", PaymentTermsSchema);

export default PaymentTerms;

// Helper function to ensure only one default (call from API layer)
export async function setAsDefaultPaymentTerms(paymentTermsId: string): Promise<void> {
  await PaymentTerms.updateMany(
    { _id: { $ne: paymentTermsId } },
    { isDefault: false }
  );
  await PaymentTerms.updateOne(
    { _id: paymentTermsId },
    { isDefault: true }
  );
}
