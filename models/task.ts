import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface ITask extends Document {
  user: Types.ObjectId;
  title: string;
  description?: string;
  dueDate?: Date;
  priority: "low" | "medium" | "high";
  status: "pending" | "completed";
  lead?: Types.ObjectId;
  completedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const TaskSchema: Schema<ITask> = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "SalesPerson", required: true },

    title: { type: String, required: true },

    description: { type: String },

    dueDate: { type: Date },

    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },

    status: {
      type: String,
      enum: ["pending", "completed"],
      default: "pending",
    },

    lead: { type: Schema.Types.ObjectId, ref: "Lead" },

    completedAt: { type: Date },
  },
  { timestamps: true }
);

// Indexes for common queries
TaskSchema.index({ user: 1, status: 1, dueDate: 1 });
TaskSchema.index({ user: 1, priority: 1 });

const Task: Model<ITask> =
  mongoose.models.Task || mongoose.model<ITask>("Task", TaskSchema);

export default Task;
