import bcrypt from "bcryptjs";
import connectToDatabase from "@/lib/mongodb";
import SalesPerson from "@/models/sales";
import Lead from "@/models/lead";
import LeadStage from "@/models/leadstage";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody, updateSalesPersonSchema, objectIdSchema } from "@/lib/validation";
import { z } from "zod";
import {
  successResponse,
  badRequestResponse,
  notFoundResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * GET /api/admin/team/[id]
 * Get team member details with performance stats
 */
export const GET = withAdminAuth(async (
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
      return badRequestResponse("Invalid team member ID");
    }

    const member = await SalesPerson.findById(id)
      .select("-password -refreshToken")
      .lean();

    if (!member) {
      return notFoundResponse("Team member not found");
    }

    // Find the "Deal Closed" stage ID
    const dealClosedStage = await LeadStage.findOne({ name: /deal closed/i }).select("_id");
    const dealClosedStageId = dealClosedStage?._id;

    // Get lead statistics for this user
    const [totalLeads, activeLeads, leadsByTemperature] = await Promise.all([
      Lead.countDocuments({ assignedTo: new Types.ObjectId(id), isDeleted: false }),
      Lead.countDocuments({ 
        assignedTo: new Types.ObjectId(id), 
        isDeleted: false,
        ...(dealClosedStageId ? { stage: dealClosedStageId } : { isWon: true }),
      }),
      Lead.aggregate([
        { $match: { assignedTo: new Types.ObjectId(id), isDeleted: false } },
        { $group: { _id: "$temperature", count: { $sum: 1 } } },
      ]),
    ]);

    const temperatureCounts = {
      hot: 0,
      warm: 0,
      cold: 0,
    };
    leadsByTemperature.forEach((item: { _id: string; count: number }) => {
      if (item._id in temperatureCounts) {
        temperatureCounts[item._id as keyof typeof temperatureCounts] = item.count;
      }
    });

    return successResponse({
      ...member,
      totalLeads, // Return top level for list compatibility if needed
      activeLeads, // Return top level for list compatibility if needed
      stats: {
        totalLeads,
        activeLeads,
        byTemperature: temperatureCounts,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * PUT /api/admin/team/[id]
 * Update team member
 */
export const PUT = withAdminAuth(async (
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
      return badRequestResponse("Invalid team member ID");
    }

    // Validate body
    const validation = validateBody(updateSalesPersonSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const member = await SalesPerson.findByIdAndUpdate(
      id,
      { $set: validation.data },
      { new: true }
    ).select("-password -refreshToken");

    if (!member) {
      return notFoundResponse("Team member not found");
    }

    return successResponse(member, "Team member updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * DELETE /api/admin/team/[id]
 * Deactivate team member
 */
export const DELETE = withAdminAuth(async (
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
      return badRequestResponse("Invalid team member ID");
    }

    const member = await SalesPerson.findByIdAndUpdate(
      id,
      { $set: { isActive: false } },
      { new: true }
    ).select("-password -refreshToken");

    if (!member) {
      return notFoundResponse("Team member not found");
    }

    return successResponse({ id }, "Team member deactivated successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * PATCH /api/admin/team/[id]
 * Reset password for team member
 */
const resetPasswordSchema = z.object({
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
});

export const PATCH = withAdminAuth(async (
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
      return badRequestResponse("Invalid team member ID");
    }

    // Validate body
    const validation = validateBody(resetPasswordSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const { newPassword } = validation.data!;
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    const member = await SalesPerson.findByIdAndUpdate(
      id,
      { $set: { password: hashedPassword } },
      { new: true }
    ).select("-password -refreshToken");

    if (!member) {
      return notFoundResponse("Team member not found");
    }

    return successResponse({ id }, "Password reset successfully");
  } catch (error) {
    return handleApiError(error);
  }
});
