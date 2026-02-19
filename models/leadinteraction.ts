/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface ILeadInteraction extends Document {
  lead: Types.ObjectId;
  type: "call" | "whatsapp" | "meeting" | "note" | "voice-note" | "status-change";
  message?: string;
  durationSeconds?: number;
  attachmentUrl?: string;
  createdBy?: Types.ObjectId;
  meta?: any;
  createdAt?: Date;
  updatedAt?: Date;
}

const LeadInteractionSchema: Schema<ILeadInteraction> = new Schema(
  {
    lead: { type: Types.ObjectId, ref: "Lead", required: true },

    type: {
      type: String,
      enum: ["call", "whatsapp", "meeting", "note", "voice-note", "status-change"],
      required: true,
    },

    message: { type: String },

    durationSeconds: { type: Number },

    attachmentUrl: { type: String },

    createdBy: { type: Types.ObjectId, ref: "User" },

    meta: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

const LeadInteraction: Model<ILeadInteraction> =
  mongoose.models.LeadInteraction ||
  mongoose.model<ILeadInteraction>("LeadInteraction", LeadInteractionSchema);

export default LeadInteraction;
