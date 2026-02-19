import connectToDatabase from "@/lib/mongodb";
import Lead from "@/models/lead";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody, objectIdSchema } from "@/lib/validation";
import { z } from "zod";
import {
  successResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * GET /api/admin/leads/duplicates
 * Find duplicate leads by phone number
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    // Find duplicates by phone number
    const duplicates = await Lead.aggregate([
      { $match: { isDeleted: false, phone: { $exists: true, $ne: "" } } },
      {
        $group: {
          _id: "$phone",
          count: { $sum: 1 },
          leads: {
            $push: {
              id: "$_id",
              name: "$name",
              phone: "$phone",
              email: "$email",
              assignedTo: "$assignedTo",
              createdAt: "$createdAt",
              temperature: "$temperature",
            },
          },
        },
      },
      { $match: { count: { $gt: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 50 },
    ]);

    // Populate assignedTo
    const result = await Promise.all(
      duplicates.map(async (dup) => {
        const populatedLeads = await Promise.all(
          dup.leads.map(async (lead: { id: Types.ObjectId; assignedTo?: Types.ObjectId }) => {
            if (lead.assignedTo) {
              const { default: SalesPerson } = await import("@/models/sales");
              const person = await SalesPerson.findById(lead.assignedTo).select("name phone");
              return { ...lead, assignedTo: person };
            }
            return lead;
          })
        );
        return { ...dup, leads: populatedLeads };
      })
    );

    return successResponse({
      totalDuplicateGroups: duplicates.length,
      duplicates: result,
    });
  } catch (error) {
    return handleApiError(error);
  }
});

const mergeLeadsSchema = z.object({
  primaryLeadId: objectIdSchema,
  duplicateLeadIds: z.array(objectIdSchema).min(1, "At least one duplicate lead is required"),
});

/**
 * POST /api/admin/leads/duplicates
 * Merge duplicate leads
 */
export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(mergeLeadsSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const { primaryLeadId, duplicateLeadIds } = validation.data!;

    // Get primary lead
    const primaryLead = await Lead.findById(primaryLeadId);
    if (!primaryLead) {
      return badRequestResponse("Primary lead not found");
    }

    // Get duplicate leads
    const duplicateLeads = await Lead.find({
      _id: { $in: duplicateLeadIds.map((id) => new Types.ObjectId(id)) },
    });

    // Merge interactions from duplicates to primary
    const { default: LeadInteraction } = await import("@/models/leadinteraction");
    await LeadInteraction.updateMany(
      { lead: { $in: duplicateLeadIds.map((id) => new Types.ObjectId(id)) } },
      { $set: { lead: new Types.ObjectId(primaryLeadId) } }
    );

    // Merge followups from duplicates to primary
    const { default: FollowUp } = await import("@/models/followsup");
    await FollowUp.updateMany(
      { lead: { $in: duplicateLeadIds.map((id) => new Types.ObjectId(id)) } },
      { $set: { lead: new Types.ObjectId(primaryLeadId) } }
    );

    // Soft delete duplicate leads
    await Lead.updateMany(
      { _id: { $in: duplicateLeadIds.map((id) => new Types.ObjectId(id)) } },
      {
        $set: {
          isDeleted: true,
          deletedAt: new Date(),
        },
      }
    );

    return successResponse({
      primaryLeadId,
      mergedCount: duplicateLeads.length,
      message: `Merged ${duplicateLeads.length} duplicate leads into primary lead`,
    });
  } catch (error) {
    return handleApiError(error);
  }
});
