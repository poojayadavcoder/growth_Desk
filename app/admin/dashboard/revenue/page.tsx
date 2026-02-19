"use client";

import { useEffect, useState } from "react";
import {
  DollarSign,
  Clock,
  BarChart3,
  RefreshCw,
  CreditCard,
  Briefcase,
  TrendingUp,
  Calendar as CalendarIcon
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { useSearchParams, useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ProjectsList from "./_components/ProjectsList";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer
} from 'recharts';

type RevenueResponse = {
  period: string;
  startDate: string;
  endDate: string;
  summary: {
    totalReceived: number;
    netReceived: number;
    pendingAmount: number;
    totalGstCollected: number;
    totalProjectValue: number;
    receivedGst: number;
    pendingGst: number;
  };
  monthlyBreakdown: {
    _id: { year: number; month: number; day?: number; dayOfWeek?: number };
    total: number;
    count: number;
    date?: string;
  }[];
  byPaymentMethod: {
    _id: string;
    total: number;
    count: number;
  }[];
  topProjects: {
    projectName: string;
    clientName: string;
    totalAmount: number;
    receivedAmount: number;
    leftAmount: number;
    gstAmount: number;
    status: string;
    collectionRate: number;
  }[];
};

const monthNames = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

const dayNames = [
  "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"
];

import { Suspense } from "react";

const RevenuePageContent = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const [revenue, setRevenue] = useState<RevenueResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState("year");
  
  // Custom Month/Year State
  // Custom Range State
  const [selectedMonth, setSelectedMonth] = useState<string>((new Date().getMonth() + 1).toString());
  const [selectedYear, setSelectedYear] = useState<string>(new Date().getFullYear().toString());
  const [startMonth, setStartMonth] = useState<string>("1");
  const [startYear, setStartYear] = useState<string>(new Date().getFullYear().toString());
  const [endMonth, setEndMonth] = useState<string>((new Date().getMonth() + 1).toString());
  const [endYear, setEndYear] = useState<string>(new Date().getFullYear().toString());

  const currentTab = searchParams.get("tab") || "overview";

  const onTabChange = (value: string) => {
    router.push(`/admin/dashboard/revenue?tab=${value}`);
  };

  useEffect(() => {
    const fetchRevenue = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("accessToken");

        if (!token) {
          setError("Unauthorized");
          setLoading(false);
          return;
        }

        let url = `/api/admin/revenue?period=${period}`;
        if (period === 'custom-month') {
            url += `&month=${selectedMonth}&year=${selectedYear}`;
        } else if (period === 'custom-year') {
            url += `&year=${selectedYear}`;
        } else if (period === 'custom-range') {
            url += `&startMonth=${startMonth}&startYear=${startYear}&endMonth=${endMonth}&endYear=${endYear}`;
        }

        const res = await fetch(url, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const json = await res.json();

        if (!res.ok || !json.success) {
          throw new Error(json.message || "Failed to fetch revenue");
        }

        setRevenue(json.data);
      } catch (err: any) {
        console.error("Revenue API error:", err);
        setError(err.message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    };

    fetchRevenue();
  }, [period, selectedMonth, selectedYear, startMonth, startYear, endMonth, endYear]);

  // Generate last 5 years for dropdown
  const years = Array.from({ length: 5 }, (_, i) => (new Date().getFullYear() - i).toString());

  /* ---------------- FORMATTERS ---------------- */
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  /* ---------------- CHART DATA PREP ---------------- */
  const getChartData = () => {
    if (!revenue) return [];
    
    // For weekly view, show day names (Sunday, Monday, etc.)
    if (period === "week") {
      return revenue.monthlyBreakdown.map(item => {
        // dayOfWeek in MongoDB: 1 = Sunday, 2 = Monday, ..., 7 = Saturday
        const dayIndex = item._id.dayOfWeek ? item._id.dayOfWeek - 1 : 0;
        return {
          name: dayNames[dayIndex],
          total: item.total
        };
      });
    }
    
    // For monthly view OR custom-month, show day numbers (1, 2, 3, ... 31)
    if (period === "month" || period === "custom-month") {
      return revenue.monthlyBreakdown.map(item => ({
        name: item._id.day ? `${item._id.day}` : '',
        total: item.total
      }));
    }
    
    // For quarter and year, show month names (Jan, Feb, Mar, etc.)
    return revenue.monthlyBreakdown.map(item => ({
      name: `${monthNames[item._id.month - 1]}`,
      total: item.total
    }));
  };

  /* ---------------- LOADING STATE ---------------- */
  if (loading && !revenue) {
    return (
      <div className="flex h-[80vh] w-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-slate-500">Loading Revenue Data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-[50vh] w-full items-center justify-center">
        <div className="p-4 bg-red-50 text-red-600 rounded-lg border border-red-100 flex items-center gap-2">
          <div className="h-4 w-4" />
          <div>
            <p className="font-semibold">Error Loading Dashboard</p>
            <p className="text-sm">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!revenue) return null;

  const {
    summary,
    byPaymentMethod,
    topProjects
  } = revenue;

  return (
    <div className="p-6 space-y-8 animate-in fade-in duration-500 min-h-screen bg-slate-50 dark:bg-[#020817] text-slate-900 dark:text-slate-200">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
           <div className="p-2 md:p-2.5 bg-blue-600 rounded-lg md:rounded-xl text-white shadow-lg shadow-blue-500/30 shrink-0">
             <DollarSign className="w-5 h-5 md:w-6 md:h-6" />
           </div>
           <div>
             <h1 className="text-xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Revenue Management
             </h1>
             <p className="text-slate-500 dark:text-slate-400 mt-1 text-xs md:text-sm">
                Track projects, payments, and financial timelines
             </p>
           </div>
        </div>
        
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {(period === 'custom-month' || period === 'custom-year') && (
                <div className="flex gap-2 flex-1 sm:flex-none">
                   {period === 'custom-month' && (
                       <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                          <SelectTrigger className="flex-1 sm:w-[120px] bg-white dark:bg-[#040E2A]">
                              <SelectValue placeholder="Month" />
                          </SelectTrigger>
                          <SelectContent>
                              {monthNames.map((m, i) => (
                                  <SelectItem key={i} value={(i + 1).toString()}>{m}</SelectItem>
                              ))}
                          </SelectContent>
                       </Select>
                   )}
                   <Select value={selectedYear} onValueChange={setSelectedYear}>
                      <SelectTrigger className="flex-1 sm:w-[100px] bg-white dark:bg-[#040E2A]">
                          <SelectValue placeholder="Year" />
                      </SelectTrigger>
                      <SelectContent>
                          {years.map((y) => (
                              <SelectItem key={y} value={y}>{y}</SelectItem>
                          ))}
                      </SelectContent>
                   </Select>
                </div>
            )}

            {period === 'custom-range' && (
                <div className="flex flex-wrap gap-2 items-center bg-white dark:bg-[#040E2A] p-2 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm animate-in zoom-in-95 duration-200">
                   <div className="flex items-center gap-2">
                       <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">From</span>
                       <Select value={startMonth} onValueChange={setStartMonth}>
                          <SelectTrigger className="w-[100px] h-9 bg-slate-50 dark:bg-slate-900 border-none rounded-lg text-xs">
                              <SelectValue placeholder="Month" />
                          </SelectTrigger>
                          <SelectContent>
                              {monthNames.map((m, i) => (
                                  <SelectItem key={i} value={(i + 1).toString()}>{m}</SelectItem>
                              ))}
                          </SelectContent>
                       </Select>
                       <Select value={startYear} onValueChange={setStartYear}>
                          <SelectTrigger className="w-[90px] h-9 bg-slate-50 dark:bg-slate-900 border-none rounded-lg text-xs">
                              <SelectValue placeholder="Year" />
                          </SelectTrigger>
                          <SelectContent>
                              {years.map((y) => (
                                  <SelectItem key={y} value={y}>{y}</SelectItem>
                              ))}
                          </SelectContent>
                       </Select>
                   </div>
                   
                   <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-1 hidden sm:block"></div>

                   <div className="flex items-center gap-2">
                       <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">To</span>
                       <Select value={endMonth} onValueChange={setEndMonth}>
                          <SelectTrigger className="w-[100px] h-9 bg-slate-50 dark:bg-slate-900 border-none rounded-lg text-xs">
                              <SelectValue placeholder="Month" />
                          </SelectTrigger>
                          <SelectContent>
                              {monthNames.map((m, i) => (
                                  <SelectItem key={i} value={(i + 1).toString()}>{m}</SelectItem>
                              ))}
                          </SelectContent>
                       </Select>
                       <Select value={endYear} onValueChange={setEndYear}>
                          <SelectTrigger className="w-[90px] h-9 bg-slate-50 dark:bg-slate-900 border-none rounded-lg text-xs">
                              <SelectValue placeholder="Year" />
                          </SelectTrigger>
                          <SelectContent>
                              {years.map((y) => (
                                  <SelectItem key={y} value={y}>{y}</SelectItem>
                              ))}
                          </SelectContent>
                       </Select>
                   </div>
                </div>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="flex-1 sm:flex-none bg-white dark:bg-[#040E2A] gap-2 font-medium min-w-[140px]">
                  <CalendarIcon className="h-4 w-4 text-slate-500" />
                  <span className="capitalize">
                      {
                      period === 'all' ? 'All Time':
                      period === 'year' ? 'This Year' : 
                       period === 'month' ? 'This Month' : 
                       period === 'quarter' ? 'This Quarter' : 
                       period === 'custom-month' ? 'Specific Month' :
                       period === 'custom-year' ? 'Specific Year' :
                       period === 'custom-range' ? 'Custom Range' :
                      //  period === 'all' ? 'All Time' :
                       'Last 7 Days'}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setPeriod("all")}>All Time</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setPeriod("week")}>Last 7 Days</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setPeriod("month")}>This Month</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setPeriod("quarter")}>This Quarter</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setPeriod("year")}>This Year</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setPeriod("custom-month")}>Select Month...</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setPeriod("custom-year")}>Select Year...</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setPeriod("custom-range")}>Select Range...</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="outline" size="icon" onClick={() => window.location.reload()} className="bg-white dark:bg-[#040E2A] shrink-0">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <Tabs value={currentTab} onValueChange={onTabChange} className="space-y-6">
        <TabsList className="bg-white dark:bg-[#040E2A] border border-slate-200 dark:border-slate-800 p-1 rounded-xl w-full md:w-auto grid grid-cols-2 md:inline-flex gap-1">
          <TabsTrigger value="overview" className="rounded-lg data-[state=active]:bg-slate-100 dark:data-[state=active]:bg-slate-800 data-[state=active]:text-primary data-[state=active]:shadow-none font-medium text-[10px] sm:text-xs md:text-sm px-2 sm:px-3 md:px-4 py-2">
            <span className="hidden sm:inline">Analytics Dashboard</span>
            <span className="sm:hidden">Analytics</span>
          </TabsTrigger>
          <TabsTrigger value="projects" className="rounded-lg data-[state=active]:bg-slate-100 dark:data-[state=active]:bg-slate-800 data-[state=active]:text-primary data-[state=active]:shadow-none font-medium text-[10px] sm:text-xs md:text-sm px-2 sm:px-3 md:px-4 py-2">
            <span className="hidden sm:inline">Project List & Timeline</span>
            <span className="sm:hidden">Projects</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-8">
          {/* Key Metrics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
            <MetricCard 
              title="Gross Collection" 
              value={summary.totalReceived || 0} 
              icon={DollarSign} 
              color="emerald" 
              subtext="Total Paid"
            />
            <MetricCard 
              title="Net Income" 
              value={summary.netReceived || 0} 
              icon={Briefcase} 
              color="blue" 
              subtext="Excl. GST"
            />
            <MetricCard 
              title="Pending" 
              value={summary.pendingAmount} 
              icon={Clock} 
              color="orange" 
              subtext="Outstanding"
            />
            <MetricCard 
              title="GST Received" 
              value={summary.receivedGst || 0} 
              icon={CreditCard} 
              color="emerald" 
              subtext="Collected"
            />
            <MetricCard 
              title="GST Pending" 
              value={summary.pendingGst || 0} 
              icon={RefreshCw} 
              color="red" 
              subtext="To Collect"
            />
             <MetricCard 
              title="Project Value" 
              value={summary.totalProjectValue || 0} 
              icon={TrendingUp} 
              color="blue" 
              subtext="Potential"
            />
            <MetricCard 
              title="GST Liability" 
              value={summary.totalGstCollected || 0} 
              icon={Briefcase} 
              color="purple" 
              subtext="Tax Expected"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Revenue Trend Chart */}
            <Card className="lg:col-span-2 shadow-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#040E2A] rounded-2xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <BarChart3 className="w-5 h-5 text-blue-500" />
                  Revenue Trends
                </CardTitle>
                <CardDescription>Income performance over time</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={getChartData()}>
                      <defs>
                        <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                      <XAxis 
                        dataKey="name" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{fill: '#94a3b8', fontSize: 12}} 
                        dy={10}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{fill: '#94a3b8', fontSize: 12}} 
                        tickFormatter={(value) => `₹${value/1000}k`}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          borderRadius: '12px', 
                          border: 'none', 
                          boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                          backgroundColor: '#fff',
                          color: '#000'
                        }}
                        formatter={(value: any) => formatCurrency(Number(value) || 0)}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="total" 
                        stroke="#3b82f6" 
                        strokeWidth={3}
                        fillOpacity={1} 
                        fill="url(#colorTotal)" 
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Payment Methods */}
             <Card className="shadow-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#040E2A] rounded-2xl">
               <CardHeader className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800">
                <CardTitle className="text-base font-semibold">Payment Channels</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  {byPaymentMethod.length > 0 ? byPaymentMethod.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900/50 hover:border-blue-200 transition-colors">
                      <div className="flex items-center gap-3">
                         <div className="h-10 w-10 rounded-full bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center text-blue-500">
                           <CreditCard className="w-5 h-5" />
                         </div>
                         <div>
                           <p className="text-sm font-semibold text-slate-900 dark:text-white capitalize">{item._id}</p>
                           <p className="text-xs text-slate-500">{item.count} Transactions</p>
                         </div>
                      </div>
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{formatCurrency(item.total)}</p>
                    </div>
                  )) : (
                    <p className="text-center text-slate-500 py-6">No payment data</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {/* Top Projects Table */}
            <Card className="shadow-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#040E2A] rounded-2xl overflow-hidden">
               <CardHeader className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800">
                <CardTitle className="text-base font-semibold">Top Performing Projects</CardTitle>
              </CardHeader>
                <div className="md:hidden space-y-4 p-4">
                  {topProjects.length > 0 ? topProjects.map((item, idx) => (
                    <div key={idx} className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900/40 space-y-3">
                      <div className="flex justify-between items-start">
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 dark:text-white truncate">{item.projectName}</p>
                          <p className="text-xs text-slate-500 truncate">{item.clientName}</p>
                        </div>
                        <span className={cn(
                          "px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide border shrink-0",
                          item.status === "completed" ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" :
                          item.status === "in-progress" ? "bg-blue-500/10 text-blue-500 border-blue-500/20" :
                          "bg-slate-100 text-slate-500 border-slate-200"
                        )}>
                          {item.status}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-50 dark:border-slate-800">
                        <div>
                          <p className="text-[10px] text-slate-500 uppercase font-bold">Project Value</p>
                          <p className="text-sm font-semibold">{formatCurrency(item.totalAmount)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-slate-500 uppercase font-bold">Received</p>
                          <p className="text-sm font-bold text-emerald-600">{formatCurrency(item.receivedAmount)}</p>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-bold">
                          <span className="text-slate-500 uppercase">Collection Rate</span>
                          <span className="text-emerald-500">{item.collectionRate}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${item.collectionRate}%` }} />
                        </div>
                      </div>
                    </div>
                  )) : (
                    <div className="text-center py-8 text-slate-500">No projects found</div>
                  )}
                </div>

                <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 dark:bg-[#020817] text-slate-500 font-medium border-b border-slate-100 dark:border-slate-800">
                      <tr>
                        <th className="px-6 py-3">Project</th>
                        <th className="px-6 py-3 text-right">Value</th>
                        <th className="px-6 py-3 text-right">Received</th>
                        <th className="px-6 py-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {topProjects.length > 0 ? topProjects.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="px-6 py-4">
                            <p className="font-medium text-slate-900 dark:text-white">{item.projectName}</p>
                            <p className="text-xs text-slate-500">{item.clientName}</p>
                          </td>
                          <td className="px-6 py-4 text-right font-medium">{formatCurrency(item.totalAmount)}</td>
                          <td className="px-6 py-4 text-right">
                             <span className="text-emerald-600 dark:text-emerald-500 font-medium">
                              {formatCurrency(item.receivedAmount)}
                             </span>
                             <div className="w-full h-1 bg-slate-100 dark:bg-slate-800 rounded-full mt-1.5 overflow-hidden">
                               <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${item.collectionRate}%` }} />
                             </div>
                          </td>
                           <td className="px-6 py-4 text-center">
                            <span className={cn(
                              "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide border",
                              item.status === "completed" ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" :
                              item.status === "in-progress" ? "bg-blue-500/10 text-blue-500 border-blue-500/20" :
                              "bg-slate-100 text-slate-500 border-slate-200"
                            )}>
                              {item.status}
                            </span>
                          </td>
                        </tr>
                      )) : (
                        <tr>
                          <td colSpan={4} className="px-6 py-8 text-center text-slate-500">No projects found</td>
                        </tr>
                      )}
                    </tbody>
                    </table>
                </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="projects">
          <ProjectsList />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default function RevenuePage() {
  return (
    <Suspense fallback={
        <div className="flex h-[80vh] w-full items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm font-medium text-slate-500">Initializing Dashboard...</p>
          </div>
        </div>
    }>
       <RevenuePageContent />
    </Suspense>
  );
}

