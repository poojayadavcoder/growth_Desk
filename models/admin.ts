import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface ICustomField extends Document {
  module: "lead" | "project" | "payment";
  label: string;
  fieldType: "text" | "number" | "date" | "dropdown";
  options?: string[];
  required?: boolean;
  meta?: any;
  createdAt?: Date;
  updatedAt?: Date;
}

const CustomFieldSchema: Schema<ICustomField> = new Schema(
  {
    module: {
      type: String,
      enum: ["lead", "project", "payment"],
      required: true,
    },
    label: { type: String, required: true },
    fieldType: {
      type: String,
      enum: ["text", "number", "date", "dropdown"],
      required: true,
    },
    options: { type: [String], default: [] },
    required: { type: Boolean, default: false },
    meta: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

const CustomField: Model<ICustomField> =
  mongoose.models.CustomField ||
  mongoose.model<ICustomField>("CustomField", CustomFieldSchema);

export interface INotificationSetting extends Document {
  user: Types.ObjectId;
  notifyFollowups?: boolean;
  notifyDeals?: boolean;
  notifyPayments?: boolean;
  pushConfig?: any;
  createdAt?: Date;
  updatedAt?: Date;
}

const NotificationSettingSchema: Schema<INotificationSetting> = new Schema(
  {
    user: { type: Types.ObjectId, ref: "User", unique: true },

    notifyFollowups: { type: Boolean, default: true },

    notifyDeals: { type: Boolean, default: true },

    notifyPayments: { type: Boolean, default: true },

    pushConfig: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

const NotificationSetting: Model<INotificationSetting> =
  mongoose.models.NotificationSetting ||
  mongoose.model<INotificationSetting>(
    "NotificationSetting",
    NotificationSettingSchema
  );

export { CustomField, NotificationSetting };
export default CustomField;

