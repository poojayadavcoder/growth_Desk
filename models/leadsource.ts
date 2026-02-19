/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose, { Document, Model, Schema } from "mongoose";

export interface ILeadSource extends Document {
  name: string;
  meta?: any;
  createdAt?: Date;
  updatedAt?: Date;
}

const LeadSourceSchema: Schema<ILeadSource> = new Schema(
  {
    name: { type: String, required: true, unique: true },

    meta: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

const LeadSource: Model<ILeadSource> =
  mongoose.models.LeadSource ||
  mongoose.model<ILeadSource>("LeadSource", LeadSourceSchema);

export default LeadSource;
