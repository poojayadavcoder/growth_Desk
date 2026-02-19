import mongoose, { Document, Model, Schema } from "mongoose";

export interface ITaxConfig extends Document {
  name: string;
  rate: number;
  isDefault: boolean;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const TaxConfigSchema: Schema<ITaxConfig> = new Schema(
  {
    name: { type: String, required: true, unique: true },

    rate: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },

    isDefault: { type: Boolean, default: false },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Index for fast queries
TaxConfigSchema.index({ isActive: 1 });

const TaxConfig: Model<ITaxConfig> =
  mongoose.models.TaxConfig ||
  mongoose.model<ITaxConfig>("TaxConfig", TaxConfigSchema);

export default TaxConfig;

// Helper function to ensure only one default (call from API layer)
export async function setAsDefaultTaxConfig(taxConfigId: string): Promise<void> {
  await TaxConfig.updateMany(
    { _id: { $ne: taxConfigId } },
    { isDefault: false }
  );
  await TaxConfig.updateOne(
    { _id: taxConfigId },
    { isDefault: true }
  );
}
