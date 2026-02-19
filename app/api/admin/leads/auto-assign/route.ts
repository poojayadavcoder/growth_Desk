import connectToDatabase from "@/lib/mongodb";
import Lead from "@/models/lead";
import SalesPerson from "@/models/sales";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody, objectIdSchema } from "@/lib/validation";
import { z } from "zod";
import {
  successResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

const autoAssignSchema = z.object({
  leadIds: z.array(objectIdSchema).optional(),
  count: z.number().min(1).max(100).optional(),
  strategy: z.enum(["round-robin", "least-leads", "random"]).default("round-robin"),
});

/**
 * POST /api/admin/leads/auto-assign
 * Auto-assign leads to sales persons
 */
export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(autoAssignSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const { leadIds, count, strategy } = validation.data!;

    // Get active sales persons
    const salesPersons = await SalesPerson.find({
      role: "sales",
      isActive: true,
    }).select("_id name activeLeads");

    if (salesPersons.length === 0) {
      return badRequestResponse("No active sales persons available");
    }

    // Get unassigned leads
    let leadsToAssign;
    if (leadIds && leadIds.length > 0) {
      leadsToAssign = await Lead.find({
        _id: { $in: leadIds.map((id) => new Types.ObjectId(id)) },
        isDeleted: false,
      });
    } else {
      const limit = count || 10;
      leadsToAssign = await Lead.find({
        assignedTo: { $exists: false },
        isDeleted: false,
      }).limit(limit);
    }

    if (leadsToAssign.length === 0) {
      return successResponse({ assigned: 0, message: "No leads to assign" });
    }

    // Get current lead counts for least-leads strategy
    let leadCounts: Map<string, number> = new Map();
    if (strategy === "least-leads") {
      const counts = await Lead.aggregate([
        { $match: { assignedTo: { $exists: true }, isDeleted: false } },
        { $group: { _id: "$assignedTo", count: { $sum: 1 } } },
      ]);
      counts.forEach((c: { _id: Types.ObjectId; count: number }) => {
        leadCounts.set(c._id.toString(), c.count);
      });
    }

    // Assign leads based on strategy
    const assignments: { leadId: string; assignedTo: string; name: string }[] = [];
    let currentIndex = 0;

    for (const lead of leadsToAssign) {
      let selectedPerson;

      switch (strategy) {
        case "round-robin":
          selectedPerson = salesPersons[currentIndex % salesPersons.length];
          currentIndex++;
          break;

        case "least-leads":
          selectedPerson = salesPersons.reduce((min, person) => {
            const minCount = leadCounts.get(min._id.toString()) || 0;
            const currentCount = leadCounts.get(person._id.toString()) || 0;
            return currentCount < minCount ? person : min;
          });
          // Update count for next iteration
          const currentCount = leadCounts.get(selectedPerson._id.toString()) || 0;
          leadCounts.set(selectedPerson._id.toString(), currentCount + 1);
          break;

        case "random":
          selectedPerson = salesPersons[Math.floor(Math.random() * salesPersons.length)];
          break;
      }

      if (selectedPerson) {
        await Lead.findByIdAndUpdate(lead._id, {
          $set: { assignedTo: selectedPerson._id },
        });
        assignments.push({
          leadId: lead._id.toString(),
          assignedTo: selectedPerson._id.toString(),
          name: selectedPerson.name,
        });
      }
    }

    return successResponse({
      assigned: assignments.length,
      strategy,
      assignments,
    });
  } catch (error) {
    return handleApiError(error);
  }
});
