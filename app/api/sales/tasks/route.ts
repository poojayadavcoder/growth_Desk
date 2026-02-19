/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
import Task from "@/models/task";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import { validateBody, validateQuery, createTaskSchema, paginationSchema } from "@/lib/validation";
import {
  createdResponse,
  paginatedResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * POST /api/sales/tasks
 * Create a task
 */
export const POST = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(createTaskSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const userId = getUserIdFromRequest(req);
    const taskData = validation.data!;

    // Create task
    const task = await Task.create({
      ...taskData,
      user: new Types.ObjectId(userId!),
      lead: taskData.lead ? new Types.ObjectId(taskData.lead) : undefined,
    });

    return createdResponse(task, "Task created successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * GET /api/sales/tasks
 * List tasks with filters
 */
export const GET = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const userId = getUserIdFromRequest(req);

    // Validate query params
    const validation = validateQuery(paginationSchema, searchParams);
    if (!validation.success) {
      return badRequestResponse("Invalid query parameters", validation.errors);
    }

    const {
      page = 1,
      limit = 20,
      sortBy = "dueDate",
      sortOrder = "asc",
    } = validation.data!;

    // Get additional filter params
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");

    // Build query
    const query: any = {
      user: new Types.ObjectId(userId!),
    };

    if (status && ["pending", "completed"].includes(status)) {
      query.status = status;
    }

    if (priority && ["low", "medium", "high"].includes(priority)) {
      query.priority = priority;
    }

    // Execute query with pagination
    const [tasks, total] = await Promise.all([
      Task.find(query)
        .populate("lead", "name phone")
        .sort({ [sortBy]: sortOrder === "asc" ? 1 : -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Task.countDocuments(query),
    ]);

    return paginatedResponse(tasks, { total, page, limit });
  } catch (error) {
    return handleApiError(error);
  }
});
