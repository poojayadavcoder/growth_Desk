import connectToDatabase from "@/lib/mongodb";
import Task from "@/models/task";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import { validateBody, updateTaskSchema, objectIdSchema } from "@/lib/validation";
import {
  successResponse,
  badRequestResponse,
  notFoundResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * GET /api/sales/tasks/[id]
 * Get task details
 */
export const GET = withSalesAuth(async (
  req: AuthenticatedRequest,
  context?: { params: Promise<Record<string, string>> }
) => {
  try {
    await connectToDatabase();

    const params = await context?.params;
    const id = params?.id;

    // Validate ID
    const idValidation = objectIdSchema.safeParse(id);
    if (!idValidation.success) {
      return badRequestResponse("Invalid task ID");
    }

    const userId = getUserIdFromRequest(req);

    const task = await Task.findOne({
      _id: id,
      user: new Types.ObjectId(userId!),
    }).populate("lead", "name phone");

    if (!task) {
      return notFoundResponse("Task not found");
    }

    return successResponse(task);
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * PUT /api/sales/tasks/[id]
 * Update task
 */
export const PUT = withSalesAuth(async (
  req: AuthenticatedRequest,
  context?: { params: Promise<Record<string, string>> }
) => {
  try {
    await connectToDatabase();

    const params = await context?.params;
    const id = params?.id;
    const body = await req.json();

    // Validate ID
    const idValidation = objectIdSchema.safeParse(id);
    if (!idValidation.success) {
      return badRequestResponse("Invalid task ID");
    }

    // Validate body
    const validation = validateBody(updateTaskSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const userId = getUserIdFromRequest(req);
    const updateData = { ...validation.data };

    // If marking as completed, set completedAt
    if (updateData.status === "completed") {
      (updateData as Record<string, unknown>).completedAt = new Date();
    }

    const task = await Task.findOneAndUpdate(
      {
        _id: id,
        user: new Types.ObjectId(userId!),
      },
      { $set: updateData },
      { new: true }
    ).populate("lead", "name phone");

    if (!task) {
      return notFoundResponse("Task not found");
    }

    return successResponse(task, "Task updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * DELETE /api/sales/tasks/[id]
 * Delete task
 */
export const DELETE = withSalesAuth(async (
  req: AuthenticatedRequest,
  context?: { params: Promise<Record<string, string>> }
) => {
  try {
    await connectToDatabase();

    const params = await context?.params;
    const id = params?.id;

    // Validate ID
    const idValidation = objectIdSchema.safeParse(id);
    if (!idValidation.success) {
      return badRequestResponse("Invalid task ID");
    }

    const userId = getUserIdFromRequest(req);

    const task = await Task.findOneAndDelete({
      _id: id,
      user: new Types.ObjectId(userId!),
    });

    if (!task) {
      return notFoundResponse("Task not found");
    }

    return successResponse({ id }, "Task deleted successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * PATCH /api/sales/tasks/[id]
 * Quick complete task
 */
export const PATCH = withSalesAuth(async (
  req: AuthenticatedRequest,
  context?: { params: Promise<Record<string, string>> }
) => {
  try {
    await connectToDatabase();

    const params = await context?.params;
    const id = params?.id;

    // Validate ID
    const idValidation = objectIdSchema.safeParse(id);
    if (!idValidation.success) {
      return badRequestResponse("Invalid task ID");
    }

    const userId = getUserIdFromRequest(req);

    const task = await Task.findOneAndUpdate(
      {
        _id: id,
        user: new Types.ObjectId(userId!),
        status: "pending",
      },
      {
        $set: {
          status: "completed",
          completedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!task) {
      return notFoundResponse("Task not found or already completed");
    }

    return successResponse(task, "Task completed successfully");
  } catch (error) {
    return handleApiError(error);
  }
});
