/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IAuditLog extends Document {
  user: Types.ObjectId;
  action: string;
  entity: string;
  entityId: Types.ObjectId;
  changes?: {
    before?: any;
    after?: any;
  };
  ipAddress?: string;
  userAgent?: string;
  createdAt?: Date;
}

const AuditLogSchema: Schema<IAuditLog> = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "SalesPerson", required: true },

    action: { type: String, required: true }, // "created", "updated", "deleted"

    entity: { type: String, required: true }, // "Lead", "Project", "Payment"

    entityId: { type: Schema.Types.ObjectId, required: true },

    changes: {
      type: {
        before: Schema.Types.Mixed,
        after: Schema.Types.Mixed,
      },
    },

    ipAddress: { type: String },

    userAgent: { type: String },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Indexes for querying audit logs
AuditLogSchema.index({ entity: 1, entityId: 1 });
AuditLogSchema.index({ user: 1, createdAt: -1 });
AuditLogSchema.index({ createdAt: -1 });

const AuditLog: Model<IAuditLog> =
  mongoose.models.AuditLog ||
  mongoose.model<IAuditLog>("AuditLog", AuditLogSchema);

export default AuditLog;

/* ================= HELPER FUNCTION TO CREATE AUDIT LOG ================= */

export async function createAuditLog(params: {
  userId: Types.ObjectId | string;
  action: string;
  entity: string;
  entityId: Types.ObjectId | string;
  changes?: { before?: any; after?: any };
  ipAddress?: string;
  userAgent?: string;
}): Promise<void> {
  try {
    await AuditLog.create({
      user: new Types.ObjectId(params.userId),
      action: params.action,
      entity: params.entity,
      entityId: new Types.ObjectId(params.entityId),
      changes: params.changes,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });
  } catch (error) {
    console.error("Failed to create audit log:", error);
  }
}
