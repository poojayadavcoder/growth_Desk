"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { 
  ArrowLeft, 
  User, 
  Mail, 
  Phone, 
  MapPin,
  Calendar, 
  Clock, 
  Save, 
  Trash2, 
  RefreshCw,
  MessageSquare,
  Thermometer,
  Shield,
  Loader2
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type LeadDetail = {
  _id: string;
  name: string;
  email: string;
  phone: string | string[];
  source: { _id: string; name: string };
  temperature: string;
  stage?: { _id: string; name: string } | null;
  initialRemark: string;
  assignedTo: { _id: string; name: string; phone: string } | null;
  createdBy: { _id: string; name: string };
  statusTag?: { _id: string; name: string; color: string };
  createdAt: string;
  updatedAt: string;
};

type Interaction = {
  _id: string;
  type: string;
  description: string;
  createdBy: { name: string };
  createdAt: string;
};

type LeadSource = {
    _id: string;
    name: string;
};
  
type SalesPerson = {
    _id: string;
    name: string;
    phone: string;
};

const LeadDetailPage = () => {
  const params = useParams();
  const router = useRouter();
  const id = params?.id;

  const [lead, setLead] = useState<LeadDetail | null>(null);
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [sources, setSources] = useState<LeadSource[]>([]);
  const [salesPersons, setSalesPersons] = useState<SalesPerson[]>([]);
  const [stages, setStages] = useState<{ _id: string; name: string }[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  // Edit States
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: [""] as string[],
    source: "",
    temperature: "",
    stage: "",
    assignedTo: "",
    initialRemark: ""
  });

  /* ---------------- FETCH DATA ---------------- */
  
  const fetchLeadData = async () => {
    if (!id) return;
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("accessToken");
      const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};

      const [leadRes, sourceRes, teamRes, stageRes] = await Promise.all([
        fetch(`/api/admin/leads/${id}`, { headers }),
        fetch("/api/leadsource", { headers }),
        fetch("/api/admin/team?role=sales&limit=100", { headers }),
        fetch("/api/leadstage", { headers })
      ]);

      const leadJson = await leadRes.json();
      const sourceJson = await sourceRes.json();
      const teamJson = await teamRes.json();
      const stageJson = await stageRes.json();

      if (!leadRes.ok || !leadJson.success) throw new Error(leadJson.message || leadJson.error || "Failed to fetch lead");

      setLead(leadJson.data.lead);
      setInteractions(leadJson.data.interactions);
      setSources(sourceJson.success ? sourceJson.data : []);
      setSalesPersons(teamJson.success ? teamJson.data : []);
      setStages(stageJson.success ? stageJson.data : []);

      // Init form data
      const l = leadJson.data.lead;
      setFormData({
        name: l.name,
        email: l.email,
        phone: Array.isArray(l.phone) ? l.phone : [l.phone || ""],
        source: l.source?._id || "",
        temperature: l.temperature,
        stage: l.stage?._id || "",
        assignedTo: l.assignedTo?._id || "",
        initialRemark: l.initialRemark
      });

    } catch (err: any) {
      console.error(err);
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeadData();
  }, [id]);

  /* ---------------- HANDLERS ---------------- */

  const handleUpdate = async () => {
    setUpdating(true);
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const res = await fetch(`/api/admin/leads/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Failed to update lead");

      alert("Lead updated successfully");
      fetchLeadData(); // Refresh data
    } catch (err: any) {
      alert(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this lead? This action cannot be undone.")) return;
    
    setUpdating(true);
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const res = await fetch(`/api/admin/leads/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Failed to delete lead");

      router.push("/admin/dashboard/allLeads");
    } catch (err: any) {
      alert(err.message);
      setUpdating(false);
    }
  };

  /* ---------------- HELPERS ---------------- */

  const getTempColor = (temp: string) => {
    switch (temp?.toLowerCase()) {
      case "hot": return "text-red-400 bg-red-500/10 border-red-500/20";
      case "warm": return "text-orange-400 bg-orange-500/10 border-orange-500/20";
      case "cold": return "text-blue-400 bg-blue-500/10 border-blue-500/20";
      default: return "text-slate-400 bg-slate-800 border-slate-700";
    }
  };

  /* ---------------- UI ---------------- */

  if (loading) {
    return (
      <div className="flex h-[80vh] w-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-sm font-medium text-slate-500">Loading Lead Details...</p>
        </div>
      </div>
    );
  }

  if (!lead) {
     return (
        <div className="flex h-[50vh] w-full items-center justify-center flex-col gap-4">
           <h3 className="text-lg font-medium text-slate-900 dark:text-white">Lead Not Found</h3>
           <Button onClick={() => router.push("/admin/dashboard/allLeads")}>Back to Leads</Button>
        </div>
     );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#020817] p-6 space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
         <div className="flex items-center gap-4">
            <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => router.push("/admin/dashboard/allLeads")}
                className="text-slate-500 hover:text-white hover:bg-slate-900 rounded-xl transition-all"
            >
               <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
               <h1 className="text-3xl font-medium tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
                  {lead.name}
                  <span className={cn("text-[10px] font-bold px-3 py-1 rounded-lg border uppercase tracking-widest", getTempColor(lead.temperature))}>
                     {lead.temperature}
                  </span>
                  {lead.stage && (
                     <span className="text-[10px] font-bold px-3 py-1 bg-blue-500/10 text-blue-500 rounded-lg border border-blue-500/20 uppercase tracking-widest">
                        {lead.stage.name}
                     </span>
                   )}
                </h1>
               <div className="flex items-center gap-2 text-slate-500 text-xs font-bold uppercase tracking-widest mt-1">
                  <Clock className="h-3.5 w-3.5" /> Added on {new Date(lead.createdAt).toLocaleDateString()}
               </div>
            </div>
         </div>
         <div className="flex gap-2">
            <Button 
                variant="destructive" 
                onClick={handleDelete} 
                disabled={updating}
                className="bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500 hover:text-white rounded-xl h-11 px-6 transition-all"
            >
               <Trash2 className="h-4 w-4 mr-2" /> Delete Lead
            </Button>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
         {/* LEFT COLUMN: EDIT FORM */}
         <div className="lg:col-span-2 space-y-6">
            <Card className="shadow-xl border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-2xl overflow-hidden">
               <CardHeader className="border-b border-slate-100 dark:border-white/5 pb-4">
                  <CardTitle className="text-slate-900 dark:text-white font-medium">Lead Information</CardTitle>
                  <CardDescription className="text-slate-500 dark:text-slate-500 uppercase text-[10px] font-bold tracking-widest mt-1">View and edit customer details.</CardDescription>
               </CardHeader>
               <CardContent className="p-8 space-y-8">
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div className="space-y-2">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Full Name</label>
                        <Input 
                           value={formData.name} 
                           onChange={(e) => setFormData({...formData, name: e.target.value})}
                           className="bg-slate-50 dark:bg-[#08153F] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:border-blue-500/50 focus:ring-blue-500/10 h-11 rounded-xl"
                        />
                     </div>
                     <div className="space-y-2">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Phone Numbers</label>
                        <div className="space-y-2">
                           {formData.phone.map((ph, index) => (
                             <div key={index} className="flex gap-2">
                               <Input 
                                  value={ph} 
                                  onChange={(e) => {
                                     const newPhones = [...formData.phone];
                                     newPhones[index] = e.target.value;
                                     setFormData({...formData, phone: newPhones});
                                  }}
                                  className="bg-slate-50 dark:bg-[#08153F] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:border-blue-500/50 focus:ring-blue-500/10 h-11 rounded-xl"
                               />
                               {formData.phone.length > 1 && (
                                 <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => {
                                       const newPhones = formData.phone.filter((_, i) => i !== index);
                                       setFormData({...formData, phone: newPhones});
                                    }}
                                    className="h-11 w-11 p-0 rounded-xl border-red-200 hover:bg-red-50 text-red-500"
                                 >
                                    <span className="text-lg">×</span>
                                 </Button>
                               )}
                             </div>
                           ))}
                           <Button
                              type="button"
                              onClick={() => setFormData({...formData, phone: [...formData.phone, ""]})}
                              variant="ghost"
                              size="sm"
                              className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 text-[10px] font-bold uppercase tracking-widest"
                           >
                              + Add Phone
                           </Button>
                        </div>
                     </div>
                  </div>

                  <div className="space-y-2">
                     <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Email Address</label>
                     <Input 
                        value={formData.email} 
                        onChange={(e) => setFormData({...formData, email: e.target.value})}
                        className="bg-slate-50 dark:bg-[#08153F] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:border-blue-500/50 focus:ring-blue-500/10 h-11 rounded-xl"
                     />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[10px] font-bold uppercase tracking-widest text-blue-500 dark:text-blue-400 border-b border-slate-100 dark:border-white/5 pb-3">
                     Lead Classification
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div className="space-y-2">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Source</label>
                        <select 
                           className="flex h-11 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#08153F] px-4 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500/50 focus:ring-blue-500/10 outline-none"
                           value={formData.source}
                           onChange={(e) => setFormData({...formData, source: e.target.value})}
                        >
                           <option value="" className="bg-white dark:bg-[#040E2A]">Select Source</option>
                           {sources.map(s => <option key={s._id} value={s._id} className="bg-white dark:bg-[#040E2A]">{s.name}</option>)}
                        </select>
                     </div>
                     <div className="space-y-2">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Temperature</label>
                        <div className="grid grid-cols-3 gap-2">
                           {["hot", "warm", "cold"].map(t => (
                              <button
                                 key={t}
                                 type="button"
                                 onClick={() => setFormData({...formData, temperature: t})}
                                 className={cn(
                                    "h-11 rounded-xl text-[10px] font-bold uppercase tracking-widest border transition-all duration-300",
                                    formData.temperature === t 
                                    ? t === 'hot' ? "bg-red-500/10 border-red-500/50 text-red-600 dark:text-red-500 shadow-lg shadow-red-500/5" 
                                       : t === 'warm' ? "bg-orange-500/10 border-orange-500/50 text-orange-600 dark:text-orange-500 shadow-lg shadow-orange-500/5" 
                                       : "bg-blue-500/10 border-blue-500/50 text-blue-600 dark:text-blue-500 shadow-lg shadow-blue-500/5"
                                    : "bg-slate-50 dark:bg-[#08153F] border-slate-200 dark:border-slate-800 text-slate-500 hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-900 dark:hover:text-white"
                                 )}
                              >
                                 {t}
                              </button>
                           ))}
                        </div>
                     </div>
                  </div>

                  <div className="space-y-2">
                     <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Lead Stage</label>
                     <select 
                        className="flex h-11 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#08153F] px-4 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500/50 focus:ring-blue-500/10 outline-none"
                        value={formData.stage}
                        onChange={(e) => setFormData({...formData, stage: e.target.value})}
                     >
                        <option value="" className="bg-white dark:bg-[#040E2A]">Select Stage</option>
                        {stages.map(s => <option key={s._id} value={s._id} className="bg-white dark:bg-[#040E2A]">{s.name}</option>)}
                     </select>
                  </div>

                  <div className="space-y-2">
                     <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Assigned Sales Agent</label>
                     <select
                        className="flex h-11 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#08153F] px-4 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500/50 focus:ring-blue-500/10 outline-none"
                        value={formData.assignedTo}
                        onChange={(e) => setFormData({...formData, assignedTo: e.target.value})}
                     >
                        <option value="" className="bg-white dark:bg-[#040E2A]">Unassigned</option>
                        {salesPersons.map(p => (
                           <option key={p._id} value={p._id} className="bg-white dark:bg-[#040E2A]">{p.name} ({p.phone})</option>
                        ))}
                     </select>
                  </div>

                  <div className="space-y-2">
                     <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Initial Remark</label>
                     <Input 
                        value={formData.initialRemark} 
                        onChange={(e) => setFormData({...formData, initialRemark: e.target.value})}
                        className="bg-slate-50 dark:bg-[#08153F] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:border-blue-500/50 focus:ring-blue-500/10 h-11 rounded-xl"
                     />
                  </div>

                  <div className="flex justify-end pt-6 border-t border-slate-100 dark:border-white/5">
                     <Button 
                        onClick={handleUpdate} 
                        disabled={updating}
                        className="bg-blue-600 hover:bg-blue-700 h-11 rounded-xl px-10 font-bold shadow-lg shadow-blue-500/20 transition-all hover:scale-[1.02] active:scale-95"
                     >
                        {updating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                        Save Changes
                     </Button>
                  </div>
               </CardContent>
            </Card>
            
            {/* History Section */}
            <h3 className="text-lg font-medium text-slate-900 dark:text-white flex items-center pt-6">
               <MessageSquare className="mr-3 h-5 w-5 text-blue-500" /> Interaction History
            </h3>
            <div className="space-y-4">
               {interactions.length === 0 ? (
                  <div className="text-center p-12 bg-white dark:bg-[#040E2A] rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 transition-all hover:bg-blue-500/5 shadow-sm">
                     <p className="text-slate-500 text-sm font-medium">No interaction history found.</p>
                  </div>
               ) : (
                  interactions.map((interaction) => (
                     <Card key={interaction._id} className="shadow-lg border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-2xl overflow-hidden group transition-all duration-300 hover:scale-[1.01]">
                        <CardContent className="p-6">
                           <div className="flex justify-between items-center mb-4">
                              <div className="flex items-center gap-2">
                                 <span className="font-bold text-[10px] tracking-widest uppercase text-blue-500 dark:text-blue-400 bg-blue-500/10 px-3 py-1 rounded-lg border border-blue-500/20">{interaction.type}</span>
                                 <span className="text-slate-600 dark:text-slate-500 text-[10px] font-bold uppercase tracking-widest">by {interaction.createdBy?.name || "Unknown"}</span>
                              </div>
                              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{new Date(interaction.createdAt).toLocaleString()}</span>
                           </div>
                           <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">{interaction.description}</p>
                        </CardContent>
                     </Card>
                  ))
               )}
            </div>
         </div>

         {/* RIGHT COLUMN: SUMMARY */}
         <div className="space-y-6">
            <Card className="shadow-lg border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-2xl overflow-hidden">
               <CardHeader className="border-b border-slate-100 dark:border-white/5 pb-4">
                  <CardTitle className="text-slate-900 dark:text-white font-medium text-base">Assignment Status</CardTitle>
               </CardHeader>
               <CardContent className="p-6">
                  {lead.assignedTo ? (
                     <div className="flex items-center gap-4 bg-slate-50 dark:bg-[#08153F] p-4 rounded-2xl border border-slate-200 dark:border-slate-800 group transition-all duration-300 hover:bg-blue-500/5">
                        <div className="h-12 w-12 bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center font-bold text-lg border border-blue-500/10 dark:border-blue-500/20 shadow-lg shadow-blue-500/5 dark:shadow-blue-500/10">
                           {lead.assignedTo.name.charAt(0)}
                        </div>
                        <div>
                           <p className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">{lead.assignedTo.name}</p>
                           <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">{lead.assignedTo.phone}</p>
                        </div>
                     </div>
                  ) : (
                     <div className="flex items-center gap-3 text-slate-400 dark:text-slate-500 p-4 bg-slate-50 dark:bg-[#08153F] rounded-2xl border border-slate-200 dark:border-slate-800/50 font-bold text-[10px] uppercase tracking-widest justify-center">
                        <Shield className="h-4 w-4 text-slate-300 dark:text-slate-600" /> Unassigned
                     </div>
                  )}
               </CardContent>
            </Card>

            <Card className="shadow-lg border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-2xl overflow-hidden">
               <CardHeader className="border-b border-slate-100 dark:border-white/5 pb-4">
                  <CardTitle className="text-slate-900 dark:text-white font-medium text-base">Metadata</CardTitle>
               </CardHeader>
               <CardContent className="p-6 space-y-4">
                  <div className="flex justify-between items-center group">
                     <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Created By</span>
                     <span className="font-medium text-sm text-slate-900 dark:text-white group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors">{lead.createdBy?.name || "System"}</span>
                  </div>
                  <div className="flex justify-between items-center group">
                     <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Source</span>
                     <span className="font-medium text-sm text-slate-900 dark:text-white group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors">{lead.source?.name}</span>
                  </div>
                  <div className="flex justify-between items-center group">
                     <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Status ID</span>
                     <span className="font-bold text-[10px] uppercase tracking-widest text-blue-500 dark:text-blue-400 bg-blue-500/10 px-3 py-1 rounded-lg border border-blue-500/20">{lead.statusTag?.name || "N/A"}</span>
                  </div>
                  <div className="flex justify-between items-center group">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Current Stage</span>
                      <span className="font-bold text-[10px] uppercase tracking-widest text-orange-500 dark:text-orange-400 bg-orange-500/10 px-3 py-1 rounded-lg border border-orange-500/20">{lead.stage?.name || "N/A"}</span>
                   </div>
               </CardContent>
            </Card>
         </div>
      </div>
    </div>
  );
};

export default LeadDetailPage;
