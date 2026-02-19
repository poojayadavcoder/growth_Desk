import connectToDatabase from "@/lib/mongodb";
import Lead from "@/models/lead";
import LeadStage from "@/models/leadstage";
import DocumentTemplate, { GeneratedDocument } from "@/models/document";
import Project from "@/models/project";
import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * GET /api/sales/dashboard/funnel
 * Conversion funnel data for sales person
 */
export const GET = withSalesAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const userId = getUserIdFromRequest(req);
    const userObjId = new Types.ObjectId(userId!);

    // Find the "Deal Closed" stage ID
    const dealClosedStage = await LeadStage.findOne({ name: /deal closed/i }).select("_id");
    const dealClosedStageId = dealClosedStage?._id;

    // Get funnel stages
    const [
      totalLeads,
      hotLeads,
      proposalsSent,
      proposalsApproved,
      projectsWon,
    ] = await Promise.all([
      // Total leads assigned
      Lead.countDocuments({ assignedTo: userObjId, isDeleted: false }),

      // Hot leads
      Lead.countDocuments({
        assignedTo: userObjId,
        isDeleted: false,
        temperature: "hot",
      }),

      // Proposals sent
      GeneratedDocument.countDocuments({
        createdBy: userObjId,
        type: { $in: ["proposal", "quotation"] },
        status: { $in: ["sent", "approved"] },
      }),

      // Proposals approved
      GeneratedDocument.countDocuments({
        createdBy: userObjId,
        type: { $in: ["proposal", "quotation"] },
        status: "approved",
      }),

      // Projects won (based on Deal Closed stage)
      Lead.countDocuments({
        assignedTo: userObjId,
        isDeleted: false,
        ...(dealClosedStageId ? { stage: dealClosedStageId } : { isWon: true }),
      }),
    ]);

    // Calculate conversion rates
    const calculateRate = (part: number, total: number) =>
      total > 0 ? Math.round((part / total) * 100) : 0;

    return successResponse({
      funnel: [
        { stage: "Total Leads", count: totalLeads, rate: 100 },
        { stage: "Hot Leads", count: hotLeads, rate: calculateRate(hotLeads, totalLeads) },
        { stage: "Proposals Sent", count: proposalsSent, rate: calculateRate(proposalsSent, totalLeads) },
        { stage: "Proposals Approved", count: proposalsApproved, rate: calculateRate(proposalsApproved, proposalsSent) },
        { stage: "Won Deals", count: projectsWon, rate: calculateRate(projectsWon, totalLeads) },
      ],
      summary: {
        totalLeads,
        conversionRate: calculateRate(projectsWon, totalLeads),
        approvalRate: calculateRate(proposalsApproved, proposalsSent),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
});
