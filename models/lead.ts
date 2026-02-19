/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface ILead extends Document {
  name: string;
  phone?: string[];
  email?: string;
  source?: Types.ObjectId;
  temperature: "hot" | "warm" | "cold" | "won";
  statusTag?: Types.ObjectId;
  stage?: Types.ObjectId;
  initialRemark?: string;
  assignedTo?: Types.ObjectId;
  createdBy?: Types.ObjectId;
  nextFollowUpAt?: Date;
  customFields?: any;
  isDuplicate: boolean;
  isDeleted: boolean;
  deletedAt?: Date;
  isWon: boolean;
  wonAt?: Date;
  callCount: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const LeadSchema: Schema<ILead> = new Schema(
  {
    name: { type: String, required: true },

    phone: { type: [String] },

    email: { type: String, sparse: true },

    source: { type: Schema.Types.ObjectId, ref: "LeadSource" },

    temperature: {
      type: String,
      enum: ["hot", "warm", "cold", "won"],
      default: "warm",
    },

    statusTag: { type: Schema.Types.ObjectId, ref: "StatusTag" },

    stage: { type: Schema.Types.ObjectId, ref: "LeadStage" },

    initialRemark: { type: String },

    assignedTo: { type: Schema.Types.ObjectId, ref: "SalesPerson" },

    createdBy: { type: Schema.Types.ObjectId, ref: "SalesPerson" },

    nextFollowUpAt: { type: Date },

    customFields: { type: Schema.Types.Mixed },

    isDuplicate: { type: Boolean, default: false },

    isDeleted: { type: Boolean, default: false },

    deletedAt: { type: Date },

    isWon: { type: Boolean, default: false },

    wonAt: { type: Date },

    callCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Indexes for common queries
LeadSchema.index({ phone: 1 }, { sparse: true });
LeadSchema.index({ assignedTo: 1, isDeleted: 1 });
LeadSchema.index({ temperature: 1, isDeleted: 1 });
LeadSchema.index({ statusTag: 1, isDeleted: 1 });
LeadSchema.index({ stage: 1, isDeleted: 1 });
LeadSchema.index({ source: 1, isDeleted: 1 });
LeadSchema.index({ createdAt: -1 });
LeadSchema.index({ nextFollowUpAt: 1, isDeleted: 1 });
LeadSchema.index({ isWon: 1, assignedTo: 1, wonAt: -1 });

const Lead: Model<ILead> =
  mongoose.models.Lead || mongoose.model<ILead>("Lead", LeadSchema);

export default Lead;
