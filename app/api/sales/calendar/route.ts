import connectToDatabase from "@/lib/mongodb";
import FollowUp from "@/models/followsup";
import Task from "@/models/task";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * GET /api/sales/calendar
 * Get calendar view data (follow-ups and tasks)
 */
export const GET = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const userId = getUserIdFromRequest(req);
    const userObjId = new Types.ObjectId(userId!);

    // Get date range from query params
    const startDateParam = searchParams.get("start");
    const endDateParam = searchParams.get("end");

    // Default to current month if not specified
    const now = new Date();
    const startDate = startDateParam
      ? new Date(startDateParam)
      : new Date(now.getFullYear(), now.getMonth(), 1);
    const endDate = endDateParam
      ? new Date(endDateParam)
      : new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    // Get follow-ups and tasks in parallel
    const [followUps, tasks] = await Promise.all([
      FollowUp.find({
        createdBy: userObjId,
        scheduledAt: { $gte: startDate, $lte: endDate },
      })
        .populate("lead", "name phone temperature")
        .sort({ scheduledAt: 1 })
        .lean(),

      Task.find({
        user: userObjId,
        dueDate: { $gte: startDate, $lte: endDate },
      })
        .populate("lead", "name phone")
        .sort({ dueDate: 1 })
        .lean(),
    ]);

    // Combine and format for calendar view
    const events = [
      ...followUps.map((f) => ({
        id: f._id,
        type: "followup" as const,
        title: `Follow-up: ${(f.lead as { name?: string })?.name || "Lead"}`,
        date: f.scheduledAt,
        completed: f.completed,
        lead: f.lead,
        notes: f.notes,
      })),
      ...tasks.map((t) => ({
        id: t._id,
        type: "task" as const,
        title: t.title,
        date: t.dueDate,
        completed: t.status === "completed",
        priority: t.priority,
        lead: t.lead,
      })),
    ].sort((a, b) => new Date(a.date!).getTime() - new Date(b.date!).getTime());

    return successResponse({
      startDate,
      endDate,
      events,
      counts: {
        followUps: followUps.length,
        tasks: tasks.length,
        total: events.length,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
});
