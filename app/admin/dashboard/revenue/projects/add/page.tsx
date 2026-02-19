"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ArrowLeft, Check, ChevronsUpDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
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

type Lead = {
  _id: string;
  name: string;
  email: string;
  phone: string | string[];
};

export default function AddProjectPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedLeadData, setSelectedLeadData] = useState<Lead | null>(null);

  const fetchLeads = async (query: string = "") => {
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        toast.error("Unauthorized: Please login again");
        router.push("/admin/login");
        return;
      }

      setSearching(true);
      const url = query 
        ? `/api/admin/leads?search=${encodeURIComponent(query)}&limit=200` 
        : "/api/admin/leads?limit=200";
      
      const res = await fetch(url, {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      const json = await res.json();
      
      if (json.success) {
        setLeads(json.data || []);
      } else if (res.status === 401) {
        toast.error("Session expired. Please login again.");
        router.push("/admin/login");
      }
    } catch (err) {
      console.error("Failed to fetch leads");
    } finally {
      setSearching(false);
    }
  };

  // Debounced search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLeads(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Form State
  const [formData, setFormData] = useState({
    projectName: "",
    leads: [] as string[],
    subTotal: "",
    gstRate: "18",
    startDate: "",
    endDate: "",
    actualEndDate: "",
    status: "in-progress"
  });

  useEffect(() => {
    fetchLeads();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.leads.length === 0) {
      toast.error("Please select at least one client (lead)");
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        toast.error("Unauthorized");
        return;
      }

      const payload = {
        ...formData,
        subTotal: parseFloat(formData.subTotal || "0"),
        gstRate: parseFloat(formData.gstRate || "0"),
        applyTax: true,
        // Send undefined if date strings are empty
        startDate: formData.startDate || undefined,
        endDate: formData.endDate || undefined,
        actualEndDate: formData.actualEndDate || undefined,
      };

      const res = await fetch("/api/admin/projects", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.message);

      toast.success("Project created successfully!");
      router.push("/admin/dashboard/revenue?tab=projects");
    } catch (err: any) {
      toast.error(err.message || "Failed to create project");
    } finally {
      setLoading(false);
    }
  };
  

  return (
    <div className="p-6 space-y-6 animate-in fade-in duration-500 max-w-2xl mx-auto min-h-screen">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
           <h1 className="text-2xl font-bold text-slate-900 dark:text-white">New Project</h1>
           <p className="text-slate-500 text-sm">Create a new project from an existing lead</p>
        </div>
      </div>

      <Card className="bg-white dark:bg-[#040E2A] border-slate-200 dark:border-slate-800 shadow-lg">
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Project Name</label>
              <Input 
                required
                placeholder="e.g. Website Redesign"
                value={formData.projectName}
                onChange={(e) => setFormData({...formData, projectName: e.target.value})}
              />
            </div>

            <div className="space-y-2 flex flex-col">
              <label className="text-sm font-medium">Clients (Leads)</label>
              <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className="w-full justify-between font-normal text-slate-900 dark:text-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 min-h-[44px] h-auto py-3"
                  >
                    {formData.leads.length > 0
                      ? (
                        <div className="flex flex-wrap gap-2 text-left">
                          {formData.leads.map(id => {
                             const l = leads.find(lead => lead._id === id) || (selectedLeadData && selectedLeadData._id === id ? selectedLeadData : null);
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
                      value={searchQuery}
                      onValueChange={setSearchQuery}
                      className="border-none focus:ring-0"
                    />
                    <CommandList className="max-h-[300px]">
                      {searching && (
                        <div className="flex items-center justify-center py-6 text-sm text-slate-500">
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                          Searching...
                        </div>
                      )}
                      {!searching && leads.length === 0 && <CommandEmpty>No client found.</CommandEmpty>}
                      <CommandGroup>
                        {leads.map((lead) => (
                          <CommandItem
                            key={lead._id}
                            value={lead._id}
                            onSelect={() => {
                              const current = formData.leads;
                              if (current.includes(lead._id)) {
                                setFormData({ ...formData, leads: current.filter(id => id !== lead._id) });
                              } else {
                                setFormData({ ...formData, leads: [...current, lead._id] });
                                setSelectedLeadData(lead); // Keep last selected for reference
                              }
                            }}
                            className="flex items-center gap-2 p-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Check
                              className={cn(
                                "h-4 w-4",
                                formData.leads.includes(lead._id) ? "opacity-100" : "opacity-0 text-blue-500"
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
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Base Amount (₹)</label>
                    <Input 
                      required
                      type="number"
                      min="0"
                      placeholder="0.00"
                      value={formData.subTotal}
                      onChange={(e) => setFormData({...formData, subTotal: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">GST Rate (%)</label>
                    <select 
                        className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-950 dark:ring-offset-slate-950 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                      value={formData.gstRate}
                      onChange={(e) => setFormData({...formData, gstRate: e.target.value})}
                    >
                      <option value="0">0% (No Tax)</option>
                      <option value="5">5%</option>
                      <option value="12">12%</option>
                      <option value="18">18%</option>
                      <option value="28">28%</option>
                    </select>
                  </div>
                </div>
              </div>

              {parseFloat(formData.subTotal) > 0 && (
                <div className="bg-blue-50/50 dark:bg-blue-900/10 p-4 rounded-xl border border-blue-100 dark:border-blue-900/30">
                  <h4 className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest mb-3">Project Valuation</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Subtotal:</span>
                      <span className="font-medium">₹{parseFloat(formData.subTotal).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">GST ({formData.gstRate}%):</span>
                      <span className="font-medium">₹{(parseFloat(formData.subTotal) * parseFloat(formData.gstRate) / 100).toLocaleString()}</span>
                    </div>
                    <div className="border-t border-blue-200 dark:border-blue-800 pt-2 flex justify-between font-bold text-blue-600 dark:text-blue-400">
                      <span>Total Quote:</span>
                      <span>₹{(parseFloat(formData.subTotal) * (1 + parseFloat(formData.gstRate) / 100)).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Start Date</label>
                <Input 
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({...formData, startDate: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Target End Date</label>
                <Input 
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({...formData, endDate: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">End Date</label>
                <Input 
                  type="date"
                  value={formData.actualEndDate}
                  onChange={(e) => setFormData({...formData, actualEndDate: e.target.value})}
                />
              </div>
            </div>

             <div className="pt-4 flex gap-4">
               <Button type="button" variant="outline" className="w-full" onClick={() => router.back()}>
                 Cancel
               </Button>
               <Button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20">
                 {loading ? (
                   <>
                     <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                     Creating...
                   </>
                 ) : "Create Project"}
               </Button>
             </div>

          </form>
        </CardContent>
      </Card>
    </div>
  );
}
