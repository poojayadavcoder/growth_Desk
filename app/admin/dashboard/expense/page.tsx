"use client";

import { useEffect, useState } from "react";
import { 
  Plus, 
  Search, 
  Filter, 
  TrendingUp,
  TrendingDown,
  Wallet, 
  Calendar,
  Briefcase,
  User,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  FileText,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
  Building2,
  Users,
  Receipt,
  Loader2,
  X,
  Database,
  Upload,
  ImageIcon,
  CheckCircle2,
  ShieldCheck
} from "lucide-react";
import { uploadImage } from "@/uploadImage";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { 
    Dialog, 
    DialogContent, 
    DialogHeader, 
    DialogTitle, 
    DialogTrigger,
    DialogFooter,
    DialogDescription
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import { toast } from "sonner";
import { Label } from "@/components/ui/label";

/* ---------------- TYPES ---------------- */

type LedgerItem = {
  _id: string;
  type: "income" | "expense";
  source: "project" | "salary" | "office" | "vendor" | "misc";
  sourceId?: string;
  category: string;
  amount: number;
  mode: "cash" | "bank" | "upi";
  referenceId?: string;
  remark?: string;
  proofUrls: string[];
  date: string;
  createdAt: string;
  employeeName?: string;
};

type Pagination = {
  total: number;
  page: number;
  limit: number;
  pages: number;
};

interface ExpenseItem {
    _id: string;
    name: string;
}

/* ---------------- COMPONENT ---------------- */

export default function ExpenseManagementPage() {
  const [transactions, setTransactions] = useState<LedgerItem[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeType, setActiveType] = useState<"all" | "income" | "expense">("all");
  const [activeSource, setActiveSource] = useState<string>("all");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  
  const [chartData, setChartData] = useState<any[]>([]);
  
  // Date Filtering State
  const [period, setPeriod] = useState<string>("this-month");
  const [selectedMonth, setSelectedMonth] = useState<string>((new Date().getMonth() + 1).toString());
  const [selectedYear, setSelectedYear] = useState<string>(new Date().getFullYear().toString());

  const [summary, setSummary] = useState({
    totalRevenue: 0,
    totalExpenditure: 0,
    totalSalary: 0
  });

  // Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [categories, setCategories] = useState<ExpenseItem[]>([]);
  
  const [formData, setFormData] = useState({
    title: "",
    category: "",
    amount: "",
    vendor: "",
    mode: "cash",
    paymentDate: new Date().toISOString().split('T')[0],
    remark: "",
    source: "office",
    sourceId: "",
    proofImageUrl: ""
  });

  const limit = 15;
  const years = Array.from({ length: 5 }, (_, i) => (new Date().getFullYear() - i).toString());
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
        const url = await uploadImage(file, "expense-proofs");
        setFormData(prev => ({ ...prev, proofImageUrl: url }));
        toast.success("Image uploaded successfully");
    } catch (err: any) {
        console.error("Upload failed", err);
        toast.error("Failed to upload image");
    } finally {
        setIsUploading(false);
    }
  };

  const fetchCategories = async () => {
    try {
        const token = localStorage.getItem("accessToken");
        const res = await fetch("/api/admin/expense-categories", {
            headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json();
        if (json.success) setCategories(json.data);
    } catch (err) {
        console.error("Failed to fetch categories", err);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
        const token = localStorage.getItem("accessToken");
        // Using Ledger API directly as per previous implementation logic
        const res = await fetch("/api/admin/ledger", { 
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                type: "expense",
                source: formData.source,
                sourceId: formData.sourceId || undefined,
                category: formData.title, // Use title as category for manual entries
                amount: parseFloat(formData.amount),
                mode: formData.mode,
                remark: formData.remark,
                proofUrls: formData.proofImageUrl ? [formData.proofImageUrl] : [],
                date: formData.paymentDate || new Date()
            }),
        });

        const json = await res.json();
        if (!res.ok || !json.success) {
            throw new Error(json.message || "Failed to log expense");
        }

        toast.success("Expense logged successfully");
        setIsModalOpen(false);
        setFormData({
            title: "",
            category: "",
            amount: "",
            vendor: "",
            mode: "cash",
            paymentDate: new Date().toISOString().split('T')[0],
            remark: "",
            source: "office",
            sourceId: "",
            proofImageUrl: ""
        });
        fetchTransactions(); // Refresh list
    } catch (err: any) {
        toast.error(err.message || "Something went wrong");
    } finally {
        setIsSubmitting(false);
    }
  };

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        setError("Unauthorized");
        setLoading(false);
        return;
      }

      let url = `/api/admin/ledger?page=${currentPage}&limit=${limit}`;
      if (activeType !== "all") url += `&type=${activeType}`;
      if (activeSource !== "all") url += `&source=${activeSource}`;
      if (activeCategory !== "all") url += `&category=${encodeURIComponent(activeCategory)}`;
      if (searchQuery) url += `&search=${searchQuery}`;

      // Date Logic
      const now = new Date();
      let startDate, endDate;

      if (period === 'this-month') {
          startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
          endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString();
      } else if (period === 'last-month') {
          startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();
          endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59).toISOString();
      } else if (period === 'this-year') {
           startDate = new Date(now.getFullYear(), 0, 1).toISOString();
           endDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59).toISOString();
      } else if (period === 'custom-month') {
           startDate = new Date(parseInt(selectedYear), parseInt(selectedMonth) - 1, 1).toISOString();
           endDate = new Date(parseInt(selectedYear), parseInt(selectedMonth), 0, 23, 59, 59).toISOString();
      } else if (period === 'custom-year') {
           startDate = new Date(parseInt(selectedYear), 0, 1).toISOString();
           endDate = new Date(parseInt(selectedYear), 11, 31, 23, 59, 59).toISOString();
      } else if (period === 'all') {
           // No date filter
      }

      if (startDate && endDate && period !== 'all') {
          url += `&startDate=${startDate}&endDate=${endDate}`;
      }

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Failed to fetch transactions");

      setTransactions(json.data);
      setPagination(json.pagination);
      if (json.summary) setSummary(json.summary);
      if (json.chartData) setChartData(json.chartData);

    } catch (err: any) {
      console.error(err);
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTransactions();
    }, 500);
    return () => clearTimeout(timer);
  }, [currentPage, searchQuery, activeType, activeSource, period, selectedMonth, selectedYear, activeCategory]);

  /* ---------------- FORMATTING CHART DATA ---------------- */
  const formattedChartData = chartData.map((item: any) => {
    let name = "";
    if (period === 'this-year' || period === 'custom-year') {
        name = monthNames[item._id.month - 1]; // Monthly breakdown
    } else {
        name = `${item._id.day}/${item._id.month}`; // Daily breakdown
    }
    return {
        name,
        income: item.income,
        expense: item.expense
    };
  });

  const getSourceIcon = (source: string) => {
    switch (source) {
      case "project": return <Briefcase className="w-4 h-4" />;
      case "salary": return <Users className="w-4 h-4" />;
      case "office": return <Building2 className="w-4 h-4" />;
      case "vendor": return <Zap className="w-4 h-4" />;
      default: return <FileText className="w-4 h-4" />;
    }
  };

  const getSourceColor = (source: string) => {
    switch (source) {
      case "project": return "bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20";
      case "salary": return "bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20";
      case "office": return "bg-purple-50 text-purple-600 border-purple-100 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20";
      case "vendor": return "bg-orange-50 text-orange-600 border-orange-100 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/20";
      default: return "bg-slate-50 text-slate-600 border-slate-100 dark:bg-slate-500/10 dark:text-slate-400 dark:border-slate-500/20";
    }
  };

  /* ---------------- UI ---------------- */

  return (
    <div className="p-6 space-y-8 animate-in fade-in duration-500 min-h-screen bg-slate-50 dark:bg-[#020817] text-slate-900 dark:text-slate-200">
      
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
           <div className="p-2 md:p-2.5 bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400 rounded-lg md:rounded-xl border border-red-100 dark:border-red-500/20 shadow-sm shrink-0">
             <Receipt className="w-5 h-5 md:w-6 md:h-6" />
           </div>
           <div>
             <h1 className="text-xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                Expense Management
             </h1>
             <p className="text-[10px] md:text-sm text-slate-500 dark:text-slate-400 mt-0.5 md:mt-2 font-medium">Tracking company revenue, salaries, and expenditures in one place.</p>
           </div>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
            {/* Date Filter Buttons */}
            <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#040E2A] rounded-xl border border-slate-200 dark:border-slate-800 w-full sm:w-auto overflow-x-auto scrollbar-hide">
                <button 
                    onClick={() => setPeriod("this-month")}
                    className={cn(
                        "flex-1 sm:flex-none px-3 py-2 text-[10px] md:text-xs font-bold rounded-lg transition-all whitespace-nowrap",
                        period === 'this-month' ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20" : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"
                    )}
                >
                    <Calendar className="w-3 h-3 inline mr-1" />
                    This Month
                </button>
                <button 
                    onClick={() => setPeriod("this-year")}
                    className={cn(
                        "flex-1 sm:flex-none px-3 py-2 text-[10px] md:text-xs font-bold rounded-lg transition-all whitespace-nowrap",
                        period === 'this-year' ? "bg-purple-600 text-white shadow-lg shadow-purple-500/20" : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"
                    )}
                >
                    <Calendar className="w-3 h-3 inline mr-1" />
                    This Year
                </button>
                <button 
                    onClick={() => setPeriod("all")}
                    className={cn(
                        "flex-1 sm:flex-none px-3 py-2 text-[10px] md:text-xs font-bold rounded-lg transition-all whitespace-nowrap",
                        period === 'all' ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-lg" : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"
                    )}
                >
                    All
                </button>
                
                {/* Custom Month/Year Dropdown */}
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <button 
                            className={cn(
                                "flex-1 sm:flex-none px-3 py-2 text-[10px] md:text-xs font-bold rounded-lg transition-all whitespace-nowrap flex items-center justify-center gap-1",
                                period === 'custom-month' ? "bg-orange-600 text-white shadow-lg shadow-orange-500/20" : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"
                            )}
                        >
                            <Filter className="w-3 h-3" />
                            {period === 'custom-year' ? selectedYear : period === 'custom-month' ? `${monthNames[parseInt(selectedMonth)-1]} ${selectedYear}` : "Custom"}
                        </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-64 p-4 bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800">
                        <div className="space-y-3">
                            <div>
                                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Month</Label>
                                <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                                    <SelectTrigger className="h-9 mt-1 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 shadow-none">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800">
                                        {monthNames.map((month, idx) => (
                                            <SelectItem key={idx} value={(idx + 1).toString()}>
                                                {month}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Year</Label>
                                <Select value={selectedYear} onValueChange={setSelectedYear}>
                                    <SelectTrigger className="h-9 mt-1 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 shadow-none">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800">
                                        {years.map(year => (
                                            <SelectItem key={year} value={year}>
                                                {year}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <Button 
                                onClick={() => setPeriod("custom-month")}
                                className="w-full h-9 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold"
                            >
                                Apply Month Filter
                            </Button>
                            <div className="relative relative flex items-center py-2">
                                <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
                                <span className="flex-shrink-0 mx-2 text-[9px] text-slate-400 font-bold uppercase">OR</span>
                                <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
                            </div>
                            <Button 
                                onClick={() => setPeriod("custom-year")}
                                variant="outline"
                                className="w-full h-9 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-900"
                            >
                                Filter by {selectedYear} Only
                            </Button>
                        </div>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogTrigger asChild>
                    <Button className="w-full sm:w-auto bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-500/20 px-6 h-10">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Expense
                    </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[550px] border-slate-200 dark:border-slate-800 bg-white dark:bg-[#040E2A] p-0 overflow-hidden flex flex-col h-[95vh] sm:h-auto max-h-[95vh]">
                    <DialogHeader className="p-4 md:p-6 pb-2">
                        <DialogTitle className="text-xl md:text-2xl font-bold flex items-center gap-2">
                            <div className="p-2 bg-red-50 text-red-600 rounded-lg shrink-0">
                                <Receipt className="w-4 h-4 md:w-5 md:h-5" />
                            </div>
                            Log New Expense
                        </DialogTitle>
                        <DialogDescription className="text-xs md:text-sm text-slate-500">Enter manually incurred company expenditures here.</DialogDescription>
                    </DialogHeader>
                    
                    <form onSubmit={handleAddExpense} className="flex flex-col flex-1 overflow-hidden">
                        <div className="flex-1 overflow-y-auto p-4 md:p-6 pt-2 space-y-6">
                            <div className="grid grid-cols-2 gap-4 md:gap-5">
                                <div className="col-span-2 space-y-2">
                                    <Label className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-400">Expense Title</Label>
                                    <Input 
                                        placeholder="e.g. Office Stationery, Monthly Rent" 
                                        required
                                        value={formData.title}
                                        onChange={(e) => setFormData({...formData, title: e.target.value})}
                                        className="h-10 md:h-11 border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-sm"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-400">Source</Label>
                                    <Select 
                                        value={formData.source} 
                                        onValueChange={(val) => setFormData({...formData, source: val})}
                                        required
                                    >
                                        <SelectTrigger className="h-10 md:h-11 border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 shadow-none text-sm">
                                            <SelectValue placeholder="Select Source" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800">
                                            <SelectItem value="project">Project</SelectItem>
                                            <SelectItem value="office">Office</SelectItem>
                                            <SelectItem value="vendor">Vendor</SelectItem>
                                            <SelectItem value="salary">Salary</SelectItem>
                                            <SelectItem value="misc">Misc</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-400">Source ID (Opt)</Label>
                                    <Input 
                                        placeholder="PRJ-101" 
                                        value={formData.sourceId}
                                        onChange={(e) => setFormData({...formData, sourceId: e.target.value})}
                                        className="h-10 md:h-11 border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-sm"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-400">Amount (₹)</Label>
                                    <Input 
                                        type="number" 
                                        placeholder="0.00" 
                                        required
                                        value={formData.amount}
                                        onChange={(e) => setFormData({...formData, amount: e.target.value})}
                                        className="h-10 md:h-11 border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 font-bold text-sm"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-400">Method</Label>
                                    <Select 
                                        value={formData.mode} 
                                        onValueChange={(val) => setFormData({...formData, mode: val})}
                                    >
                                        <SelectTrigger className="h-10 md:h-11 border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 shadow-none text-sm">
                                            <SelectValue placeholder="Payment Mode" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800">
                                            <SelectItem value="cash">Cash</SelectItem>
                                            <SelectItem value="bank">Bank Transfer</SelectItem>
                                            <SelectItem value="upi">UPI/Netbanking</SelectItem>
                                            <SelectItem value="online">Online Card</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="col-span-2 space-y-2">
                                    <Label className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-400">Payment Proof (Image)</Label>
                                    <div className="flex flex-col gap-3">
                                        <div className="relative group">
                                            <Input 
                                                type="file" 
                                                accept="image/*"
                                                onChange={handleFileChange}
                                                className="hidden"
                                                id="proof-upload"
                                                disabled={isUploading}
                                            />
                                            <label 
                                                htmlFor="proof-upload"
                                                className={cn(
                                                    "flex flex-col items-center justify-center w-full min-h-[80px] md:min-h-[90px] border-2 border-dashed rounded-xl cursor-pointer transition-all gap-2",
                                                    formData.proofImageUrl 
                                                        ? "border-emerald-200 bg-emerald-50 dark:bg-emerald-500/5" 
                                                        : "border-slate-200 dark:border-slate-800 hover:border-red-400 hover:bg-red-50/10 dark:hover:hover:bg-red-500/5",
                                                    isUploading && "opacity-50 cursor-not-allowed"
                                                )}
                                            >
                                                {isUploading ? (
                                                    <Loader2 className="w-5 h-5 animate-spin text-red-500" />
                                                ) : formData.proofImageUrl ? (
                                                    <>
                                                        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                                                        <span className="text-[9px] md:text-[10px] font-black uppercase text-emerald-600 tracking-wider">Proof Uploaded Successfully</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Upload className="w-4 h-4 md:w-5 md:h-5 text-slate-400 group-hover:text-red-500 transition-colors" />
                                                        <span className="text-[9px] md:text-[10px] font-black uppercase text-slate-500 tracking-wider">Upload Receipt/Proof</span>
                                                    </>
                                                )}
                                            </label>
                                        </div>
                                        
                                        {formData.proofImageUrl && (
                                            <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 group shadow-sm">
                                                <img src={formData.proofImageUrl} alt="preview" className="w-full h-full object-cover" />
                                                <button 
                                                    type="button"
                                                    onClick={() => setFormData(prev => ({ ...prev, proofImageUrl: "" }))}
                                                    className="absolute inset-0 bg-red-600/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                                >
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="col-span-2 sm:col-span-1 space-y-2">
                                    <Label className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-400">Payment Date</Label>
                                    <Input 
                                        type="date" 
                                        required
                                        value={formData.paymentDate}
                                        onChange={(e) => setFormData({...formData, paymentDate: e.target.value})}
                                        className="h-10 md:h-11 border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-sm"
                                    />
                                </div>
                                <div className="col-span-2 sm:col-span-1 space-y-2">
                                    <Label className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-400">Vendor (Opt)</Label>
                                    <Input 
                                        placeholder="Payee Name" 
                                        value={formData.vendor}
                                        onChange={(e) => setFormData({...formData, vendor: e.target.value})}
                                        className="h-10 md:h-11 border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-sm"
                                    />
                                </div>
                                <div className="col-span-2 space-y-2">
                                    <Label className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-400">Remark (Optional)</Label>
                                    <Input 
                                        placeholder="Context or internal notes..." 
                                        value={formData.remark}
                                        onChange={(e) => setFormData({...formData, remark: e.target.value})}
                                        className="h-10 md:h-11 border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-sm"
                                    />
                                </div>
                            </div>
                        </div>

                        <DialogFooter className="p-4 md:p-6 pt-2 border-t border-slate-100 dark:border-slate-900 bg-slate-50/50 dark:bg-slate-900/20 gap-2 sm:gap-0">
                            <Button 
                                type="button" 
                                variant="outline" 
                                onClick={() => setIsModalOpen(false)}
                                className="flex-1 sm:flex-none border-slate-200 dark:border-slate-800 h-10 md:h-11 px-6 font-bold text-xs md:text-sm"
                            >Cancel</Button>
                            <Button 
                                type="submit" 
                                className="flex-1 sm:flex-none bg-red-600 hover:bg-red-700 text-white h-10 md:h-11 px-8 font-bold shadow-lg shadow-red-500/20 min-w-[120px] md:min-w-[140px] text-xs md:text-sm"
                                disabled={isSubmitting || isUploading}
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Saving...
                                    </>
                                ) : "Save Expense"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Button 
                variant="outline" 
                onClick={() => fetchTransactions()}
                className="bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800 h-10 px-3 md:px-4"
            >
                <RefreshCw className={cn("w-4 h-4", loading && "animate-spin", "md:mr-2")} />
                <span className="hidden md:inline">Sync</span>
            </Button>
            {/* <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-widest bg-red-50 text-red-600 border-red-100 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20 px-3 py-1">Auto-Sync Enabled</Badge> */}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
         <Card className="bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
            <div className="hidden sm:block absolute top-0 right-0 p-4 opacity-10">
                <ArrowUpRight className="w-12 h-12 text-emerald-500" />
            </div>
            <CardContent className="p-4 md:p-6">
                <p className="text-[8px] md:text-[10px] font-black uppercase tracking-widest text-slate-400">Total Revenue</p>
                <h3 className="text-lg md:text-3xl font-black text-slate-900 dark:text-white mt-1 md:mt-2 truncate">₹{summary.totalRevenue.toLocaleString()}</h3>
                <div className="hidden md:flex items-center gap-1 text-[10px] text-emerald-600 font-bold mt-2">
                    <TrendingUp className="w-3 h-3" /> TRACKING CLIENT PAYMENTS
                </div>
                <div className="md:hidden flex items-center gap-1 text-[8px] text-emerald-600 font-bold mt-1">
                    <TrendingUp className="w-2.5 h-2.5" /> REVENUE
                </div>
            </CardContent>
         </Card>
         <Card className="bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
            <div className="hidden sm:block absolute top-0 right-0 p-4 opacity-10">
                <ArrowDownRight className="w-12 h-12 text-blue-500" />
            </div>
            <CardContent className="p-4 md:p-6">
                <p className="text-[8px] md:text-[10px] font-black uppercase tracking-widest text-slate-400">Employment Costs</p>
                <h3 className="text-lg md:text-3xl font-black text-slate-900 dark:text-white mt-1 md:mt-2 truncate">₹{summary.totalSalary.toLocaleString()}</h3>
                <div className="hidden md:flex items-center gap-1 text-[10px] text-blue-600 font-bold mt-2">
                    <Users className="w-3 h-3" /> SALARIES & BONUSES
                </div>
                <div className="md:hidden flex items-center gap-1 text-[8px] text-blue-600 font-bold mt-1">
                    <Users className="w-2.5 h-2.5" /> SALARIES
                </div>
            </CardContent>
         </Card>
         <Card className="bg-red-50 dark:bg-red-900/10 border-red-100 dark:border-red-900/20 shadow-sm relative overflow-hidden">
            <div className="hidden sm:block absolute bottom-0 right-0 p-4 opacity-5">
                <DollarSign className="w-20 h-20" />
            </div>
            <CardContent className="p-4 md:p-6">
                <p className="text-[8px] md:text-[10px] font-black uppercase tracking-widest text-red-600 dark:text-red-400">Office Expenses</p>
                <h3 className="text-lg md:text-3xl font-black mt-1 md:mt-2 text-slate-900 dark:text-white truncate">₹{summary.totalExpenditure.toLocaleString()}</h3>
                <p className="hidden md:flex text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-2 items-center gap-1">
                    <TrendingDown className="w-3 h-3" /> EXCL. SALARIES
                </p>
                <p className="md:hidden flex text-[8px] font-bold text-slate-500 dark:text-slate-400 mt-1 items-center gap-1">
                    <Zap className="w-2.5 h-2.5" /> EXPENDITURE
                </p>
            </CardContent>
         </Card>
         <Card className={cn(
             "shadow-sm relative overflow-hidden border",
             (summary.totalRevenue - (summary.totalExpenditure + summary.totalSalary)) >= 0 
                ? "bg-emerald-50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-900/20" 
                : "bg-red-50 dark:bg-red-900/10 border-red-100 dark:border-red-900/20"
         )}>
             <div className="hidden sm:block absolute bottom-0 right-0 p-4 opacity-5">
                <Wallet className="w-20 h-20" />
            </div>
            <CardContent className="p-4 md:p-6">
                <p className={cn(
                    "text-[8px] md:text-[10px] font-black uppercase tracking-widest",
                    (summary.totalRevenue - (summary.totalExpenditure + summary.totalSalary)) >= 0 ? "text-emerald-600" : "text-red-600"
                )}>
                    {(summary.totalRevenue - (summary.totalExpenditure + summary.totalSalary)) >= 0 ? "Net Profit" : "Net Loss"}
                </p>
                <h3 className={cn(
                    "text-lg md:text-3xl font-black mt-1 md:mt-2 truncate",
                    (summary.totalRevenue - (summary.totalExpenditure + summary.totalSalary)) >= 0 ? "text-emerald-600" : "text-red-600"
                )}>
                    ₹{Math.abs(summary.totalRevenue - (summary.totalExpenditure + summary.totalSalary)).toLocaleString()}
                </h3>
                <p className="hidden md:flex text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-2 items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> FINAL BALANCE
                </p>
                <p className="md:hidden flex text-[8px] font-medium text-slate-500 dark:text-slate-400 mt-1 items-center gap-1">
                    <Wallet className="w-2.5 h-2.5" /> BALANCE
                </p>
            </CardContent>
         </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-4 lg:items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input 
            placeholder="Search by remark or category..." 
            className="pl-10 h-11 bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800 text-sm shadow-sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#040E2A] rounded-xl border border-slate-200 dark:border-slate-800 w-full lg:w-auto overflow-x-auto scrollbar-hide">
            <button 
                onClick={() => setActiveType("all")}
                className={cn("flex-1 lg:flex-none px-4 py-2 text-[10px] md:text-xs font-bold rounded-lg transition-all", activeType === 'all' ? "bg-red-600 text-white shadow-md shadow-red-500/20" : "text-slate-500 hover:bg-slate-50")}
            >ALL</button>
            <button 
                onClick={() => setActiveType("income")}
                className={cn("flex-1 lg:flex-none px-4 py-2 text-[10px] md:text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2", activeType === 'income' ? "bg-emerald-600 text-white shadow-md shadow-emerald-500/20" : "text-slate-500 hover:bg-slate-50")}
            >REVENUE</button>
            <button 
                onClick={() => setActiveType("expense")}
                className={cn("flex-1 lg:flex-none px-4 py-2 text-[10px] md:text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2", activeType === 'expense' ? "bg-red-600 text-white shadow-md shadow-red-500/20" : "text-slate-500 hover:bg-slate-50")}
            >EXPENSE</button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 scrollbar-hide w-full lg:w-auto">
            {['all', 'project', 'salary', 'office', 'vendor'].map(s => (
                <button 
                    key={s}
                    onClick={() => setActiveSource(s)}
                    className={cn(
                        "px-4 py-2 rounded-lg text-[10px] md:text-xs font-bold uppercase border transition-all whitespace-nowrap lg:flex-1",
                        activeSource === s 
                            ? "bg-slate-900 border-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-md" 
                            : "bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800 text-slate-500 hover:border-red-300"
                    )}
                >{s}</button>
            ))}
        </div>
      </div>

      {/* Ledger Table */}
      <Card className="border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {loading ? (
            <div className="p-20 flex flex-col items-center justify-center gap-4">
                <div className="w-10 h-10 border-4 border-slate-900 dark:border-white border-t-transparent rounded-full animate-spin" />
                <p className="text-sm font-bold text-slate-500 tracking-widest uppercase">Fetching Records...</p>
            </div>
        ) : transactions.length === 0 ? (
            <div className="p-20 text-center">
                <Database className="w-16 h-16 text-slate-200 mx-auto mb-4" />
                <h3 className="text-lg font-bold">No Records Found</h3>
                <p className="text-sm text-slate-500 mt-1">Try changing your filters or search query.</p>
            </div>
        ) : (
            <div>
                {/* Mobile View */}
                <div className=" lg:hidden divide-y divide-slate-100 dark:divide-slate-800">
                    {transactions.map((item: LedgerItem) => (
                        <div key={item._id} className="p-4 space-y-3 active:bg-slate-50 dark:active:bg-slate-900 transition-colors">
                            <div className="flex justify-between items-start">
                                <div className="flex items-center gap-3">
                                    <div className={cn(
                                        "w-9 h-9 rounded-lg flex items-center justify-center shadow-sm shrink-0",
                                        item.type === 'income' ? "bg-emerald-500 text-white" : "bg-red-500 text-white"
                                    )}>
                                        {item.type === 'income' ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="font-bold text-slate-900 dark:text-white capitalize truncate text-sm">{item.remark || 'Direct Transaction'}</p>
                                        <div className="flex items-center gap-1.5 mt-0.5">
                                            <Badge className={cn(
                                                "text-[8px] font-black tracking-widest uppercase px-1.5 py-0 h-4 min-h-0",
                                                item.type === 'income' ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : "bg-red-500/10 text-red-600 border-red-500/20"
                                            )}>
                                                {item.type}
                                            </Badge>
                                            <span className="text-[10px] text-slate-500 font-bold uppercase tabular-nums">
                                                {new Date(item.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className={cn("text-base font-black tabular-nums", item.type === 'income' ? "text-emerald-600" : "text-red-600")}>
                                        {item.type === 'income' ? '+' : '-'}₹{item.amount.toLocaleString()}
                                    </p>
                                    <p className="text-[10px] font-bold uppercase text-slate-400 mt-0.5">{item.mode}</p>
                                </div>
                            </div>
                            
                            <div className="flex items-center justify-between pt-2">
                                <div className={cn("inline-flex items-center gap-2 px-2 py-0.5 rounded-lg border text-[9px] font-black uppercase", getSourceColor(item.source))}>
                                    {getSourceIcon(item.source)}
                                    {item.source}
                                </div>
                                <span className="text-[10px] font-bold text-slate-500 capitalize bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                                    {item.category.replace('_', ' ')}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Desktop View */}
                <div className="hidden lg:block overflow-x-auto">
                    <table className="w-full text-left text-sm border-collapse">
                        <thead className="bg-slate-50 dark:bg-[#08153F] border-b border-slate-200 dark:border-slate-800 text-slate-500 font-black text-[10px] uppercase tracking-widest">
                            <tr>
                                <th className="px-6 py-4">Transaction Details</th>
                                <th className="px-6 py-4">Type</th>
                                <th className="px-6 py-4">Source</th>
                                <th className="px-6 py-4">Category</th>
                                <th className="px-6 py-4">Mode</th>
                                <th className="px-6 py-4 text-right">Amount</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {transactions.map((item: LedgerItem) => (
                                <tr key={item._id} className="hover:bg-slate-50/50 dark:hover:bg-white/5 transition-colors group">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className={cn(
                                                "w-10 h-10 rounded-xl flex items-center justify-center shadow-sm",
                                                item.type === 'income' ? "bg-emerald-500 text-white" : "bg-red-500 text-white"
                                            )}>
                                                {item.type === 'income' ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownRight className="w-5 h-5" />}
                                            </div>
                                            <div>
                                                <p className="font-bold text-slate-900 dark:text-white capitalize">{item.remark || 'Direct Transaction'}</p>
                                                <p className="text-[10px] text-slate-500 font-medium flex items-center gap-1 mt-0.5">
                                                    <Calendar className="w-3 h-3" /> {new Date(item.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                                                </p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <Badge className={cn(
                                            "text-[10px] font-black tracking-widest uppercase",
                                            item.type === 'income' ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : "bg-red-500/10 text-red-600 border-red-500/20"
                                        )}>
                                            {item.type}
                                        </Badge>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className={cn("inline-flex flex-col gap-1 items-start")}>
                                            <div className={cn("inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border text-[10px] font-bold uppercase", getSourceColor(item.source))}>
                                                {getSourceIcon(item.source)}
                                                {item.source}
                                            </div>
                                            {item.employeeName && (
                                                <span className="text-[10px] font-black text-slate-400 ml-1 truncate max-w-[120px]">
                                                    {item.employeeName}
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 font-semibold text-slate-600 dark:text-slate-400 capitalize">
                                        {item.category.replace('_', ' ')}
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2">
                                            <div className="w-2 h-2 rounded-full bg-slate-300 group-hover:bg-blue-500 transition-colors" />
                                            <span className="text-xs font-bold uppercase text-slate-500">{item.mode}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <p className={cn("text-lg font-black", item.type === 'income' ? "text-emerald-600" : "text-red-500")}>
                                            {item.type === 'income' ? '+' : '-'}₹{item.amount.toLocaleString()}
                                        </p>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        )}
      </Card>

      {/* Pagination */}
      {pagination && pagination.pages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between bg-white dark:bg-[#040E2A] p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm gap-4">
            <p className="text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-widest">
                Showing {transactions.length} of {pagination.total} records
            </p>
            <div className="flex items-center gap-2 w-full sm:w-auto justify-center">
                <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="h-8 md:h-9 border-slate-200 dark:border-slate-800 flex-1 sm:flex-none text-xs"
                >
                    <ArrowLeft className="w-3.5 h-3.5 mr-1 md:mr-2" /> Prev
                </Button>
                <div className="h-8 md:h-9 px-4 flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg text-[10px] md:text-xs font-black">
                    {currentPage} / {pagination.pages}
                </div>
                <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setCurrentPage(p => Math.min(pagination.pages, p + 1))}
                    disabled={currentPage === pagination.pages}
                    className="h-8 md:h-9 border-slate-200 dark:border-slate-800 flex-1 sm:flex-none text-xs"
                >
                    Next <ArrowRight className="w-3.5 h-3.5 ml-1 md:ml-2" />
                </Button>
            </div>
        </div>
      )}

    </div>
  );
}
