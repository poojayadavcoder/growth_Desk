"use client";

import { useEffect, useState } from "react";
import { 
  RefreshCw, 
  UserPlus2, 
  Search, 
  Filter, 
  MoreHorizontal, 
  Phone, 
  Mail, 
  Calendar,
  User,
  ArrowLeft,
  ArrowRight,
  Users,
  X,
  CheckCircle2,
  Plus
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu";

type Lead = {
  _id: string;
  name: string;
  phone: string | string[];
  email: string;
  source: { _id: string; name: string };
  temperature: string;
  stage: { _id: string; name: string } | null;
  initialRemark: string;
  assignedTo: { _id: string; name: string; phone: string };
  createdBy: { _id: string; name: string };
  nextFollowUpAt: string | null;
  isWon?: boolean;
  wonAt?: string | null;
  createdAt: string;
};

type Pagination = {
  total: number;
  page: number;
  limit: number;
  pages: number;
  hasNext: boolean;
  hasPrev: boolean;
};

const LeadsPage = () => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [tempFilter, setTempFilter] = useState("All");
  const [stages, setStages] = useState<{ _id: string; name: string }[]>([]);
  const [stageFilter, setStageFilter] = useState("All");
  
  // Auto Assign State
  const [showAutoAssign, setShowAutoAssign] = useState(false);
  const [assignLoading, setAssignLoading] = useState(false);
  const [assignConfig, setAssignConfig] = useState({
    strategy: "round-robin",
    count: 10
  });

  // Lead Source State
  const [showLeadSourceModal, setShowLeadSourceModal] = useState(false);
  const [leadSourceLoading, setLeadSourceLoading] = useState(false);
  const [leadSourceName, setLeadSourceName] = useState("");

  const limit = 10;
  const router = useRouter();

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        setError("Unauthorized");
        setLoading(false);
        return;
      }

      let url = `/api/admin/leads?page=${currentPage}&limit=${limit}&search=${searchQuery}`;
      if (tempFilter !== "All") url += `&temperature=${tempFilter.toLowerCase()}`;
      if (stageFilter !== "All") url += `&stage=${stageFilter}`;

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
          console.error("Fetch leads error:", json);
          throw new Error(json.error || json.message || "Failed to fetch leads");
      }

      setLeads(json.data);
      setPagination(json.pagination);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const fetchStages = async () => {
    try {
      const res = await fetch("/api/leadstage");
      const json = await res.json();
      if (json.success) {
        setStages(json.data);
      }
    } catch (err) {
      console.error("Error fetching stages:", err);
    }
  };

  useEffect(() => {
    fetchStages();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
        fetchLeads();
    }, 500);

    return () => clearTimeout(timer);
  }, [currentPage, searchQuery, tempFilter, stageFilter]);

  // Helper for Temperature Badge
  const getTempColor = (temp: string) => {
    switch (temp?.toLowerCase()) {
      case "hot": return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800";
      case "warm": return "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 border-orange-200 dark:border-orange-800";
      case "cold": return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-800";
      case "won": return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800";
      default: return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400";
    }
  };

  const handleAutoAssign = async () => {
    setAssignLoading(true);
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const res = await fetch("/api/admin/leads/auto-assign", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(assignConfig)
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Auto assign failed");

      // Success
      setShowAutoAssign(false);
      fetchLeads(); 
      alert(`Successfully assigned ${json.data.assigned} leads.`); // Simple feedback
    } catch (err: any) {
        alert(err.message);
    } finally {
        setAssignLoading(false);
    }
  };

  const handleCreateLeadSource = async () => {
    if (!leadSourceName.trim()) {
      alert("Please enter a lead source name");
      return;
    }

    setLeadSourceLoading(true);
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const res = await fetch("/api/leadsource", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: leadSourceName.trim() })
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Failed to create lead source");

      // Success
      setShowLeadSourceModal(false);
      setLeadSourceName("");
      alert(`Lead source "${json.data.name}" created successfully!`);
    } catch (err: any) {
        alert(err.message);
    } finally {
        setLeadSourceLoading(false);
    }
  };

  if (error) {
    return (
      <div className="flex h-[50vh] w-full items-center justify-center">
        <div className="p-6 bg-red-50 text-red-600 rounded-lg border border-red-100 text-center">
           <p className="font-semibold mb-2">Error Loading Leads</p>
           <p className="text-sm">{error}</p>
           <Button variant="outline" className="mt-4 border-red-200 hover:bg-red-100" onClick={() => window.location.reload()}>
             Retry
           </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 space-y-6 animate-in fade-in duration-500 min-h-screen bg-slate-50 dark:bg-[#020817] text-slate-900 dark:text-slate-200">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
             <div className="p-2 bg-blue-500/10 rounded-xl text-blue-500">
               <Users className="w-6 h-6 md:w-8 md:h-8" />
             </div>
             Leads ({pagination?.total || 0})
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Manage and track your potential clients.</p>
        </div>
        <div className="grid grid-cols-2 lg:flex gap-2">
            <Button 
                variant="outline"
                className="bg-white dark:bg-[#040E2A] hover:bg-slate-50 dark:hover:bg-[#08153F] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 shadow-xl rounded-xl h-11 text-xs md:text-sm"
                onClick={() => setShowAutoAssign(true)}
            >
                <Users className="mr-2 h-4 w-4 text-blue-500" />
                Auto Assign
            </Button>
            <Button 
                variant="outline"
                className="bg-white dark:bg-[#040E2A] hover:bg-slate-50 dark:hover:bg-[#08153F] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 shadow-xl rounded-xl h-11 text-xs md:text-sm"
                onClick={() => setShowLeadSourceModal(true)}
            >
                <Plus className="mr-2 h-4 w-4 text-green-500" />
                Lead Source
            </Button>
            <Button 
            onClick={() => router.push("/admin/dashboard/allLeads/add")}
            className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20 cursor-pointer rounded-xl h-11 px-4 md:px-6 font-medium text-xs md:text-sm"
            >
            <UserPlus2 className="mr-2 h-4 w-4" />
            Add New Lead
            </Button>
        </div>
      </div>

      {/* Filters & Search */}
      <Card className="shadow-lg border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-2xl overflow-hidden">
        <CardContent className="p-4 flex flex-col md:flex-row gap-4 items-center">
          <div className="relative w-full md:w-96 group">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
            <Input 
              placeholder="Search leads..." 
              className="pl-11 h-12 bg-slate-50 dark:bg-[#08153F] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-500 focus:ring-2 focus:ring-blue-500/50 transition-all rounded-xl"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2 w-full md:w-auto ml-auto">
             {/* Temperature Filter */}
             <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="h-11 px-5 border-slate-200 dark:border-slate-800 bg-white dark:bg-[#08153F] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl transition-all font-medium">
                      <Filter className="mr-2 h-4 w-4" /> 
                      {tempFilter === "All" ? "Temperature" : tempFilter}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800">
                  <DropdownMenuLabel>Filter by Temperature</DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-slate-100 dark:bg-slate-800" />
                  <DropdownMenuRadioGroup value={tempFilter} onValueChange={setTempFilter}>
                    <DropdownMenuRadioItem value="All">All Temperatures</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="Hot" className="text-red-500 font-medium">Hot Leads</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="Warm" className="text-orange-500 font-medium">Warm Leads</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="Cold" className="text-blue-500 font-medium">Cold Leads</DropdownMenuRadioItem>
                    {/* <DropdownMenuRadioItem value="Won" className="text-green-500 font-medium">Won Leads</DropdownMenuRadioItem> */}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
             </DropdownMenu>

             {/* Stage Filter */}
             <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="h-11 px-5 border-slate-200 dark:border-slate-800 bg-white dark:bg-[#08153F] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl transition-all font-medium">
                      <Plus className="mr-2 h-4 w-4" /> 
                      {stageFilter === "All" ? "Stage" : stages.find(s => s._id === stageFilter)?.name || "Stage"}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800">
                  <DropdownMenuLabel>Filter by Stage</DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-slate-100 dark:bg-slate-800" />
                  <DropdownMenuRadioGroup value={stageFilter} onValueChange={setStageFilter}>
                    <DropdownMenuRadioItem value="All">All Stages</DropdownMenuRadioItem>
                    {stages.map((stage) => (
                      <DropdownMenuRadioItem key={stage._id} value={stage._id}>
                        {stage.name}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
             </DropdownMenu>

             <Button variant="outline" size="sm" className="h-11 px-4 border-slate-200 dark:border-slate-800 bg-white dark:bg-[#08153F] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl transition-all" onClick={() => { setSearchQuery(""); setTempFilter("All"); setStageFilter("All"); }}>
                <RefreshCw className={cn("h-4 w-4", loading ? "animate-spin" : "")} />
             </Button>
          </div>
        </CardContent>
      </Card>

      {/* Loading State */}
      {loading && leads.length === 0 && (
         <div className="flex h-64 w-full items-center justify-center">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
         </div>
      )}

      {/* Content */}
      {!loading && leads.length === 0 ? (
        <div className="text-center py-16 md:py-32 bg-white dark:bg-[#040E2A] rounded-3xl border border-slate-200 dark:border-slate-800/50 shadow-lg px-4">
           <div className="w-20 h-20 md:w-24 md:h-24 bg-slate-100 dark:bg-slate-800/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <User className="h-8 w-8 md:h-10 md:w-10 text-slate-400 dark:text-slate-600" />
           </div>
           <h3 className="text-xl md:text-2xl font-medium text-slate-900 dark:text-white">No leads found</h3>
           <p className="text-sm text-slate-500 mt-2 max-w-xs mx-auto font-medium">Try adjusting your search or add a new lead.</p>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden lg:block bg-white dark:bg-[#040E2A] rounded-3xl shadow-xl border border-slate-200 dark:border-slate-800/50 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-separate border-spacing-0 min-w-[1100px] lg:min-w-full">
                <thead className="bg-slate-50 dark:bg-[#08153F]/80 backdrop-blur-md text-slate-500 dark:text-slate-400 font-bold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-6 py-4 uppercase tracking-widest text-[10px]">Name</th>
                    <th className="px-6 py-4 uppercase tracking-widest text-[10px]">Contact</th>
                    <th className="px-6 py-4 uppercase tracking-widest text-[10px]">Source</th>
                    <th className="px-6 py-4 uppercase tracking-widest text-[10px]">Stage</th>
                    <th className="px-6 py-4 uppercase tracking-widest text-[10px]">Temp</th>
                    <th className="px-6 py-4 uppercase tracking-widest text-[10px]">Assigned To</th>
                    <th className="px-6 py-4 uppercase tracking-widest text-[10px]">Next Follow-Up</th>
                    <th className="px-6 py-4 text-right uppercase tracking-widest text-[10px]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {leads.map((lead) => (
                    <tr 
                      key={lead._id} 
                      className="hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors group cursor-pointer"
                      onClick={() => router.push(`/admin/dashboard/allLeads/${lead._id}`)}
                    >
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-900 dark:text-white text-[16px] leading-tight tracking-tight">{lead.name}</div>
                        <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Added {new Date(lead.createdAt).toLocaleDateString()}</div>
                      </td>
                      <td className="px-1 py-4">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-medium">
                             <Phone className="h-3 w-3 text-blue-500" /> 
                             {Array.isArray(lead.phone) ? lead.phone.join(", ") : lead.phone}
                          </div>
                          <div className="flex items-center gap-2 text-slate-500 text-xs">
                             <Mail className="h-3 w-3" /> {lead.email}
                          </div>
                        </div>
                      </td>
                      <td className="px-1 py-4">
                         <span className="text-slate-600 dark:text-slate-400 font-medium bg-slate-100 dark:bg-slate-800/30 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-800">
                          {lead.source?.name || "Organic"}
                         </span>
                      </td>
                      <td className="px-6 py-4">
                         <span className="text-slate-600 dark:text-slate-400 font-medium bg-slate-100 dark:bg-slate-800/30 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-800">
                          {lead.stage?.name || "New Lead"}
                         </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={cn("px-3 py-1 rounded-full text-[10px] font-bold border capitalize tracking-widest uppercase", getTempColor(lead.isWon ? "won" : lead.temperature))}>
                          {lead.isWon ? "WON" : lead.temperature}
                        </span>
                      </td>
                      <td className="px-2 py-4">
                         {lead.assignedTo ? (
                           <div className="flex items-center gap-3">
                              {/* <div className="h-8 w-8 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center text-xs font-black border border-blue-500/10 shadow-lg shadow-blue-500/5">
                                 {lead.assignedTo.name.charAt(0)}
                              </div> */}
                              <span className="text-slate-700 dark:text-slate-300 font-bold tracking-tight">{lead.assignedTo.name}</span>
                           </div>
                         ) : (
                           <div className="flex items-center gap-2 text-slate-500 italic opacity-50">
                              <RefreshCw className="h-3 w-3" />
                              Unassigned
                           </div>
                         )}
                      </td>
                      <td className="px-6 py-4">
                         {lead.nextFollowUpAt ? (
                           <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-medium bg-slate-100 dark:bg-slate-800/30 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-800 w-fit">
                             <Calendar className="h-3 w-3 text-orange-500" />
                             {new Date(lead.nextFollowUpAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                           </div>
                         ) : (
                           <span className="text-slate-400 dark:text-slate-600">—</span>
                         )}
                      </td>
                      <td className="px-6 py-4 text-right">
                         <div className="flex items-center justify-end">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-9 w-9 text-slate-500 hover:text-white hover:bg-white/5 rounded-xl transition-all cursor-pointer"
                              onClick={(e) => {
                                  e.stopPropagation();
                              }}
                            >
                               <MoreHorizontal className="h-5 w-5" />
                            </Button>
                         </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile/Tablet Card View */}
          <div className="lg:hidden grid grid-cols-1 md:grid-cols-2 gap-4">
             {leads.map((lead) => (
                <Card 
                  key={lead._id} 
                  className="shadow-xl border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-2xl cursor-pointer hover:border-blue-500/50 transition-all border-l-4 border-l-transparent hover:border-l-blue-500"
                  onClick={() => router.push(`/admin/dashboard/allLeads/${lead._id}`)}
                >
                   <CardContent className="p-5 md:p-6 space-y-4">
                      <div className="flex justify-between items-start">
                         <div className="flex-1">
                            <h3 className="font-medium text-slate-900 dark:text-white text-lg tracking-tight truncate">{lead.name}</h3>
                            <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Added {new Date(lead.createdAt).toLocaleDateString()}</div>
                         </div>
                         <Button 
                            variant="ghost" 
                            size="icon" 
                            className="-mr-2 -mt-2 text-slate-400 hover:text-blue-500"
                            onClick={(e) => {
                                e.stopPropagation();
                            }}
                         >
                            <MoreHorizontal className="h-5 w-5" />
                         </Button>
                      </div>
                      
                      <div className="flex flex-wrap gap-2">
                          <span className={cn("px-3 py-1 rounded-lg text-[10px] font-bold border capitalize tracking-widest uppercase", getTempColor(lead.isWon ? "won" : lead.temperature))}>
                             {lead.isWon ? "WON" : lead.temperature}
                          </span>
                          <span className="text-[10px] font-bold text-blue-500 dark:text-blue-400 px-2 py-1 bg-blue-50 dark:bg-[#08153F] rounded-lg border border-blue-200 dark:border-blue-800 uppercase tracking-widest">
                             {lead.stage?.name || "New Lead"}
                          </span>
                          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 px-2 py-1 bg-slate-50 dark:bg-[#08153F] rounded-lg border border-slate-200 dark:border-slate-800 uppercase tracking-widest">
                             {lead.source?.name || "Organic"}
                          </span>
                      </div>
  
                      <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-white/5">
                         <div className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300 font-medium">
                             <Phone className="h-4 w-4 text-blue-500" /> 
                             {Array.isArray(lead.phone) ? lead.phone.join(", ") : lead.phone}
                         </div>
                         <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400 truncate">
                             <Mail className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {lead.email}
                         </div>

                         <div className="grid grid-cols-1 gap-2 pt-1">
                            {lead.nextFollowUpAt && (
                              <div className="flex items-center gap-3 text-xs text-orange-600 dark:text-orange-400 bg-orange-500/5 p-2 rounded-xl border border-orange-500/10">
                                  <Calendar className="h-3.5 w-3.5" /> 
                                  <span className="font-bold tracking-tight uppercase">Follow-up: {new Date(lead.nextFollowUpAt).toLocaleDateString()}</span>
                              </div>
                            )}
                            
                            <div className="flex items-center justify-between p-2 bg-slate-50 dark:bg-[#08153F] rounded-xl border border-slate-100 dark:border-slate-800/50">
                               <div className="flex items-center gap-2 text-[10px] text-slate-500 uppercase font-black tracking-widest">
                                  <User className="w-3.5 h-3.5" /> Agent
                               </div>
                               <span className="text-[11px] text-slate-900 dark:text-white font-bold tracking-tight">
                                  {lead.assignedTo?.name || "Unassigned"}
                               </span>
                            </div>
                         </div>
                      </div>
                   </CardContent>
                </Card>
             ))}
          </div>

          {/* Pagination Section */}
          {pagination && (
            <div className="flex flex-col md:flex-row items-center justify-between p-4 md:p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#08153F]/50 rounded-b-3xl mt-4 gap-4">
               <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest text-center md:text-left">
                 Showing <span className="text-slate-900 dark:text-white font-black">{leads.length}</span> of <span className="text-slate-900 dark:text-white font-black">{pagination.total}</span> leads
               </div>
               <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
                  <div className="flex gap-2 w-full sm:w-auto">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={!pagination.hasPrev}
                      className="flex-1 sm:flex-none h-11 px-4 md:px-6 border-slate-200 dark:border-slate-800 bg-white dark:bg-[#08153F] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl transition-all font-bold hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <ArrowLeft className="h-4 w-4 mr-1 md:mr-2" /> <span className="text-xs md:text-sm">Prev</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.min(pagination.pages, p + 1))}
                      disabled={!pagination.hasNext}
                      className="flex-1 sm:flex-none h-11 px-4 md:px-6 border-slate-200 dark:border-slate-800 bg-white dark:bg-[#08153F] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl transition-all font-bold hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <span className="text-xs md:text-sm">Next</span> <ArrowRight className="h-4 w-4 ml-1 md:ml-2" />
                    </Button>
                  </div>
                  <div className="flex items-center justify-center px-4 h-11 bg-slate-100 dark:bg-slate-800/30 rounded-xl text-[10px] font-black text-slate-900 dark:text-white uppercase tracking-widest border border-slate-200 dark:border-slate-800/50 w-full sm:w-auto">
                    Page {pagination.page} / {pagination.pages}
                  </div>
               </div>
            </div>
          )}
        </>
      )}

      {/* Auto Assign Modal */}
      {showAutoAssign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-300">
           <Card className="w-full max-w-md shadow-2xl border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-3xl overflow-hidden">
              <div className="bg-blue-600 px-6 py-4 text-white flex items-center justify-between">
                 <div className="flex items-center gap-3">
                    <div className="p-2 bg-white/20 rounded-lg">
                       <Users className="w-4 h-4" />
                    </div>
                    <h2 className="text-lg font-medium tracking-tight">Auto Assign Leads</h2>
                 </div>
                 <button onClick={() => setShowAutoAssign(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                    <X className="h-4 w-4" />
                 </button>
              </div>
              <CardContent className="p-6 space-y-6">
                 <div className="space-y-3">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Distribution Strategy</label>
                    <div className="grid grid-cols-3 gap-2">
                       {["round-robin", "least-leads", "random"].map((s) => (
                          <div 
                             key={s}
                             onClick={() => setAssignConfig({ ...assignConfig, strategy: s })}
                             className={cn(
                                "cursor-pointer rounded-xl border p-3 text-center text-[10px] font-bold uppercase tracking-widest transition-all",
                                assignConfig.strategy === s 
                                  ? "bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-600/20" 
                                  : "bg-slate-50 dark:bg-[#08153F] border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:border-slate-400 dark:hover:border-slate-600"
                             )}
                          >
                             {s.replace("-", " ")}
                          </div>
                       ))}
                    </div>
                    <p className="text-[10px] text-slate-500 font-medium italic">
                       {assignConfig.strategy === 'round-robin' && "Distributes leads equally in order."}
                       {assignConfig.strategy === 'least-leads' && "Prioritizes agents with fewest active leads."}
                       {assignConfig.strategy === 'random' && "Assigns leads to agents randomly."}
                    </p>
                 </div>
  
                 <div className="space-y-3">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Number of Leads</label>
                    <Input 
                       type="number" 
                       min={1} 
                       max={100} 
                       value={assignConfig.count} 
                       onChange={(e) => setAssignConfig({ ...assignConfig, count: parseInt(e.target.value) || 0 })}
                       className="bg-slate-50 dark:bg-[#08153F] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white h-12 rounded-xl focus:ring-blue-500/50"
                    />
                 </div>
 
                 <Button 
                    className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold transition-all shadow-lg shadow-blue-600/20" 
                    onClick={handleAutoAssign}
                    disabled={assignLoading || assignConfig.count < 1}
                 >
                    {assignLoading ? (
                       <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> 
                    ) : (
                       <CheckCircle2 className="mr-2 h-4 w-4" />
                    )}
                    {assignLoading ? "Assigning..." : "Start Assignment"}
                 </Button>
              </CardContent>
           </Card>
        </div>
      )}

      {/* Lead Source Creation Modal */}
      {showLeadSourceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-300">
           <Card className="w-full max-w-md shadow-2xl border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-3xl overflow-hidden">
              <div className="bg-green-600 px-6 py-4 text-white flex items-center justify-between">
                 <div className="flex items-center gap-3">
                    <div className="p-2 bg-white/20 rounded-lg">
                       <Plus className="w-4 h-4" />
                    </div>
                    <h2 className="text-lg font-medium tracking-tight">Create Lead Source</h2>
                 </div>
                 <button onClick={() => {
                    setShowLeadSourceModal(false);
                    setLeadSourceName("");
                 }} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                    <X className="h-4 w-4" />
                 </button>
              </div>
              <CardContent className="p-6 space-y-6">
                 <div className="space-y-3">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Lead Source Name</label>
                    <Input 
                       type="text" 
                       placeholder="e.g., Facebook Ads, Google Ads, Referral..." 
                       value={leadSourceName} 
                       onChange={(e) => setLeadSourceName(e.target.value)}
                       onKeyDown={(e) => {
                          if (e.key === 'Enter' && !leadSourceLoading) {
                             handleCreateLeadSource();
                          }
                       }}
                       className="bg-slate-50 dark:bg-[#08153F] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white h-12 rounded-xl focus:ring-green-500/50"
                       autoFocus
                    />
                    <p className="text-[10px] text-slate-500 font-medium italic">
                       Create a new source to categorize where your leads come from.
                    </p>
                 </div>
 
                 <Button 
                    className="w-full h-12 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold transition-all shadow-lg shadow-green-600/20" 
                    onClick={handleCreateLeadSource}
                    disabled={leadSourceLoading || !leadSourceName.trim()}
                 >
                    {leadSourceLoading ? (
                       <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> 
                    ) : (
                       <Plus className="mr-2 h-4 w-4" />
                    )}
                    {leadSourceLoading ? "Creating..." : "Create Lead Source"}
                 </Button>
              </CardContent>
           </Card>
        </div>
      )}

    </div>
  );
};

export default LeadsPage;
