import connectToDatabase from "@/lib/mongodb";
import Lead from "@/models/lead";
import SalesPerson from "@/models/sales";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * GET /api/admin/performance
 * Team performance dashboard
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const periodParam = searchParams.get("period") || "month";

    // Calculate date range
    const now = new Date();
    let startDate: Date;
    switch (periodParam) {
      case "week":
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case "quarter":
        startDate = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
        break;
      case "year":
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
      case "month":
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    // Get all active sales persons with their leads
    const teamPerformance = await Lead.aggregate([
      {
        $match: {
          isDeleted: false,
          assignedTo: { $exists: true },
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: "$assignedTo",
          totalLeads: { $sum: 1 },
          hotLeads: {
            $sum: { $cond: [{ $eq: ["$temperature", "hot"] }, 1, 0] },
          },
          warmLeads: {
            $sum: { $cond: [{ $eq: ["$temperature", "warm"] }, 1, 0] },
          },
          coldLeads: {
            $sum: { $cond: [{ $eq: ["$temperature", "cold"] }, 1, 0] },
          },
        },
      },
      {
        $lookup: {
          from: "salespersons",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      {
        $project: {
          name: "$user.name",
          phone: "$user.phone",
          isActive: "$user.isActive",
          totalLeads: 1,
          hotLeads: 1,
          warmLeads: 1,
          coldLeads: 1,
          hotLeadRate: {
            $cond: [
              { $gt: ["$totalLeads", 0] },
              { $multiply: [{ $divide: ["$hotLeads", "$totalLeads"] }, 100] },
              0,
            ],
          },
        },
      },
      { $sort: { totalLeads: -1 } },
    ]);

    // Calculate team totals
    const teamTotals = teamPerformance.reduce(
      (acc, member) => ({
        totalLeads: acc.totalLeads + member.totalLeads,
        hotLeads: acc.hotLeads + member.hotLeads,
        warmLeads: acc.warmLeads + member.warmLeads,
        coldLeads: acc.coldLeads + member.coldLeads,
      }),
      { totalLeads: 0, hotLeads: 0, warmLeads: 0, coldLeads: 0 }
    );

    // Get active team count
    const activeTeamCount = await SalesPerson.countDocuments({
      role: "sales",
      isActive: true,
    });

    return successResponse({
      period: periodParam,
      startDate,
      endDate: now,
      teamTotals: {
        ...teamTotals,
        averageLeadsPerPerson: teamPerformance.length > 0
          ? Math.round(teamTotals.totalLeads / teamPerformance.length)
          : 0,
        hotLeadRate: teamTotals.totalLeads > 0
          ? Math.round((teamTotals.hotLeads / teamTotals.totalLeads) * 100)
          : 0,
      },
      teamCount: activeTeamCount,
      members: teamPerformance,
    });
  } catch (error) {
    return handleApiError(error);
  }
});
