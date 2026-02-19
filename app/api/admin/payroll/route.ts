/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
import Payroll from "@/models/payroll";
import Employee from "@/models/employee";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  createdResponse,
  badRequestResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";
import { validateBody } from "@/lib/validation";
import { safeParseDecimal } from "@/lib/utils";
import { z } from "zod";

// Specific schema for direct record creation as per user request
const createSalaryRecordSchema = z.object({
    employeeId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid Employee ID format"),
    month: z.string().regex(/^\d{4}-\d{2}$/, "Month must be in YYYY-MM format"),
    totalDays: z.coerce.number().min(1, "Total days must be at least 1"),
    presentDays: z.coerce.number().min(0),
    leaveDays: z.coerce.number().min(0).optional().default(0),
    absentDays: z.coerce.number().min(0).optional().default(0),
    calculatedSalary: z.coerce.number().min(0, "Calculated salary cannot be negative"),
    advanceDeduction: z.coerce.number().min(0).optional(),
});

/**
 * GET /api/admin/payroll
 * Fetch salary records
 */
export const GET = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");
    const month = searchParams.get("month");

    // AUTO-GENERATION LOGIC: Ensure all months from joinDate to now have records
    if (employeeId) {
        const employee = await Employee.findById(employeeId);
        if (employee && employee.status === 'active' && employee.joinDate) {
            const now = new Date();
            const currentMonthObj = new Date(now.getFullYear(), now.getMonth(), 1);
            let checkDate = new Date(employee.joinDate);
            // Normalize to start of month for comparison
            checkDate = new Date(checkDate.getFullYear(), checkDate.getMonth(), 1);

            while (checkDate <= currentMonthObj) {
                const checkMonthStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}`;
                
                let existing = await Payroll.findOne({ employee: employeeId, month: checkMonthStr });
                
                // standard gross salary calculation
                const s = employee.salaryStructure;
                const standardGross = (s.baseSalary || 0) + (s.hra || 0) + (s.allowances || 0) - (s.pfDeduction || 0) - (s.otherDeductions || 0);

                if (!existing && employee) {
                    // Logic to calculate standard net salary
                    let deduction = 0;
                    let finalSalary = standardGross;

                    if ((employee.advanceBalance || 0) > 0) {
                        const suggestedDed = (employee.advanceRepaymentAmount && employee.advanceRepaymentAmount > 0) ? employee.advanceRepaymentAmount : employee.advanceBalance;
                        deduction = Math.min(employee.advanceBalance, suggestedDed);
                        if (deduction > finalSalary) deduction = finalSalary;
                        finalSalary = finalSalary - deduction;
                    }

                    // Create the record automatically
                    existing = await Payroll.create({
                        employee: new Types.ObjectId(employeeId),
                        month: checkMonthStr,
                        totalDays: 30, 
                        presentDays: 30, 
                        leaveDays: 0,
                        absentDays: 0,
                        calculatedSalary: Types.Decimal128.fromString(finalSalary.toFixed(2)),
                        advanceDeduction: Types.Decimal128.fromString(deduction.toFixed(2)),
                        pendingAmount: Types.Decimal128.fromString(finalSalary.toFixed(2)),
                        paidAmount: Types.Decimal128.fromString("0.00"),
                        status: finalSalary <= 0 ? "paid" : "pending",
                        generatedAt: new Date(checkDate),
                    });

                    // Update Employee Balance immediately if deduction happened
                    if (deduction > 0) {
                        await Employee.findByIdAndUpdate(employeeId, {
                            $inc: { advanceBalance: -deduction },
                            $push: {
                                advanceHistory: {
                                    date: new Date(checkDate),
                                    amount: deduction,
                                    type: "recovered",
                                    mode: "payroll",
                                    remark: `Deduction for ${checkMonthStr} salary`
                                }
                            }
                        });
                        employee.advanceBalance -= deduction;
                    }
                } else if (existing && existing.status !== 'paid' && (employee.advanceBalance || 0) > -0.01) {
                    // POLICY SYNC: If record is pending, ensure it matches CURRENT repayment policy
                    const currentDed = safeParseDecimal(existing.advanceDeduction);
                    const currentNet = safeParseDecimal(existing.calculatedSalary);
                    const currentGross = currentNet + currentDed;

                    // Calculate what the deduction SHOULD be based on current policy
                    // We add currentDed back to balance to see total capacity
                    const availableBalance = (employee.advanceBalance || 0) + currentDed;
                    const policyDed = (employee.advanceRepaymentAmount && employee.advanceRepaymentAmount > 0) ? employee.advanceRepaymentAmount : availableBalance;
                    const targetedDed = Math.min(availableBalance, policyDed, currentGross);

                    if (Math.abs(currentDed - targetedDed) > 1) { // Policy mismatch
                        const diff = targetedDed - currentDed;
                        
                        existing.advanceDeduction = Types.Decimal128.fromString(targetedDed.toFixed(2));
                        const netSal = currentGross - targetedDed;
                        existing.calculatedSalary = Types.Decimal128.fromString(netSal.toFixed(2));
                        const paid = safeParseDecimal(existing.paidAmount);
                        const newPending = Math.max(0, netSal - paid);
                        existing.pendingAmount = Types.Decimal128.fromString(newPending.toFixed(2));
                        
                        if (newPending <= 0.01) {
                            existing.status = "paid";
                        } else if (paid > 0.01) {
                            existing.status = "partially_paid";
                        } else {
                            existing.status = "pending"; 
                        }
                        
                        await existing.save();

                        // Sync Employee Balance
                        if (diff !== 0) {
                            await Employee.findByIdAndUpdate(employeeId, {
                                $inc: { advanceBalance: -diff },
                            });
                            
                            // Update or Add History
                            // Better to add an adjustment or update existing for that month
                            const existingHistIdx = (employee.advanceHistory || []).findIndex((h: any) => h.remark === `Deduction for ${checkMonthStr} salary`);
                            
                            if (existingHistIdx > -1) {
                                // Update existing entry
                                const updateQuery: any = {};
                                updateQuery[`advanceHistory.${existingHistIdx}.amount`] = targetedDed;
                                await Employee.findByIdAndUpdate(employeeId, { $set: updateQuery });
                            } else if (targetedDed > 0) {
                                // Add new entry if missing
                                await Employee.findByIdAndUpdate(employeeId, {
                                    $push: {
                                        advanceHistory: {
                                            date: new Date(),
                                            amount: targetedDed,
                                            type: "recovered",
                                            mode: "payroll",
                                            remark: `Deduction for ${checkMonthStr} salary`
                                        }
                                    }
                                });
                            }
                            employee.advanceBalance -= diff;
                        }
                    }
                }
                
                checkDate.setMonth(checkDate.getMonth() + 1);
            }
        }
    }

    const query: any = {};
    if (employeeId) query.employee = new Types.ObjectId(employeeId);
    if (month) query.month = month;

    const payrolls = await Payroll.find(query)
      .populate("employee", "firstName lastName designation")
      .sort({ month: -1 });

    const formatted = payrolls.map((p: any) => {
        const doc = p.toObject();
        return {
            ...doc,
            _id: doc._id.toString(),
            calculatedSalary: safeParseDecimal(p.calculatedSalary),
            paidAmount: safeParseDecimal(p.paidAmount),
            pendingAmount: safeParseDecimal(p.pendingAmount),
            advanceDeduction: safeParseDecimal(p.advanceDeduction),
            paymentHistory: doc.paymentHistory?.map((h: any) => ({
                ...h,
                amount: safeParseDecimal(h.amount)
            }))
        };
    });

    return successResponse(formatted);
  } catch (error) {
    return handleApiError(error);
  }
});

/**
 * POST /api/admin/payroll
 * Manually add a salary record (as requested, no automatic generation)
 */
export const POST = withAdminAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();
    const body = await req.json();
    
    const validation = validateBody(createSalaryRecordSchema, body);
    if (!validation.success) {
        const errorList = Object.entries(validation.errors || {})
            .map(([field, msgs]) => `${field}: ${msgs.join(", ")}`)
            .join(" | ");
        return badRequestResponse(`Validation failed: ${errorList}`, validation.errors);
    }

    const data = validation.data!;
    
    // Check if record exists
    const existing = await Payroll.findOne({ employee: data.employeeId, month: data.month });
    if (existing) {
        return badRequestResponse(`Salary record for ${data.month} already exists for this employee.`);
    }

    const employee = await Employee.findById(data.employeeId);
    if (!employee) return badRequestResponse("Employee not found");

    // Advance Deduction Logic
    let deduction = 0;
    let finalSalary = data.calculatedSalary;
    
    // Prioritize provided deduction
    if (data.advanceDeduction !== undefined && data.advanceDeduction > 0) {
        deduction = data.advanceDeduction;
    } else if (employee.advanceBalance && employee.advanceBalance > 0) {
        // Auto-suggestion: use repayment config or full balance
        const suggested = (employee.advanceRepaymentAmount && employee.advanceRepaymentAmount > 0) ? employee.advanceRepaymentAmount : employee.advanceBalance;
        deduction = Math.min(employee.advanceBalance, suggested);
    }
    
    // Final check for negative outcomes
    if (deduction > finalSalary) {
        deduction = finalSalary; 
    }

    finalSalary = finalSalary - deduction;

    const newRecord = await Payroll.create({
        employee: new Types.ObjectId(data.employeeId),
        month: data.month,
        totalDays: data.totalDays,
        presentDays: data.presentDays,
        leaveDays: data.leaveDays,
        absentDays: data.absentDays,
        calculatedSalary: Types.Decimal128.fromString(finalSalary.toFixed(2)),
        advanceDeduction: Types.Decimal128.fromString(deduction.toFixed(2)),
        pendingAmount: Types.Decimal128.fromString(finalSalary.toFixed(2)),
        paidAmount: Types.Decimal128.fromString("0.00"),
        status: finalSalary <= 0 ? "paid" : "pending",
        generatedAt: new Date(),
    });

    // If deduction was applied, update Employee balance
    if (deduction > 0) {
        await Employee.findByIdAndUpdate(data.employeeId, {
            $inc: { advanceBalance: -deduction },
            $push: {
                advanceHistory: {
                    date: new Date(),
                    amount: deduction,
                    type: "recovered",
                    mode: "payroll",
                    remark: `Deduction for ${data.month} salary`
                }
            }
        });
    }

    const formatted = {
        ...newRecord.toObject(),
        _id: newRecord._id.toString(),
        calculatedSalary: safeParseDecimal(newRecord.calculatedSalary),
        advanceDeduction: safeParseDecimal(newRecord.advanceDeduction),
        pendingAmount: safeParseDecimal(newRecord.pendingAmount),
        paidAmount: safeParseDecimal(newRecord.paidAmount)
    };

    return createdResponse(formatted, "Salary record added successfully");
  } catch (error) {
    return handleApiError(error);
  }
});
