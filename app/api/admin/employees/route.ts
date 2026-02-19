/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
import Employee from "@/models/employee";
import Payroll from "@/models/payroll";
import { safeParseDecimal } from "@/lib/utils";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  createdResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";
import { validateBody, createEmployeeSchema } from "@/lib/validation";

/**
 * GET /api/admin/employees
 * List all employees
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();
    // Fetch all employees, sorted by created date
    const employees = await Employee.find({}).sort({ createdAt: -1 }).lean();
    
    // Fetch latest payroll for each employee to get overridden/computed salary
    const employeesWithComputed = await Promise.all(employees.map(async (emp: any) => {
        const latestPayroll = await Payroll.findOne({ employee: emp._id })
            .sort({ month: -1 })
            .lean();
        
        return {
            ...emp,
            latestComputedSalary: latestPayroll ? safeParseDecimal(latestPayroll.calculatedSalary) : null
        };
    }));
    
    return successResponse({ employees: employeesWithComputed });
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * POST /api/admin/employees
 * Create a new employee
 */
export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();
    const body = await req.json();

    // Validate body
    const validation = validateBody(createEmployeeSchema, body);
    if (!validation.success) {
      return badRequestResponse("Validation failed", validation.errors);
    }

    const employeeData = validation.data!;

    // Check duplicate email
    const existing = await Employee.findOne({ email: employeeData.email });
    if (existing) {
      return badRequestResponse("Employee with this email already exists");
    }

    const employee = await Employee.create(employeeData);

    return createdResponse(employee, "Employee created successfully");
  } catch (error) {
    return handleApiError(error);
  }
});
