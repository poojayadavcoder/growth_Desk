import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IProject extends Document {
  lead?: Types.ObjectId;
  leads?: Types.ObjectId[];
  projectName: string;
  totalAmount?: mongoose.Types.Decimal128;
  receivedAmount?: mongoose.Types.Decimal128;
  leftAmount?: mongoose.Types.Decimal128;
  startDate?: Date;
  endDate?: Date;
  actualEndDate?: Date;
  status?: "in-progress" | "completed" | "on-hold" | "cancelled";
  meta?: any;
  assignedTo?: Types.ObjectId;
  subTotal?: mongoose.Types.Decimal128;
  gstRate?: number;
  gstAmount?: mongoose.Types.Decimal128;
  createdAt?: Date;
  updatedAt?: Date;
}

const ProjectSchema: Schema<IProject> = new Schema(
  {
    lead: { type: Types.ObjectId, ref: "Lead" }, // Deprecated, use leads
    leads: [{ type: Types.ObjectId, ref: "Lead" }],

    projectName: { type: String, required: true },

    totalAmount: { type: Schema.Types.Decimal128, default: 0 },

    subTotal: { type: Schema.Types.Decimal128, default: 0 },
    gstRate: { type: Number, default: 0 },
    gstAmount: { type: Schema.Types.Decimal128, default: 0 },

    receivedAmount: { type: Schema.Types.Decimal128, default: 0 },

    leftAmount: { type: Schema.Types.Decimal128, default: 0 },

    startDate: { type: Date },

    endDate: { type: Date },
    actualEndDate: { type: Date },

    status: {
      type: String,
      enum: ["in-progress", "completed", "on-hold", "cancelled"],
      default: "in-progress",
    },

    meta: { type: Schema.Types.Mixed },

    assignedTo: { type: Types.ObjectId, ref: "SalesPerson" },
  },
  { timestamps: true }
);

const Project: Model<IProject> =
  mongoose.models.Project ||
  mongoose.model<IProject>("Project", ProjectSchema);

export default Project;





export interface IProjectMilestone extends Document {
  project?: Types.ObjectId;
  name: string;
  dueDate?: Date;
  amount?: mongoose.Types.Decimal128;
  paid?: boolean;
  paidAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const ProjectMilestoneSchema: Schema<IProjectMilestone> = new Schema(
  {
    project: { type: Types.ObjectId, ref: "Project" },

    name: { type: String, required: true },

    dueDate: { type: Date },

    amount: { type: Schema.Types.Decimal128 },

    paid: { type: Boolean, default: false },

    paidAt: { type: Date },
  },
  { timestamps: true }
);

const ProjectMilestone: Model<IProjectMilestone> =
  mongoose.models.ProjectMilestone ||
  mongoose.model<IProjectMilestone>("ProjectMilestone", ProjectMilestoneSchema);

export { ProjectMilestone };

