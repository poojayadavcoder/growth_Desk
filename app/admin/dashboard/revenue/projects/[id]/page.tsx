"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Calendar, DollarSign, Plus, Download, CreditCard, ImageIcon, CheckCircle2, Clock, Loader2, Pencil, Trash2, Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

type ProjectDetails = {
  _id: string;
  projectName: string;
  totalAmount: number;
  receivedAmount: number;
  leftAmount: number;
  subTotal: number;
  gstRate: number;
  status: string;
  startDate: string;
  endDate: string;
  actualEndDate?: string;
  lead: { _id: string; name: string; email: string; phone: string };
  leads?: { _id: string; name: string; email: string; phone: string }[];
  assignedTo: { _id: string; name: string };
};

type Payment = {
  _id: string;
  amount: number;
  paymentMethod: string;
  paymentDate: string;
  receivedBy: { name: string };
  proofImages: string[];
  notes?: string;
};

export default function ProjectDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  
  const [project, setProject] = useState<ProjectDetails | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  // Leads for selection
  const [allLeads, setAllLeads] = useState<any[]>([]);
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [leadSearchOpen, setLeadSearchOpen] = useState(false);
  const [leadSearchQuery, setLeadSearchQuery] = useState("");



  // Payment Form States
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("bank");
  const [notes, setNotes] = useState("");
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]); // Default to today
  const [showGstCalc, setShowGstCalc] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Edit/Delete States
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [employees, setEmployees] = useState<{ _id: string; name: string }[]>([]);
  const [editFormData, setEditFormData] = useState({
    projectName: "",
    subTotal: 0,
    gstRate: 0,
    startDate: "",
    endDate: "",
    actualEndDate: "",
    assignedTo: "",
    status: "",
    leads: [] as string[],
  });

  const fetchLeads = async (query: string = "") => {
    try {
      setLoadingLeads(true);
      const token = localStorage.getItem("accessToken");
      if (!token) return;
      
      const url = query 
        ? `/api/admin/leads?search=${encodeURIComponent(query)}&limit=200` 
        : "/api/admin/leads?limit=200";
      
      const res = await fetch(url, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success) {
        setAllLeads(json.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch leads");
    } finally {
        setLoadingLeads(false);
    }
  };

  // Debounced search effect for leads
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLeads(leadSearchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [leadSearchQuery]);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        router.push("/admin/login");
        return;
      }

      setLoading(true);
      const [projRes, payRes] = await Promise.all([
        fetch(`/api/admin/projects/${id}`, {
            headers: { "Authorization": `Bearer ${token}` }
        }),
        fetch(`/api/admin/projects/${id}/payments`, {
            headers: { "Authorization": `Bearer ${token}` }
        })
      ]);

      if (projRes.status === 401 || payRes.status === 401) {
          router.push("/admin/login");
          return;
      }

      const projJson = await projRes.json();
      const payJson = await payRes.json();

      if (projJson.success) {
          console.log("Frontend received project:", projJson.data.project);
          setProject(projJson.data.project || projJson.data);
      }
      if (payJson.success) setPayments(payJson.data.payments || payJson.data);

    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch project details");
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;
      
      const res = await fetch("/api/admin/team?limit=100", {
        headers: { "Authorization": `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success) {
        setEmployees(json.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch employees", err);
    }
  };

  useEffect(() => {
    fetchData();
    fetchEmployees();
    fetchLeads();
  }, [id]);

  useEffect(() => {
    if (project) {
      setEditFormData({
        projectName: project.projectName || "",
        subTotal: project.subTotal || 0,
        gstRate: project.gstRate || 0,
        startDate: project.startDate ? new Date(project.startDate).toISOString().split('T')[0] : "",
        endDate: project.endDate ? new Date(project.endDate).toISOString().split('T')[0] : "",
        actualEndDate: project.actualEndDate ? new Date(project.actualEndDate).toISOString().split('T')[0] : "",
        assignedTo: project.assignedTo?._id || "",
        status: project.status || "in-progress",
        leads: project.leads ? project.leads.map(l => l._id) : (project.lead ? [project.lead._id] : []),
      });
    }
  }, [project]);

  const handleStatusChange = async (newStatus: string) => {
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      // Optimistic update
      setProject(prev => prev ? { ...prev, status: newStatus } : null);

      const res = await fetch(`/api/admin/projects/${id}`, {
        method: "PUT",
        headers: { 
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (!res.ok) {
        throw new Error("Failed to update status");
      }
      toast.success("Project status updated");
      fetchData(); // Sync with server for calculated fields
    } catch (err) {
      toast.error("Failed to update status");
      fetchData(); // Revert on error
    }
  };

  const handleEditProject = async () => {
    setSubmitting(true);
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const res = await fetch(`/api/admin/projects/${id}`, {
        method: "PUT",
        headers: { 
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          ...editFormData,
          subTotal: parseFloat(editFormData.subTotal.toString()),
          gstRate: parseFloat(editFormData.gstRate.toString()),
        })
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to update project");

      toast.success("Project updated successfully");
      setIsEditModalOpen(false);
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProject = async () => {
    setSubmitting(true);
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const res = await fetch(`/api/admin/projects/${id}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
      });

      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.message || "Failed to delete project");
      }

      toast.success("Project deleted successfully");
      router.push("/admin/dashboard/revenue?tab=projects");
    } catch (err: any) {
      toast.error(err.message || "Something went wrong");
    } finally {
      setSubmitting(false);
      setIsDeleteModalOpen(false);
    }
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const paymentAmount = parseFloat(amount);
    const leftAmount = (project?.totalAmount || 0) - (project?.receivedAmount || 0);

    if (paymentAmount > leftAmount + 0.01) { // 0.01 buffer for precision
      toast.error(`Payment exceeds remaining balance (₹${leftAmount.toLocaleString()})`);
      return;
    }

    setSubmitting(true);

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const res = await fetch(`/api/admin/projects/${id}/payments`, {
        method: "POST",
        headers: { 
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: parseFloat(amount),
          paymentMethod,
          notes,
          paymentDate: paymentDate || new Date().toISOString().split('T')[0], // Use manual date or fallback to today. NEVER use project dates.
          proofImages: [] // TODO: Add image upload logic
        })
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.message);

      toast.success("Payment recorded successfully!");
      setShowPaymentForm(false);
      setAmount("");
      setNotes("");
      fetchData(); // Refresh data
    } catch (err: any) {
      toast.error(err.message || "Failed to record payment");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
        <div className="p-10 text-center flex flex-col items-center justify-center min-h-[400px]">
            <Loader2 className="w-10 h-10 animate-spin text-blue-500 mb-4" />
            <p className="text-slate-500">Loading details...</p>
        </div>
    );
  }

  if (!project) {
    return <div className="p-10 text-center">Project not found</div>;
  }
 
  const percentage = project.totalAmount > 0 
    ? (project.receivedAmount / project.totalAmount) * 100 
    : 0;

  return (
    <div className="p-6 space-y-8 animate-in fade-in duration-500 min-h-screen bg-slate-50 dark:bg-[#020817] text-slate-900 dark:text-slate-200">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3 md:gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 shrink-0">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h1 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white truncate max-w-[300px] md:max-w-none">
                {project.projectName}
              </h1>
              <select 
                value={project.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className={cn(
                  "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border cursor-pointer outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 shrink-0",
                   project.status === "completed" ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" :
                   project.status === "in-progress" ? "bg-blue-500/10 text-blue-500 border-blue-500/20" :
                   project.status === "on-hold" ? "bg-orange-500/10 text-orange-500 border-orange-500/20" :
                   project.status === "cancelled" ? "bg-red-500/10 text-red-500 border-red-500/20" :
                   "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:border-slate-700"
                 )}
              >
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="on-hold">On Hold</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {project.leads && project.leads.length > 0
                  ? project.leads.map(l => l.name).join(", ")
                  : project.lead?.name}
              </span>
              <span className="font-medium text-slate-700 dark:text-slate-300">{project.assignedTo?.name || "Unassigned"}</span>
            </p>
         
          </div>
        </div>
        <div className="flex items-center gap-2 w-full lg:w-auto">
           <Button variant="outline" size="icon" onClick={() => setIsEditModalOpen(true)} className="rounded-xl bg-white dark:bg-[#040E2A] shrink-0">
             <Pencil className="w-4 h-4 text-blue-500" />
           </Button>
           <Button variant="outline" size="icon" onClick={() => setIsDeleteModalOpen(true)} className="rounded-xl bg-white dark:bg-[#040E2A] shrink-0">
             <Trash2 className="w-4 h-4 text-red-500" />
           </Button>
           <Button onClick={() => setShowPaymentForm(!showPaymentForm)} className="flex-1 lg:flex-none bg-blue-600 hover:bg-blue-500 text-white gap-2 rounded-xl">
            <Plus className="w-4 h-4" /> Add Payment
          </Button>
        </div>
      </div>

      {/* Payment Form (Collapsible) */}
      {showPaymentForm && (
        <Card className="bg-white dark:bg-[#040E2A] border-blue-500/30 shadow-lg animate-in slide-in-from-top-4 overflow-hidden">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Record New Payment</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col lg:flex-row gap-6">
              <form onSubmit={handleAddPayment} className="flex-1 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Amount Received</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-bold">₹</span>
                      <input 
                        type="number" 
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="w-full h-11 pl-8 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        placeholder="0.00"
                        required
                        min="1"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Method</label>
                    <select 
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm appearance-none"
                    >
                      <option value="bank">Bank Transfer</option>
                      <option value="upi">UPI</option>
                      <option value="cash">Cash</option>
                      <option value="online">Online</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Payment Date</label>
                    <input 
                      type="date"
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    />
                  </div>

                  <div className="space-y-2 md:col-span-2 lg:col-span-3">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Notes</label>
                    <input 
                        type="text" 
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        placeholder="Optional details..."
                      />
                  </div>
                </div>
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                  <div className="flex items-center gap-3">
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={showGstCalc}
                        onChange={(e) => setShowGstCalc(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-10 h-5 bg-slate-200 peer-focus:outline-none ring-0 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                      <span className="ml-3 text-[13px] font-medium text-slate-700 dark:text-slate-300">Detailed GST Calculation</span>
                    </label>
                  </div>
                  <Button type="submit" disabled={submitting || !amount} className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white font-bold h-11 rounded-xl px-10">
                    {submitting ? "Processing..." : "Save Payment"}
                  </Button>
                </div>
              </form>

              {showGstCalc && project.gstRate > 0 && amount && (
                <div className="w-full lg:w-72 bg-slate-50 dark:bg-slate-900/50 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 animate-in slide-in-from-right-4">
                  <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">GST Split ({project.gstRate}%)</h4>
                  <div className="space-y-3 text-[13px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Base Amount:</span>
                      <span className="font-bold text-slate-900 dark:text-white">₹{(parseFloat(amount) / (1 + project.gstRate/100)).toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">GST Portion:</span>
                      <span className="font-bold text-blue-500">₹{(parseFloat(amount) - (parseFloat(amount) / (1 + project.gstRate/100))).toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="border-t border-slate-200 dark:border-slate-800 pt-3 flex justify-between font-black text-base">
                      <span>Total:</span>
                      <span>₹{parseFloat(amount).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Financial Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        <Card className="bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800 shadow-sm">
          <CardContent className="p-5 md:p-6">
             <div className="flex justify-between items-start mb-4">
               <div>
                 <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Total Value</p>
                 <h3 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white mt-1">₹{project.totalAmount.toLocaleString()}</h3>
               </div>
               <div className="p-2 md:p-3 bg-blue-500/10 rounded-xl text-blue-500"><DollarSign className="w-5 h-5" /></div>
             </div>
             <Progress value={100} className="h-1.5 bg-slate-100 dark:bg-slate-800" />
          </CardContent>
        </Card>
        <Card className="bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800 shadow-sm">
          <CardContent className="p-5 md:p-6">
             <div className="flex justify-between items-start mb-4">
               <div>
                 <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Received</p>
                 <h3 className="text-xl md:text-2xl font-black text-emerald-600 mt-1">₹{project.receivedAmount.toLocaleString()}</h3>
               </div>
               <div className="p-2 md:p-3 bg-emerald-500/10 rounded-xl text-emerald-500"><CheckCircle2 className="w-5 h-5" /></div>
             </div>
             <Progress value={percentage} className="h-1.5 bg-slate-100 dark:bg-slate-800" />
              <p className="text-[10px] font-bold text-slate-500 mt-2 text-right uppercase tracking-tighter">{percentage.toFixed(1)}% Collected</p>
          </CardContent>
        </Card>
         <Card className="bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800 shadow-sm">
          <CardContent className="p-5 md:p-6">
             <div className="flex justify-between items-start mb-4">
               <div>
                 <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Pending</p>
                 <h3 className="text-xl md:text-2xl font-black text-orange-600 mt-1">₹{project.leftAmount.toLocaleString()}</h3>
               </div>
               <div className="p-2 md:p-3 bg-orange-500/10 rounded-xl text-orange-500"><Clock className="w-5 h-5" /></div>
             </div>
             <Progress value={100 - percentage} className="h-1.5 bg-slate-100 dark:bg-slate-800" />
          </CardContent>
        </Card>
      </div>

      {/* Timeline & Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-medium">Payment History</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
               <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                  {payments.length === 0 ? (
                    <div className="text-center py-10 text-slate-500">No payments found</div>
                  ) : (
                    payments.map((p) => (
                      <div key={p._id} className="p-4 space-y-3">
                         <div className="flex justify-between">
                            <span className="text-xs font-bold text-slate-500">{new Date(p.paymentDate).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-bold uppercase tracking-wider">{p.paymentMethod}</span>
                         </div>
                         <div className="flex justify-between items-end">
                            <div>
                               <p className="text-[10px] text-slate-400 font-bold uppercase">Received By</p>
                               <p className="text-sm font-semibold">{p.receivedBy?.name}</p>
                            </div>
                            <p className="text-lg font-black text-emerald-600">₹{p.amount.toLocaleString()}</p>
                         </div>
                         {p.notes && (
                           <div className="bg-slate-50 dark:bg-slate-900/50 p-2 rounded-lg">
                              <p className="text-[10px] text-slate-400 font-bold uppercase mb-0.5">Notes</p>
                              <p className="text-xs text-slate-600 dark:text-slate-400">{p.notes}</p>
                           </div>
                         )}
                      </div>
                    ))
                  )}
               </div>

               <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="border-slate-200 dark:border-slate-800">
                       <TableHead>Date</TableHead>
                       <TableHead>Amount</TableHead>
                       <TableHead>Method</TableHead>
                       <TableHead>Received By</TableHead>
                       <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-slate-500 border-none">No payments recorded yet</TableCell>
                      </TableRow>
                    ) : (
                      payments.map((p) => (
                        <TableRow key={p._id} className="border-slate-200 dark:border-slate-800">
                          <TableCell className="font-medium">{new Date(p.paymentDate).toLocaleDateString()}</TableCell>
                          <TableCell className="font-bold text-emerald-600">₹{p.amount.toLocaleString()}</TableCell>
                          <TableCell className="capitalize">{p.paymentMethod}</TableCell>
                          <TableCell>{p.receivedBy?.name}</TableCell>
                          <TableCell className="text-slate-500 truncate max-w-[200px]">{p.notes || "-"}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
               </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
           <Card className="bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-medium">Timeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
               <div className="flex items-start gap-4">
                 <div className="w-2 h-2 mt-2 rounded-full bg-blue-500" />
                 <div>
                   <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Start Date</p>
                   <p className="font-medium text-slate-900 dark:text-white">
                     {project.startDate ? new Date(project.startDate).toLocaleDateString(undefined, { dateStyle: 'long' }) : 'Not set'}
                   </p>
                 </div>
               </div>

               <div className="flex items-start gap-4">
                 <div className="w-2 h-2 mt-2 rounded-full bg-emerald-500" />
                 <div>
                   <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Target End Date</p>
                   <p className="font-medium text-slate-900 dark:text-white">
                     {project.endDate ? new Date(project.endDate).toLocaleDateString(undefined, { dateStyle: 'long' }) : 'Not set'}
                   </p>
                 </div>
               </div>
            </CardContent>
          </Card>
        </div>
      </div>
      {/* Edit Project Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800 flex flex-col">
          <DialogHeader className="flex-shrink-0">
            <DialogTitle>Edit Project Details</DialogTitle>
            <DialogDescription>Modify the project settings and valuation.</DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4 overflow-y-auto flex-1 px-1">
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium">Project Name</label>
              <Input 
                value={editFormData.projectName}
                onChange={(e) => setEditFormData({ ...editFormData, projectName: e.target.value })}
                placeholder="Enter project name"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
               <label className="text-sm font-medium">Assigned Leads (Clients)</label>
               <Popover open={leadSearchOpen} onOpenChange={setLeadSearchOpen}>
                 <PopoverTrigger asChild>
                   <Button
                     variant="outline"
                     role="combobox"
                     aria-expanded={leadSearchOpen}
                     className="w-full justify-between font-normal text-slate-900 dark:text-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 min-h-[44px] h-auto py-3"
                   >
                     {editFormData.leads.length > 0
                       ? (
                         <div className="flex flex-wrap gap-2 text-left">
                           {editFormData.leads.map(id => {
                              const l = allLeads.find(lead => lead._id === id);
                              return l ? (
                                <span key={id} className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md text-xs font-medium flex items-center">
                                  {l.name}
                                </span>
                              ) : null
                           })}
                         </div>
                       )
                       : "Select clients..."}
                     <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                   </Button>
                 </PopoverTrigger>
                 <PopoverContent className="w-[400px] p-0 bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800 shadow-xl">
                   <Command shouldFilter={false}>
                     <CommandInput 
                       placeholder="Search client by name or phone..." 
                       value={leadSearchQuery}
                       onValueChange={setLeadSearchQuery}
                       className="border-none focus:ring-0"
                     />
                     <CommandList className="max-h-[300px]">
                       {loadingLeads && (
                         <div className="flex items-center justify-center py-6 text-sm text-slate-500">
                           <Loader2 className="w-4 h-4 animate-spin mr-2" />
                           Searching...
                         </div>
                       )}
                       {!loadingLeads && allLeads.length === 0 && <CommandEmpty>No client found.</CommandEmpty>}
                       <CommandGroup>
                         {allLeads.map((lead) => (
                           <CommandItem
                             key={lead._id}
                             value={lead._id}
                             onSelect={() => {
                               const current = editFormData.leads || [];
                               if (current.includes(lead._id)) {
                                 setEditFormData({ ...editFormData, leads: current.filter(id => id !== lead._id) });
                               } else {
                                 setEditFormData({ ...editFormData, leads: [...current, lead._id] });
                               }
                             }}
                             className="flex items-center gap-2 p-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
                           >
                             <Check
                               className={cn(
                                 "h-4 w-4",
                                 (editFormData.leads || []).includes(lead._id) ? "opacity-100 text-blue-500" : "opacity-0"
                               )}
                             />
                             <div className="flex flex-col">
                               <span className="font-semibold text-slate-900 dark:text-white">{lead.name}</span>
                               <span className="text-xs text-slate-500">{Array.isArray(lead.phone) ? lead.phone.join(", ") : lead.phone}</span>
                             </div>
                           </CommandItem>
                         ))}
                       </CommandGroup>
                     </CommandList>
                   </Command>
                 </PopoverContent>
               </Popover>
               <p className="text-[10px] text-slate-500">Click to select/deselect leads associated with this project.</p>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Subtotal (Pre-tax)</label>
              <Input 
                type="number"
                value={editFormData.subTotal}
                onChange={(e) => setEditFormData({ ...editFormData, subTotal: parseFloat(e.target.value) || 0 })}
                placeholder="0.00"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">GST Rate (%)</label>
              <Input 
                type="number"
                value={editFormData.gstRate}
                onChange={(e) => setEditFormData({ ...editFormData, gstRate: parseFloat(e.target.value) || 0 })}
                placeholder="18"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Start Date</label>
              <Input 
                type="date"
                value={editFormData.startDate}
                onChange={(e) => setEditFormData({ ...editFormData, startDate: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Target End Date</label>
              <Input 
                type="date"
                value={editFormData.endDate}
                onChange={(e) => setEditFormData({ ...editFormData, endDate: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">End Date</label>
              <Input 
                type="date"
                value={editFormData.actualEndDate}
                onChange={(e) => setEditFormData({ ...editFormData, actualEndDate: e.target.value })}
              />
              <p className="text-xs text-slate-500">Setting this will mark the project as completed</p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Assigned Employee</label>
              <Select 
                value={editFormData.assignedTo} 
                onValueChange={(val) => setEditFormData({ ...editFormData, assignedTo: val })}
              >
                <SelectTrigger className="bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700">
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800">
                  {employees.map((emp) => (
                    <SelectItem key={emp._id} value={emp._id}>{emp.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Project Status</label>
              <Select 
                value={editFormData.status} 
                onValueChange={(val) => setEditFormData({ ...editFormData, status: val })}
              >
                <SelectTrigger className="bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800">
                  <SelectItem value="in-progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="on-hold">On Hold</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsEditModalOpen(false)}>Cancel</Button>
            <Button onClick={handleEditProject} disabled={submitting} className="bg-blue-600 hover:bg-blue-500 text-white">
              {submitting ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
        <DialogContent className="bg-white dark:bg-[#040E2A] border-red-500/30">
          <DialogHeader>
            <DialogTitle className="text-red-500 flex items-center gap-2">
              <Trash2 className="w-5 h-5" /> Delete Project
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this project? This action cannot be undone. All associated payments and data will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="ghost" onClick={() => setIsDeleteModalOpen(false)}>Cancel</Button>
            <Button onClick={handleDeleteProject} disabled={submitting} className="bg-red-600 hover:bg-red-500 text-white">
              {submitting ? "Deleting..." : "Permanently Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
