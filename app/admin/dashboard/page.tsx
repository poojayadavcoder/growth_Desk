"use client";

import { useEffect, useState } from "react";
import {
  Users,
  UserCheck,
  UserMinus,
  Calendar,
  DollarSign,
  Briefcase,
  Clock,
  TrendingUp,
  Activity,
  Filter,
  ChevronDown,
  Check,
  CalendarDays,
  Trophy,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useTheme } from "@/app/context/theme-context";

/* ---------------- TYPES ---------------- */

type DashboardData = {
  leads: {
    total: number;
    today: number;
    byTemperature: { hot: number; warm: number; cold: number };
  };
  team: {
    total: number;
    active: number;
  };
  followups: {
    today: number;
    pending: number;
  };
  revenue: {
    monthly: number;
    completedProjects: number;
  };
  dealsWon: number;
  topPerformers: {
    name: string;
    completedDeals: number;
    revenue: number;
  }[];
};

type FilterType = "all" | "weekly" | "monthly" | "yearly" | "custom";

/* ---------------- DASHBOARD COMPONENT ---------------- */

export default function DashboardPage() {
  const { theme, toggleTheme } = useTheme();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  // Filter states
  const [activeFilter, setActiveFilter] = useState<FilterType>("monthly");
  const [customStartDate, setCustomStartDate] = useState<string>("");
  const [customEndDate, setCustomEndDate] = useState<string>("");

  // Get date range based on filter type
  const getDateRange = (filter: FilterType): { startDate: string | null; endDate: string | null } => {
    const now = new Date();
    let startDate: Date | null = null;
    const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

    switch (filter) {
      case "weekly":
        startDate = new Date(now);
        startDate.setDate(now.getDate() - 7);
        break;
      case "monthly":
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case "yearly":
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
      case "custom":
        return {
          startDate: customStartDate || null,
          endDate: customEndDate || null,
        };
      case "all":
        startDate = new Date(0); // Start from beginning (Unix Epoch)
        break;
      default:
        return { startDate: null, endDate: null };
    }

    return {
      startDate: startDate?.toISOString() || null,
      endDate: endDate.toISOString(),
    };
  };

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        // Wait a small bit for Layout to sync token if it just changed
        let token = localStorage.getItem("accessToken");
        
        if (!token) {
           // Retry once after a tiny delay if session might be syncing
           await new Promise(r => setTimeout(r, 500));
           token = localStorage.getItem("accessToken");
        }

        if (!token) {
          setError("Unauthorized - No Session Found");
          setLoading(false);
          return;
        }

        // Build URL with date filter params
        const { startDate, endDate } = getDateRange(activeFilter);
        const params = new URLSearchParams();
        if (startDate) params.append("startDate", startDate);
        if (endDate) params.append("endDate", endDate);
        
        const url = `/api/admin/dashboard${params.toString() ? `?${params.toString()}` : ""}`;

        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.status === 401) {
          // If we have a token but it's rejected, clear it and force re-auth sync
          localStorage.removeItem("accessToken");
          window.location.reload(); // Reloading will trigger AdminLayout sync
          return;
        }

        const json = await res.json();
        if (!res.ok || !json.success) throw new Error("Failed to fetch dashboard");
        setData(json.data);
      } catch (err: any) {
        console.error(err);
        setError(err.message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, [activeFilter, customStartDate, customEndDate]);

  if (loading)
    return (
      <div className="flex h-[50vh] w-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-slate-500">Loading Dashboard...</p>
        </div>
      </div>
    );

  if (error)
    return (
      <div className="flex h-[50vh] w-full items-center justify-center">
        <div className="p-4 bg-red-50 text-red-600 rounded-lg border border-red-100">
          <p className="font-semibold">Error</p>
          <p className="text-sm">{error}</p>
        </div>
      </div>
    );

  if (!data) return null;

  const { leads, team, followups, revenue, dealsWon, topPerformers } = data;
  

  return (
    <div className="space-y-8 animate-in fade-in duration-500 p-6 min-h-screen bg-slate-50 dark:bg-[#020817] text-slate-900 dark:text-slate-200 uppercase tracking-widest">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-medium tracking-tight text-slate-900 dark:text-white normal-case">Dashboard</h1>
          <p className="text-slate-500 dark:text-slate-400 normal-case">Overview of your business performance.</p>
        </div>

        <div className="flex items-center gap-2">
          {activeFilter === "custom" && (
            <Popover>
              <PopoverTrigger asChild>
                <button className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-[#040E2A] border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors animate-in fade-in slide-in-from-right-4 duration-300">
                  <CalendarDays className="w-4 h-4 text-slate-500" />
                  <span className="normal-case">
                    {customStartDate ? new Date(customStartDate).toLocaleDateString() : "Start Date"} -{" "}
                    {customEndDate ? new Date(customEndDate).toLocaleDateString() : "End Date"}
                  </span>
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-4 bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800" align="end">
                <div className="flex flex-col gap-4">
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm text-slate-900 dark:text-white normal-case">Select Date Range</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Start</label>
                        <input
                          type="date"
                          value={customStartDate}
                          onChange={(e) => setCustomStartDate(e.target.value)}
                          className="p-2 border border-slate-200 dark:border-slate-800 rounded-md text-sm bg-slate-50 dark:bg-[#020817] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">End</label>
                        <input
                          type="date"
                          value={customEndDate}
                          onChange={(e) => setCustomEndDate(e.target.value)}
                          className="p-2 border border-slate-200 dark:border-slate-800 rounded-md text-sm bg-slate-50 dark:bg-[#020817] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 active:scale-95">
                <Filter className="w-4 h-4" />
                <span>{activeFilter === "all" ? "All Time" : activeFilter}</span>
                <ChevronDown className="w-4 h-4 opacity-50" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800">
              <DropdownMenuItem 
                onClick={() => setActiveFilter("all")}
                className="cursor-pointer text-slate-700 dark:text-slate-300 focus:bg-slate-50 dark:focus:bg-slate-800"
              >
                <div className="flex items-center justify-between w-full">
                  <span>All Time</span>
                  {activeFilter === "all" && <Check className="w-4 h-4 text-blue-600" />}
                </div>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-slate-100 dark:bg-slate-800" />
              <DropdownMenuItem 
                onClick={() => setActiveFilter("weekly")}
                className="cursor-pointer text-slate-700 dark:text-slate-300 focus:bg-slate-50 dark:focus:bg-slate-800"
              >
                <div className="flex items-center justify-between w-full">
                  <span>Weekly</span>
                  {activeFilter === "weekly" && <Check className="w-4 h-4 text-blue-600" />}
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => setActiveFilter("monthly")}
                className="cursor-pointer text-slate-700 dark:text-slate-300 focus:bg-slate-50 dark:focus:bg-slate-800"
              >
                <div className="flex items-center justify-between w-full">
                  <span>Monthly</span>
                  {activeFilter === "monthly" && <Check className="w-4 h-4 text-blue-600" />}
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => setActiveFilter("yearly")}
                className="cursor-pointer text-slate-700 dark:text-slate-300 focus:bg-slate-50 dark:focus:bg-slate-800"
              >
                <div className="flex items-center justify-between w-full">
                  <span>Yearly</span>
                  {activeFilter === "yearly" && <Check className="w-4 h-4 text-blue-600" />}
                </div>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-slate-100 dark:bg-slate-800" />
              <DropdownMenuItem 
                onClick={() => setActiveFilter("custom")}
                className="cursor-pointer text-slate-700 dark:text-slate-300 focus:bg-slate-50 dark:focus:bg-slate-800"
              >
                <div className="flex items-center justify-between w-full">
                  <span>Custom Range</span>
                  {activeFilter === "custom" && <Check className="w-4 h-4 text-blue-600" />}
                </div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* ---------------- KEY METRICS ---------------- */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard
          title={activeFilter === 'monthly' ? "Monthly Leads" : activeFilter === 'weekly' ? "Weekly Leads" : activeFilter === 'yearly' ? "Yearly Leads" : activeFilter === 'all' ? "Total Leads" : "Leads"}
          value={leads.total}
          subtext={`+${leads.today} today`}
          icon={Users}
          iconColor="text-blue-500"
          bgColor="bg-blue-500/10"
        />
        <StatCard
          title={activeFilter === 'monthly' ? "Monthly Revenue" : activeFilter === 'weekly' ? "Weekly Revenue" : activeFilter === 'yearly' ? "Yearly Revenue" : activeFilter === 'all' ? "Total Revenue" : "Revenue"}
          value={`₹${revenue.monthly.toLocaleString()}`}
          subtext={`${revenue.completedProjects} Projects Completed`}
          icon={DollarSign}
          iconColor="text-emerald-500"
          bgColor="bg-emerald-500/10"
        />
        <StatCard
          title={activeFilter === 'monthly' ? "Deals Won (Monthly)" : activeFilter === 'weekly' ? "Deals Won (Weekly)" : activeFilter === 'yearly' ? "Deals Won (Yearly)" : activeFilter === 'all' ? "Total Deals Won" : "Deals Won"}
          value={dealsWon}
          subtext="Deal Closed Stage"
          icon={Trophy}
          iconColor="text-yellow-500"
          bgColor="bg-yellow-500/10"
        />
        <StatCard
          title="Pending Follow-ups"
          value={followups.pending}
          subtext={`${followups.today} due today`}
          icon={Clock}
          iconColor="text-orange-500"
          bgColor="bg-orange-500/10"
        />
        <StatCard
          title="Team Activity"
          value={`${team.active}/${team.total}`}
          subtext="Active Members"
          icon={Activity}
          iconColor="text-purple-500"
          bgColor="bg-purple-500/10"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* ---------------- LEADS BY TEMPERATURE ---------------- */}
        <Card className="shadow-xl border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-2xl">
          <CardHeader>
            <CardTitle className="text-slate-900 dark:text-white font-medium">Lead Quality</CardTitle>
            <CardDescription className="text-slate-500 font-medium">Breakdown by lead temperature</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <TempItem 
                label="Hot Leads" 
                value={leads.byTemperature.hot} 
                total={leads.total} 
                color="bg-red-500" 
              />
              <TempItem 
                label="Warm Leads" 
                value={leads.byTemperature.warm} 
                total={leads.total} 
                color="bg-orange-500" 
              />
              <TempItem 
                label="Cold Leads" 
                value={leads.byTemperature.cold} 
                total={leads.total} 
                color="bg-blue-500" 
              />
            </div>
            <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-medium text-slate-900 dark:text-white">{leads.byTemperature.hot}</div>
                <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Hot</div>
              </div>
              <div>
                <div className="text-2xl font-medium text-slate-900 dark:text-white">{leads.byTemperature.warm}</div>
                <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Warm</div>
              </div>
              <div>
                <div className="text-2xl font-medium text-slate-900 dark:text-white">{leads.byTemperature.cold}</div>
                <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Cold</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ---------------- TOP PERFORMERS ---------------- */}
        <Card className="lg:col-span-2 shadow-xl border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-2xl">
          <CardHeader>
            <CardTitle className="text-slate-900 dark:text-white font-medium">Top Performers</CardTitle>
            <CardDescription className="text-slate-500 font-medium">Highest revenue generating team members</CardDescription>
          </CardHeader>
          <CardContent>
            {topPerformers.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-full mb-3">
                  <UserMinus className="w-6 h-6 text-slate-400 dark:text-slate-600" />
                </div>
                <p className="text-slate-500 font-medium">No performance data available yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {topPerformers.map((person, idx) => (
                  <div 
                    key={idx} 
                    className="flex items-center p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#08153F]/50 hover:bg-slate-50 dark:hover:bg-[#08153F] transition-colors group"
                  >
                    <div className="flex items-center justify-center w-10 h-10 rounded-full bg-white dark:bg-[#040E2A] border border-slate-200 dark:border-slate-700 font-bold text-blue-500 shadow-sm mr-4">
                      {person.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900 dark:text-white truncate">{person.name}</p>
                      <p className="text-sm text-slate-500">{person.completedDeals} deals closed</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-900 dark:text-white">₹{person.revenue.toLocaleString()}</p>
                      {idx === 0 && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 mt-1">
                          <TrendingUp className="w-3 h-3 mr-1" /> Top
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ---------------- HELPER COMPONENTS ---------------- */

function StatCard({ title, value, subtext, icon: Icon, iconColor, bgColor }: any) {
  return (
    <Card className="shadow-xl border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-2xl overflow-hidden relative group transition-all duration-300 hover:shadow-blue-500/5">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className={cn("p-2 rounded-xl border border-slate-100 dark:border-white/5 transition-transform group-hover:scale-110 duration-200 shadow-lg", bgColor)}>
            <Icon className={cn("w-6 h-6", iconColor)} />
          </div>
        </div>
        <div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">{title}</h3>
          <div className="text-2xl font-medium text-slate-900 dark:text-white tracking-tight">{value}</div>
          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-600 uppercase tracking-widest mt-1.5">{subtext}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function TempItem({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
  
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest">
        <span className="text-slate-400">{label}</span>
        <span className="text-slate-500">{percentage}%</span>
      </div>
      <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700/50">
        <div 
          className={cn("h-full rounded-full transition-all duration-700", color)} 
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
