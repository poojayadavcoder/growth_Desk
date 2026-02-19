import mongoose, { Document, Model, Schema } from "mongoose";

export interface IMessageTemplate extends Document {
  type: "sms" | "whatsapp" | "email";
  name: string;
  content: string;
  variables?: string[];
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const MessageTemplateSchema: Schema<IMessageTemplate> = new Schema(
  {
    type: {
      type: String,
      enum: ["sms", "whatsapp", "email"],
      required: true,
    },

    name: { type: String, required: true },

    content: { type: String, required: true },

    // Extracted variables like {{name}}, {{phone}}
    variables: { type: [String], default: [] },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Index for fast queries
MessageTemplateSchema.index({ type: 1, isActive: 1 });

const MessageTemplate: Model<IMessageTemplate> =
  mongoose.models.MessageTemplate ||
  mongoose.model<IMessageTemplate>("MessageTemplate", MessageTemplateSchema);

export default MessageTemplate;

// Helper function to extract variables from content (call from API layer)
export function extractVariables(content: string): string[] {
  const matches = content.match(/\{\{(\w+)\}\}/g);
  if (matches) {
    return matches.map((m) => m.replace(/\{\{|\}\}/g, ""));
  }
  return [];
}

