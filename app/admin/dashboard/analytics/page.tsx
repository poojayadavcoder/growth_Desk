// @ts-nocheck
"use client";

import { useEffect, useState } from "react";
import {
  Users,
  IndianRupee,
  BarChart3,
  TrendingUp,
  RefreshCw,
  ArrowRightLeft,
  Filter,
  CheckCircle,
  AlertTriangle,
  Clock,
  Zap,
  Timer,
  Activity,
  UserCheck,
  User
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/* ---------------- TYPES ---------------- */

type ClientAnalytics = {
  summary: {
    totalClients: number;
    totalLifetimeValue: number;
    avgClientValue: number;
    avgProjectsPerClient: number;
  };
  segments: {
    highValue: { count: number; totalValue: number };
    mediumValue: { count: number; totalValue: number };
    lowValue: { count: number; totalValue: number };
  };
  topClients: {
    name: string;
    totalValue: number;
    projectsCount: number;
  }[];
};

type ConversionItem = {
  _id: string;
  name: string;
  totalLeads: number;
  hotLeads: number;
  warmLeads: number;
  coldLeads: number;
  wonDeals: number;
  revenue: number;
  conversionRate: number;
};

type FunnelData = {
  leads: number;
  proposals: number;
  wonDeals: number;
};

type LeadOverview = {
  hot: number;
  warm: number;
  cold: number;
};

type PaymentCollection = {
  period: string;
  startDate: string;
  summary: {
    totalBilled: number;
    totalCollected: number;
    pendingAmount: number;
    collectionRate: number;
  };
  byStatus: any[];
  monthlyTrend: any[];
  byPerson: any[];
};

type ResponseTimeAnalytics = {
  period: string;
  startDate: string;
  overall: {
    totalLeadsContacted: number;
    avgResponseTimeHours: number;
  };
  distribution: {
    under1Hour: { count: number; percentage: number | null };
    under4Hours: { count: number; percentage: number | null };
    under24Hours: { count: number; percentage: number | null };
    over24Hours: { count: number; percentage: number | null };
  };
  byPerson: any[];
};

type SourcePerformance = {
  period: string;
  startDate: string;
  sources: {
    _id: string;
    name: string;
    totalLeads: number;
    hotLeads: number;
    warmLeads: number;
    coldLeads: number;
    wonDeals: number;
    revenue: number;
    conversionRate: number;
    qualityScore: number;
    averageDealValue: number;
  }[];
  totals: {
    totalLeads: number;
    wonDeals: number;
    revenue: number;
    overallConversionRate: number;
  };
};

/* ---------------- ANALYTICS PAGE ---------------- */

const ClientAnalyticsPage = () => {
  const [data, setData] = useState<ClientAnalytics | null>(null);
  const [conversionData, setConversionData] = useState<ConversionItem[]>([]);
  const [funnelData, setFunnelData] = useState<FunnelData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [leadOverview, setLeadOverview] = useState<LeadOverview | null>(null);
  const [paymentCollection, setPaymentCollection] = useState<PaymentCollection | null>(null);
  const [responseTime, setResponseTime] = useState<ResponseTimeAnalytics | null>(null);
  const [sourcePerformance, setSourcePerformance] = useState<SourcePerformance | null>(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        let token = localStorage.getItem("accessToken");
        
        if (!token) {
           // Retry once after a tiny delay if session might be syncing in Layout
           await new Promise(r => setTimeout(r, 500));
           token = localStorage.getItem("accessToken");
        }

        if (!token) {
          setError("Unauthorized - Missing Token");
          setLoading(false);
          return;
        }

        const headers = { Authorization: `Bearer ${token}` };

        // Helper for consistent fetching
        const fetchData = async (url: string) => {
          const res = await fetch(url, { headers });
          
          if (res.status === 401) {
            localStorage.removeItem("accessToken");
            window.location.reload(); 
            return;
          }

          if (!res.ok) throw new Error(`Failed to fetch ${url}`);
          const json = await res.json();
          return json;
        };

        const [
          clientData,
          conversionRes,
          funnelRes,
          leadRes,
          paymentRes,
          responseRes,
          sourceRes
        ] = await Promise.all([
          fetchData("/api/admin/analytics/client-value"),
          fetchData("/api/admin/analytics/conversion"),
          fetchData("/api/admin/analytics/funnel"),
          fetchData("/api/admin/analytics/leadoverview"),
          fetchData("/api/admin/analytics/payment-collection"),
          fetchData("/api/admin/analytics/response-time"),
          fetchData("/api/admin/analytics/source-performance")
        ]);

        if (clientData.success) setData(clientData.data);
        if (conversionRes.success) setConversionData(conversionRes.data.data);
        setFunnelData(funnelRes); // Assuming funnel returns direct object
        setLeadOverview(leadRes); // Assuming lead overview returns direct object
        if (paymentRes.success) setPaymentCollection(paymentRes.data);
        if (responseRes.success) setResponseTime(responseRes.data);
        if (sourceRes.success) setSourcePerformance(sourceRes.data);

      } catch (err: any) {
        console.error("Analytics fetch error:", err);
        // Don't block the UI completely if one fails, but for now we set global error
        // A more robust app might handle each section's error individually
        // setError(err.message || "Partial failure in fetching data");
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);
  

  if (loading) {
    return (
       <div className="flex h-[80vh] w-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-slate-500">Generating Analytics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-[50vh] w-full items-center justify-center">
        <div className="p-4 bg-red-50 text-red-600 rounded-lg border border-red-100">
          <p className="font-semibold">Error Loading Analytics</p>
          <p className="text-sm">{error}</p>
        </div>
      </div>
    );
  }

  // Safe checks for data existence
  const summary = data?.summary;
  const segments = data?.segments;
  const topClients = data?.topClients;

  return (
    <div className="p-6 space-y-8 animate-in fade-in duration-500 min-h-screen bg-slate-50 dark:bg-[#020817] text-slate-900 dark:text-slate-200">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-medium tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
           <div className="p-2 bg-blue-500/10 rounded-xl text-blue-500">
             <BarChart3 className="w-8 h-8" />
           </div>
           Analytics
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Deep dive into your business metrics and performance.</p>
      </div>

      {/* ================= CLIENT ANALYTICS ================= */}
      {summary && (
        <section className="space-y-4">
          <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
             Client Value
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard 
              label="Total Clients" 
              value={summary.totalClients} 
              icon={Users} 
            />
            <StatCard 
              label="Lifetime Value" 
              value={`₹${summary.totalLifetimeValue.toLocaleString()}`} 
              icon={IndianRupee} 
            />
            <StatCard 
              label="Avg Client Value" 
              value={`₹${summary.avgClientValue.toLocaleString()}`} 
              icon={TrendingUp} 
            />
            <StatCard 
              label="Avg Projects/Client" 
              value={summary.avgProjectsPerClient} 
              icon={BarChart3} 
            />
          </div>
        </section>
      )}

      {/* ================= SEGMENTS & TOP CLIENTS ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {segments && (
          <Card className="shadow-xl border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-2xl">
             <CardHeader className="border-b border-slate-100 dark:border-slate-800/50 pb-4">
              <CardTitle className="text-slate-900 dark:text-white font-medium">Client Segments</CardTitle>
              <CardDescription className="text-slate-500 uppercase text-[10px] font-bold tracking-widest mt-1">Distribution by value contribution</CardDescription>
            </CardHeader>
            <CardContent className="pt-6 space-y-5">
              <SegmentItem title="High Value" count={segments.highValue.count} value={segments.highValue.totalValue} color="bg-emerald-500" />
              <SegmentItem title="Medium Value" count={segments.mediumValue.count} value={segments.mediumValue.totalValue} color="bg-orange-500" />
              <SegmentItem title="Low Value" count={segments.lowValue.count} value={segments.lowValue.totalValue} color="bg-slate-500" />
            </CardContent>
          </Card>
        )}

        {topClients && (
          <Card className="lg:col-span-2 shadow-xl border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-2xl overflow-hidden">
             <CardHeader className="border-b border-slate-100 dark:border-slate-800/50 pb-4">
              <CardTitle className="text-slate-900 dark:text-white font-medium">Top Clients</CardTitle>
              <CardDescription className="text-slate-500 uppercase text-[10px] font-bold tracking-widest mt-1">Most valuable partnerships</CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              {topClients.length === 0 ? (
                <div className="text-center py-20 text-slate-500 font-bold uppercase text-[10px] tracking-widest">No data available</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   {topClients.map((client, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-[#08153F] border border-slate-100 dark:border-slate-800/50 group transition-all">
                      <div className="flex items-center gap-4">
                         <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center font-black text-xs border border-blue-500/10 group-hover:scale-110 transition-transform">
                            {(client.name || "??").substring(0, 2).toUpperCase()}
                         </div>
                         <div>
                           <p className="font-medium text-slate-900 dark:text-white tracking-tight">{client.name || "Unnamed Client"}</p>
                           <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{client.projectsCount || 0} projects</p>
                         </div>
                      </div>
                      <div className="font-bold text-slate-900 dark:text-white text-lg tracking-tighter">
                        ₹{(client.totalValue || 0).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* ================= SALES FUNNEL ================= */}
      {funnelData && (
        <section className="space-y-4">
           <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
             Sales Funnel
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
             <StatCard label="Total Leads" value={funnelData.leads} icon={Filter} />
             <StatCard label="Proposals Sent" value={funnelData.proposals} icon={ArrowRightLeft} />
             <StatCard label="Deals Won" value={funnelData.wonDeals} icon={CheckCircle} color="text-emerald-600" />
          </div>
        </section>
      )}

      {/* ================= LEAD OVERVIEW ================= */}
      {leadOverview && (
         <section className="space-y-4">
             <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
             Lead Overview
             </h2>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <StatCard label="Hot Leads" value={leadOverview.data.hot} icon={Zap} color="text-red-600" bgColor="bg-red-50" />
                <StatCard label="Warm Leads" value={leadOverview.data.warm} icon={Activity} color="text-orange-500" bgColor="bg-orange-50" />
                <StatCard label="Cold Leads" value={leadOverview.data.cold} icon={Clock} color="text-blue-500" bgColor="bg-blue-50" />
             </div>
         </section>
      )}

      {/* ================= SOURCE PERFORMANCE TABLE ================= */}
        <section className="space-y-4">
            <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
            Source Performance
            </h2>
            <Card className="shadow-xl border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-3xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-separate border-spacing-0">
                  <thead className="bg-slate-50 dark:bg-[#08153F]/80 backdrop-blur-md text-slate-500 dark:text-slate-400 font-bold border-b border-slate-100 dark:border-slate-800">
                    <tr>
                      <th className="px-6 py-4 uppercase tracking-widest text-[10px]">Source</th>
                      <th className="px-6 py-4 uppercase tracking-widest text-[10px] text-center">Leads</th>
                      <th className="px-6 py-4 uppercase tracking-widest text-[10px] text-center">Won</th>
                      <th className="px-6 py-4 uppercase tracking-widest text-[10px] text-center">Revenue</th>
                      <th className="px-6 py-4 uppercase tracking-widest text-[10px] text-center">Conv. %</th>
                      <th className="px-6 py-4 uppercase tracking-widest text-[10px] text-center hidden md:table-cell">Avg Deal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                    {!sourcePerformance?.sources.length ? (
                        <tr><td colSpan={6} className="p-8 text-center text-slate-500">No performance data found</td></tr>
                    ) : (
                      sourcePerformance.sources.map((source) => (
                        <tr key={source._id} className="hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors group cursor-pointer">
                          <td className="px-6 py-4 font-bold text-slate-900 dark:text-white text-base tracking-tight">{source.name}</td>
                          <td className="px-6 py-4 text-center text-slate-600 dark:text-slate-300 font-medium">{source.totalLeads}</td>
                          <td className="px-6 py-4 text-center text-emerald-600 dark:text-emerald-400 font-medium">{source.wonDeals}</td>
                          <td className="px-6 py-4 text-center font-bold text-slate-900 dark:text-white text-base tracking-tighter">₹{source.revenue.toLocaleString()}</td>
                          <td className="px-6 py-4 text-center">
                            <span className={cn(
                              "px-3 py-1 rounded-lg text-[10px] font-bold tracking-widest uppercase border",
                              source.conversionRate > 20 ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" : "bg-slate-800 text-slate-500 border-slate-700"
                            )}>
                              {source.conversionRate}%
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center hidden md:table-cell text-slate-500 font-bold text-[10px] tracking-widest uppercase">₹{source.averageDealValue.toLocaleString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
       </section>
      
      {/* ================= RESPONSE & PAYMENT (Grid) ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {responseTime && (
            <Card className="shadow-xl border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-2xl overflow-hidden">
               <CardHeader className="border-b border-slate-100 dark:border-slate-800/50 pb-4">
                  <CardTitle className="text-slate-900 dark:text-white font-medium">Response Time</CardTitle>
                  <CardDescription className="text-slate-500 uppercase text-[10px] font-bold tracking-widest mt-1">Speed of lead engagement</CardDescription>
               </CardHeader>
               <CardContent className="pt-6 space-y-6">
                  <div className="grid grid-cols-2 gap-4 text-center">
                     <div className="p-6 bg-blue-500/5 rounded-2xl border border-blue-500/10">
                        <div className="text-3xl font-bold text-blue-600 dark:text-blue-500 tracking-tighter">{responseTime.overall.avgResponseTimeHours} hrs</div>
                        <div className="text-[10px] text-blue-500/70 font-bold uppercase tracking-widest mt-2">Avg Response</div>
                     </div>
                     <div className="p-6 bg-slate-50 dark:bg-slate-800/20 rounded-2xl border border-slate-100 dark:border-slate-800/50">
                        <div className="text-3xl font-bold text-slate-900 dark:text-white tracking-tighter">{responseTime.overall.totalLeadsContacted}</div>
                        <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-2">Contacted Leads</div>
                     </div>
                  </div>
                  <div className="space-y-4">
                     <ResponseBar label="< 1 Hour" count={responseTime.distribution.under1Hour.count} total={responseTime.overall.totalLeadsContacted} />
                     <ResponseBar label="< 24 Hours" count={responseTime.distribution.under24Hours.count} total={responseTime.overall.totalLeadsContacted} />
                     <ResponseBar label="> 24 Hours" count={responseTime.distribution.over24Hours.count} total={responseTime.overall.totalLeadsContacted} />
                  </div>
               </CardContent>
            </Card>
          )}

          {paymentCollection && (
            <Card className="shadow-xl border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-2xl overflow-hidden">
               <CardHeader className="border-b border-slate-100 dark:border-slate-800/50 pb-4">
                  <CardTitle className="text-slate-900 dark:text-white font-medium">Payment Collection</CardTitle>
                  <CardDescription className="text-slate-500 uppercase text-[10px] font-bold tracking-widest mt-1">Financial collection efficiency</CardDescription>
               </CardHeader>
               <CardContent className="pt-6 space-y-6">
                   <div className="flex items-center justify-between p-6 bg-emerald-500/5 rounded-2xl border border-emerald-500/10 shadow-lg shadow-emerald-500/5">
                      <div>
                        <p className="text-[10px] text-emerald-600 dark:text-emerald-500 font-bold uppercase tracking-widest mb-1">Collection Rate</p>
                        <p className="text-4xl font-bold text-slate-900 dark:text-white tracking-tighter">{paymentCollection.summary.collectionRate}%</p>
                      </div>
                      <div className="h-14 w-14 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-600 dark:text-emerald-500 border border-emerald-500/20">
                         <BarChart3 className="w-6 h-6" />
                      </div>
                   </div>
                   <div className="grid grid-cols-1 gap-4">
                      <div className="flex justify-between items-center p-4 rounded-xl bg-slate-50 dark:bg-[#08153F] border border-slate-100 dark:border-slate-800/50">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Total Billed</span>
                        <span className="text-lg font-bold text-slate-900 dark:text-white tracking-tighter">₹{paymentCollection.summary.totalBilled.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/10">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-600/70 dark:text-emerald-500/70">Collected</span>
                        <span className="text-lg font-bold text-emerald-600 dark:text-emerald-500 tracking-tighter">₹{paymentCollection.summary.totalCollected.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center p-4 rounded-xl bg-red-500/5 border border-red-500/10">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-red-600/70 dark:text-red-500/70">Pending</span>
                        <span className="text-lg font-bold text-red-600 dark:text-red-500 tracking-tighter">₹{paymentCollection.summary.pendingAmount.toLocaleString()}</span>
                      </div>
                   </div>
               </CardContent>
            </Card>
          )}
      </div>

    </div>
  );
};

/* ---------------- HELPER COMPONENTS ---------------- */

function StatCard({ label, value, icon: Icon, color = "text-blue-500", bgColor = "bg-blue-500/10" }: any) {
  return (
    <Card className="shadow-xl border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] group hover:scale-[1.02] transition-all duration-300 rounded-2xl overflow-hidden relative">
      <CardContent className="p-6 flex items-center gap-5">
        <div className={cn("p-4 rounded-2xl transition-all group-hover:rotate-12 duration-300 border border-slate-100 dark:border-white/5 shadow-xl", bgColor, color)}>
           <Icon className="w-6 h-6" />
        </div>
        <div>
           <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">{label}</p>
           <p className="text-2xl font-medium text-slate-900 dark:text-white tracking-tighter">{value}</p>
        </div>
        <div className="absolute top-0 right-0 w-24 h-24 bg-slate-100 dark:bg-white/5 rounded-full -mr-12 -mt-12 group-hover:scale-150 transition-transform duration-700" />
      </CardContent>
    </Card>
  )
}

function SegmentItem({ title, count, value, color }: any) {
  return (
    <div className="space-y-2 group">
       <div className="flex justify-between items-end">
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">{title}</span>
          <span className="text-slate-900 dark:text-white font-medium text-sm">{count} clients</span>
       </div>
       <div className="h-2.5 w-full bg-slate-100 dark:bg-[#08153F] rounded-full overflow-hidden border border-slate-200 dark:border-slate-800/50">
          <div className={cn("h-full transition-all duration-1000 group-hover:brightness-125", color)} style={{ width: '100%' }} /> 
       </div>
       <div className="text-right text-[10px] font-bold uppercase tracking-widest text-slate-500 italic">
         Value: <span className="text-slate-400">₹{value.toLocaleString()}</span>
       </div>
    </div>
  )
}

function ResponseBar({ label, count, total }: { label: string, count: number, total: number }) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-end">
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}</span>
          <span className="text-slate-900 dark:text-white font-medium text-xs">{count}</span>
      </div>
      <div className="h-2 w-full bg-slate-100 dark:bg-[#08153F] rounded-full overflow-hidden border border-slate-200 dark:border-slate-800/50">
         <div className="h-full bg-blue-500 rounded-full shadow-[0_0_10px_rgba(59,130,246,0.3)]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}


export default ClientAnalyticsPage;
