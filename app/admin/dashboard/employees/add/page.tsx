"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function AddEmployeePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("profile");
  
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    designation: "",
    department: "",
    joinDate: "",
    status: "active",
    // Salary
    salaryStructure: {
      baseSalary: "",
      hra: "",
      allowances: "",
      pfDeduction: "",
      otherDeductions: ""
    }
  });

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSalaryChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      salaryStructure: { ...prev.salaryStructure, [field]: value }
    }));
  };

  const calculateGross = () => {
    const { baseSalary, hra, allowances } = formData.salaryStructure;
    return Number(baseSalary || 0) + Number(hra || 0) + Number(allowances || 0);
  };

  const calculateNet = () => {
    const gross = calculateGross();
    const { pfDeduction, otherDeductions } = formData.salaryStructure;
    return gross - (Number(pfDeduction || 0) + Number(otherDeductions || 0));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    // Frontend Validation
    if (!formData.firstName || !formData.lastName || !formData.email || !formData.phone || !formData.designation || !formData.department || !formData.joinDate) {
      toast.error("Please fill in all required profile details (Name, Email, Phone, Designation, Department, Date)");
      setLoading(false);
      return;
    }

    if (!formData.salaryStructure.baseSalary || Number(formData.salaryStructure.baseSalary) <= 0) {
      toast.error("Please provide a valid Base Salary in the Salary Structure tab");
      setLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        router.push("/admin/login");
        return;
      }

      const payload = {
        ...formData,
        salaryStructure: {
          baseSalary: Number(formData.salaryStructure.baseSalary) || 0,
          hra: Number(formData.salaryStructure.hra) || 0,
          allowances: Number(formData.salaryStructure.allowances) || 0,
          pfDeduction: Number(formData.salaryStructure.pfDeduction) || 0,
          otherDeductions: Number(formData.salaryStructure.otherDeductions) || 0,
        }
      };

      const res = await fetch("/api/admin/employees", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }

      const json = await res.json();
      if (res.ok && json.success) {
        toast.success("Employee created successfully");
        router.push("/admin/dashboard/employees");
      } else {
        const errorMsg = json.message || json.error;
        
        if (json.errors) {
            // Detailed validation errors
            Object.entries(json.errors).forEach(([field, messages]: [string, any]) => {
                const msg = messages[0].toLowerCase();
                if (field === 'email' && (msg.includes('duplicate') || msg.includes('already') || msg.includes('exists'))) {
                    toast.error("Email already used");
                } else {
                    toast.error(`${field}: ${messages[0]}`);
                }
            });
        } else if (errorMsg) {
            const msg = errorMsg.toLowerCase();
            if (msg.includes('email') && (msg.includes('duplicate') || msg.includes('already') || msg.includes('exists'))) {
                toast.error("Email already used");
            } else {
                toast.error(errorMsg);
            }
        } else {
            toast.error("An unexpected error occurred while creating the employee");
        }
      }
    } catch (error: any) {
      console.error("Error creating employee", error);
      toast.error(error.message || "Connection error: Failed to reach the server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6 animate-in fade-in duration-500 max-w-4xl mx-auto min-h-screen">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-xl shrink-0">
                <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
                <h1 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white">Add New Employee</h1>
                <p className="text-slate-500 text-xs md:text-sm">Create an employee profile and define salary structure</p>
            </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 md:space-y-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 sm:w-[400px] h-auto gap-1 bg-slate-100 dark:bg-slate-900 p-1">
            <TabsTrigger value="profile" className="text-[10px] sm:text-xs md:text-sm px-2 sm:px-3 md:px-4 py-2 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800">
              <span className="hidden sm:inline">1. Profile Details</span>
              <span className="sm:hidden">Profile</span>
            </TabsTrigger>
            <TabsTrigger value="salary" className="text-[10px] sm:text-xs md:text-sm px-2 sm:px-3 md:px-4 py-2 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800">
              <span className="hidden sm:inline">2. Salary Structure</span>
              <span className="sm:hidden">Salary</span>
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="profile" className="mt-6 space-y-6">
            <Card className="border-slate-200 dark:border-slate-800">
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium">First Name</label>
                  <Input required placeholder="John" value={formData.firstName} onChange={e => handleChange("firstName", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Last Name</label>
                  <Input required placeholder="Doe" value={formData.lastName} onChange={e => handleChange("lastName", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Email</label>
                  <Input required type="email" placeholder="john@example.com" value={formData.email} onChange={e => handleChange("email", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Phone</label>
                  <Input required placeholder="+91 9876543210" value={formData.phone} onChange={e => handleChange("phone", e.target.value)} />
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200 dark:border-slate-800">
              <CardHeader>
                <CardTitle>Work Details</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Designation</label>
                  <Input required placeholder="Senior Developer" value={formData.designation} onChange={e => handleChange("designation", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Department</label>
                  <Select onValueChange={(v: string) => handleChange("department", v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Department" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Engineering">Engineering</SelectItem>
                      <SelectItem value="Sales">Sales</SelectItem>
                      <SelectItem value="Marketing">Marketing</SelectItem>
                      <SelectItem value="HR">HR</SelectItem>
                      <SelectItem value="Operations">Operations</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                   <label className="text-sm font-medium">Joining Date</label>
                   <Input required type="date" value={formData.joinDate} onChange={e => handleChange("joinDate", e.target.value)} />
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button type="button" onClick={() => setActiveTab("salary")} className="bg-blue-600 hover:bg-blue-500">
                Next: Salary Structure
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="salary" className="mt-6 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <Card className="border-slate-200 dark:border-slate-800">
                  <CardHeader>
                    <CardTitle>Earnings</CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Base Salary (Monthly)</label>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5">₹</span>
                        <Input className="pl-7" type="number" placeholder="0.00" value={formData.salaryStructure.baseSalary} onChange={e => handleSalaryChange("baseSalary", e.target.value)} />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">HRA</label>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5">₹</span>
                        <Input className="pl-7" type="number" placeholder="0.00" value={formData.salaryStructure.hra} onChange={e => handleSalaryChange("hra", e.target.value)} />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Special Allowances</label>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5">₹</span>
                        <Input className="pl-7" type="number" placeholder="0.00" value={formData.salaryStructure.allowances} onChange={e => handleSalaryChange("allowances", e.target.value)} />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-slate-200 dark:border-slate-800">
                  <CardHeader>
                    <CardTitle>Deductions</CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">PF / Tax Deductions</label>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5">₹</span>
                        <Input className="pl-7" type="number" placeholder="0.00" value={formData.salaryStructure.pfDeduction} onChange={e => handleSalaryChange("pfDeduction", e.target.value)} />
                      </div>
                    </div>
                     <div className="space-y-2">
                      <label className="text-sm font-medium">Other Deductions</label>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5">₹</span>
                        <Input className="pl-7" type="number" placeholder="0.00" value={formData.salaryStructure.otherDeductions} onChange={e => handleSalaryChange("otherDeductions", e.target.value)} />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-6">
                 <Card className="bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800">
                   <CardHeader>
                     <CardTitle className="text-lg">Salary Preview</CardTitle>
                   </CardHeader>
                   <CardContent className="space-y-4">
                     <div className="flex justify-between text-sm">
                       <span className="text-slate-500">Gross Earnings</span>
                       <span className="font-medium text-emerald-600">+ ₹{calculateGross().toLocaleString()}</span>
                     </div>
                     <div className="flex justify-between text-sm">
                       <span className="text-slate-500">Total Deductions</span>
                       <span className="font-medium text-red-600">- ₹{(Number(formData.salaryStructure.pfDeduction) + Number(formData.salaryStructure.otherDeductions)).toLocaleString()}</span>
                     </div>
                     <div className="border-t border-slate-200 dark:border-slate-700 pt-4 mt-4">
                       <div className="flex justify-between items-center">
                         <span className="font-bold">Net Salary</span>
                         <span className="text-xl font-bold">₹{calculateNet().toLocaleString()}</span>
                       </div>
                       <p className="text-xs text-slate-500 mt-2 text-right">Monthly In-Hand</p>
                     </div>

                     <Button type="submit" disabled={loading} className="w-full mt-6 bg-blue-600 hover:bg-blue-500">
                       {loading ? "Creating Profile..." : "Confirm & Create"}
                     </Button>
                   </CardContent>
                 </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </form>
    </div>
  );
}
