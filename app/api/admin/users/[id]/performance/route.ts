import connectToDatabase from "@/lib/mongodb";
import Lead from "@/models/lead";
import SalesPerson from "@/models/sales";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { objectIdSchema } from "@/lib/validation";
import {
  successResponse,
  badRequestResponse,
  notFoundResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * GET /api/admin/users/[id]/performance
 * Get performance metrics for a team member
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
      return badRequestResponse("Invalid user ID");
    }

    const userObjId = new Types.ObjectId(id);

    // Check if user exists
    const user = await SalesPerson.findById(id).select("-password -refreshToken");
    if (!user) {
      return notFoundResponse("User not found");
    }

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    // Get performance metrics
    const [
      totalLeads,
      thisMonthLeads,
      lastMonthLeads,
      leadsByTemperature,
      leadsBySource,
    ] = await Promise.all([
      // Total leads
      Lead.countDocuments({ assignedTo: userObjId, isDeleted: false }),

      // This month leads
      Lead.countDocuments({
        assignedTo: userObjId,
        isDeleted: false,
        createdAt: { $gte: startOfMonth },
      }),

      // Last month leads
      Lead.countDocuments({
        assignedTo: userObjId,
        isDeleted: false,
        createdAt: { $gte: startOfLastMonth, $lt: endOfLastMonth },
      }),

      // Leads by temperature
      Lead.aggregate([
        { $match: { assignedTo: userObjId, isDeleted: false } },
        { $group: { _id: "$temperature", count: { $sum: 1 } } },
      ]),

      // Leads by source
      Lead.aggregate([
        { $match: { assignedTo: userObjId, isDeleted: false } },
        { $group: { _id: "$source", count: { $sum: 1 } } },
        {
          $lookup: {
            from: "leadsources",
            localField: "_id",
            foreignField: "_id",
            as: "sourceInfo",
          },
        },
        { $unwind: { path: "$sourceInfo", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            sourceName: { $ifNull: ["$sourceInfo.name", "Unknown"] },
            count: 1,
          },
        },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
    ]);

    // Format temperature breakdown
    const temperatureBreakdown = {
      hot: 0,
      warm: 0,
      cold: 0,
    };
    leadsByTemperature.forEach((item: { _id: string; count: number }) => {
      if (item._id in temperatureBreakdown) {
        temperatureBreakdown[item._id as keyof typeof temperatureBreakdown] = item.count;
      }
    });

    // Calculate growth
    const monthlyGrowth = lastMonthLeads > 0
      ? Math.round(((thisMonthLeads - lastMonthLeads) / lastMonthLeads) * 100)
      : thisMonthLeads > 0 ? 100 : 0;

    return successResponse({
      user: {
        id: user._id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        lastLoginAt: user.lastLoginAt,
      },
      metrics: {
        totalLeads,
        thisMonthLeads,
        lastMonthLeads,
        monthlyGrowth,
        temperatureBreakdown,
        hotLeadRate: totalLeads > 0 ? Math.round((temperatureBreakdown.hot / totalLeads) * 100) : 0,
      },
      leadsBySource,
    });
  } catch (error) {
    return handleApiError(error);
  }
});
