"use client";

import { useEffect, useState, use, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ArrowLeft, 
  User, 
  Calendar, 
  DollarSign, 
  Briefcase, 
  CheckCircle2, 
  XCircle, 
  Clock,
  Download,
  Eye,
  ChevronRight,
  Info,
  ExternalLink,
  Edit,
  Save,
  Upload,
  RefreshCw,
  FileText,
  Plus,
  History,
  Trash2,
  AlertTriangle,
  Settings,
  Loader2
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
  } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface Employee {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  designation: string;
  department: string;
  joinDate: string;
  status: string;
  salaryStructure: {
    baseSalary: number;
    hra: number;
    allowances: number;
    pfDeduction: number;
    otherDeductions: number;
  };
  salaryHistory?: Array<{
    salaryStructure: {
      baseSalary: number;
      hra: number;
      allowances: number;
      pfDeduction: number;
      otherDeductions: number;
    };
    revisedAt: string;
    remark?: string;
  }>;
  advanceBalance?: number;
  advanceRepaymentAmount?: number;
  advanceHistory?: Array<{
    date: string;
    amount: number;
    type: 'given' | 'recovered';
    mode?: string;
    remark?: string;
  }>;
}

interface AttendanceRecord {
  date: string;
  status: "present" | "absent" | "half-day" | "leave";
  _id?: string;
}

interface PayrollRecord {
  _id: string;
  month: string;
  totalDays: number;
  presentDays: number;
  leaveDays: number;
  absentDays: number;
  calculatedSalary: number;
  paidAmount: number;
  pendingAmount: number;
  status: "pending" | "partially_paid" | "paid";
  paymentHistory: Array<{
    amount: number;
    date: string;
    mode: string;
    transactionId?: string;
    remark?: string;
    proofUrls?: string[];
    isRecovery?: boolean;
  }>;
  advanceDeduction?: number;
  generatedAt: string;
}

