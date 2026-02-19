import { z } from "zod";

/* ================= COMMON SCHEMAS ================= */

export const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");

export const phoneSchema = z.string()
  .min(10, "Phone number must be at least 10 digits")
  .max(15, "Phone number must not exceed 15 digits")
  .regex(/^[0-9+\-\s]+$/, "Invalid phone number format");

export const emailSchema = z.string().email("Invalid email format").optional();

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(1000).default(10),
  search: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

/* ================= AUTH SCHEMAS ================= */

export const salesLoginSchema = z.object({
  phone: phoneSchema.optional(),
  password: z.string().min(6, "Password must be at least 6 characters").optional(),
  deviceId: z.string().min(1, "Device ID is required").optional(),
}).refine(
  (data) => (data.phone && data.password) || data.deviceId,
  { message: "Either phone+password or deviceId is required" }
);

export const salesRegisterSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  phone: phoneSchema,
  email: emailSchema,
  password: z.string().min(6, "Password must be at least 6 characters"),
  deviceId: z.string().min(1, "Device ID is required"),
});

export const adminLoginSchema = z.object({
  email: z.string().email("Invalid email format"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

/* ================= LEAD SCHEMAS ================= */

export const createLeadSchema = z.object({
  name: z.string().min(1, "Name is required"),
  phone: z.union([phoneSchema, z.array(phoneSchema)])
    .transform((val) => (Array.isArray(val) ? val : [val]))
    .optional(),
  email: emailSchema,
  source: objectIdSchema.optional(),
  temperature: z.enum(["hot", "warm", "cold", "won"]).optional().default("warm"),
  statusTag: objectIdSchema.optional(),
  stage: objectIdSchema.optional(),
  initialRemark: z.string().optional(),
  nextFollowUpAt: z.coerce.date().optional(),
  customFields: z.record(z.string(), z.unknown()).optional(),
});

export const updateLeadSchema = createLeadSchema.partial();

export const classifyLeadSchema = z.object({
  temperature: z.enum(["hot", "warm", "cold", "won"]),
});

export const markLeadWonSchema = z.object({});

export const checkDuplicateSchema = z.object({
  phone: phoneSchema,
});

export const leadFilterSchema = paginationSchema.extend({
  source: objectIdSchema.optional(),
  temperature: z.enum(["hot", "warm", "cold", "won"]).optional(),
  statusTag: objectIdSchema.optional(),
  stage: objectIdSchema.optional(),
  assignedTo: objectIdSchema.optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
});

/* ================= FOLLOWUP SCHEMAS ================= */

export const createFollowUpSchema = z.object({
  lead: objectIdSchema,
  scheduledAt: z.coerce.date(),
  notes: z.string().optional(),
  followupType: z.enum(["manual", "auto-recurring"]).default("manual"),
});

export const updateFollowUpSchema = createFollowUpSchema.partial();

export const snoozeFollowUpSchema = z.object({
  snoozeOption: z.enum(["15_min", "1_hour", "2_hours", "tomorrow_same_time"]),
});

export const recurringFollowUpSchema = z.object({
  lead: objectIdSchema,
  scheduledAt: z.coerce.date(),
  notes: z.string().optional(),
  frequency: z.enum(["weekly", "monthly"]),
  count: z.number().min(1).max(52).default(4),
});

/* ================= PROJECT SCHEMAS ================= */

export const createProjectSchema = z.object({
  projectName: z.string().min(1, "Project name is required"),
  leads: z.array(objectIdSchema).min(1, "At least one client is required"),
  subTotal: z.coerce.number().min(0).default(0),
  gstRate: z.coerce.number().min(0).default(0),
  totalAmount: z.coerce.number().min(0).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  actualEndDate: z.coerce.date().optional(),
  status: z.enum(["in-progress", "completed", "on-hold", "cancelled"]).optional().default("in-progress"),
  assignedTo: objectIdSchema.optional(),
  meta: z.record(z.string(), z.unknown()).optional(),
  applyTax: z.boolean().optional().default(true),
  taxConfigId: objectIdSchema.optional(),
});

export const updateProjectSchema = createProjectSchema.partial();

/* ================= PAYMENT SCHEMAS ================= */

export const createPaymentSchema = z.object({
  project: objectIdSchema,
  amount: z.coerce.number().positive("Amount must be positive"),
  method: z.enum(["cash", "bank", "upi", "online"]).default("online"),
  remark: z.string().optional(),
  attachmentPhoto: z.string().url().optional(),
});

/* ================= EXPENSE SCHEMAS ================= */

export const createExpenseSchema = z.object({
  title: z.string().min(1, "Title is required"),
  category: objectIdSchema,
  amount: z.coerce.number().positive("Amount must be positive"),
  vendor: z.string().optional(),
  paymentDate: z.coerce.date().default(() => new Date()),
  mode: z.enum(["cash", "bank", "upi", "online"]).default("cash"),
  remark: z.string().optional(),
  proofUrls: z.array(z.string()).optional().default([]),
  incurredBy: objectIdSchema.optional(),
  project: objectIdSchema.optional(),
});

export const createExpenseCategorySchema = z.object({
  name: z.string().min(1, "Name is required"),
  monthlyBudget: z.coerce.number().min(0).default(0),
  description: z.string().optional(),
  isActive: z.boolean().default(true),
});

export const createIncomeSchema = z.object({
  source: z.enum(["project", "refund", "investment", "misc"]),
  sourceId: objectIdSchema.optional(),
  amount: z.coerce.number().positive("Amount must be positive"),
  receivedDate: z.coerce.date().default(() => new Date()),
  mode: z.enum(["cash", "bank", "upi", "online"]).default("cash"),
  remark: z.string().optional(),
  proofUrls: z.array(z.string()).optional().default([]),
});

export const createLedgerSchema = z.object({
  type: z.enum(["income", "expense"]),
  source: z.enum(["project", "salary", "office", "vendor", "refund", "investment", "misc"]),
  sourceId: objectIdSchema.optional(),
  category: z.string().min(1, "Category is required"),
  amount: z.coerce.number().positive("Amount must be positive"),
  mode: z.enum(["cash", "bank", "upi", "online"]).default("cash"),
  referenceId: objectIdSchema.optional(),
  remark: z.string().optional(),
  proofUrls: z.array(z.string()).optional().default([]),
  date: z.coerce.date().default(() => new Date()),
});

export const updateExpenseSchema = createExpenseSchema.partial().extend({
  status: z.enum(["pending", "approved", "rejected"]).optional(),
});

/* ================= TASK SCHEMAS ================= */

export const createTaskSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  dueDate: z.coerce.date().optional(),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  lead: objectIdSchema.optional(),
});

export const updateTaskSchema = createTaskSchema.partial().extend({
  status: z.enum(["pending", "completed"]).optional(),
});

/* ================= CALL LOG SCHEMAS ================= */

export const createCallLogSchema = z.object({
  lead: objectIdSchema,
  durationSeconds: z.number().min(0).default(0),
  callDirection: z.enum(["inbound", "outbound"]).default("outbound"),
  recordingUrl: z.string().url().optional(),
});

/* ================= WHATSAPP LOG SCHEMAS ================= */

export const createWhatsAppLogSchema = z.object({
  lead: objectIdSchema,
  templateUsed: z.string().optional(),
  content: z.string().min(1, "Content is required"),
});

/* ================= TEMPLATE SCHEMAS ================= */

export const createDocumentTemplateSchema = z.object({
  type: z.enum(["proposal", "quotation", "contract", "attachment"]),
  name: z.string().min(1, "Name is required"),
  contentJson: z.record(z.string(), z.unknown()).optional(),
  brand: z.record(z.string(), z.unknown()).optional(),
});

export const createMessageTemplateSchema = z.object({
  type: z.enum(["sms", "whatsapp", "email"]),
  name: z.string().min(1, "Name is required"),
  content: z.string().min(1, "Content is required"),
});

/* ================= CONFIG SCHEMAS ================= */

export const createLeadSourceSchema = z.object({
  name: z.string().min(1, "Name is required"),
  meta: z.record(z.string(), z.unknown()).optional(),
});

export const createLeadStageSchema = z.object({
  name: z.string().min(1, "Name is required"),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid hex color").optional(),
  order: z.number().min(0).default(0),
  meta: z.record(z.string(), z.unknown()).optional(),
});

export const createStatusTagSchema = z.object({
  name: z.string().min(1, "Name is required"),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid hex color"),
  order: z.number().min(0).default(0),
});

export const createTaxConfigSchema = z.object({
  name: z.string().min(1, "Name is required"),
  rate: z.coerce.number().min(0).max(100),
  isDefault: z.boolean().default(false),
});

export const createPaymentTermsSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  milestones: z.array(z.object({
    percentage: z.number().min(0).max(100),
    description: z.string(),
  })).optional(),
  isDefault: z.boolean().default(false),
});

