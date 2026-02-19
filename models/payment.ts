import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IPayment extends Document {
  project?: Types.ObjectId;
  lead?: Types.ObjectId;
  amount: mongoose.Types.Decimal128;
  method?: "cash" | "bank" | "upi" | "online";
  paymentMethod?: string;
  paymentDate?: Date;
  remark?: string;
  notes?: string;
  attachmentPhoto?: string;
  proofImages?: string[];
  createdBy?: Types.ObjectId;
  receivedBy?: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const PaymentSchema: Schema<IPayment> = new Schema(
  {
    project: { type: Types.ObjectId, ref: "Project" },
    lead: { type: Types.ObjectId, ref: "Lead" },

    amount: { type: Schema.Types.Decimal128, required: true },

    method: {
      type: String,
      enum: ["cash", "bank", "upi", "online"],
      default: "online",
    },

    paymentMethod: { type: String },
    paymentDate: { type: Date, default: Date.now },
    
    remark: { type: String },
    notes: { type: String },

    attachmentPhoto: { type: String },
    proofImages: { type: [String], default: [] },

    createdBy: { type: Types.ObjectId, ref: "SalesPerson" },
    receivedBy: { type: Types.ObjectId, ref: "SalesPerson" },
  },
  { timestamps: true }
);

const Payment: Model<IPayment> =
  mongoose.models.Payment ||
  mongoose.model<IPayment>("Payment", PaymentSchema);

export default Payment;

