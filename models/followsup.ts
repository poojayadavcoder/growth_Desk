import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IFollowUp extends Document {
  lead: Types.ObjectId;
  scheduledAt: Date;
  snoozeUntil?: Date;
  notes?: string;
  followupType?: "manual" | "auto-recurring";
  completed?: boolean;
  completedAt?: Date;
  createdBy?: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const FollowUpSchema: Schema<IFollowUp> = new Schema(
  {
    lead: { type: Types.ObjectId, ref: "Lead", required: true },

    scheduledAt: { type: Date, required: true },

    snoozeUntil: { type: Date },

    notes: { type: String },

    followupType: {
      type: String,
      enum: ["manual", "auto-recurring"],
      default: "manual",
    },

    completed: { type: Boolean, default: false },

    completedAt: { type: Date },

    createdBy: { type: Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

const FollowUp: Model<IFollowUp> =
  mongoose.models.FollowUp ||
  mongoose.model<IFollowUp>("FollowUp", FollowUpSchema);

export default FollowUp;