export const createCustomFieldSchema = z.object({
  module: z.enum(["lead", "project", "payment"]),
  label: z.string().min(1, "Label is required"),
  fieldType: z.enum(["text", "number", "date", "dropdown"]),
  options: z.array(z.string()).optional(),
  required: z.boolean().default(false),
});

/* ================= EMPLOYEE SCHEMAS ================= */

export const createEmployeeSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email format"),
  phone: phoneSchema,
  designation: z.string().min(1, "Designation is required"),
  department: z.string().min(1, "Department is required"),
  joinDate: z.coerce.date(),
  status: z.enum(["active", "on-leave", "terminated"]).default("active"),
  salaryStructure: z.object({
    baseSalary: z.coerce.number().min(0, "Base salary must be at least 0"),
    hra: z.coerce.number().min(0).default(0),
    allowances: z.coerce.number().min(0).default(0),
    pfDeduction: z.coerce.number().min(0).default(0),
    otherDeductions: z.coerce.number().min(0).default(0),
  }),
});

export const updateEmployeeSchema = createEmployeeSchema.partial();

/* ================= USER/SALESPERSON SCHEMAS ================= */

export const createSalesPersonSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  phone: phoneSchema,
  email: emailSchema,
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["admin", "sales"]).default("sales"),
  salary: z.coerce.number().min(0).optional(),
  department: z.string().optional(),
  joinedAt: z.coerce.date().optional(),
});

