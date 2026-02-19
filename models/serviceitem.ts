/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose, { Document, Model, Schema } from "mongoose";

export interface IServiceItem extends Document {
  name: string;
  description?: string;
  basePrice?: mongoose.Types.Decimal128;
  taxRate?: mongoose.Types.Decimal128;
  sku?: string;
  meta?: any;
  createdAt?: Date;
  updatedAt?: Date;
}

const ServiceItemSchema: Schema<IServiceItem> = new Schema(
  {
    name: { type: String, required: true },

    description: { type: String },

    basePrice: { type: Schema.Types.Decimal128 },

    taxRate: { type: Schema.Types.Decimal128 }, // percent

    sku: { type: String, index: true, sparse: true },

    meta: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

const ServiceItem: Model<IServiceItem> =
  mongoose.models.ServiceItem ||
  mongoose.model<IServiceItem>("ServiceItem", ServiceItemSchema);

export default ServiceItem;
