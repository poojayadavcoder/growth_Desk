/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose, { Document, Model, Schema } from "mongoose";

export interface ILeadStage extends Document {
  name: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const LeadStageSchema: Schema<ILeadStage> = new Schema(
  {
    name: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

const LeadStage: Model<ILeadStage> =
  mongoose.models.LeadStage ||
  mongoose.model<ILeadStage>("LeadStage", LeadStageSchema);

export default LeadStage;
