/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
import Lead from "@/models/lead";
import Project from "@/models/project";
import Payment from "@/models/payment";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import { validateBody } from "@/lib/validation";
import { z } from "zod";
import {
  successResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";

const exportSchema = z.object({
  reportType: z.enum(["leads", "projects", "payments", "team-performance"]),
  format: z.enum(["json", "csv"]).default("json"),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  filters: z.record(z.string(), z.unknown()).optional(),
});

/**
 * POST /api/admin/reports/export
 * Export reports in JSON or CSV format
 */
export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await req.json();

    // Validate request body
    const validation = validateBody(exportSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const { reportType, format, startDate, endDate, filters } = validation.data!;

    let data: any[] = [];
    let filename = "";

    // Build date filter
    const dateFilter: any = {};
    if (startDate) dateFilter.$gte = startDate;
    if (endDate) dateFilter.$lte = endDate;
    const hasDateFilter = Object.keys(dateFilter).length > 0;

    switch (reportType) {
      case "leads":
        const leadQuery: any = { isDeleted: false };
        if (hasDateFilter) leadQuery.createdAt = dateFilter;
        if (filters?.source) leadQuery.source = filters.source;
        if (filters?.temperature) leadQuery.temperature = filters.temperature;
        if (filters?.assignedTo) leadQuery.assignedTo = filters.assignedTo;

        data = await Lead.find(leadQuery)
          .populate("source", "name")
          .populate("assignedTo", "name phone")
          .populate("statusTag", "name")
          .lean();

        // Flatten for CSV
        if (format === "csv") {
          data = data.map((lead) => ({
            name: lead.name,
            phone: Array.isArray(lead.phone) ? lead.phone.join(", ") : lead.phone,
            email: lead.email || "",
            temperature: lead.temperature,
            source: (lead.source as any)?.name || "",
            assignedTo: (lead.assignedTo as any)?.name || "",
            status: (lead.statusTag as any)?.name || "",
            createdAt: lead.createdAt,
          }));
        }
        filename = `leads_export_${Date.now()}`;
        break;

      case "projects":
        const projectQuery: any = {};
        if (hasDateFilter) projectQuery.createdAt = dateFilter;
        if (filters?.status) projectQuery.status = filters.status;

        const projects = await Project.find(projectQuery)
          .populate("lead", "name phone")
          .populate("assignedTo", "name")
          .lean();

        data = projects.map((p) => {
          // Get all client names and phones
          let clientName = "";
          let clientPhone = "";

          if ((p as any).leads && (p as any).leads.length > 0) {
             clientName = (p as any).leads.map((l: any) => l.name).join(", ");
             clientPhone = (p as any).leads.map((l: any) => 
               Array.isArray(l.phone) ? l.phone.join(", ") : l.phone
             ).join("; ");
          } else {
             // Fallback
             clientName = (p.lead as any)?.name || "";
             clientPhone = Array.isArray((p.lead as any)?.phone) 
               ? (p.lead as any)?.phone.join(", ") 
               : (p.lead as any)?.phone || "";
          }

          return {
            projectName: p.projectName,
            clientName,
            clientPhone,
            assignedTo: (p.assignedTo as any)?.name || "",
            totalAmount: p.totalAmount ? parseFloat(p.totalAmount.toString()) : 0,
            receivedAmount: p.receivedAmount ? parseFloat(p.receivedAmount.toString()) : 0,
            pendingAmount: p.leftAmount ? parseFloat(p.leftAmount.toString()) : 0,
            status: p.status,
            startDate: p.startDate,
            endDate: p.endDate,
            createdAt: p.createdAt,
          };
        });
        filename = `projects_export_${Date.now()}`;
        break;

      case "payments":
        const paymentQuery: any = {};
        if (hasDateFilter) paymentQuery.paymentDate = dateFilter;

        const payments = await Payment.find(paymentQuery)
          .populate("project", "projectName")
          .populate("lead", "name phone")
          .populate("receivedBy", "name")
          .lean();

        data = payments.map((p) => ({
          projectName: (p.project as any)?.projectName || "",
          clientName: (p.lead as any)?.name || "",
          amount: p.amount ? parseFloat(p.amount.toString()) : 0,
          paymentMethod: p.paymentMethod || "",
          receivedBy: (p.receivedBy as any)?.name || "",
          paymentDate: p.paymentDate,
          notes: p.notes || "",
        }));
        filename = `payments_export_${Date.now()}`;
        break;

      case "team-performance":
        const { default: SalesPerson } = await import("@/models/sales");
        const team = await SalesPerson.find({ role: "sales" })
          .select("-password -refreshToken")
          .lean();

        data = await Promise.all(
          team.map(async (member) => {
            const [leadCount, hotLeads] = await Promise.all([
              Lead.countDocuments({ assignedTo: member._id, isDeleted: false }),
              Lead.countDocuments({ assignedTo: member._id, isDeleted: false, temperature: "hot" }),
            ]);
            return {
              name: member.name,
              phone: member.phone,
              email: member.email || "",
              isActive: member.isActive,
              totalLeads: leadCount,
              hotLeads,
              lastLoginAt: member.lastLoginAt,
            };
          })
        );
        filename = `team_performance_${Date.now()}`;
        break;
    }

    // Convert to CSV if requested
    if (format === "csv" && data.length > 0) {
      const headers = Object.keys(data[0]);
      const csvRows = [headers.join(",")];
      data.forEach((row) => {
        const values = headers.map((h) => {
          const val = row[h];
          if (val === null || val === undefined) return "";
          if (typeof val === "string" && val.includes(",")) return `"${val}"`;
          return String(val);
        });
        csvRows.push(values.join(","));
      });

      return successResponse({
        format: "csv",
        filename: `${filename}.csv`,
        data: csvRows.join("\n"),
        rowCount: data.length,
      });
    }

    return successResponse({
      format: "json",
      filename: `${filename}.json`,
      data,
      rowCount: data.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
});
