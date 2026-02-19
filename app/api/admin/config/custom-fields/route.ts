/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
import mongoose from "mongoose";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody, objectIdSchema } from "@/lib/validation";
import { z } from "zod";
import {
  successResponse,
  createdResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";

// Custom fields schema definition
interface ICustomField {
  name: string;
  fieldType: "text" | "number" | "date" | "select" | "multiselect" | "boolean";
  entityType: "lead" | "project" | "contact";
  options?: string[];
  isRequired: boolean;
  isActive: boolean;
}

const CustomFieldSchema = new mongoose.Schema<ICustomField>(
  {
    name: { type: String, required: true },
    fieldType: {
      type: String,
      enum: ["text", "number", "date", "select", "multiselect", "boolean"],
      required: true,
    },
    entityType: {
      type: String,
      enum: ["lead", "project", "contact"],
      required: true,
    },
    options: { type: [String], default: [] },
    isRequired: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const CustomField =
  mongoose.models.CustomField ||
  mongoose.model<ICustomField>("CustomField", CustomFieldSchema);

const createCustomFieldSchema = z.object({
  name: z.string().min(1, "Field name is required"),
  fieldType: z.enum(["text", "number", "date", "select", "multiselect", "boolean"]),
  entityType: z.enum(["lead", "project", "contact"]),
  options: z.array(z.string()).optional(),
  isRequired: z.boolean().default(false),
});

/**
 * POST /api/admin/config/custom-fields
 * Create a custom field
 */
export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(createCustomFieldSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const fieldData = validation.data!;

    // Check for duplicate
    const existing = await CustomField.findOne({
      name: fieldData.name,
      entityType: fieldData.entityType,
    });

    if (existing) {
      return badRequestResponse("A field with this name already exists for this entity type");
    }

    const customField = await CustomField.create(fieldData);

    return createdResponse(customField, "Custom field created successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * GET /api/admin/config/custom-fields
 * List custom fields
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const entityType = searchParams.get("entityType");

    const query: any = { isActive: true };
    if (entityType && ["lead", "project", "contact"].includes(entityType)) {
      query.entityType = entityType;
    }

    const customFields = await CustomField.find(query).sort({ entityType: 1, name: 1 });

    // Group by entity type
    const grouped = {
      lead: customFields.filter((f) => f.entityType === "lead"),
      project: customFields.filter((f) => f.entityType === "project"),
      contact: customFields.filter((f) => f.entityType === "contact"),
    };

    return successResponse(entityType ? customFields : grouped);
  } catch (error) {
    return handleApiError(error);
  }
});
