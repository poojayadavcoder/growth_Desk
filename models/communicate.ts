import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface ICallLog extends Document {
  lead?: Types.ObjectId;
  user?: Types.ObjectId;
  durationSeconds?: number;
  callTime?: Date;
  callDirection?: "inbound" | "outbound";
  recordingUrl?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const CallLogSchema: Schema<ICallLog> = new Schema(
  {
    lead: { type: Types.ObjectId, ref: "Lead" },

    user: { type: Types.ObjectId, ref: "User" },

    durationSeconds: { type: Number },

    callTime: { type: Date, default: Date.now },

    callDirection: {
      type: String,
      enum: ["inbound", "outbound"],
    },

    recordingUrl: { type: String },
  },
  { timestamps: true }
);

const CallLog: Model<ICallLog> =
  mongoose.models.CallLog ||
  mongoose.model<ICallLog>("CallLog", CallLogSchema);

export default CallLog;




export interface IWhatsAppLog extends Document {
  lead?: Types.ObjectId;
  user?: Types.ObjectId;
  templateUsed?: string;
  content?: string;
  sentAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const WhatsAppLogSchema: Schema<IWhatsAppLog> = new Schema(
  {
    lead: { type: Types.ObjectId, ref: "Lead" },

    user: { type: Types.ObjectId, ref: "User" },

    templateUsed: { type: String },

    content: { type: String },

    sentAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const WhatsAppLog: Model<IWhatsAppLog> =
  mongoose.models.WhatsAppLog ||
  mongoose.model<IWhatsAppLog>("WhatsAppLog", WhatsAppLogSchema);

export { WhatsAppLog };