import mongoose, { Document, Model, Schema } from "mongoose";

export interface IStatusTag extends Document {
  name: string;
  color: string;
  order: number;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const StatusTagSchema: Schema<IStatusTag> = new Schema(
  {
    name: { type: String, required: true, unique: true },

    color: {
      type: String,
      required: true,
      default: "#3B82F6", // Default blue
      validate: {
        validator: (v: string) => /^#[0-9A-Fa-f]{6}$/.test(v),
        message: "Invalid hex color format",
      },
    },

    order: { type: Number, default: 0 },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Index for fast queries
StatusTagSchema.index({ isActive: 1, order: 1 });

const StatusTag: Model<IStatusTag> =
  mongoose.models.StatusTag ||
  mongoose.model<IStatusTag>("StatusTag", StatusTagSchema);

export default StatusTag;
