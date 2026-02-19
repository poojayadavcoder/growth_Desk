/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
import Project from "@/models/project";
import Lead from "@/models/lead";
import SalesPerson from "@/models/sales";
import { withAdminAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import { validateBody, validateQuery, objectIdSchema, paginationSchema } from "@/lib/validation";
import { z } from "zod";
import {
  successResponse,
  createdResponse,
  paginatedResponse,
  badRequestResponse,
  handleApiError,
  errorResponse,
} from "@/lib/api-response";
import { Types } from "mongoose";
import TaxConfig from "@/models/taxConfig";

const createProjectSchema = z.object({
  leads: z.array(objectIdSchema).min(1, "At least one client is required"),
  projectName: z.string().min(1, "Project name is required"),
  subTotal: z.coerce.number().min(0).default(0),
  gstRate: z.coerce.number().min(0).default(0),
  totalAmount: z.number().min(0).optional(),
  assignedTo: objectIdSchema.optional(),
  startDate: z.preprocess((arg) => (arg === "" ? undefined : arg), z.coerce.date().optional()),
  endDate: z.preprocess((arg) => (arg === "" ? undefined : arg), z.coerce.date().optional()),
  actualEndDate: z.preprocess((arg) => (arg === "" ? undefined : arg), z.coerce.date().optional()),
  status: z.enum(["in-progress", "completed", "on-hold", "cancelled"]).default("in-progress"),
  applyTax: z.boolean().optional().default(true),
  taxConfigId: objectIdSchema.optional(),
});

/**
 * POST /api/admin/projects
 * Create a new project
 */
export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();
    console.log("Create Project Request Body:", body); // Added console log

    // Validate request body
    const validation = validateBody(createProjectSchema, body);
    if (!validation.success) {
      console.log("Validation failed:", validation.errors); // Added console log
      return badRequestResponse("Validation failed", validation.errors);
    }

    const projectData = validation.data!;
    const { applyTax, taxConfigId } = projectData;
    const subTotal = projectData.subTotal || 0;

    // Verify leads exist
    const leads = await Lead.find({ _id: { $in: projectData.leads } });
    if (leads.length !== projectData.leads.length) {
      console.log("Some leads not found");
      return badRequestResponse("One or more selected leads not found");
    }

    // Default assignedTo from the first lead if not provided
    const defaultAssignedTo = leads[0]?.assignedTo;

    let gstRate = projectData.gstRate || 0;

    if (applyTax) {
      if (taxConfigId) {
        const taxConfig = await TaxConfig.findById(taxConfigId);
        if (taxConfig) {
          gstRate = taxConfig.rate;
        }
      }
    }
    
    const gstAmount = (subTotal * gstRate) / 100;
    const totalAmount = subTotal + gstAmount;

    // Automatic status determination based on dates
    let finalStatus = projectData.status;
    if (projectData.actualEndDate) {
      // If actual end date is set, project is completed
      finalStatus = "completed";
    } else if (projectData.endDate) {
      // If only target end date is set, project is in progress
      finalStatus = "in-progress";
    }

    console.log("Calculated values:", { gstRate, gstAmount, totalAmount, finalStatus }); // Added console log

    // Create project
    const project = await Project.create({
      projectName: projectData.projectName, // Explicitly listed
      leads: projectData.leads.map(id => new Types.ObjectId(id)),
      lead: new Types.ObjectId(projectData.leads[0]), // Set primary lead for backward compatibility
      assignedTo: projectData.assignedTo
        ? new Types.ObjectId(projectData.assignedTo)
        : defaultAssignedTo,
      subTotal: Types.Decimal128.fromString(subTotal.toFixed(2)), // toFixed(2)
      gstRate,
      gstAmount: Types.Decimal128.fromString(gstAmount.toFixed(2)), // toFixed(2)
      totalAmount: Types.Decimal128.fromString(totalAmount.toFixed(2)), // toFixed(2)
      receivedAmount: Types.Decimal128.fromString("0.00"), // Changed to "0.00"
      leftAmount: Types.Decimal128.fromString(totalAmount.toFixed(2)), // toFixed(2)
      startDate: projectData.startDate, // Explicitly listed
      endDate: projectData.endDate, // Target End Date
      actualEndDate: projectData.actualEndDate, // Added actualEndDate
      status: finalStatus, // Use auto-determined status
      // meta: projectData.meta, // Removed as 'meta' is not in createProjectSchema
    });

    await project.populate([
      { path: "leads", select: "name phone" },
      { path: "assignedTo", select: "name phone" },
    ]);

    const formattedProject = {
      ...project.toObject(),
      subTotal: project.subTotal ? parseFloat(project.subTotal.toString()) : 0,
      gstAmount: project.gstAmount ? parseFloat(project.gstAmount.toString()) : 0,
      totalAmount: project.totalAmount ? parseFloat(project.totalAmount.toString()) : 0,
      receivedAmount: project.receivedAmount ? parseFloat(project.receivedAmount.toString()) : 0,
      leftAmount: project.leftAmount ? parseFloat(project.leftAmount.toString()) : 0,
    };

    return createdResponse(formattedProject, "Project created successfully");
  } catch (error: any) {
    console.error("Project Create error:", error);
    return errorResponse(error.message || "Failed to create project", 500);
  }
});

