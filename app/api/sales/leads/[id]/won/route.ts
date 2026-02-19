// import connectToDatabase from "@/lib/mongodb";
// import Lead from "@/models/lead";
// import LeadInteraction from "@/models/leadinteraction";
// // Import models required for populate to work
// import "@/models/leadsource";
// import "@/models/statusTag";
// import "@/models/sales";
// import { withSalesAuth, AuthenticatedRequest, getUserIdFromRequest } from "@/lib/auth-middleware";
// import { validateBody, markLeadWonSchema, objectIdSchema } from "@/lib/validation";
// import {
//   successResponse,
//   badRequestResponse,
//   notFoundResponse,
//   handleApiError,
// } from "@/lib/api-response";
// import { Types } from "mongoose";

// /**
//  * POST /api/sales/leads/[id]/won
//  * Mark a lead as won
//  */
// export const POST = withSalesAuth(async (
//   req: AuthenticatedRequest,
//   context?: { params: Promise<Record<string, string>> }
// ) => {
//   try {
//     await connectToDatabase();

//     const params = await context?.params;
//     const id = params?.id;
//     const body = await req.json();

//     // Validate ID
//     const idValidation = objectIdSchema.safeParse(id);
//     if (!idValidation.success) {
//       return badRequestResponse("Invalid lead ID");
//     }

//     // Validate body
//     const validation = validateBody(markLeadWonSchema, body);
//     if (!validation.success) {
//       return badRequestResponse("Validation failed", validation.errors);
//     }

//     const userId = getUserIdFromRequest(req);
//     const userObjId = new Types.ObjectId(userId!);

//     // Find the lead first to check access
//     const existingLead = await Lead.findOne({
//       _id: id,
//       assignedTo: userObjId,
//       isDeleted: false,
//     });

//     if (!existingLead) {
//       return notFoundResponse("Lead not found or access denied");
//     }

//     // Check if already won
//     if (existingLead.isWon) {
//       return badRequestResponse("Lead is already marked as won");
//     }

//     // Update lead to mark as won
//     const lead = await Lead.findOneAndUpdate(
//       {
//         _id: id,
//         assignedTo: userObjId,
//         isDeleted: false,
//       },
//       {
//         $set: {
//           isWon: true,
//           wonAt: new Date(),
//         },
//       },
//       { new: true }
//     )
//       .populate("source", "name")
//       .populate("statusTag", "name color")
//       .populate("assignedTo", "name phone");

//     // Create an interaction record for this action
//     await LeadInteraction.create({
//       lead: id,
//       type: "note",
//       message: "Lead marked as WON",
//       createdBy: userObjId,
//     });

//     return successResponse(lead, "Lead marked as won successfully");
//   } catch (error) {
//     return handleApiError(error);
//   }
// });



import connectToDatabase from "@/lib/mongodb";
import Lead from "@/models/lead";
import LeadInteraction from "@/models/leadinteraction";
import "@/models/leadsource";
import "@/models/statusTag";
import "@/models/sales";
import {
  withSalesAuth,
  AuthenticatedRequest,
  getUserIdFromRequest,
} from "@/lib/auth-middleware";
import { objectIdSchema } from "@/lib/validation";
import {
  successResponse,
  badRequestResponse,
  notFoundResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

/**
 * POST /api/sales/leads/[id]/won
 * Toggle lead WON / UN-WON
 */
export const POST = withSalesAuth(
  async (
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
        return badRequestResponse("Invalid lead ID");
      }

      const userId = getUserIdFromRequest(req);
      const userObjId = new Types.ObjectId(userId!);

      // Find lead
      const existingLead = await Lead.findOne({
        _id: id,
        assignedTo: userObjId,
        isDeleted: false,
      });

      if (!existingLead) {
        return notFoundResponse("Lead not found or access denied");
      }

      let updateData: any = {};
      let message = "";

      if (existingLead.isWon) {
        // 🔴 UNMARK
        updateData = {
          isWon: false,
          wonAt: null,
        };
        message = "Lead unmarked from DEAL WON";

        await LeadInteraction.create({
          lead: id,
          type: "note",
          message: "Lead unmarked from DEAL WON",
          createdBy: userObjId,
        });
      } else {
        // 🟢 MARK AS WON
        updateData = {
          isWon: true,
          wonAt: new Date(),
          nextFollowUpAt: null, // Clear next follow-up when won
        };
        message = "Lead marked as DEAL WON";

        await LeadInteraction.create({
          lead: id,
          type: "note",
          message: "Lead marked as DEAL WON",
          createdBy: userObjId,
        });
      }

      const lead = await Lead.findOneAndUpdate(
        { _id: id },
        { $set: updateData },
        { new: true }
      )
        .populate("source", "name")
        .populate("statusTag", "name color")
        .populate("assignedTo", "name phone");

      return successResponse(lead, message);
    } catch (error) {
      return handleApiError(error);
    }
  }
);