// Helper component for Cards
function MetricCard({ title, value, icon: Icon, color, subtext, valueClass }: any) {
  const colorMap: Record<string, string> = {
    emerald: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
    blue: "text-blue-500 bg-blue-500/10 border-blue-500/20",
    red: "text-red-500 bg-red-500/10 border-red-500/20",
    orange: "text-orange-500 bg-orange-500/10 border-orange-500/20",
    purple: "text-purple-500 bg-purple-500/10 border-purple-500/20",
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#040E2A] shadow-sm hover:shadow-md transition-all h-full">
      <CardContent className="p-3 md:p-5">
        <div className="flex justify-between items-start mb-2 md:mb-4">
          <div className="min-w-0">
            <p className="text-[9px] md:text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">{title}</p>
            <h3 className={cn("text-base md:text-2xl font-bold mt-0.5 md:mt-1 text-slate-900 dark:text-white truncate", valueClass)}>
              {formatCurrency(value)}
            </h3>
          </div>
          <div className={cn("p-1.5 md:p-2.5 rounded-lg md:rounded-xl border shrink-0", colorMap[color])}>
            <Icon className="w-3.5 h-3.5 md:w-5 md:h-5" />
          </div>
        </div>
        <div className="flex items-center gap-2 text-[9px] md:text-xs text-slate-500">
           {subtext && <span className="font-medium bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded-full truncate">{subtext}</span>}
        </div>
      </CardContent>
    </Card>
  );
}
