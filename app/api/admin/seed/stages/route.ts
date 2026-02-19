import connectToDatabase from "@/lib/mongodb";
import Lead from "@/models/lead";
import LeadStage from "@/models/leadstage";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { successResponse, handleApiError } from "@/lib/api-response";

/**
 * POST /api/admin/seed/stages
 * Seeds default lead stages and migrates existing leads without a stage to "Deal closed".
 */
export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const defaultStages = [
      "Recurring/busy",
      "Proposal sent",
      "Meeting sent",
      "Not interested",
      "Deal closed",
    ];

    const results = {
      created: [] as string[],
      existing: [] as string[],
      migrationCount: 0,
    };

    // 1. Seed Stages
    for (const stageName of defaultStages) {
      const existing = await LeadStage.findOne({ name: stageName });
      if (!existing) {
        await LeadStage.create({ name: stageName });
        results.created.push(stageName);
      } else {
        results.existing.push(stageName);
      }
    }

    // 2. Find "Deal closed" stage for migration
    const dealClosedStage = await LeadStage.findOne({ name: "Deal closed" });
    if (!dealClosedStage) {
      throw new Error("Deal closed stage not found even after seeding.");
    }

    // 3. Migrate leads that don't have a stage
    const migrationResult = await Lead.updateMany(
      { 
        $or: [
          { stage: { $exists: false } },
          { stage: null }
        ]
      },
      { 
        $set: { stage: dealClosedStage._id } 
      }
    );

    results.migrationCount = migrationResult.modifiedCount;

    return successResponse(results, "Stages seeded and leads migrated successfully");
  } catch (error) {
    return handleApiError(error);
  }
});
