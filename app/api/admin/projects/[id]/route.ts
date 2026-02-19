/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
import Project from "@/models/project";
import Lead from "@/models/lead";
import SalesPerson from "@/models/sales";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody, objectIdSchema } from "@/lib/validation";
import { z } from "zod";
import {
  successResponse,
  badRequestResponse,
  notFoundResponse,
  handleApiError,
} from "@/lib/api-response";
import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import Payment from "@/models/payment";
import Ledger from "@/models/ledger";
import Income from "@/models/income";
import Expense from "@/models/expense";
import { ProjectMilestone } from "@/models/project";

const updateProjectSchema = z.object({
  projectName: z.string().min(1).optional(),
  subTotal: z.number().min(0).optional(),
  gstRate: z.number().min(0).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  actualEndDate: z.coerce.date().optional().nullable(),
  status: z.enum(["in-progress", "completed", "on-hold", "cancelled"]).optional(),
  assignedTo: objectIdSchema.optional(),
  leads: z.array(objectIdSchema).optional(),
});

/**
 * GET /api/admin/projects/[id]
 * Get project details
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
      return badRequestResponse("Invalid project ID");
    }

    const project = await Project.findById(id)
      .populate("lead", "name phone email")
      .populate("leads", "name phone email")
      .populate("assignedTo", "name phone")
      .lean();

    if (!project) {
      return notFoundResponse("Project not found");
    }

    console.log("Fetched Project:", { 
        id: (project as any)._id, 
        leadsCount: (project as any).leads?.length, 
        leads: (project as any).leads,
        lead: (project as any).lead 
    });

    const [milestones, payments] = await Promise.all([
      ProjectMilestone.find({ project: id }).sort({ dueDate: 1 }).lean(),
      Payment.find({ project: id })
        .populate("receivedBy", "name")
        .sort({ paymentDate: -1 })
        .lean()
    ]);

    const formattedPayments = payments.map((p: any) => ({
      ...p,
      amount: p.amount ? parseFloat(p.amount.toString()) : 0
    }));

    const formattedMilestones = milestones.map((m: any) => ({
      ...m,
      amount: m.amount ? parseFloat(m.amount.toString()) : 0
    }));

    return successResponse({
      project: {
        ...project,
        subTotal: (project as any).subTotal ? parseFloat((project as any).subTotal.toString()) : 0,
        gstAmount: (project as any).gstAmount ? parseFloat((project as any).gstAmount.toString()) : 0,
        totalAmount: (project as any).totalAmount ? parseFloat((project as any).totalAmount.toString()) : 0,
        receivedAmount: (project as any).receivedAmount ? parseFloat((project as any).receivedAmount.toString()) : 0,
        leftAmount: (project as any).leftAmount ? parseFloat((project as any).leftAmount.toString()) : 0,
      },
      milestones: formattedMilestones,
      payments: formattedPayments,
    });

  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * PUT /api/admin/projects/[id]
 * Update project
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
      return badRequestResponse("Invalid project ID");
    }

    // Validate body
    const validation = validateBody(updateProjectSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const updateData: any = { ...validation.data };

    // Handle assignedTo conversion
    if (updateData.assignedTo) {
      updateData.assignedTo = new Types.ObjectId(updateData.assignedTo);
    }

    // Recalculate if subTotal or gstRate changes
    if (updateData.subTotal !== undefined || updateData.gstRate !== undefined) {
      const currentProject = await Project.findById(id);
      if (currentProject) {
        const subTotal = updateData.subTotal !== undefined 
            ? updateData.subTotal 
            : (currentProject.subTotal ? parseFloat(currentProject.subTotal.toString()) : 0);
        
        const gstRate = updateData.gstRate !== undefined 
            ? updateData.gstRate 
            : (currentProject.gstRate || 0);

        const gstAmount = (subTotal * gstRate) / 100;
        const totalAmount = subTotal + gstAmount;
        const receivedAmount = currentProject.receivedAmount
          ? parseFloat(currentProject.receivedAmount.toString())
          : 0;

        updateData.gstAmount = Types.Decimal128.fromString(gstAmount.toFixed(2));
        updateData.totalAmount = Types.Decimal128.fromString(totalAmount.toFixed(2));
        updateData.leftAmount = Types.Decimal128.fromString((totalAmount - receivedAmount).toFixed(2));
      }
    }
    
    // Handle leads update
    if (updateData.leads) {
       updateData.leads = updateData.leads.map((id: string) => new Types.ObjectId(id));
       // Sync legacy lead field
       if (updateData.leads.length > 0) {
           updateData.lead = updateData.leads[0];
       }
    }

    // Automatic status determination based on dates
    const currentProject = await Project.findById(id);
    if (currentProject) {
      // Check if actualEndDate is being set or already exists
      const hasActualEndDate = updateData.actualEndDate !== undefined 
        ? updateData.actualEndDate !== null 
        : currentProject.actualEndDate !== undefined && currentProject.actualEndDate !== null;
      
      // Check if endDate is being set or already exists
      const hasEndDate = updateData.endDate !== undefined 
        ? updateData.endDate !== null 
        : currentProject.endDate !== undefined && currentProject.endDate !== null;

      // Auto-determine status unless user explicitly sets it to on-hold or cancelled
      if (!updateData.status || (updateData.status !== "on-hold" && updateData.status !== "cancelled")) {
        if (hasActualEndDate) {
          updateData.status = "completed";
        } else if (hasEndDate) {
          updateData.status = "in-progress";
        }
      }
    }
    
    // Force revalidation of dashboard pages before update to clear caches
    revalidatePath("/admin/dashboard/revenue");
    revalidatePath("/api/admin/revenue");

    const project = await Project.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true }
    )
      .populate("lead", "name phone")
      .populate("leads", "name phone")
      .populate("assignedTo", "name phone");

    if (!project) {
      return notFoundResponse("Project not found");
    }

    return successResponse({
      ...project.toObject(),
      subTotal: project.subTotal ? parseFloat(project.subTotal.toString()) : 0,
      gstAmount: project.gstAmount ? parseFloat(project.gstAmount.toString()) : 0,
      totalAmount: project.totalAmount ? parseFloat(project.totalAmount.toString()) : 0,
      receivedAmount: project.receivedAmount ? parseFloat(project.receivedAmount.toString()) : 0,
      leftAmount: project.leftAmount ? parseFloat(project.leftAmount.toString()) : 0,
    }, "Project updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * DELETE /api/admin/projects/[id]
 * Delete project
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
      return badRequestResponse("Invalid project ID");
    }

    const project = await Project.findByIdAndDelete(id);

    if (!project) {
      return notFoundResponse("Project not found");
    }

    const objectId = new Types.ObjectId(id);

    // FETCH all related IDs first to ensure we catch all ledger entries
    const [payments, incomeRecords] = await Promise.all([
      Payment.find({ 
        $or: [{ project: objectId }, { project: id as any }]
      }).select("_id").lean(),
      Income.find({ 
        $or: [{ sourceId: objectId }, { sourceId: id as any }]
      }).select("_id").lean()
    ]);
    
    const paymentIds = payments.map(p => p._id);
    const incomeIds = incomeRecords.map(i => i._id);
    
    // Create combined list of all associated IDs to check in Ledger
    const allRelatedIds = [
      objectId, 
      id, 
      ...paymentIds, 
      ...paymentIds.map(pid => pid.toString()),
      ...incomeIds,
      ...incomeIds.map(iid => iid.toString())
    ];

    // CASCADE DELETE: Thorough removal of all records linked to this project
    await Promise.all([
      // 1. Reset Lead status
      Lead.findOneAndUpdate(
        { _id: project.lead, isWon: true }, 
        { $set: { isWon: false, wonAt: null } }
      ),
      // 2. Delete the project
      Project.deleteOne({ _id: objectId }),
      
      // 3. Clear all related payments
      Payment.deleteMany({ 
        $or: [{ project: objectId }, { project: id as any }]
      }),
      
      // 4. Clear ALL ledger entries linked to PROJECT, PAYMENTS, or INCOME records
      Ledger.deleteMany({ 
        $or: [
          { sourceId: { $in: allRelatedIds } as any },
          { referenceId: { $in: allRelatedIds } as any }
        ] 
      }),
      
      // 5. Clear project-specific income records
      Income.deleteMany({ 
        $or: [
          { sourceId: { $in: [objectId, id] } as any },
          { projectId: { $in: [objectId, id] } as any }
        ]
      }),
      
      // 6. Clear expenses
      Expense.deleteMany({ 
        $or: [{ project: objectId }, { project: id as any }]
      }),
      
      // 7. Clear milestones
      ProjectMilestone.deleteMany({ 
        $or: [{ project: objectId }, { project: id as any }]
      })
    ]);

    // Force revalidation
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/dashboard/revenue");
    revalidatePath("/admin/dashboard/expense");
    revalidatePath("/api/admin/revenue"); 

    return successResponse({ id }, "Project and all related financial footprints (including independent income logs) removed successfully.");
  } catch (error) {
    return handleApiError(error);
  }
});
