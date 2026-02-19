/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
import Attendance from "@/models/attendance";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  createdResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * GET /api/admin/attendance
 * Get attendance records for a specific employee and month
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");
    const month = searchParams.get("month"); // 1-12
    const year = searchParams.get("year");

    if (!employeeId || !month || !year) {
      return badRequestResponse("Missing employeeId, month, or year");
    }

    const startDate = new Date(Number(year), Number(month) - 1, 1);
    const endDate = new Date(Number(year), Number(month), 0);

    const records = await Attendance.find({
      employee: new Types.ObjectId(employeeId),
      date: { $gte: startDate, $lte: endDate },
    }).sort({ date: 1 });

    return successResponse({ attendance: records });
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * POST /api/admin/attendance
 * Mark attendance (upsert)
 */
export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();
    const body = await req.json();
    const { employeeId, date, status, notes } = body;

    if (!employeeId || !date || !status) {
      return badRequestResponse("Missing required fields");
    }

    const recordDate = new Date(date);
    // Normalize to start of day to ensure uniqueness per day
    recordDate.setHours(0, 0, 0, 0);

    const attendance = await Attendance.findOneAndUpdate(
      { 
        employee: new Types.ObjectId(employeeId), 
        date: recordDate 
      },
      { 
        status, 
        notes, 
        // If status is present, maybe set default checkIn if not provided? skipping for now
      },
      { upsert: true, new: true }
    );

    return createdResponse(attendance, "Attendance marked");
  } catch (error) {
    return handleApiError(error);
  }
});