/**
 * GET /api/admin/projects
 * List all projects with filters
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    console.log("GET Projects Query Params:", searchParams.toString());

    // Validate query params
    const validation = validateQuery(paginationSchema, searchParams);
    if (!validation.success) {
      return badRequestResponse("Invalid query parameters", validation.errors);
    }

    const { page = 1, limit = 10, sortBy = "createdAt", sortOrder = "desc" } = validation.data!;

    // Build query
    const query: any = {};

    const status = searchParams.get("status");
    const assignedTo = searchParams.get("assignedTo");

    if (status) query.status = status;
    if (assignedTo) {
      try {
        query.assignedTo = new Types.ObjectId(assignedTo);
      } catch (e) {
        return badRequestResponse("Invalid assignedTo ID");
      }
    }

    console.log("Executing Project query:", JSON.stringify(query));

    const [projects, total] = await Promise.all([
      Project.find(query)
        .populate("leads", "name phone")
        .populate("assignedTo", "name phone")
        .sort({ [sortBy]: sortOrder === "asc" ? 1 : -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Project.countDocuments(query),
    ]);

    console.log(`Found ${projects.length} projects out of ${total}`);

    // Convert Decimal128 fields safely for JSON serialization
    console.log("Formatting projects for response...");
    const formattedProjects = projects.map((p: any) => {
      try {
        // Safe conversion for Decimal128 fields
        const safeParse = (val: any) => {
          if (!val) return 0;
          if (typeof val === 'number') return val;
          if (typeof val === 'string') return parseFloat(val) || 0;
          if (val.toString) return parseFloat(val.toString()) || 0;
          return 0;
        };

        return {
          ...p,
          subTotal: safeParse(p.subTotal),
          gstAmount: safeParse(p.gstAmount),
          totalAmount: safeParse(p.totalAmount),
          receivedAmount: safeParse(p.receivedAmount),
          leftAmount: safeParse(p.leftAmount),
        };
      } catch (err) {
        console.error(`Error formatting project ${p?._id}:`, err);
        return {
           ...p,
           subTotal: 0,
           gstAmount: 0,
           totalAmount: 0,
           receivedAmount: 0,
           leftAmount: 0,
        };
      }
    });

    console.log("Sending paginated response...");
    return paginatedResponse(formattedProjects, { total, page, limit });
  } catch (error: any) {
    console.error("GET Projects Error:", error);
    return errorResponse(error.message || "Failed to fetch projects", 500);
  }
});
