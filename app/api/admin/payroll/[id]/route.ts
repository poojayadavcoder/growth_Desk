/* eslint-disable @typescript-eslint/no-explicit-any */
import connectToDatabase from "@/lib/mongodb";
import Payroll from "@/models/payroll";
import Employee from "@/models/employee";
import { withAdminAuth, AuthenticatedRequest } from "@/lib/auth-middleware";
import {
  successResponse,
  notFoundResponse,
  handleApiError,
} from "@/lib/api-response";
import { Types } from "mongoose";

function safeParseDecimal(val: any): number {
    if (!val) return 0;
    if (typeof val === 'number') return val;
    return parseFloat(val.toString()) || 0;
}

/**
 * PATCH /api/admin/payroll/[id]
 * Manually update a payroll record (e.g., override computed salary)
 */
export const PATCH = withAdminAuth(async (req: AuthenticatedRequest, context: any) => {
  try {
    await connectToDatabase();
    const { id } = await context.params;
    const body = await req.json();
    const { calculatedSalary, advanceDeduction, note } = body;

    const payroll = await Payroll.findById(id);
    if (!payroll) return notFoundResponse("Payroll record not found");

    const employeeId = payroll.employee;

    // Handle Advance Deduction Change
    if (advanceDeduction !== undefined) {
        const newDeduction = parseFloat(advanceDeduction);
        const oldDeduction = safeParseDecimal(payroll.advanceDeduction);
        const diff = newDeduction - oldDeduction;

        if (diff !== 0) {
            const employee = await Employee.findById(employeeId);
            if (employee) {
                // Update Employee Balance
                employee.advanceBalance = (employee.advanceBalance || 0) - diff;
                
                // Add to history
                employee.advanceHistory.push({
                    date: new Date(),
                    amount: Math.abs(diff),
                    type: diff > 0 ? 'recovered' : 'given',
                    mode: 'payroll',
                    remark: `Deduction for ${payroll.month} salary`
                });
                await employee.save();
            }
            payroll.advanceDeduction = Types.Decimal128.fromString(newDeduction.toFixed(2));
        }
    }

    if (calculatedSalary !== undefined) {
        const newCalculated = parseFloat(calculatedSalary);
        const paid = safeParseDecimal(payroll.paidAmount);
        const newPending = Math.max(0, newCalculated - paid);
        
        payroll.calculatedSalary = Types.Decimal128.fromString(newCalculated.toFixed(2));
        payroll.pendingAmount = Types.Decimal128.fromString(newPending.toFixed(2));
        
        if (newPending <= 0.01) {
            payroll.status = "paid";
        } else if (paid > 0) {
            payroll.status = "partially_paid";
        } else {
            payroll.status = "pending";
        }
    }

    if (note !== undefined) payroll.note = note;

    await payroll.save();

    const formatted = {
        ...payroll.toObject(),
        _id: payroll._id.toString(),
        calculatedSalary: safeParseDecimal(payroll.calculatedSalary),
        advanceDeduction: safeParseDecimal(payroll.advanceDeduction),
        paidAmount: safeParseDecimal(payroll.paidAmount),
        pendingAmount: safeParseDecimal(payroll.pendingAmount),
        paymentHistory: payroll.paymentHistory?.map((h: any) => ({
            ...h,
            amount: safeParseDecimal(h.amount)
        }))
    };

    return successResponse(formatted, "Payroll record updated");
  } catch (error) {
    return handleApiError(error);
  }
});
