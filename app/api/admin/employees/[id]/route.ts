/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
import Employee from "@/models/employee";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  notFoundResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";
import { validateBody, updateEmployeeSchema } from "@/lib/validation";

/**
 * GET /api/admin/employees/[id]
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest, context: any) => {
  try {
    await connectToDatabase();
    const { id } = await context.params;
    const employee = await Employee.findById(id);
    if (!employee) return notFoundResponse("Employee not found");
    return successResponse(employee);
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * PATCH /api/admin/employees/[id]
 */
export const PATCH = withAdminAuth(async (req: AuthenticatedRequest, context: any) => {
  try {
    await connectToDatabase();
    const { id } = await context.params;
    const body = await req.json();
    
    // Validate body
    const validation = validateBody(updateEmployeeSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const updateData = validation.data!;
    
    const existingEmployee = await Employee.findById(id);
    if (!existingEmployee) return notFoundResponse("Employee not found");

    // Check if salary structure is being updated
    if (updateData.salaryStructure) {
      // Record current structure to history before updating
      const historyEntry = {
        salaryStructure: existingEmployee.salaryStructure,
        revisedAt: new Date(),
        remark: (updateData as any).revisionRemark || "Salary structure revised"
      };
      
      await Employee.findByIdAndUpdate(id, {
        $push: { salaryHistory: historyEntry }
      });
    }

    const employee = await Employee.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true }
    );

    return successResponse(employee, "Employee updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * DELETE /api/admin/employees/[id]
 */
export const DELETE = withAdminAuth(async (req: AuthenticatedRequest, context: any) => {
  try {
    await connectToDatabase();
    const { id } = await context.params;

    // We keep these imports local or ensure they are available
    const Attendance = (await import("@/models/attendance")).default;
    const Payroll = (await import("@/models/payroll")).default;
    const Ledger = (await import("@/models/ledger")).default;
    const Expense = (await import("@/models/expense")).default;

    const employee = await Employee.findById(id);
    if (!employee) return notFoundResponse("Employee not found");

    // Perform cascading deletes
    await Promise.all([
      Employee.findByIdAndDelete(id),
      Attendance.deleteMany({ employee: id }),
      Payroll.deleteMany({ employee: id }),
      Ledger.deleteMany({ source: "salary", sourceId: id }),
      Expense.deleteMany({ incurredBy: id })
    ]);

    return successResponse({ id }, "Employee and all associated records (Attendance, Payroll) deleted successfully");
  } catch (error) {
    return handleApiError(error);
  }
});
