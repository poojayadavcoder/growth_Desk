import mongoose, { Document, Model, Schema } from "mongoose";

export interface IAnalyticsDaily extends Document {
  date: Date;
  totalLeads?: number;
  leadsHot?: number;
  leadsWarm?: number;
  leadsCold?: number;
  meetings?: number;
  proposalsSent?: number;
  dealsWon?: number;
  revenueToday?: mongoose.Schema.Types.Decimal128;
  createdAt?: Date;
  updatedAt?: Date;
}

const AnalyticsDailySchema: Schema<IAnalyticsDaily> = new Schema(
  {
    date: { type: Date, required: true, unique: true },

    totalLeads: { type: Number, default: 0 },

    leadsHot: { type: Number, default: 0 },

    leadsWarm: { type: Number, default: 0 },

    leadsCold: { type: Number, default: 0 },

    meetings: { type: Number, default: 0 },

    proposalsSent: { type: Number, default: 0 },

    dealsWon: { type: Number, default: 0 },

    revenueToday: { type: mongoose.Schema.Types.Decimal128, default: 0 },
  },
  { timestamps: true }
);

const AnalyticsDaily: Model<IAnalyticsDaily> =
  mongoose.models.AnalyticsDaily ||
  mongoose.model<IAnalyticsDaily>("AnalyticsDaily", AnalyticsDailySchema);

export default AnalyticsDaily;