export const updateSalesPersonSchema = createSalesPersonSchema.partial().omit({ password: true });

/* ================= PAYROLL SCHEMAS ================= */

export const generatePayrollSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, "Format must be YYYY-MM"),
  employeeId: objectIdSchema.optional(), // If omit, generate for all active
});

export const paySalarySchema = z.object({
  amount: z.coerce.number().positive("Amount must be positive"),
  mode: z.enum(["cash", "bank", "upi", "online"]),
  date: z.coerce.date().default(() => new Date()),
  transactionId: z.string().optional(),
  note: z.string().optional(),
  proofUrls: z.array(z.string()).optional(),
});

/* ================= HELPER TO VALIDATE AND PARSE ================= */

export function validateBody<T>(schema: z.ZodSchema<T>, data: unknown): {
  success: boolean;
  data?: T;
  errors?: Record<string, string[]>;
} {
  const result = schema.safeParse(data);

  if (!result.success) {
    const errors: Record<string, string[]> = {};
    result.error.issues.forEach((err: z.ZodIssue) => {
      const path = err.path.join(".");
      if (!errors[path]) {
        errors[path] = [];
      }
      errors[path].push(err.message);
    });

    return { success: false, errors };
  }

  return { success: true, data: result.data };
}

export function validateQuery<T>(schema: z.ZodSchema<T>, params: URLSearchParams): {
  success: boolean;
  data?: T;
  errors?: Record<string, string[]>;
} {
  const obj: Record<string, string> = {};
  params.forEach((value, key) => {
    obj[key] = value;
  });

  return validateBody(schema, obj);
}
