"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  Plus, 
  Users, 
  Banknote, 
  Briefcase, 
  Search,
  MoreHorizontal,
  Trash2
} from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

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
  latestComputedSalary?: number | null;
}

export default function EmployeesPage() {
  const router = useRouter();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [employeeToDelete, setEmployeeToDelete] = useState<Employee | null>(null);

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        router.push("/admin/login");
        return;
      }

      const res = await fetch("/api/admin/employees", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }

      const json = await res.json();
      if (res.ok && json.success) {
        setEmployees(json.data.employees || []);
      } else {
        toast.error(json.message || "Failed to fetch employees");
      }
    } catch (error: any) {
      console.error("Failed to fetch employees", error);
      toast.error(error.message || "Failed to fetch employees");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEmployee = async () => {
    if (!employeeToDelete) return;

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const res = await fetch(`/api/admin/employees/${employeeToDelete._id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const json = await res.json();
      if (res.ok && json.success) {
        setEmployees(employees.filter(emp => emp._id !== employeeToDelete._id));
        setIsDeleteModalOpen(false);
        setEmployeeToDelete(null);
        toast.success("Employee deleted successfully");
      } else {
        if (json.errors) {
          Object.entries(json.errors).forEach(([field, messages]: [string, any]) => {
            toast.error(`${field}: ${messages[0]}`);
          });
        } else {
          toast.error(json.message || json.error || "Failed to delete employee");
        }
      }
    } catch (error: any) {
      console.error("Error deleting employee", error);
      toast.error(error.message || "Error deleting employee");
    }
  };

  const filteredEmployees = employees.filter(emp => {
    const search = searchTerm.toLowerCase().trim();
    if (!search) return true; // Show all if search is empty
    
    return (
      (emp.firstName?.toLowerCase() || '').includes(search) ||
      (emp.lastName?.toLowerCase() || '').includes(search) ||
      (emp.email?.toLowerCase() || '').includes(search) ||
      (emp.phone?.toLowerCase() || '').includes(search) ||
      (emp.designation?.toLowerCase() || '').includes(search) ||
      (emp.department?.toLowerCase() || '').includes(search)
    );
  });

  const totalActive = employees.filter(e => e.status === "active").length;
  const monthlyPayroll = employees
    .filter(e => e.status === "active")
    .reduce((acc, curr) => {
      // Prioritize latest computed salary from slips, fallback to structure
      if (curr.latestComputedSalary !== undefined && curr.latestComputedSalary !== null) {
        return acc + curr.latestComputedSalary;
      }
      
      const { 
        baseSalary = 0, 
        hra = 0, 
        allowances = 0,
        pfDeduction = 0,
        otherDeductions = 0
      } = curr.salaryStructure || {};
      return acc + (baseSalary + hra + allowances - pfDeduction - otherDeductions);
    }, 0);

  return (
    <div className="p-6 space-y-6 animate-in fade-in duration-500 min-h-screen bg-slate-50 dark:bg-[#020817] text-slate-900 dark:text-slate-200">
      
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Employee Management</h1>
          <p className="text-slate-500 dark:text-slate-400">Manage your workforce, attendance, and payroll.</p>
        </div>
        <Button onClick={() => router.push("/admin/dashboard/employees/add")} className="bg-blue-600 hover:bg-blue-500">
          <Plus className="w-4 h-4 mr-2" />
          Add Employee
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Total Employees</CardTitle>
            <Users className="h-4 w-4 text-slate-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{employees.length}</div>
            <p className="text-xs text-slate-500 mt-1">{totalActive} Active</p>
          </CardContent>
        </Card>
        <Card className="bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Est. Monthly Payroll</CardTitle>
            <Banknote className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">₹{monthlyPayroll.toLocaleString()}</div>
            <p className="text-xs text-slate-500 mt-1">Based on active salaries</p>
          </CardContent>
        </Card>
        <Card className="bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Departments</CardTitle>
            <Briefcase className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Set(employees.map(e => e.department)).size}
            </div>
            <p className="text-xs text-slate-500 mt-1">Active Departments</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex bg-white dark:bg-[#040E2A] p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 gap-4">
         <div className="relative flex-1">
           <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
           <Input 
            placeholder="Search by name, email, phone, role, or department..." 
            className="pl-10 border-0 bg-slate-50 dark:bg-slate-900 focus-visible:ring-0"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
         </div>
      </div>

      <div className="md:hidden space-y-4">
        {loading ? (
          <div className="text-center py-8">Loading...</div>
        ) : filteredEmployees.length === 0 ? (
          <div className="text-center py-8 text-slate-500">No employees found</div>
        ) : (
          filteredEmployees.map((curr) => {
             const netFromStructure = (
                (curr.salaryStructure?.baseSalary || 0) + 
                (curr.salaryStructure?.hra || 0) + 
                (curr.salaryStructure?.allowances || 0) - 
                (curr.salaryStructure?.pfDeduction || 0) - 
                (curr.salaryStructure?.otherDeductions || 0)
            );
            const currSalary = (curr.latestComputedSalary !== undefined && curr.latestComputedSalary !== null) 
                ? curr.latestComputedSalary 
                : netFromStructure;

            return (
              <Card key={curr._id} className="bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800 overflow-hidden" onClick={() => router.push(`/admin/dashboard/employees/${curr._id}`)}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-bold text-lg">{curr.firstName} {curr.lastName}</div>
                      <div className="text-sm text-slate-500">{curr.email}</div>
                    </div>
                    <Badge variant={curr.status === 'active' ? 'default' : 'secondary'} className={curr.status === 'active' ? 'bg-emerald-500 hover:bg-emerald-600' : ''}>
                      {curr.status}
                    </Badge>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <div className="text-slate-500 text-xs uppercase font-semibold">Designation</div>
                      <div>{curr.designation}</div>
                    </div>
                    <div>
                      <div className="text-slate-500 text-xs uppercase font-semibold">Department</div>
                      <div>{curr.department}</div>
                    </div>
                    <div>
                      <div className="text-slate-500 text-xs uppercase font-semibold">Joining Date</div>
                      <div>{curr.joinDate ? new Date(curr.joinDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'}</div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <div className="text-slate-500 text-xs uppercase font-semibold">Monthly Net</div>
                      <div className="font-bold text-blue-600 dark:text-blue-400">
                        ₹{currSalary.toLocaleString()}
                        {curr.latestComputedSalary && (
                          <span className="ml-2 text-[10px] text-amber-600 font-bold uppercase tracking-tighter">Overridden</span>
                        )}
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => router.push(`/admin/dashboard/employees/${curr._id}`)}>View Profile</DropdownMenuItem>
                        {/* <DropdownMenuItem>Mark Attendance</DropdownMenuItem> */}
                        <DropdownMenuItem 
                          className="text-red-500 focus:text-red-500"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEmployeeToDelete(curr);
                            setIsDeleteModalOpen(true);
                          }}
                        >
                          Delete Employee
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      <Card className="hidden md:block bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800 overflow-hidden">
        <Table>
          <TableHeader className="bg-slate-50 dark:bg-[#020817]">
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Designation</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Joining Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Net Salary (Monthly)</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">Loading...</TableCell>
              </TableRow>
            ) : filteredEmployees.length === 0 ? (
               <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-slate-500">No employees found</TableCell>
              </TableRow>
            ) : (
              filteredEmployees.map((curr) => {
                const netFromStructure = (
                    (curr.salaryStructure?.baseSalary || 0) + 
                    (curr.salaryStructure?.hra || 0) + 
                    (curr.salaryStructure?.allowances || 0) - 
                    (curr.salaryStructure?.pfDeduction || 0) - 
                    (curr.salaryStructure?.otherDeductions || 0)
                );
                const currSalary = (curr.latestComputedSalary !== undefined && curr.latestComputedSalary !== null) 
                    ? curr.latestComputedSalary 
                    : netFromStructure;

                return (
                <TableRow key={curr._id} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900/50" onClick={() => router.push(`/admin/dashboard/employees/${curr._id}`)}>
                  <TableCell>
                    <div className="font-medium text-slate-900 dark:text-white">{curr.firstName} {curr.lastName}</div>
                    <div className="text-xs text-slate-500">{curr.email}</div>
                  </TableCell>
                  <TableCell>{curr.designation}</TableCell>
                  <TableCell>{curr.department}</TableCell>
                  <TableCell className="text-slate-500">
                      {curr.joinDate ? new Date(curr.joinDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={curr.status === 'active' ? 'default' : 'secondary'} className={curr.status === 'active' ? 'bg-emerald-500 hover:bg-emerald-600' : ''}>
                      {curr.status}
                    </Badge>
                  </TableCell>

                  <TableCell className="text-right font-bold text-slate-900 dark:text-white">
                    ₹{currSalary.toLocaleString()}
                    {curr.latestComputedSalary && (
                        <div className="text-[10px] text-amber-600 font-bold uppercase mt-0.5 tracking-tighter">Overridden</div>
                    )}
                  </TableCell>

                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => router.push(`/admin/dashboard/employees/${curr._id}`)}>View Profile</DropdownMenuItem>
                        {/* <DropdownMenuItem>Mark Attendance</DropdownMenuItem> */}
                        <DropdownMenuItem 
                          className="text-red-500 focus:text-red-500"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEmployeeToDelete(curr);
                            setIsDeleteModalOpen(true);
                          }}
                        >
                          Delete Employee
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Delete Confirmation Modal */}
      <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
        <DialogContent className="bg-white dark:bg-[#040E2A] border-red-500/30">
          <DialogHeader>
            <DialogTitle className="text-red-500 flex items-center gap-2">
              <Trash2 className="w-5 h-5" /> Delete Employee
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <b>{employeeToDelete?.firstName} {employeeToDelete?.lastName}</b>? 
              This will permanently remove their profile, attendance history, and payroll records.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 pt-4">
            <Button variant="ghost" onClick={() => setIsDeleteModalOpen(false)}>Cancel</Button>
            <Button onClick={handleDeleteEmployee} className="bg-red-600 hover:bg-red-500 text-white">
              Permanently Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
