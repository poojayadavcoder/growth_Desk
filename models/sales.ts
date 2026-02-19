import mongoose, { Document, Model, Schema } from "mongoose";

export interface ISalesPerson extends Document {
  name: string;
  phone: string;
  email?: string;
  password: string;
  role: "admin" | "sales";
  deviceId?: string;
  isActive: boolean;
  lastLoginAt?: Date;
  refreshToken?: string;
  fcmToken?: string;
  totalLeads?: number;
  activeLeads?: number;
  salary?: number;
  department?: string;
  joinedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const SalesPersonSchema: Schema<ISalesPerson> = new Schema(
  {
    name: { type: String, required: true },

    phone: { type: String, required: true, unique: true },

    email: { type: String, sparse: true },

    role: { type: String, enum: ["admin", "sales"], default: "sales" },

    password: { type: String, required: true },

    deviceId: { type: String, sparse: true, index: true },

    isActive: { type: Boolean, default: true },

    lastLoginAt: { type: Date },

    refreshToken: { type: String },
    fcmToken: { type: String },

    totalLeads: { type: Number, default: 0 },

    activeLeads: { type: Number, default: 0 },

    salary: { type: Number, default: 0 },
    department: { type: String },
    joinedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Indexes for fast queries
SalesPersonSchema.index({ phone: 1, isActive: 1 });
SalesPersonSchema.index({ role: 1, isActive: 1 });

const SalesPerson: Model<ISalesPerson> =
  mongoose.models.SalesPerson ||
  mongoose.model<ISalesPerson>("SalesPerson", SalesPersonSchema);

export default SalesPerson;

