/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IDocumentTemplate extends Document {
  type: "proposal" | "quotation" | "contract" | "attachment";
  name: string;
  contentJson?: any;
  createdBy?: Types.ObjectId;
  brand?: any;
  createdAt?: Date;
  updatedAt?: Date;
}

const DocumentTemplateSchema: Schema<IDocumentTemplate> = new Schema(
  {
    type: {
      type: String,
      enum: ["proposal", "quotation", "contract", "attachment"],
      required: true,
    },

    name: { type: String, required: true },

    contentJson: { type: Schema.Types.Mixed },

    createdBy: { type: Types.ObjectId, ref: "User" },

    brand: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

const DocumentTemplate: Model<IDocumentTemplate> =
  mongoose.models.DocumentTemplate ||
  mongoose.model<IDocumentTemplate>("DocumentTemplate", DocumentTemplateSchema);

export default DocumentTemplate;





export interface IGeneratedDocument extends Document {
  lead?: Types.ObjectId;
  name?: string;
  template?: Types.ObjectId;
  type?: "proposal" | "quotation" | "contract" | "attachment";
  version?: number;
  pdfUrl?: string;
  status?: "draft" | "sent" | "approved" | "rejected";
  sentAt?: Date;
  approvedAt?: Date;
  createdBy?: Types.ObjectId;
  meta?: any;
  contentJson?: any;
  createdAt?: Date;
  updatedAt?: Date;
}

const GeneratedDocumentSchema: Schema<IGeneratedDocument> = new Schema(
  {
    lead: { type: Types.ObjectId, ref: "Lead" },

    name: { type: String },

    template: { type: Types.ObjectId, ref: "DocumentTemplate" },

    type: {
      type: String,
      enum: ["proposal", "quotation", "contract", "attachment"],
    },

    version: { type: Number, default: 1 },

    pdfUrl: { type: String },

    status: {
      type: String,
      enum: ["draft", "sent", "approved", "rejected"],
      default: "draft",
    },

    sentAt: { type: Date },

    approvedAt: { type: Date },

    createdBy: { type: Types.ObjectId, ref: "SalesPerson" },

    meta: { type: Schema.Types.Mixed },
    
    contentJson: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

const GeneratedDocument: Model<IGeneratedDocument> =
  mongoose.models.GeneratedDocument ||
  mongoose.model<IGeneratedDocument>(
    "GeneratedDocument",
    GeneratedDocumentSchema
  );

export { GeneratedDocument };