export default function EmployeeDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);

  // Attendance State
  const [selectedMonth, setSelectedMonth] = useState<number>(0);
  const [selectedYear, setSelectedYear] = useState<number>(0);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);

  // Payroll State
  const [payrolls, setPayrolls] = useState<PayrollRecord[]>([]);
  const [generating, setGenerating] = useState(false);
  const [allPayments, setAllPayments] = useState<any[]>([]);
  
  // Pay Dialog State
  const [payingRecord, setPayingRecord] = useState<PayrollRecord | null>(null);
  const [editingPayment, setEditingPayment] = useState<{ payrollId: string, transaction: any } | null>(null);
  const [editPayAmount, setEditPayAmount] = useState("");
  const [editPayMode, setEditPayMode] = useState("bank");
  const [editPayNote, setEditPayNote] = useState("");
  const [editPayDate, setEditPayDate] = useState("");
  const [editPayProof, setEditPayProof] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payMode, setPayMode] = useState("bank");
  const [payNote, setPayNote] = useState("");
  const [payProofUrl, setPayProofUrl] = useState("");
  const [submittingPay, setSubmittingPay] = useState(false);

  // View Record State
  const [viewRecord, setViewRecord] = useState<PayrollRecord | null>(null);

  // Edit State
  const [isEditingSalary, setIsEditingSalary] = useState(false);
  const [editedSalary, setEditedSalary] = useState<any>(null);
  const [revisionRemark, setRevisionRemark] = useState("");
  const [editingSlip, setEditingSlip] = useState<PayrollRecord | null>(null);
  const [slipCalculated, setSlipCalculated] = useState("");
  const [slipDeduction, setSlipDeduction] = useState("");
  const [uploading, setUploading] = useState(false);

  // Add Record State
  const [isAddingRecord, setIsAddingRecord] = useState(false);
  const [newRecordData, setNewRecordData] = useState({
    month: "",
    totalDays: 30,
    presentDays: 30,
    leaveDays: 0,
    absentDays: 0,
    calculatedSalary: 0,
    advanceDeduction: 0
  });
  const [addingRecord, setAddingRecord] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Advance Modal State
  const [isAdvanceModalOpen, setIsAdvanceModalOpen] = useState(false);
  const [advanceAmount, setAdvanceAmount] = useState("");
  const [advanceDate, setAdvanceDate] = useState("");
  const [advanceRemark, setAdvanceRemark] = useState("");
  const [advanceRepayment, setAdvanceRepayment] = useState("");
  const [advanceMode, setAdvanceMode] = useState("cash");
  const [submittingAdvance, setSubmittingAdvance] = useState(false);
  
  // Edit Repayment State
  const [isEditingRepayment, setIsEditingRepayment] = useState(false);
  const [newRepaymentAmount, setNewRepaymentAmount] = useState("");

  const missingMonths = useMemo(() => {
    if (!employee || !employee.joinDate) return [];
    
    const join = new Date(employee.joinDate);
    const now = new Date();
    const missing: string[] = [];
    
    // reset to 1st of month to avoid overflow
    let curr = new Date(join.getFullYear(), join.getMonth(), 1);
    const joinDay = join.getDate();

    while (true) {
        // Due date = Same day as joining day, but in the NEXT month
        const dueDate = new Date(curr.getFullYear(), curr.getMonth() + 1, joinDay);
        if (now < dueDate) break; 

        const mStr = `${curr.getFullYear()}-${String(curr.getMonth() + 1).padStart(2, '0')}`;
        const exists = payrolls.some((p: any) => p.month === mStr);
        
        if (!exists) {
            missing.push(mStr);
        }
        curr.setMonth(curr.getMonth() + 1);
    }
    return missing.reverse();
  }, [employee, payrolls]);

  const netMonthlySalary = useMemo(() => {
    if (!employee) return 0;
    const { baseSalary, hra, allowances, pfDeduction, otherDeductions } = employee.salaryStructure;
    const gross = baseSalary + hra + allowances - pfDeduction - otherDeductions;
    // Deduct advance repayment if balance exists
    const deduction = (employee.advanceBalance && employee.advanceBalance > 0) 
        ? Math.min(employee.advanceBalance, (employee.advanceRepaymentAmount || 0)) 
        : 0;
    return gross - deduction;
  }, [employee]);

  const salaryPending = useMemo(() => {
    if (!employee || !employee.joinDate) return null;

    const join = new Date(employee.joinDate);
    const joinDay = join.getDate();
    const now = new Date();

    const recordedPending = payrolls.reduce((acc, p) => {
      // Create a due date for this record: joining day of the month AFTER the payroll month
      // e.g. p.month = "2026-01", joinDay = 12 -> dueDate = Feb 12th 2026
      const [year, month] = p.month.split('-').map(Number);
      const dueDate = new Date(year, month, joinDay); // month is 1-indexed in string, Date(y, m, d) is 0-indexed for month, so year, month, joinDay is actually (year, (m-1)+1, joinDay) which is exactly what we want.

      if (now >= dueDate) {
        return acc + p.pendingAmount;
      }
      return acc;
    }, 0);

    const virtualPending = missingMonths.length * netMonthlySalary;

    return Math.max(0, recordedPending + virtualPending);
  }, [payrolls, employee, missingMonths, netMonthlySalary]);

  // Initialize dates on client only to avoid hydration mismatch
  useEffect(() => {
    const now = new Date();
    setSelectedMonth(now.getMonth() + 1);
    setSelectedYear(now.getFullYear());
    setAdvanceDate(now.toISOString().split('T')[0]);
    setNewRecordData(prev => ({
        ...prev,
        month: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    }));
  }, []);

  useEffect(() => {
    const initializeData = async () => {
      window.scrollTo(0, 0);
      setLoading(true);
      // Reset state for new employee
      setEmployee(null);
      setPayrolls([]);
      setAllPayments([]);
      setAttendance([]);
      
      try {
        // Sequential fetch ensures employee balance is correct if payroll triggers auto-deductions
        await fetchPayrollHistory();
        await fetchEmployee();
        
        // Initial attendance fetch
        if (selectedMonth > 0 && selectedYear > 0) {
            await fetchAttendance();
        }
      } finally {
        setLoading(false);
      }
    };

    initializeData();
  }, [id]);

  useEffect(() => {
    if (selectedMonth > 0 && selectedYear > 0) {
        fetchAttendance();
    }
  }, [id, selectedMonth, selectedYear]);

  useEffect(() => {
    if (isAddingRecord && employee) {
        const s = employee.salaryStructure;
        const gross = s ? (s.baseSalary + s.hra + s.allowances - s.pfDeduction - s.otherDeductions) : 0;
        const ded = (employee.advanceBalance && employee.advanceBalance > 0) 
            ? Math.min(employee.advanceBalance, (employee.advanceRepaymentAmount && employee.advanceRepaymentAmount > 0 ? employee.advanceRepaymentAmount : employee.advanceBalance)) 
            : 0;
        
        setNewRecordData(prev => ({
           ...prev,
           calculatedSalary: gross,
           advanceDeduction: ded
        }));
    }
  }, [isAddingRecord, employee]);

  const fetchEmployee = async () => {
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        router.push("/admin/login");
        return;
      }

      const res = await fetch("/api/admin/employees", {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });

      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }

        const json = await res.json();
        if (res.ok && json.success) {
          const found = json.data.employees.find((e: Employee) => e._id === id);
          setEmployee(found || null);
          return found;
        } else {
          toast.error(json.message || json.error || "Failed to fetch employee");
        }
      } catch (err: any) {
        console.error(err);
        toast.error(err.message || "Failed to fetch employee");
      }
      return null;
    };

  const fetchAttendance = async () => {
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const res = await fetch(`/api/admin/attendance?employeeId=${id}&month=${selectedMonth}&year=${selectedYear}`, {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });

      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }

      const json = await res.json();
      if (res.ok && json.success) {
        setAttendance(json.data.attendance || []);
      } else {
        if (!res.ok && json.errors) {
            Object.entries(json.errors).forEach(([field, messages]: [string, any]) => {
                toast.error(`${field}: ${messages[0]}`);
            });
        }
        toast.error(json.message || json.error || "Failed to fetch attendance");
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Failed to fetch attendance");
    }
  };

  const fetchPayrollHistory = async () => {
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const res = await fetch(`/api/admin/payroll?employeeId=${id}`, {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });

      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }

        const json = await res.json();
        if (res.ok && json.success) {
          setPayrolls(json.data || []);
          
          // Extract all individual payments for the transaction list
          const payments: any[] = [];
          (json.data || []).forEach((p: any) => {
              // 1. Add Advance Deduction as a Transaction
              if (p.advanceDeduction && p.advanceDeduction > 0) {
                // Priority for Date: 1. Date of first payment, 2. generatedAt, 3. Month fallback
                const firstPaymentDate = p.paymentHistory && p.paymentHistory.length > 0 ? p.paymentHistory[0].date : null;
                const pMonthDate = new Date(`${p.month}-05`); 
                
                payments.push({
                  amount: p.advanceDeduction,
                  date: firstPaymentDate || (p.generatedAt || pMonthDate.toISOString()),
                  mode: 'Advance Recovery',
                  remark: `Deduction for ${p.month} salary`,
                  month: p.month,
                  payrollId: p._id,
                  isRecovery: true
                });
              }
  
              // 2. Add manual payments
              if (p.paymentHistory) {
                  p.paymentHistory.forEach((h: any) => {
                      payments.push({
                          ...h,
                          month: p.month,
                          payrollId: p._id
                      });
                  });
              }
          });
          setAllPayments(payments.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
  
          // Note: fetchEmployee is now called in the parallel promise chain in initializeData
        } else {
          toast.error(json.message || json.error || "Failed to fetch payroll history");
        }
      } catch (err: any) {
        console.error(err);
        toast.error(err.message || "Failed to fetch payroll history");
      }
    };
  

  const markAttendance = async (day: number, currentStatus?: string) => {
    // Cycle: Present -> Absent -> Half -> Leave -> Present
    const Cycle = ["present", "absent", "half-day", "leave"];
    const nextIndex = currentStatus ? (Cycle.indexOf(currentStatus) + 1) % 4 : 0;
    const newStatus = Cycle[nextIndex];

    const date = new Date(selectedYear, selectedMonth - 1, day);
    // Adjust for timezone offset to ensure the date string sent to API represents local date correctly
    // Actually, simply sending YYYY-MM-DD string is safer, logs usually expect date obj.
    // Let's send ISO string.
    
    // Optimistic Update
    const optimisticRecs = [...attendance];
    const existingIdx = optimisticRecs.findIndex(r => new Date(r.date).getDate() === day);
    if(existingIdx >= 0) {
      optimisticRecs[existingIdx].status = newStatus as any;
    } else {
      optimisticRecs.push({ date: date.toISOString(), status: newStatus as any });
    }
    setAttendance(optimisticRecs);

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const res = await fetch("/api/admin/attendance", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          employeeId: id,
          date: date,
          status: newStatus
        })
      });

      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      // specific toast might be too spammy
    } catch (err) {
      toast.error("Failed to mark attendance");
      fetchAttendance(); // Revert
    }
  };

  const handleAddSalaryRecord = async () => {
    setAddingRecord(true);
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const res = await fetch("/api/admin/payroll", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
            ...newRecordData,
            employeeId: id
        })
      });

      const json = await res.json();
      if(!res.ok) {
        if (json.errors) {
            Object.entries(json.errors).forEach(([field, messages]: [string, any]) => {
                toast.error(`${field}: ${messages[0]}`);
            });
            throw new Error("Validation failed");
        }
        throw new Error(json.error || json.message || "Unknown error");
      }
      
      toast.success("Salary record added!");
      setIsAddingRecord(false);
      fetchPayrollHistory();
    } catch(err: any) {
      if (err.message !== "Validation failed") {
        toast.error(err.message || "Failed to add record");
      }
    } finally {
      setAddingRecord(false);
    }
  };


  const handleEditSalary = async () => {
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const res = await fetch(`/api/admin/employees/${id}`, {
        method: "PATCH",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ 
            salaryStructure: editedSalary,
            advanceRepaymentAmount: employee?.advanceRepaymentAmount,
            revisionRemark: revisionRemark || "Salary structure revised"
        })
      });

      const json = await res.json();
      if (!res.ok) {
        if (json.errors) {
            Object.entries(json.errors).forEach(([field, messages]: [string, any]) => {
                toast.error(`${field}: ${messages[0]}`);
            });
            throw new Error("Validation failed");
        }
        throw new Error(json.message || "Failed update");
      }
      
      toast.success("Salary structure updated!");
      setEmployee(json.data);
      setIsEditingSalary(false);
    } catch(err: any) {
      if (err.message !== "Validation failed") {
        toast.error(err.message || "Failed update");
      }
    }
  };

  const handleEditSlip = async () => {
    if (!editingSlip) return;
    try {
      const token = localStorage.getItem("accessToken");
      const res = await fetch(`/api/admin/payroll/${editingSlip._id}`, {
        method: "PATCH",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ 
          calculatedSalary: parseFloat(slipCalculated),
          advanceDeduction: parseFloat(slipDeduction || "0")
      })
      });

      const json = await res.json();
      if(!res.ok) {
        if (json.errors) {
            Object.entries(json.errors).forEach(([field, messages]: [string, any]) => {
                toast.error(`${field}: ${messages[0]}`);
            });
            throw new Error("Validation failed");
        }
        throw new Error(json.message || "Failed");
      }
      
      toast.success("Slip updated!");
      setEditingSlip(null);
      fetchPayrollHistory();
    } catch(err: any) {
      if (err.message !== "Validation failed") {
        toast.error(err.message || "Failed");
      }
    }
  };

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    try {
      const token = localStorage.getItem("accessToken");
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}` },
        body: formData
      });

      const json = await res.json();
      if (json.success) {
        setPayProofUrl(json.data.url);
        toast.success("File uploaded!");
      } else {
        throw new Error(json.message);
      }
    } catch (err: any) {
      toast.error(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handlePaySalary = async () => {
    if (!payingRecord) return;
    setSubmittingPay(true);
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const res = await fetch(`/api/admin/payroll/${payingRecord._id}/pay`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: parseFloat(payAmount),
          mode: payMode,
          note: payNote,
          proofUrls: payProofUrl ? [payProofUrl] : []
        })
      });

      const json = await res.json();
      if(res.ok) {
        toast.success("Payment Recorded!");
        setPayingRecord(null);
        setPayAmount("");
        setPayNote("");
        setPayProofUrl("");
        fetchPayrollHistory();
      } else {
        if (json.errors) {
            Object.entries(json.errors).forEach(([field, messages]: [string, any]) => {
                toast.error(`${field}: ${messages[0]}`);
            });
        } else {
            toast.error(json.message || json.error || "Failed to record payment");
        }
      }
    } catch(err: any) {
      toast.error(err.message || "Connection error: Failed to record payment");
    } finally {
      setSubmittingPay(false);
    }
  };

  const handleDeleteEmployee = async () => {
    setDeleting(true);
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const res = await fetch(`/api/admin/employees/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const json = await res.json();
      if (res.ok && json.success) {
        toast.success("Employee deleted successfully");
        router.push("/admin/dashboard/employees");
      } else {
        toast.error(json.message || json.error || "Failed to delete employee");
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Connection error: Failed to delete employee");
    } finally {
      setDeleting(false);
      setIsDeleteModalOpen(false);
    }
  };

  const getDaysInMonth = (month: number, year: number) => {
    return new Date(year, month, 0).getDate();
  };

  if (loading || (employee && employee._id !== id)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
        <p className="text-slate-500 font-medium animate-pulse">Loading employee data...</p>
      </div>
    );
  }
  if (!employee) return <div className="p-10 text-center">Employee not found</div>;

  const daysInMonth = getDaysInMonth(selectedMonth, selectedYear);
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const handleGiveAdvance = async () => {
    if (!advanceAmount || parseFloat(advanceAmount) <= 0) {
        toast.error("Enter a valid amount");
        return;
    }
    setSubmittingAdvance(true);
    try {
        const token = localStorage.getItem("accessToken");
        if (!token) return;

        const res = await fetch(`/api/admin/employees/${id}/advance`, {
            method: "POST",
            headers: { 
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                amount: parseFloat(advanceAmount),
                date: advanceDate,
                remark: advanceRemark,
                mode: advanceMode,
                repaymentAmount: advanceRepayment ? parseFloat(advanceRepayment) : undefined
            })
        });

        const json = await res.json();
        if (res.ok && json.success) {
            toast.success("Advance recorded successfully");
            setEmployee(json.data); // Update employee state with new balance
            setAdvanceAmount("");
            setAdvanceRemark("");
            setAdvanceRepayment("");
            setIsAdvanceModalOpen(false);
            await fetchEmployee(); // Force re-fetch to ensure everything is synced
        } else {
            if (json.errors) {
                Object.entries(json.errors).forEach(([field, messages]: [string, any]) => {
                    toast.error(`${field}: ${messages[0]}`);
                });
            } else {
                toast.error(json.message || json.error || "Failed to record advance");
            }
        }
    } catch (err: any) {
        toast.error(err.message || "Connection error: Failed to record advance");
    } finally {
        setSubmittingAdvance(false);
    }
  };

  const handleUpdateRepayment = async () => {
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const res = await fetch(`/api/admin/employees/${id}`, {
        method: "PATCH",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ 
            advanceRepaymentAmount: parseFloat(newRepaymentAmount || "0")
        })
      });

      const json = await res.json();
      if(res.ok) {
        toast.success("Repayment amount updated!");
        setEmployee(json.data);
        setIsEditingRepayment(false);
        fetchPayrollHistory(); // Sync all pending payrolls with new policy
      } else {
        if (json.errors) {
            Object.entries(json.errors).forEach(([field, messages]: [string, any]) => {
                toast.error(`${field}: ${messages[0]}`);
            });
        } else {
            toast.error(json.message || json.error || "Failed to update repayment amount");
        }
      }
    } catch(err: any) {
      toast.error(err.message || "Connection error: Failed to update repayment");
    }
  };

  const handleEditPayment = async () => {
    if (!editingPayment) return;
    setSubmittingPay(true);
    try {
        const token = localStorage.getItem("accessToken");
        const res = await fetch("/api/admin/payroll/transaction", {
            method: "PATCH",
            headers: { 
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                payrollId: editingPayment.payrollId,
                transactionId: editingPayment.transaction._id,
                amount: parseFloat(editPayAmount),
                mode: editPayMode,
                date: editPayDate,
                reference: editPayNote,
                remark: editPayNote,
                proofUrls: editPayProof ? [editPayProof] : []
            })
        });

        const json = await res.json();
        if (res.ok) {
            toast.success("Payment updated successfully");
            setEditingPayment(null);
            fetchPayrollHistory();
            setViewRecord(null); 
        } else {
            if (json.errors) {
                Object.entries(json.errors).forEach(([field, messages]: [string, any]) => {
                    toast.error(`${field}: ${messages[0]}`);
                });
            } else {
                toast.error(json.message || json.error || "Failed to update payment");
            }
        }
    } catch (err: any) {
        toast.error(err.message || "Connection error: Failed to update payment");
    } finally {
        setSubmittingPay(false);
    }
  };

  const openEditPayment = (payrollId: string, tx: any) => {
      setEditingPayment({ payrollId, transaction: tx });
      setEditPayAmount(tx.amount.toString());
      setEditPayMode(tx.mode || 'bank');
      setEditPayNote(tx.transactionId || tx.remark || '');
      setEditPayDate(tx.date ? new Date(tx.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]);
      setEditPayProof(tx.proofUrls?.[0] || '');
  };

  const getDayStatus = (day: number) => {
    const found = attendance.find(r => new Date(r.date).getDate() === day);
    return found?.status;
  };


  return (
    <div className="p-6 space-y-6  animate-in fade-in duration-500 min-h-screen">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-4 bg-white dark:bg-[#040E2A] p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-xl shrink-0">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1 min-w-0">
            <div className="flex flex-col gap-1 mb-1">
               <span className="text-[10px] uppercase font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded-full w-fit border border-emerald-100 dark:border-emerald-800">
                  Per Day: ₹{(netMonthlySalary / new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate()).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
               </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
               <h1 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white truncate">{employee.firstName} {employee.lastName}</h1>
               <Badge variant={employee.status === 'active' ? 'default' : 'secondary'}>{employee.status}</Badge>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500 mt-1">
               <span className="flex items-center gap-1"><Briefcase className="w-4 h-4" /> {employee.designation}</span>
               <span className="flex items-center gap-1"><User className="w-4 h-4" /> {employee.department}</span>
               <span className="flex items-center gap-1"><Calendar className="w-4 h-4" /> Joined: {new Date(employee.joinDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 md:gap-3 lg:ml-auto">
            {/* <Button 
                variant="outline"
                className="flex-1 sm:flex-none font-bold gap-2 border-blue-200 dark:border-blue-800 text-blue-600 hover:bg-blue-50 h-9 px-3 md:h-10 md:px-4 text-xs md:text-sm"
                onClick={() => {
                    const netSalary = employee ? employee.salaryStructure.baseSalary + employee.salaryStructure.hra + employee.salaryStructure.allowances - employee.salaryStructure.pfDeduction - employee.salaryStructure.otherDeductions : 0;
                    
                    let defaultDeduction = 0;
                    if (employee?.advanceBalance && employee.advanceBalance > 0 && employee.advanceRepaymentAmount) {
                         defaultDeduction = Math.min(employee.advanceBalance, employee.advanceRepaymentAmount);
                    }

                    setNewRecordData({
                        month: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`,
                        totalDays: 30,
                        presentDays: 30,
                        leaveDays: 0,
                        absentDays: 0,
                        calculatedSalary: netSalary,
                        advanceDeduction: defaultDeduction
                    });
                    setIsAddingRecord(true);
                }}
            >
                <Plus className="w-4 h-4" /> <span>ADD RECORD</span>
            </Button> */}
            {/* <Button 
                className="flex-1 sm:flex-none bg-emerald-600 hover:bg-emerald-500 font-bold gap-2 shadow-lg shadow-emerald-500/20 h-9 px-3 md:h-10 md:px-4 text-xs md:text-sm"
                onClick={() => {
                    const firstPending = [...payrolls].sort((a,b) => a.month.localeCompare(b.month)).find(p => p.status !== 'paid');
                    if(firstPending) {
                        setPayingRecord(firstPending);
                        setPayAmount(firstPending.pendingAmount.toString());
                    } else {
                        toast.info("No pending slips found. Add a new monthly record first to enable payment.");
                    }
                }}
            >
                <DollarSign className="w-4 h-4" /> <span>PAY SALARY</span>
            </Button> */}
            <Button 
                variant="default"
                className="flex-1 sm:flex-none bg-purple-600 hover:bg-purple-500 font-bold gap-2 shadow-lg shadow-purple-500/20 h-9 px-3 md:h-10 md:px-4 text-xs md:text-sm"
                onClick={() => setIsAdvanceModalOpen(true)}
            >
                <Briefcase className="w-4 h-4" /> <span>ADVANCE</span>
            </Button>
            <Button 
                variant="outline"
                className="border-red-200 dark:border-red-900/30 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 h-9 px-3 md:h-10 md:px-4"
                onClick={() => setIsDeleteModalOpen(true)}
            >
                <Trash2 className="w-4 h-4" />
            </Button>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 h-auto gap-1 bg-slate-100 dark:bg-slate-900 p-1">
          <TabsTrigger value="overview" className="text-[10px] sm:text-xs md:text-sm px-2 sm:px-3 md:px-4 py-2 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800">Overview</TabsTrigger>
          {/* <TabsTrigger value="attendance" className="text-[10px] sm:text-xs md:text-sm px-2 sm:px-3 md:px-4 py-2 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800">Attendance</TabsTrigger> */}
          <TabsTrigger value="payroll" className="text-[10px] sm:text-xs md:text-sm px-2 sm:px-3 md:px-4 py-2 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800">Payroll</TabsTrigger>
          <TabsTrigger value="advances" className="text-[10px] sm:text-xs md:text-sm px-2 sm:px-3 md:px-4 py-2 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800">Advances</TabsTrigger>
        </TabsList>

        {/* OVERVIEW TAB */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
             <Card className="bg-emerald-500 text-white border-0">
                <CardContent className="p-6">
                   <p className="text-sm font-medium opacity-80 uppercase tracking-wider">Total Received</p>
                   <h3 className="text-3xl font-black mt-1">₹{payrolls.reduce((acc, p) => acc + p.paidAmount, 0).toLocaleString()}</h3>
                </CardContent>
             </Card>
              <Card className="bg-orange-500 text-white border-0 relative overflow-hidden">
                <CardContent className="p-6">
                   <p className="text-sm font-medium opacity-80 uppercase tracking-wider">Salary Pending</p>
                   <div className="flex items-center justify-between mt-1">
                         <h2 className="text-3xl font-black">
                             {salaryPending !== null ? `₹${salaryPending.toLocaleString('en-IN')}` : "—"}
                         </h2>
                   </div>
                   {missingMonths.length > 0 && (
                       <p className="text-[10px] bg-white/20 px-2 py-1 rounded inline-block mt-2">
                           Includes {missingMonths.length} missing months
                       </p>
                   )}
                </CardContent>
             </Card>
             <Card className="bg-purple-600 text-white border-0">
                <CardContent className="p-6">
                   <p className="text-sm font-medium opacity-80 uppercase tracking-wider">Advance Balance</p>
                   <h3 className="text-3xl font-black mt-1">₹{(employee.advanceBalance || 0).toLocaleString()}</h3>
                   <div className="flex items-center justify-between gap-1 mt-2">
                        <span className="opacity-80 text-[10px] uppercase font-bold flex items-center gap-1">
                            <Briefcase className="w-3 h-3" />
                            Repay: ₹{(employee.advanceRepaymentAmount || 0).toLocaleString()}/mo
                        </span>
                        {/* <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-5 w-5 hover:bg-white/20 text-white rounded-full"
                            onClick={() => {
                                setNewRepaymentAmount((employee.advanceRepaymentAmount || 0).toString());
                                setIsEditingRepayment(true);
                            }}
                        >
                            <Edit className="w-3 h-3" />
                        </Button> */}
                   </div>
                </CardContent>
             </Card>
             <Card className="bg-blue-600 text-white border-0">
                <CardContent className="p-6">
                   <div className="flex justify-between items-start">
                       <p className="text-sm font-medium opacity-80 uppercase tracking-wider">Net Monthly Salary</p>
                       {/* <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6 text-white hover:bg-white/20"
                            onClick={() => {
                                setEditedSalary({...employee?.salaryStructure});
                                setIsEditingSalary(true);
                            }}
                            title="Revision Structure"
                       >
                           <Edit className="w-3 h-3" />
                       </Button> */}
                   </div>
                   <h3 className="text-3xl font-black mt-1">
                       ₹{netMonthlySalary.toLocaleString('en-IN')}
                   </h3>
                   {payrolls.length > 0 && Math.abs((payrolls[0].calculatedSalary + (payrolls[0].advanceDeduction || 0)) - (employee.salaryStructure.baseSalary + employee.salaryStructure.hra + employee.salaryStructure.allowances - employee.salaryStructure.pfDeduction - employee.salaryStructure.otherDeductions)) > 1 && (
                       <p className="text-[10px] font-black mt-3 bg-yellow-400 text-blue-900 px-2 py-0.5 rounded-full w-fit">
                           Note: {payrolls[0].month} Gross overridden to ₹{(payrolls[0].calculatedSalary + (payrolls[0].advanceDeduction || 0)).toLocaleString()}
                       </p>
                   )}
                </CardContent>
             </Card>
          </div>


          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle>Salary Structure</CardTitle>
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-blue-600 font-bold gap-2"
                onClick={() => {
                    setEditedSalary({...employee?.salaryStructure});
                    setIsEditingSalary(true);
                }}
              >
                  <Edit className="w-4 h-4" /> REVISE SALARY
              </Button>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Earnings (Monthly)
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between p-2 rounded bg-slate-50 dark:bg-slate-900">
                      <span>Base Salary</span>
                      <span className="font-medium">₹{employee.salaryStructure.baseSalary.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between p-2 rounded bg-slate-50 dark:bg-slate-900">
                      <span>HRA</span>
                      <span className="font-medium">₹{employee.salaryStructure.hra.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between p-2 rounded bg-slate-50 dark:bg-slate-900">
                      <span>Allowances</span>
                      <span className="font-medium">₹{employee.salaryStructure.allowances.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-red-500" /> Deductions
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between p-2 rounded bg-slate-50 dark:bg-slate-900">
                      <span>PF / Tax</span>
                      <span className="font-medium text-red-600">-₹{employee.salaryStructure.pfDeduction.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between p-2 rounded bg-slate-50 dark:bg-slate-900">
                      <span>Other</span>
                      <span className="font-medium text-red-600">-₹{employee.salaryStructure.otherDeductions.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between p-2 rounded bg-purple-50 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-800/30">
                      <span className="text-purple-600 font-bold">Advance Repay (Monthly)</span>
                      <span className="font-bold text-purple-600">₹{(employee.advanceRepaymentAmount || 0).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-lg font-bold">
                  <span className="text-slate-600 dark:text-slate-400">Net Monthly Salary (Standard)</span>
                  <span className="text-blue-600">₹{netMonthlySalary.toLocaleString('en-IN')}</span>
              </div>
            </CardContent>
          </Card>

          {employee.salaryHistory && employee.salaryHistory.length > 0 && (
            <Card className="border-slate-200 dark:border-slate-800">
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                        <History className="w-4 h-4 text-slate-400" /> Revision History
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {employee.salaryHistory.slice().reverse().map((rev, idx) => (
                            <div key={idx} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                                <div>
                                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                                        ₹{(rev.salaryStructure.baseSalary + rev.salaryStructure.hra + rev.salaryStructure.allowances - rev.salaryStructure.pfDeduction - rev.salaryStructure.otherDeductions).toLocaleString()} 
                                        <span className="ml-2 font-normal text-slate-500">at the time of revision</span>
                                    </p>
                                    <p className="text-[10px] text-slate-500 mt-1">{rev.remark}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{new Date(rev.revisedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                                    <Badge variant="outline" className="text-[9px] mt-1 h-4">ARCHIVED</Badge>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
          )}

          <div className="space-y-4 pt-2">
            <h3 className="text-lg font-bold flex items-center gap-2 text-slate-900 dark:text-white">
              <Clock className="w-5 h-5 text-blue-500" /> Recent Salary Payments
            </h3>
            <div className="md:hidden space-y-3">
              {allPayments.length === 0 ? (
                <div className="text-center py-8 text-slate-500 font-medium bg-white dark:bg-[#040E2A] rounded-xl border border-slate-200 dark:border-slate-800">No payment records found.</div>
              ) : (
                allPayments.slice(0, 5).map((pmt, idx) => (
                  <div key={idx} className={cn(
                    "p-4 rounded-xl border bg-white dark:bg-[#040E2A] space-y-2",
                    pmt.isRecovery ? "border-purple-200 dark:border-purple-800/50 bg-purple-50/10" : "border-slate-200 dark:border-slate-800"
                  )}>
                    <div className="flex justify-between items-start">
                      <div className="text-xs font-bold text-slate-500">
                        {pmt.date ? new Date(pmt.date).toLocaleDateString() : 'N/A'}
                      </div>
                      <Badge 
                        variant="outline" 
                        className={cn(
                            "capitalize text-[10px]",
                            pmt.isRecovery ? "bg-purple-50 text-purple-600 border-purple-200" : ""
                        )}
                      >
                        {pmt.mode || 'other'}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-end">
                      <div>
                        <div className="text-[10px] text-slate-400 font-medium">Reference</div>
                        <div className="text-xs font-medium truncate max-w-[150px]">{pmt.transactionId || pmt.remark || '-'}</div>
                      </div>
                      <div className={cn("font-bold text-lg", pmt.isRecovery ? "text-purple-600" : "text-emerald-600")}>
                        {pmt.isRecovery ? `(Ded) ₹${pmt.amount.toLocaleString()}` : `₹${pmt.amount.toLocaleString()}`}
                      </div>
                      {!pmt.isRecovery && (
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="h-7 text-xs border-slate-200 text-slate-500 hover:text-blue-600 hover:bg-blue-50"
                            onClick={() => {
                                if (pmt.payrollId) openEditPayment(pmt.payrollId, pmt);
                            }}
                          >
                             <Edit className="w-3 h-3 mr-1" /> Edit
                          </Button>
                      )}
                    </div>
                    {pmt.proofUrls && pmt.proofUrls.length > 0 && (
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                        <a href={pmt.proofUrls[0]} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-blue-500 text-[10px] font-bold">
                          <ExternalLink className="w-3 h-3" /> VIEW RECEIPT
                        </a>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <Card className="hidden md:block border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <Table>
                  <TableHeader className="bg-slate-50 dark:bg-slate-900/40">
                      <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Mode</TableHead>
                          <TableHead>Reference</TableHead>
                          <TableHead className="text-right">Receipt</TableHead>
                      </TableRow>
                  </TableHeader>
                  <TableBody>
                      {allPayments.length === 0 ? (
                          <TableRow><TableCell colSpan={5} className="text-center py-8 text-slate-500 font-medium">No payment records found.</TableCell></TableRow>
                      ) : (
                          allPayments.slice(0, 10).map((pmt, idx) => (
                              <TableRow key={idx} className={cn(pmt.isRecovery && "bg-purple-50/30 dark:bg-purple-900/5")}>
                                  <TableCell className="text-xs font-bold text-slate-600 dark:text-slate-400">
                                      {pmt.date ? new Date(pmt.date).toLocaleDateString() : 'N/A'}
                                  </TableCell>
                                  <TableCell className={cn("font-bold", pmt.isRecovery ? "text-purple-600" : "text-emerald-600")}>
                                      {pmt.isRecovery ? `(Ded) ₹${pmt.amount.toLocaleString()}` : `₹${pmt.amount.toLocaleString()}`}
                                  </TableCell>
                                  <TableCell>
                                      <Badge 
                                          variant="outline" 
                                          className={cn(
                                              "capitalize text-[10px]",
                                              pmt.isRecovery ? "bg-purple-50 text-purple-600 border-purple-200" : ""
                                          )}
                                      >
                                          {pmt.mode || 'other'}
                                      </Badge>
                                  </TableCell>
                                  <TableCell className="text-[10px] text-slate-500 font-medium truncate max-w-[150px]">{pmt.transactionId || pmt.remark || '-'}</TableCell>
                                  <TableCell className="text-right">
                                      {pmt.proofUrls && pmt.proofUrls.length > 0 && (
                                          <a href={pmt.proofUrls[0]} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 inline-block">
                                              <ExternalLink className="w-3 h-3" />
                                          </a>
                                      )}
                                      {pmt.isRecovery && <span className="text-[9px] font-bold text-purple-400 uppercase">Recovery</span>}
                                      {!pmt.isRecovery && (
                                          <Button 
                                            variant="ghost" 
                                            size="sm" 
                                            className="h-7 w-auto px-2 py-0 text-slate-500 hover:text-blue-500 ml-2"
                                             onClick={() => {
                                                if (pmt.payrollId) openEditPayment(pmt.payrollId, pmt);
                                            }}
                                          >
                                             <Edit className="w-3 h-3 mr-1" /> Edit
                                          </Button>
                                      )}
                                  </TableCell>
                              </TableRow>
                          ))
                      )}
                  </TableBody>
              </Table>
            </Card>
          </div>
        </TabsContent>

        {/* ATTENDANCE TAB */}
        <TabsContent value="attendance" className="space-y-6">
          <Card className="border-slate-200 dark:border-slate-800">
             <CardHeader className="flex flex-row items-center justify-between">
               <CardTitle className="flex items-center gap-2">
                 <Calendar className="w-5 h-5" />
                 Attendance Log
               </CardTitle>
                 <div className="flex items-center gap-2">
                 <Select value={String(selectedMonth)} onValueChange={(v: string) => setSelectedMonth(Number(v))}>
                    <SelectTrigger className="w-[140px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 12 }, (_, i) => (
                        <SelectItem key={i + 1} value={String(i + 1)}>
                          {new Date(0, i).toLocaleString('default', { month: 'long' })}
                        </SelectItem>
                      ))}
                    </SelectContent>
                 </Select>
                 <Select value={String(selectedYear)} onValueChange={(v: string) => setSelectedYear(Number(v))}>
                    <SelectTrigger className="w-[100px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="2024">2024</SelectItem>
                      <SelectItem value="2025">2025</SelectItem>
                      <SelectItem value="2026">2026</SelectItem>
                    </SelectContent>
                 </Select>
               </div>
             </CardHeader>
              <CardContent className="p-0 md:p-6 overflow-hidden">
                <div className="overflow-x-auto p-4">
                  <div className="grid grid-cols-7 gap-2 min-w-[700px]">
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
                      <div key={d} className="text-center text-xs font-bold text-slate-400 py-2">{d}</div>
                    ))}
                    {/* Empty cells for start of month offset logic omitted for brevity, simple list */}
                    {/* Better: Just a grid of days 1..30/31 without exact day-of-week alignment for speed, 
                        or use date.getDay() to offset. Let's do a simple offset. */
                    Array.from({ length: new Date(selectedYear, selectedMonth - 1, 1).getDay() }).map((_, i) => (
                        <div key={`empty-${i}`} className="h-24" />
                    ))
                    }
                    {daysArray.map(day => {
                      const status = getDayStatus(day);
                      const isToday = new Date().getDate() === day && new Date().getMonth() + 1 === selectedMonth && new Date().getFullYear() === selectedYear;
                      
                      return (
                        <div 
                          key={day} 
                          onClick={() => markAttendance(day, status)}
                          className={cn(
                            "h-24 border rounded-lg p-2 cursor-pointer transition-all hover:ring-2 hover:ring-blue-500 relative bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800",
                            status === 'present' ? "bg-emerald-50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-800" :
                            status === 'absent' ? "bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800" :
                            status === 'leave' ? "bg-orange-50 dark:bg-orange-900/10 border-orange-200 dark:border-orange-800" :
                            status === 'half-day' ? "bg-blue-50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800" : ""
                          )}
                        >
                          <span className={cn("text-sm font-semibold", isToday ? "bg-blue-600 text-white w-6 h-6 rounded-full flex items-center justify-center -ml-1 -mt-1" : "")}>{day}</span>
                          {status && (
                            <div className="mt-2 text-xs font-medium capitalize flex flex-col gap-1">
                              <span className={cn(
                                "px-2 py-0.5 rounded-full inline-block text-center",
                                status === 'present' ? "text-emerald-700 bg-emerald-100 dark:bg-emerald-900 dark:text-emerald-300" :
                                status === 'absent' ? "text-red-700 bg-red-100 dark:bg-red-900 dark:text-red-300" :
                                "text-slate-700 bg-slate-100 dark:bg-slate-800"
                              )}>
                                {status}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="flex gap-4 mt-6 text-xs text-slate-500 justify-center">
                   <div className="flex items-center gap-2"><div className="w-3 h-3 bg-emerald-100 border border-emerald-300 rounded" /> Present</div>
                   <div className="flex items-center gap-2"><div className="w-3 h-3 bg-red-100 border border-red-300 rounded" /> Absent</div>
                   <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-100 border border-blue-300 rounded" /> Half-Day</div>
                   <div className="flex items-center gap-2"><div className="w-3 h-3 bg-orange-100 border border-orange-300 rounded" /> Leave</div>
                </div>
             </CardContent>
          </Card>
        </TabsContent>

        {/* PAYROLL TAB */}
        <TabsContent value="payroll" className="space-y-6">
           <div className="flex justify-between items-center">
             <h2 className="text-xl font-semibold">Payroll History (salary_records)</h2>
             {/* <Button 
                onClick={() => setIsAddingRecord(true)} 
                className="bg-blue-600 hover:bg-blue-500 gap-2"
             >
               <Plus className="w-4 h-4" /> Add Record Manually
             </Button> */}
           </div>
           
           {missingMonths.length > 0 && (
               <div className="bg-orange-50 dark:bg-orange-900/10 border border-orange-200 dark:border-orange-800 rounded-lg p-4 flex items-start gap-3">
                   <AlertTriangle className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
                   <div>
                       <h4 className="font-bold text-orange-800 dark:text-orange-400">Missing Payroll Records</h4>
                       <p className="text-sm text-orange-700 dark:text-orange-500 mt-1">
                           No salary records found for the following completed months: <strong>{missingMonths.join(", ")}</strong>.
                           Ensure you generate these records to track payments accurately.
                       </p>
                   </div>
               </div>
           )}

           <div className="md:hidden space-y-4">
              {payrolls.length === 0 ? (
                <div className="text-center py-8 text-slate-500 font-medium bg-white dark:bg-[#040E2A] rounded-xl border border-slate-200 dark:border-slate-800">No payroll records found</div>
              ) : (
                payrolls.map(pay => (
                  <Card key={pay._id} className="bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800 overflow-hidden">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-bold text-lg">{pay.month}</div>
                          <div className="text-[10px] text-slate-500 uppercase font-bold">Generated: {new Date(pay.generatedAt).toLocaleDateString()}</div>
                        </div>
                        {(() => {
                           const isPaid = pay.status === 'paid' || pay.pendingAmount <= 0.01;
                           const isPartiallyPaid = pay.status === 'partially_paid' || (pay.paidAmount > 0.01 && !isPaid);
                           
                           return (
                             <Badge 
                                variant={isPaid ? 'default' : 'outline'} 
                                className={cn(
                                    isPaid ? 'bg-emerald-500 hover:bg-emerald-600' : 
                                    isPartiallyPaid ? 'text-blue-500 border-blue-500' :
                                    'text-orange-500 border-orange-500'
                                )}
                             >
                               {isPaid ? 'paid' : isPartiallyPaid ? 'partially paid' : 'pending'}
                             </Badge>
                           );
                         })()}
                      </div>

                      <div className="grid grid-cols-2 gap-4 py-2 border-y border-slate-100 dark:border-slate-800">
                        <div className="space-y-1">
                          <p className="text-[10px] text-slate-500 uppercase font-bold">Attendance</p>
                          <p className="text-xs font-medium">
                            <span className="text-emerald-600">{pay.presentDays}P</span> / 
                            <span className="text-orange-600"> {pay.leaveDays}L</span> / 
                            <span className="text-red-500"> {pay.absentDays}A</span>
                          </p>
                        </div>
                        <div className="space-y-1 text-right">
                          <p className="text-[10px] text-slate-500 uppercase font-bold">Net Payable</p>
                          <p className="font-bold text-slate-900 dark:text-white">₹{pay.calculatedSalary.toLocaleString()}</p>
                        </div>
                      </div>

                      <div className="flex justify-between items-center pt-2">
                        <div className="flex gap-2">
                          <p className="text-[10px] text-emerald-600 font-bold">Paid: ₹{pay.paidAmount.toLocaleString()}</p>
                          <p className="text-[10px] text-orange-600 font-bold">Due: ₹{pay.pendingAmount.toLocaleString()}</p>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-blue-500"
                              onClick={() => setViewRecord(pay)}
                          >
                              <Eye className="w-4 h-4" />
                          </Button>
                          <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-amber-500"
                              onClick={() => {
                                  setEditingSlip(pay);
                                  setSlipCalculated(pay.calculatedSalary.toString());
                                  setSlipDeduction((pay.advanceDeduction || 0).toString());
                              }}
                          >
                              <Edit className="w-4 h-4" />
                          </Button>
                              <Button 
                                  size="sm" 
                                  className={cn("text-[10px] h-7 px-3", pay.status === 'paid' ? "bg-slate-800" : "bg-emerald-600")}
                                  onClick={() => {
                                  setPayingRecord(pay);
                                  setPayAmount(pay.pendingAmount > 0 ? pay.pendingAmount.toString() : "");
                                  }}
                              >
                                  {pay.status === 'paid' ? "ADD PAY" : "PAY"}
                              </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>

            <Card className="hidden md:block border-slate-200 dark:border-slate-800">
              <Table>
                 <TableHeader>
                   <TableRow>
                     <TableHead>Period</TableHead>
                     {/* <TableHead>Days (P/L/A)</TableHead> */}
                     <TableHead className="text-blue-600">Gross</TableHead>
                     <TableHead className="text-purple-600">Ded.</TableHead>
                     <TableHead className="font-bold">Net Payable</TableHead>
                     <TableHead>Paid</TableHead>
                     <TableHead>Pending</TableHead>
                     <TableHead>Status</TableHead>
                     <TableHead className="text-right">Joining Date</TableHead>
                     <TableHead className="text-right">Generated</TableHead>
                     <TableHead className="text-right">Actions</TableHead>
                   </TableRow>
                 </TableHeader>
                <TableBody>
                  {payrolls.length === 0 ? (
                    <TableRow><TableCell colSpan={11} className="text-center py-6 text-slate-500">No payroll records found</TableCell></TableRow>
                  ) : (
                    payrolls.map(pay => (
                      <TableRow key={pay._id}>
                        <TableCell className="font-bold">
                          {pay.month}
                        </TableCell>
                        {/* <TableCell className="text-xs">
                           <span className="text-emerald-600 font-bold">{pay.presentDays}P</span> / 
                           <span className="text-orange-600 font-bold"> {pay.leaveDays}L</span> / 
                           <span className="text-red-500 font-bold"> {pay.absentDays}A</span>
                        </TableCell> */}
                         <TableCell className="font-medium text-slate-500">₹{((pay.calculatedSalary || 0) + (pay.advanceDeduction || 0)).toLocaleString()}</TableCell>
                         <TableCell className="font-medium text-purple-600">
                           {pay.advanceDeduction && pay.advanceDeduction > 0 ? `-₹${pay.advanceDeduction.toLocaleString()}` : "₹0"}
                         </TableCell>
                         <TableCell className="font-bold text-slate-900 dark:text-white">₹{pay.calculatedSalary.toLocaleString()}</TableCell>
                         <TableCell className="font-medium text-emerald-600">₹{pay.paidAmount.toLocaleString()}</TableCell>
                         <TableCell className="font-medium text-orange-600">₹{pay.pendingAmount.toLocaleString()}</TableCell>
                         <TableCell>
                           {(() => {
                             const isPaid = pay.status === 'paid' || pay.pendingAmount <= 0.01;
                             const isPartiallyPaid = pay.status === 'partially_paid' || (pay.paidAmount > 0.01 && !isPaid);
                             
                             return (
                               <Badge 
                                  variant={isPaid ? 'default' : 'outline'} 
                                  className={cn(
                                      isPaid ? 'bg-emerald-500 hover:bg-emerald-600' : 
                                      isPartiallyPaid ? 'text-blue-500 border-blue-500' :
                                      'text-orange-500 border-orange-500'
                                  )}
                               >
                                 {isPaid ? 'paid' : isPartiallyPaid ? 'partially paid' : 'pending'}
                               </Badge>
                             );
                           })()}
                         </TableCell>
                        <TableCell className="text-right text-slate-500 text-[10px] uppercase font-bold tracking-tighter">
                          {employee?.joinDate ? new Date(employee.joinDate).toLocaleDateString() : '-'}
                        </TableCell>
                        <TableCell className="text-right text-slate-500 text-[10px] uppercase font-bold tracking-tighter">
                          {new Date(pay.generatedAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                             <Button 
                                 variant="ghost" 
                                 size="icon" 
                                 className="h-7 w-7 text-blue-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                                 onClick={() => setViewRecord(pay)}
                                 title="View Math"
                             >
                                 <Eye className="w-4 h-4" />
                             </Button>
                             <Button 
                                 variant="ghost" 
                                 size="icon" 
                                 className="h-7 w-7 text-amber-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20"
                                 onClick={() => {
                                     setEditingSlip(pay);
                                     setSlipCalculated(pay.calculatedSalary.toString());
                                     setSlipDeduction((pay.advanceDeduction || 0).toString());
                                 }}
                                 title="Edit Slip"
                             >
                                 <Edit className="w-4 h-4" />
                             </Button>
                              <Button 
                                  size="sm" 
                                  className={cn("hover:bg-emerald-500 text-[10px] h-7 px-2 bg-emerald-600")}
                                  onClick={() => {
                                    setPayingRecord(pay);
                                    setPayAmount(pay.pendingAmount > 0 ? pay.pendingAmount.toString() : "");
                                  }}
                                  disabled={pay.status === 'paid'}
                                  >
                                  {"PAY"}
                              </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
        </TabsContent>

        <TabsContent value="advances" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="bg-purple-600 text-white border-0">
                    <CardContent className="p-6">
                        <div className="flex justify-between items-start">
                            <div className="space-y-1">
                                <p className="text-sm font-medium opacity-80 uppercase tracking-wider">Total Advance Balance</p>
                                <h3 className="text-3xl font-black mt-1">₹{(employee.advanceBalance || 0).toLocaleString()}</h3>
                                <p className="text-xs mt-2 opacity-80">
                                    Repayment: ₹{(employee.advanceRepaymentAmount || 0).toLocaleString()}/month
                                </p>
                            </div>
                            {/* <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-white/50 hover:text-white hover:bg-white/10"
                                onClick={() => {
                                    setNewRepaymentAmount(String(employee.advanceRepaymentAmount || 0));
                                    setIsEditingRepayment(true);
                                }}
                            >
                                <Settings className="w-4 h-4" />
                            </Button> */}
                        </div>
                    </CardContent>
                </Card>
                <Card className="border-slate-200 dark:border-slate-800">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-base">Advance Policy</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ul className="text-sm space-y-2 text-slate-500">
                            <li>• Advances are deducted automatically from future salaries.</li>
                            <li>• Deduction is capped at the monthly repayment limit or total salary.</li>
                            <li>• You can manually adjust the balance by giving more or recovering via payroll.</li>
                        </ul>
                    </CardContent>
                </Card>
            </div>

            <Card className="border-slate-200 dark:border-slate-800">
                <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                        <History className="w-4 h-4 text-purple-500" /> Advance History
                    </CardTitle>
                </CardHeader>
            <div className="md:hidden space-y-3 p-4">
                {employee.advanceHistory && employee.advanceHistory.length > 0 ? (
                    employee.advanceHistory.slice().reverse().map((adv, idx) => (
                        <Card key={idx} className="border-slate-200 dark:border-slate-800">
                            <CardContent className="p-4 space-y-2">
                                <div className="flex justify-between items-start">
                                    <div className="text-xs font-bold text-slate-500">
                                        {(() => {
                                            if (adv.type === 'recovered' && (adv.remark?.toLowerCase().includes('deduction for') || adv.remark?.toLowerCase().includes('auto-deduction'))) {
                                                const match = adv.remark.match(/\d{4}-\d{2}/);
                                                if (match) return new Date(`${match[0]}-05`).toLocaleDateString();
                                            }
                                            return new Date(adv.date).toLocaleDateString();
                                        })()}
                                    </div>
                                    <Badge variant={adv.type === 'given' ? 'default' : 'outline'} className={adv.type === 'given' ? 'bg-purple-500' : 'text-emerald-600 border-emerald-200'}>
                                        {adv.type === 'given' ? 'Issued' : 'Recovered'}
                                    </Badge>
                                </div>
                                <div className="flex justify-between items-center">
                                    <div className="text-xs text-slate-400 font-bold uppercase">{adv.mode || '-'}</div>
                                    <div className={cn("font-bold text-lg", adv.type === 'given' ? "text-slate-900 dark:text-white" : "text-emerald-600")}>
                                        {adv.type === 'given' ? '+' : '-'}₹{adv.amount.toLocaleString()}
                                    </div>
                                </div>
                                {adv.remark && <p className="text-[10px] text-slate-500 italic border-t border-slate-100 dark:border-slate-800 pt-2">"{adv.remark}"</p>}
                            </CardContent>
                        </Card>
                    ))
                ) : (
                    <div className="text-center py-8 text-slate-500 font-medium">No advance history found</div>
                )}
            </div>

            <div className="hidden md:block overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Amount</TableHead>
                            <TableHead>Mode</TableHead>
                            <TableHead>Remark</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {employee.advanceHistory && employee.advanceHistory.length > 0 ? (
                            employee.advanceHistory.slice().reverse().map((adv, idx) => (
                                <TableRow key={idx}>
                                    <TableCell className="font-medium text-slate-500">
                                        {(() => {
                                            if (adv.type === 'recovered' && (adv.remark?.toLowerCase().includes('deduction for') || adv.remark?.toLowerCase().includes('auto-deduction'))) {
                                                const match = adv.remark.match(/\d{4}-\d{2}/);
                                                if (match) return new Date(`${match[0]}-05`).toLocaleDateString();
                                            }
                                            return new Date(adv.date).toLocaleDateString();
                                        })()}
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant={adv.type === 'given' ? 'default' : 'outline'} className={adv.type === 'given' ? 'bg-purple-500' : 'text-emerald-600 border-emerald-200'}>
                                            {adv.type === 'given' ? 'Issued' : 'Recovered'}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className={cn("font-bold", adv.type === 'given' ? "text-slate-900 dark:text-white" : "text-emerald-600")}>
                                        {adv.type === 'given' ? '+' : '-'}₹{adv.amount.toLocaleString()}
                                    </TableCell>
                                    <TableCell className="text-[10px] uppercase font-bold text-slate-400">
                                        {adv.mode || '-'}
                                    </TableCell>
                                    <TableCell className="text-slate-500 text-xs italic">{adv.remark}</TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-8 text-slate-500">No advance history found</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
            </Card>
        </TabsContent>
      </Tabs>

      {/* Delete Confirmation Modal */}
      <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
        <DialogContent className="bg-white dark:bg-[#040E2A] border-red-500/30">
          <DialogHeader>
            <DialogTitle className="text-red-500 flex items-center gap-2">
              <Trash2 className="w-5 h-5" /> Delete Employee
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Are you sure you want to delete <b>{employee.firstName} {employee.lastName}</b>? 
              This action is irreversible and will delete all their attendance records and payroll history.
            </p>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="ghost" onClick={() => setIsDeleteModalOpen(false)}>Cancel</Button>
            <Button 
              onClick={handleDeleteEmployee} 
              disabled={deleting}
              className="bg-red-600 hover:bg-red-500 text-white"
            >
              {deleting ? "Deleting..." : "Permanently Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    {/* PAY MODAL */}
      <Dialog open={!!payingRecord} onOpenChange={(o: boolean) => !o && setPayingRecord(null)}>
        <DialogContent className="bg-white dark:bg-[#040E2A]">
          <DialogHeader>
            <DialogTitle>Pay Salary - {payingRecord?.month}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-slate-500">Amount to Pay</label>
                <Input 
                    type="number" 
                    value={payAmount} 
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPayAmount(e.target.value)}
                    max={payingRecord?.pendingAmount}
                />
                <p className="text-[10px] text-slate-400">Remaining Balance: ₹{payingRecord?.pendingAmount.toLocaleString()}</p>
            </div>
            <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-slate-500">Payment Mode</label>
                <Select value={payMode} onValueChange={setPayMode}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="bank">Bank Transfer</SelectItem>
                        <SelectItem value="upi">UPI</SelectItem>
                        <SelectItem value="cash">Cash</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-slate-500">Note / Transaction ID</label>
                <Input 
                    placeholder="e.g. TXN123456..."
                    value={payNote}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPayNote(e.target.value)}
                />
            </div>
            <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-slate-500">Proof Receipt (Image/PDF)</label>
                <div className="flex gap-2">
                    <Input 
                        placeholder="https://..."
                        value={payProofUrl}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPayProofUrl(e.target.value)}
                        className="flex-1"
                    />
                    <label className="cursor-pointer bg-slate-100 dark:bg-slate-800 p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-200 transition-colors">
                        <Upload className={cn("w-5 h-5", uploading ? "animate-spin" : "text-blue-500")} />
                        <input 
                            type="file" 
                            className="hidden" 
                            onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                            disabled={uploading}
                        />
                    </label>
                </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPayingRecord(null)}>Cancel</Button>
            <Button 
                onClick={handlePaySalary} 
                className="bg-emerald-600 hover:bg-emerald-500"
                disabled={submittingPay || !payAmount || parseFloat(payAmount) <= 0}
            >
                {submittingPay ? "Processing..." : "Confirm Payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* VIEW DETAILS MODAL */}
      <Dialog open={!!viewRecord} onOpenChange={(o) => !o && setViewRecord(null)}>
        <DialogContent className="max-w-2xl w-[95vw] md:w-full bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800 p-0 overflow-hidden">
          <DialogHeader className="p-4 md:p-6 pb-0">
            <DialogTitle className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 text-xl">
               <span className="truncate">Salary Details - {viewRecord?.month}</span>
               <Badge 
                    variant={viewRecord?.status === 'paid' ? 'default' : 'outline'} 
                    className={cn(
                        "w-fit",
                        viewRecord?.status === 'paid' ? 'bg-emerald-500' : 
                        viewRecord?.status === 'partially_paid' ? 'text-blue-500 border-blue-500' :
                        'text-orange-500 border-orange-500'
                    )}
                >
                    {viewRecord?.status.replace('_', ' ')}
                </Badge>
            </DialogTitle>
          </DialogHeader>
          
          <div className="p-4 md:p-6 space-y-6 md:space-y-8 max-h-[60vh] overflow-y-auto">
            {/* Record Summary Section */}
            <div className="space-y-4">
               <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                 <Info className="w-4 h-4" /> Record Summary
               </h3>
               <div className="bg-slate-50 dark:bg-slate-900/50 rounded-2xl p-4 md:p-6 border border-slate-100 dark:border-slate-800/50 space-y-4">
                 <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 text-center">
                    <div className="space-y-1 p-2 md:p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                        <p className="text-[10px] text-slate-500 font-bold uppercase">Total Days</p>
                        <p className="font-black text-slate-900 dark:text-white text-base md:text-lg">{viewRecord?.totalDays}</p>
                    </div>
                    <div className="space-y-1 p-2 md:p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                        <p className="text-[10px] text-emerald-500 font-bold uppercase">Present</p>
                        <p className="font-black text-emerald-600 text-base md:text-lg">{viewRecord?.presentDays}</p>
                    </div>
                    <div className="space-y-1 p-2 md:p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                        <p className="text-[10px] text-orange-500 font-bold uppercase">Leaves</p>
                        <p className="font-black text-orange-600 text-base md:text-lg">{viewRecord?.leaveDays}</p>
                    </div>
                    <div className="space-y-1 p-2 md:p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                        <p className="text-[10px] text-red-500 font-bold uppercase">Absent</p>
                        <p className="font-black text-red-600 text-base md:text-lg">{viewRecord?.absentDays}</p>
                    </div>
                 </div>
                 
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
                        <div className="p-3 md:p-4 rounded-xl bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800/50">
                            <p className="text-[10px] font-black uppercase text-blue-600 dark:text-blue-400 tracking-widest">Gross Salary</p>
                            <p className="text-lg md:text-xl font-black text-blue-600">₹{viewRecord ? ((viewRecord as any).calculatedSalary + (viewRecord.advanceDeduction || 0)).toLocaleString() : '0'}</p>
                        </div>
                        <div className="p-3 md:p-4 rounded-xl bg-purple-50 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-800/50">
                            <p className="text-[10px] font-black uppercase text-purple-600 tracking-widest">Advance Ded.</p>
                            <p className="text-lg md:text-xl font-black text-purple-600">{viewRecord?.advanceDeduction && viewRecord.advanceDeduction > 0 ? `-₹${viewRecord.advanceDeduction.toLocaleString()}` : "₹0"}</p>
                        </div>
                        <div className="p-3 md:p-4 rounded-xl bg-slate-900 dark:bg-white/5 border border-slate-800">
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Net Payable</p>
                            <p className="text-lg md:text-xl font-black text-white">₹{viewRecord?.calculatedSalary.toLocaleString()}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4 pt-2">
                         <div className="p-3 md:p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-800/50">
                            <p className="text-[10px] font-black uppercase text-emerald-600 tracking-widest">Total Paid</p>
                            <p className="text-lg md:text-xl font-black text-emerald-600">₹{viewRecord?.paidAmount.toLocaleString()}</p>
                         </div>
                         <div className="p-3 md:p-4 rounded-xl bg-orange-50 dark:bg-orange-900/10 border border-orange-100 dark:border-orange-800/50">
                            <p className="text-[10px] font-black uppercase text-orange-600 tracking-widest">Pending</p>
                            <p className="text-lg md:text-xl font-black text-orange-600">₹{viewRecord?.pendingAmount.toLocaleString()}</p>
                         </div>
                    </div>
                 </div>
               </div>
            </div>

            {/* Payment History Section */}
            <div className="space-y-4">
               <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                 <DollarSign className="w-4 h-4 text-emerald-500" /> Payment Transactions
               </h3>
                {(() => {
                    const txs = [...(viewRecord?.paymentHistory || [])];
                    if (viewRecord?.advanceDeduction && viewRecord.advanceDeduction > 0) {
                        const recDate = new Date(`${viewRecord.month}-05`).toISOString();
                        txs.unshift({
                            amount: viewRecord.advanceDeduction,
                            date: viewRecord.generatedAt && (new Date(viewRecord.generatedAt).getMonth() + 1 === parseInt(viewRecord.month.split('-')[1])) ? viewRecord.generatedAt : recDate,
                            mode: 'Advance Recovery',
                            remark: `Auto-deducted for repayment`,
                            isRecovery: true
                        } as any);
                    }
                    
                    return txs.length > 0 ? (
                        <div className="space-y-3">
                            {txs.map((pmt, idx) => (
                                <div key={idx} className={cn(
                                    "flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-xl border bg-white dark:bg-[#08153F] gap-4",
                                    pmt.isRecovery ? "border-purple-200 dark:border-purple-900/50 bg-purple-50/30" : "border-slate-100 dark:border-slate-800"
                                )}>
                                   <div className="flex items-center gap-3">
                                      <div className={cn(
                                          "w-10 h-10 shrink-0 rounded-lg flex items-center justify-center",
                                          pmt.isRecovery ? "bg-purple-500/10 text-purple-500" : "bg-emerald-500/10 text-emerald-500"
                                      )}>
                                         {pmt.isRecovery ? <History className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                                      </div>
                                      <div className="min-w-0">
                                          <p className="font-bold text-slate-900 dark:text-white capitalize truncate">{pmt.mode} {pmt.isRecovery ? "" : "Payment"}</p>
                                          <div className="flex flex-col gap-1">
                                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] md:text-xs text-slate-500">
                                                 <span>{new Date(pmt.date).toLocaleDateString()}</span>
                                                 {!pmt.isRecovery && (
                                                     <>
                                                        <span className="hidden xs:inline">•</span>
                                                        <span className="truncate">{pmt.transactionId || 'No Ref'}</span>
                                                     </>
                                                 )}
                                              </div>
                                              {pmt.remark && <p className="text-[10px] text-slate-400 italic">"{pmt.remark}"</p>}
                                          </div>
                                      </div>
                                   </div>
                                   <div className="text-right w-full sm:w-auto mt-2 sm:mt-0 pt-3 sm:pt-0 border-t sm:border-0 border-slate-100 dark:border-slate-800">
                                       <p className={cn("text-lg font-black", pmt.isRecovery ? "text-purple-600" : "text-emerald-600")}>
                                           {pmt.isRecovery ? `- ₹${pmt.amount.toLocaleString()}` : `₹${pmt.amount.toLocaleString()}`}
                                       </p>
                                       {pmt.proofUrls && pmt.proofUrls.length > 0 && (
                                          <a href={pmt.proofUrls[0]} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline flex items-center justify-end gap-1 text-[10px] font-bold mt-1">
                                              <ExternalLink className="w-3 h-3" /> RECEIPT
                                          </a>
                                       )}
                                       {!pmt.isRecovery && (
                                          <div className="mt-2 flex justify-end">
                                              <Button 
                                                variant="outline" 
                                                size="sm" 
                                                className="h-7 text-xs gap-1 text-slate-500 border-slate-200"
                                                onClick={() => {
                                                    if (viewRecord) openEditPayment(viewRecord._id, pmt);
                                                }}
                                              >
                                                 <Edit className="w-3 h-3" /> Edit
                                              </Button>
                                          </div>
                                       )}
                                   </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="py-12 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 text-center">
                            <p className="text-slate-500 text-sm">No transactions recorded for this month.</p>
                        </div>
                    );
                })()}
             </div>
           </div>
          <DialogFooter className="p-6 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-800">
            <Button className="w-full bg-slate-900 dark:bg-white dark:text-slate-900" onClick={() => setViewRecord(null)}>Close View</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* EDIT SALARY STRUCTURE MODAL */}
      <Dialog open={isEditingSalary} onOpenChange={setIsEditingSalary}>
         <DialogContent className="max-w-md bg-white dark:bg-[#040E2A]">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                    <RefreshCw className="w-5 h-5 text-blue-500" /> Revise Employee Salary
                </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2 space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-500">Revision Remark (Optional)</label>
                        <Input 
                            placeholder="e.g. Annual Promotion, Performance Adjustment"
                            value={revisionRemark}
                            onChange={(e) => setRevisionRemark(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-500">Base Salary</label>
                        <Input 
                            type="number" 
                            value={editedSalary?.baseSalary} 
                            onChange={(e) => setEditedSalary({...editedSalary, baseSalary: parseFloat(e.target.value)})} 
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-500">HRA</label>
                        <Input 
                            type="number" 
                            value={editedSalary?.hra} 
                            onChange={(e) => setEditedSalary({...editedSalary, hra: parseFloat(e.target.value)})} 
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-500">Allowances</label>
                        <Input 
                            type="number" 
                            value={editedSalary?.allowances} 
                            onChange={(e) => setEditedSalary({...editedSalary, allowances: parseFloat(e.target.value)})} 
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-500">PF Deduction</label>
                        <Input 
                            type="number" 
                            value={editedSalary?.pfDeduction} 
                            onChange={(e) => setEditedSalary({...editedSalary, pfDeduction: parseFloat(e.target.value)})} 
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-purple-600">Monthly Adv. Repayment</label>
                        <Input 
                            type="number" 
                            value={employee?.advanceRepaymentAmount} 
                            onChange={(e) => setEmployee({...employee!, advanceRepaymentAmount: parseFloat(e.target.value)})}
                            className="border-purple-200 dark:border-purple-800"
                        />
                    </div>
                </div>
                <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500">Other Deductions</label>
                    <Input 
                        type="number" 
                        value={editedSalary?.otherDeductions} 
                        onChange={(e) => setEditedSalary({...editedSalary, otherDeductions: parseFloat(e.target.value)})} 
                    />
                </div>
            </div>
            <DialogFooter>
                <Button variant="ghost" onClick={() => setIsEditingSalary(false)}>Cancel</Button>
                <Button className="bg-blue-600 hover:bg-blue-500 gap-2" onClick={handleEditSalary}>
                    <Save className="w-4 h-4" /> Save New Structure
                </Button>
            </DialogFooter>
         </DialogContent>
      </Dialog>

      {/* EDIT INDIVIDUAL SLIP MODAL */}
      <Dialog open={!!editingSlip} onOpenChange={(o) => !o && setEditingSlip(null)}>
         <DialogContent className="max-w-sm bg-white dark:bg-[#040E2A]">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-amber-500" /> Override Month Salary
                </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <p className="text-xs text-slate-500">Override the total computed salary for <strong>{editingSlip?.month}</strong>. This will automatically adjust the pending balance.</p>
                <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500">Gross Salary (Total before ded.)</label>
                    <Input 
                        type="number" 
                        value={parseFloat(slipCalculated || "0") + parseFloat(slipDeduction || "0")} 
                        onChange={(e) => {
                            const newGross = parseFloat(e.target.value) || 0;
                            const currentDed = parseFloat(slipDeduction || "0");
                            setSlipCalculated((newGross - currentDed).toString());
                        }} 
                        className="bg-blue-50/50 border-blue-200 font-bold"
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500">Net Payable (After deduction)</label>
                    <Input 
                        type="number" 
                        value={slipCalculated} 
                        onChange={(e) => setSlipCalculated(e.target.value)} 
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-purple-600">Advance Deduction</label>
                    <Input 
                        type="number" 
                        value={slipDeduction} 
                        onChange={(e) => {
                            const newDed = parseFloat(e.target.value) || 0;
                            const currentNet = parseFloat(slipCalculated || "0");
                            const currentDed = (editingSlip?.advanceDeduction || 0);
                            const currentNetSlip = (editingSlip?.calculatedSalary || 0);
                            const gross = currentNetSlip + currentDed;
                            
                            setSlipDeduction(e.target.value);
                            setSlipCalculated((gross - newDed).toString());
                        }} 
                        className="border-purple-200"
                    />
                </div>
                <div className="pt-2 border-t border-slate-100 flex justify-between items-center text-sm font-bold">
                    <span>Final Net Payable:</span>
                    <span className="text-blue-600">₹{parseFloat(slipCalculated || "0").toLocaleString()}</span>
                </div>

            </div>
            <DialogFooter>
                <Button variant="ghost" onClick={() => setEditingSlip(null)}>Cancel</Button>
                <Button className="bg-amber-600 hover:bg-amber-500 gap-2" onClick={handleEditSlip}>
                    <Save className="w-4 h-4" /> Apply Override
                </Button>
            </DialogFooter>
         </DialogContent>
      </Dialog>

      {/* EDIT REPAYMENT MODAL */}
      <Dialog open={isEditingRepayment} onOpenChange={setIsEditingRepayment}>
         <DialogContent className="max-w-sm bg-white dark:bg-[#040E2A]">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-purple-500" /> Edit Repayment Amount
                </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <p className="text-xs text-slate-500">Set the monthly amount to be automatically deducted from salary to repay the advance balance.</p>
                <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500">Monthly Deduction (₹)</label>
                    <Input 
                        type="number" 
                        value={newRepaymentAmount} 
                        onChange={(e) => setNewRepaymentAmount(e.target.value)} 
                    />
                </div>
            </div>
            <DialogFooter>
                <Button variant="ghost" onClick={() => setIsEditingRepayment(false)}>Cancel</Button>
                <Button className="bg-purple-600 hover:bg-purple-500 gap-2" onClick={handleUpdateRepayment}>
                    <Save className="w-4 h-4" /> Update
                </Button>
            </DialogFooter>
         </DialogContent>
      </Dialog>

      {/* ADD SALARY RECORD MODAL */}
      <Dialog open={isAddingRecord} onOpenChange={setIsAddingRecord}>
         <DialogContent className="max-w-md bg-white dark:bg-[#040E2A]">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-blue-500" /> Add Salary Record (Monthly)
                </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-500">Month (YYYY-MM)</label>
                        <Input 
                            value={newRecordData.month} 
                            onChange={(e) => setNewRecordData({...newRecordData, month: e.target.value})} 
                            placeholder="2025-01"
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-500">Total Days</label>
                        <Input 
                            type="number"
                            value={newRecordData.totalDays} 
                            onChange={(e) => setNewRecordData({...newRecordData, totalDays: parseInt(e.target.value)})} 
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-500">Present Days</label>
                        <Input 
                            type="number"
                            value={newRecordData.presentDays} 
                            onChange={(e) => setNewRecordData({...newRecordData, presentDays: parseInt(e.target.value)})} 
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-500">Leave Days</label>
                        <Input 
                            type="number"
                            value={newRecordData.leaveDays} 
                            onChange={(e) => setNewRecordData({...newRecordData, leaveDays: parseInt(e.target.value)})} 
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-500">Absent Days</label>
                        <Input 
                            type="number"
                            value={newRecordData.absentDays} 
                            onChange={(e) => setNewRecordData({...newRecordData, absentDays: parseInt(e.target.value)})} 
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-500">Calculated Salary</label>
                        <Input 
                            type="number"
                            value={newRecordData.calculatedSalary} 
                            onChange={(e) => setNewRecordData({...newRecordData, calculatedSalary: parseFloat(e.target.value)})} 
                        />
                    </div>
                    {employee?.advanceBalance && employee.advanceBalance > 0 ? (
                        <div className="space-y-1 col-span-2 bg-purple-50 dark:bg-purple-900/10 p-3 rounded-lg border border-purple-100 dark:border-purple-800 mt-2">
                             <div className="flex justify-between items-center mb-1">
                                <label className="text-[10px] font-bold uppercase text-purple-600 dark:text-purple-400">Advance Deduction</label>
                                <span className="text-[10px] text-slate-500">Balance: ₹{employee.advanceBalance.toLocaleString()}</span>
                             </div>
                             <Input 
                                type="number"
                                value={newRecordData.advanceDeduction}
                                onChange={(e) => setNewRecordData({...newRecordData, advanceDeduction: parseFloat(e.target.value)})}
                                className="bg-white dark:bg-slate-900 border-purple-200 dark:border-purple-800"
                             />
                             <p className="text-[10px] text-slate-400 mt-1">This amount will be deducted from the calculated salary.</p>
                        </div>
                    ) : null}
                    <div className="col-span-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex justify-between items-center text-sm font-bold">
                            <span>Net Payable:</span>
                            <span className="text-emerald-600">₹{(newRecordData.calculatedSalary - (newRecordData.advanceDeduction || 0)).toLocaleString()}</span>
                        </div>
                    </div>
                </div>
            </div>
            <DialogFooter>
                <Button variant="ghost" onClick={() => setIsAddingRecord(false)}>Cancel</Button>
                <Button className="bg-blue-600 hover:bg-blue-500 gap-2" onClick={handleAddSalaryRecord} disabled={addingRecord}>
                    <Save className="w-4 h-4" /> {addingRecord ? "Saving..." : "Create Salary Record"}
                </Button>
            </DialogFooter>
         </DialogContent>
      </Dialog>

      {/* ADVANCE MODAL */}
      <Dialog open={isAdvanceModalOpen} onOpenChange={setIsAdvanceModalOpen}>
        <DialogContent className="max-w-md bg-white dark:bg-[#040E2A]">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-purple-600" /> Give Advance
                </DialogTitle>
                <DialogDescription>
                    Record a new advance payment given to the employee.
                </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500">Amount (₹)</label>
                    <Input 
                        type="number"
                        placeholder="0.00"
                        className="font-bold text-lg"
                        value={advanceAmount}
                        onChange={(e) => setAdvanceAmount(e.target.value)}
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500">Date Given</label>
                    <Input 
                        type="date"
                        value={advanceDate}
                        onChange={(e) => setAdvanceDate(e.target.value)}
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500">Repayment Plan (Optional)</label>
                    <Input 
                        type="number"
                        placeholder="Expected monthly deduction..."
                        value={advanceRepayment}
                        onChange={(e) => setAdvanceRepayment(e.target.value)}
                    />
                    <p className="text-[10px] text-slate-400">If set, this amount will be auto-deducted from future payrolls.</p>
                </div>
                <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500">Payment Mode</label>
                    <Select value={advanceMode} onValueChange={setAdvanceMode}>
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select Mode" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="cash">Cash</SelectItem>
                            <SelectItem value="bank">Bank Transfer</SelectItem>
                            <SelectItem value="upi">UPI</SelectItem>
                            <SelectItem value="online">Online</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500">Remark</label>
                    <Input 
                        placeholder="Reason for advance..."
                        value={advanceRemark}
                        onChange={(e) => setAdvanceRemark(e.target.value)}
                    />
                </div>
            </div>
            <DialogFooter>
                <Button variant="ghost" onClick={() => setIsAdvanceModalOpen(false)}>Cancel</Button>
                <Button 
                    className="bg-purple-600 hover:bg-purple-500 gap-2" 
                    onClick={handleGiveAdvance}
                    disabled={submittingAdvance}
                >
                    {submittingAdvance ? (
                        "Processing..." 
                    ) : (
                        <>
                            <CheckCircle2 className="w-4 h-4" /> Confirm Advance
                        </>
                    )}
                </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* EDIT PAYMENT MODAL */}
      <Dialog open={!!editingPayment} onOpenChange={(o) => !o && setEditingPayment(null)}>
        <DialogContent className="max-w-md bg-white dark:bg-[#040E2A]">
          <DialogHeader>
            <DialogTitle>Edit Payment Transaction</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-slate-500">Amount Paid</label>
                <Input 
                    type="number" 
                    value={editPayAmount} 
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEditPayAmount(e.target.value)}
                />
            </div>
            <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-slate-500">Payment Date</label>
                <Input 
                    type="date"
                    value={editPayDate} 
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEditPayDate(e.target.value)}
                />
            </div>
            <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-slate-500">Payment Mode</label>
                <Select value={editPayMode} onValueChange={setEditPayMode}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="bank">Bank Transfer</SelectItem>
                        <SelectItem value="upi">UPI</SelectItem>
                        <SelectItem value="cash">Cash</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-slate-500">Note / Transaction ID</label>
                <Input 
                    placeholder="e.g. TXN123456..."
                    value={editPayNote}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEditPayNote(e.target.value)}
                />
            </div>
             <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-slate-500">Proof Receipt (Image/PDF)</label>
                <div className="flex gap-2">
                    <Input 
                        placeholder="https://..."
                        value={editPayProof}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEditPayProof(e.target.value)}
                        className="flex-1"
                    />
                    <label className="cursor-pointer bg-slate-100 dark:bg-slate-800 p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-200 transition-colors">
                        <Upload className={cn("w-5 h-5", uploading ? "animate-spin" : "text-blue-500")} />
                        <input 
                            type="file" 
                            className="hidden" 
                            onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                            disabled={uploading}
                        />
                    </label>
                </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditingPayment(null)}>Cancel</Button>
            <Button 
                onClick={handleEditPayment} 
                className="bg-blue-600 hover:bg-blue-500"
                disabled={submittingPay || !editPayAmount || parseFloat(editPayAmount) < 0}
            >
                {submittingPay ? "Saving..." : "Update Payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
