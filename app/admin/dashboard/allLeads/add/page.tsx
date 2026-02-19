"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2, ArrowLeft, Info, CloudCog, Plus, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/* ---------------- TYPES ---------------- */

type LeadPayload = {
  name: string;
  phone: string[];
  email: string;
  source: string;
  temperature: "hot" | "warm" | "cold";
  initialRemark: string;
  assignedTo?: string;
  stage?: string;
};

type LeadStage = {
  _id: string;
  name: string;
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

/* ---------------- COMPONENT ---------------- */

const AddLeadPage = () => {
  const router = useRouter();

  const [form, setForm] = useState<LeadPayload>({
    name: "",
    phone: [""],
    email: "",
    source: "",
    temperature: "warm",
    initialRemark: "",
    assignedTo: "",
    stage: "",
  });

  const [sources, setSources] = useState<LeadSource[]>([]);
  const [salesPersons, setSalesPersons] = useState<SalesPerson[]>([]);
  const [stages, setStages] = useState<LeadStage[]>([]);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [duplicateWarning, setDuplicateWarning] = useState("");

  /* ---------------- STAGES MODAL STATES ---------------- */
  const [showStageModal, setShowStageModal] = useState(false);
  const [newStageNames, setNewStageNames] = useState<string[]>([""]);
  const [savingStages, setSavingStages] = useState(false);

  /* ---------------- FETCH DATA ---------------- */

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem("accessToken");
        const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};

        // Fetch Lead Sources, Sales Persons, and Stages in parallel
        const [sourceRes, teamRes, stageRes] = await Promise.all([
          fetch("/api/leadsource", { headers }),
          fetch("/api/admin/team?role=sales&limit=100", { headers }),
          fetch("/api/leadstage", { headers })
        ]);

        const sourceJson = await sourceRes.json();
        const teamJson = await teamRes.json();
        const stageJson = await stageRes.json();

        if (sourceRes.ok && sourceJson.success) {
          setSources(sourceJson.data);
        }

        if (teamRes.ok && teamJson.success) {
            setSalesPersons(teamJson.data);
        }

        if (stageRes.ok && stageJson.success) {
            setStages(stageJson.data);
        }

      } catch (err) {
        console.error(err);
        setError("Unable to load form data");
      } finally {
        setPageLoading(false);
      }
    };

    fetchData();
  }, []);

  /* ---------------- DUPLICATE CHECK ---------------- */

  const checkDuplicatePhone = async (phone: string) => {
    if (!phone) return;

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const res = await fetch("/api/admin/leads/duplicates", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const json = await res.json();
      if (!res.ok || !json.success) return;

      const duplicates = json.data.duplicates || [];

      // Check if any of the phones match
      // Note: This logic assumes duplicates returns a summary grouped by phone or similar.
      // If the API returns grouped by phone number string:
      const match = duplicates.find((group: any) => group._id === phone);

      if (match) {
        setDuplicateWarning(
          `Phone number ${phone} already exists (${match.count} leads found)`
        );
      } else {
        setDuplicateWarning("");
      }
    } catch (err) {
      console.error("Duplicate check failed", err);
    }
  };

  const handlePhoneChange = (index: number, value: string) => {
    const newPhones = [...form.phone];
    newPhones[index] = value;
    setForm({ ...form, phone: newPhones });
  };

  const addPhone = () => {
    setForm({ ...form, phone: [...form.phone, ""] });
  };

  const removePhone = (index: number) => {
    const newPhones = form.phone.filter((_, i) => i !== index);
    setForm({ ...form, phone: newPhones });
  };

  /* ---------------- STAGE HANDLERS ---------------- */

  const handleAddStageRow = () => setNewStageNames([...newStageNames, ""]);
  const handleRemoveStageRow = (index: number) => {
    setNewStageNames(newStageNames.filter((_, i) => i !== index));
  };
  const handleStageNameChange = (index: number, value: string) => {
    const nextArr = [...newStageNames];
    nextArr[index] = value;
    setNewStageNames(nextArr);
  };

  const handleBulkCreateStages = async () => {
    const validNames = newStageNames.map(n => n.trim()).filter(n => n !== "");
    if (validNames.length === 0) return;

    try {
      setSavingStages(true);
      const token = localStorage.getItem("accessToken");
      const res = await fetch("/api/leadstage", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ names: validNames })
      });

      if (res.ok) {
        // Re-fetch stages
        const fetchRes = await fetch("/api/leadstage", {
            headers: { Authorization: `Bearer ${token}` }
        });
        const json = await fetchRes.json();
        if (json.success) {
          setStages(json.data);
          // If we created a new one, maybe select the first new one automatically?
          // For now just close the modal.
          setShowStageModal(false);
          setNewStageNames([""]);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingStages(false);
    }
  };

  /* ---------------- HANDLERS ---------------- */

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
   

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        setError("Unauthorized");
        return;
      }

      const res = await fetch("/api/admin/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to create lead");
      }

      setSuccess("Lead created successfully");

      setTimeout(() => {
        router.push("/admin/dashboard/allLeads");
      }, 1200);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- UI ---------------- */

  if (pageLoading) {
    return (
      <div className="flex h-[80vh] w-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-sm font-medium text-slate-500">Loading Form...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#020817] p-6 space-y-6 animate-in fade-in duration-500">
      <div className="max-w-2xl mx-auto space-y-6">
      <Button 
        variant="ghost" 
        size="sm" 
        onClick={() => router.back()}
        className="text-slate-500 hover:text-slate-900 dark:hover:text-white pl-1 cursor-pointer transition-colors"
      >
        <ArrowLeft className="mr-2 h-4 w-4 " /> Back to Leads
      </Button>

      <div className="space-y-1">
        <h1 className="text-3xl font-medium tracking-tight text-slate-900 dark:text-white">Add New Lead</h1>
        <p className="text-slate-500 dark:text-slate-400">Enter the details of the potential client.</p>
      </div>

      <Card className="shadow-xl border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-2xl overflow-hidden">
        <CardContent className="p-8">
          <form onSubmit={handleSubmit} className="space-y-8">
            
            {/* Personal Details */}
            <div className="space-y-6">
               <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 border-b border-slate-100 dark:border-white/5 pb-3">
                 Personal Details
               </h3>
               
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400" htmlFor="name">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="name"
                      name="name"
                      placeholder="e.g. John Doe"
                      value={form.name}
                      onChange={handleChange}
                      required
                      className="bg-slate-50 dark:bg-[#08153F] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:border-blue-500/50 focus:ring-blue-500/10 h-11 rounded-xl"
                    />
                 </div>

                 <div className="space-y-3">
                    <label className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                      Phone Numbers <span className="text-red-500">*</span>
                    </label>
                    <div className="space-y-3">
                      {form.phone.map((ph, index) => (
                        <div key={index} className="flex gap-2">
                          <div className="relative flex-1">
                            <Input
                              placeholder="e.g. +91 9876543210"
                              value={ph}
                              onChange={(e) => handlePhoneChange(index, e.target.value)}
                              onBlur={(e) => checkDuplicatePhone(e.target.value)}
                              required={index === 0}
                              className={cn(
                                "bg-slate-50 dark:bg-[#08153F] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:border-blue-500/50 focus:ring-blue-500/10 h-11 rounded-xl",
                                duplicateWarning && ph && duplicateWarning.includes(ph) && "border-orange-500/50 focus:ring-orange-500/10"
                              )}
                            />
                          </div>
                          {form.phone.length > 1 && (
                            <Button
                              type="button"
                              onClick={() => removePhone(index)}
                              variant="outline"
                              className="h-11 w-11 p-0 rounded-xl border-red-200 hover:bg-red-50 text-red-500"
                            >
                              <span className="text-lg">×</span>
                            </Button>
                          )}
                        </div>
                      ))}
                      <Button
                        type="button"
                        onClick={addPhone}
                        variant="ghost"
                        size="sm"
                        className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 text-xs font-bold uppercase tracking-widest"
                      >
                        + Add Another Number
                      </Button>
                    </div>
                    {duplicateWarning && (
                      <p className="text-xs text-orange-600 flex items-center mt-1">
                        <Info className="w-3 h-3 mr-1" /> {duplicateWarning}
                      </p>
                    )}
                 </div>
               </div>

               <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400" htmlFor="email">
                    Email Address
                  </label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="e.g. john@example.com"
                    value={form.email}
                    onChange={handleChange}
                    className="bg-slate-50 dark:bg-[#08153F] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:border-blue-500/50 focus:ring-blue-500/10 h-11 rounded-xl"
                  />
               </div>
            </div>

            {/* Classification */}
            <div className="space-y-6">
               <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 border-b border-slate-100 dark:border-white/5 pb-3">
                 Lead Information
               </h3>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400" htmlFor="source">
                      Source <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="source"
                      name="source"
                      value={form.source}
                      onChange={handleChange}
                      required
                      className="flex h-11 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#08153F] px-4 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500/50 focus:ring-blue-500/10 outline-none transition-all"
                    >
                      <option value="" className="bg-white dark:bg-[#040E2A]">Select source</option>
                      {sources.map((src) => (
                        <option key={src._id} value={src._id} className="bg-white dark:bg-[#040E2A]">
                          {src.name}
                        </option>
                      ))}
                    </select>
                 </div>

                 <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400" htmlFor="temperature">
                      Temperature
                    </label>
                    <div className="grid grid-cols-3 gap-3">
                       {["hot", "warm", "cold"].map((temp) => (
                         <button
                           key={temp}
                           type="button"
                           onClick={() => setForm({...form, temperature: temp as any})}
                           className={cn(
                             "h-11 rounded-xl text-[10px] font-bold uppercase tracking-widest border transition-all duration-300",
                             form.temperature === temp 
                               ? temp === 'hot' ? "bg-red-500/10 border-red-500/50 text-red-600 dark:text-red-500 shadow-lg shadow-red-500/5" 
                                 : temp === 'warm' ? "bg-orange-500/10 border-orange-500/50 text-orange-600 dark:text-orange-500 shadow-lg shadow-orange-500/5" 
                                 : "bg-blue-500/10 border-blue-500/50 text-blue-600 dark:text-blue-500 shadow-lg shadow-blue-500/5"
                               : "bg-slate-50 dark:bg-[#08153F] border-slate-200 dark:border-slate-800 text-slate-500 hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-900 dark:hover:text-white"
                           )}
                         >
                           {temp}
                         </button>
                       ))}
                    </div>
                 </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="space-y-2">
                    <div className="flex justify-between items-center pr-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400" htmlFor="stage">
                        Lead Stage
                      </label>
                      <button 
                        type="button"
                        onClick={() => setShowStageModal(true)}
                        className="text-[10px] font-bold uppercase text-blue-600 hover:text-blue-700 transition-colors flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> Add Stages
                      </button>
                    </div>
                    <select
                      id="stage"
                      name="stage"
                      value={form.stage}
                      onChange={handleChange}
                      className="flex h-11 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#08153F] px-4 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500/50 focus:ring-blue-500/10 outline-none transition-all"
                    >
                      <option value="" className="bg-white dark:bg-[#040E2A]">Select stage</option>
                      {stages.map((stg) => (
                        <option key={stg._id} value={stg._id} className="bg-white dark:bg-[#040E2A]">
                          {stg.name}
                        </option>
                      ))}
                    </select>
                 </div>

                 <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400" htmlFor="assignedTo">
                      Assigned To (Optional)
                    </label>
                    <select
                      id="assignedTo"
                      name="assignedTo"
                      value={form.assignedTo}
                      onChange={handleChange}
                      className="flex h-11 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#08153F] px-4 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500/50 focus:ring-blue-500/10 outline-none transition-all"
                    >
                      <option value="" className="bg-white dark:bg-[#040E2A]">Select Sales Person</option>
                      {salesPersons.map((person) => (
                        <option key={person._id} value={person._id} className="bg-white dark:bg-[#040E2A]">
                          {person.name} ({person.phone})
                        </option>
                      ))}
                    </select>
                 </div>
               </div>

               <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400" htmlFor="initialRemark">
                    Initial Remark
                  </label>
                  <textarea
                    id="initialRemark"
                    name="initialRemark"
                    rows={4}
                    placeholder="Add any notes about this lead..."
                    value={form.initialRemark}
                    onChange={handleChange}
                    className="flex w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#08153F] px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:border-blue-500/50 focus:ring-blue-500/10 outline-none transition-all"
                  />
               </div>
            </div>

            {/* Status Messages */}
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600 flex items-center">
                 <Info className="w-4 h-4 mr-2" /> {error}
              </div>
            )}
            {success && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-600 flex items-center">
                 <Save className="w-4 h-4 mr-2" /> {success}
              </div>
            )}

            {/* Actions */}
            <div className="pt-6 flex justify-end gap-3 border-t border-slate-100 dark:border-white/5">
               <Button 
                type="button" 
                variant="outline" 
                onClick={() => router.back()}
                className="border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white rounded-xl h-11 px-6 transition-all"
               >
                 Cancel
               </Button>
               <Button 
                 type="submit" 
                 disabled={loading} 
                 className="bg-blue-600 hover:bg-blue-700 min-w-[160px] h-11 rounded-xl shadow-lg shadow-blue-500/20 font-bold transition-all hover:scale-[1.02] active:scale-95 text-white"
               >
                 {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                 Create Lead
               </Button>
            </div>

          </form>
        </CardContent>
      </Card>
      </div>
      
      {/* ADD STAGES MODAL */}
      <Dialog open={showStageModal} onOpenChange={setShowStageModal}>
          <DialogContent className="max-w-md bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden p-0">
             <div className="p-6 space-y-6">
                <DialogHeader className="space-y-1">
                  <DialogTitle className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                     Manage Lead Stages
                  </DialogTitle>
                  <DialogDescription className="text-slate-500 text-sm">
                    Add multiple stages to your pipeline at once.
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 max-h-[40vh] overflow-y-auto pr-2 custom-scrollbar">
                    {newStageNames.map((name, idx) => (
                       <div key={idx} className="flex gap-2">
                          <Input 
                            placeholder="e.g. In Discussion"
                            value={name}
                            onChange={(e) => handleStageNameChange(idx, e.target.value)}
                            className="bg-slate-50 dark:bg-[#08153F] border-slate-100 dark:border-slate-800 h-11 rounded-xl flex-1 text-sm transition-all focus:border-blue-500/50"
                          />
                          {newStageNames.length > 1 && (
                            <Button 
                              variant="ghost" 
                              onClick={() => handleRemoveStageRow(idx)}
                              className="h-11 w-11 p-0 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                            >
                               <X className="w-4 h-4" />
                            </Button>
                          )}
                       </div>
                    ))}
                </div>

                <Button 
                  type="button" 
                  variant="ghost" 
                  onClick={handleAddStageRow}
                  className="w-full h-11 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/5"
                >
                  <Plus className="w-4 h-4 mr-2" /> Add New Row
                </Button>
             </div>

             <div className="p-6 bg-slate-50 dark:bg-white/5 flex gap-3">
                <Button 
                  variant="outline" 
                  className="flex-1 h-11 rounded-xl border-slate-200 dark:border-slate-800"
                  onClick={() => setShowStageModal(false)}
                >
                  Cancel
                </Button>
                <Button 
                  className="flex-1 bg-blue-600 hover:bg-blue-700 h-11 rounded-xl text-white font-bold"
                  onClick={handleBulkCreateStages}
                  disabled={savingStages || !newStageNames.some(n => n.trim() !== "")}
                >
                  {savingStages ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                  Save All
                </Button>
             </div>
          </DialogContent>
      </Dialog>
    </div>
  );
};

export default AddLeadPage;
