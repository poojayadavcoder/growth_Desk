"use client";

import { useState, useEffect } from "react";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Plus, Search, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useRouter } from "next/navigation";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Define generic type for now, should mirror API response
type Project = {
  _id: string;
  projectName: string;
  totalAmount: number;
  receivedAmount: number;
  leftAmount: number;
  status: string;
  startDate?: string;
  endDate?: string;
  lead?: { name: string; phone?: string | string[] }; // deprecated
  leads?: { name: string; phone?: string | string[] }[];
  collectionRate?: number;
};

export default function ProjectsList() {
  const [projects, setProjects] = useState<Project[]>([]); 
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const router = useRouter();

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const token = localStorage.getItem("accessToken");
        if (!token) {
          router.push("/admin/login");
          return;
        }

        let url = `/api/admin/projects?limit=100&search=${searchQuery}`;
        if (statusFilter !== "all") {
            url += `&status=${statusFilter}`;
        }

        const res = await fetch(url, {
          headers: {
            "Authorization": `Bearer ${token}`
          }
        });
        const json = await res.json();
        if (json.success) {
          setProjects(json.data || []);
        } else if (res.status === 401) {
          router.push("/admin/login");
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, [router, statusFilter, searchQuery]);

  const filteredProjects = projects.filter((project) => 
    project.projectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    project.lead?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (Array.isArray(project.lead?.phone) 
      ? project.lead?.phone.some(p => p.includes(searchQuery))
      : project.lead?.phone?.includes(searchQuery)) ||
    (project.leads && project.leads.some(l => 
        l.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        (Array.isArray(l.phone) ? l.phone.some(p => p.includes(searchQuery)) : l.phone?.includes(searchQuery))
    ))
  );

  const getClientDisplay = (project: Project) => {
      // Prefer new leads array
      if (project.leads && project.leads.length > 0) {
          if (project.leads.length === 1) {
              const l = project.leads[0];
              return { 
                  name: l.name, 
                  phone: Array.isArray(l.phone) ? l.phone.join(", ") : l.phone 
              };
          }
          return {
              name: `${project.leads[0].name} +${project.leads.length - 1} more`,
              phone: '' // Hide phone for multiple
          };
      }
      
      // Fallback to old lead field
      if (project.lead) {
          return {
              name: project.lead.name,
              phone: Array.isArray(project.lead.phone) ? project.lead.phone.join(", ") : project.lead.phone
          };
      }

      return { name: "Unknown Client", phone: "" };
  };

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
            <Input 
              placeholder="Search projects..." 
              className="pl-9 w-full sm:w-[300px] bg-white dark:bg-[#040E2A]"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
             <SelectTrigger className="w-[140px] bg-white dark:bg-[#040E2A]">
                <SelectValue placeholder="Status" />
             </SelectTrigger>
             <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="in-progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="on-hold">On Hold</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
             </SelectContent>
          </Select>
        </div>
        <Button 
          className="w-full sm:w-auto bg-blue-600 hover:bg-blue-500 text-white gap-2 h-10"
          onClick={() => router.push("/admin/dashboard/revenue/projects/add")}
        >
          <Plus className="h-4 w-4" />
          <span>New Project</span>
        </Button>
      </div>

      <div className="md:hidden space-y-4">
        {loading ? (
          <div className="text-center py-10 text-slate-500 bg-white dark:bg-[#040E2A] rounded-xl border border-slate-200 dark:border-slate-800">Loading projects...</div>
        ) : filteredProjects.length === 0 ? (
          <div className="text-center py-10 text-slate-500 bg-white dark:bg-[#040E2A] rounded-xl border border-slate-200 dark:border-slate-800">No projects found</div>
        ) : (
          filteredProjects.map((project) => {
            const percentage = project.totalAmount > 0 
              ? (project.receivedAmount / project.totalAmount) * 100 
              : 0;
            
            return (
              <div 
                key={project._id} 
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#040E2A] space-y-4 shadow-sm active:scale-[0.98] transition-all"
                onClick={() => router.push(`/admin/dashboard/revenue/projects/${project._id}`)}
              >
                <div className="flex justify-between items-start">
                    <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 dark:text-white truncate">{project.projectName}</h3>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <span className="truncate max-w-[120px]">{getClientDisplay(project).name}</span>
                      {getClientDisplay(project).phone && <span className="opacity-60">• {getClientDisplay(project).phone}</span>}
                    </p>
                  </div>
                  <span className={cn(
                    "px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border shrink-0",
                    project.status === "completed" ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" :
                    project.status === "in-progress" ? "bg-blue-500/10 text-blue-500 border-blue-500/20" :
                    "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:border-slate-700"
                  )}>
                    {project.status.replace("-", " ")}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-tight">Total Value</p>
                    <p className="text-xs font-bold">₹{project.totalAmount.toLocaleString()}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[9px] text-emerald-500/80 font-bold uppercase tracking-tight">Received</p>
                    <p className="text-xs font-bold text-emerald-600">₹{project.receivedAmount.toLocaleString()}</p>
                  </div>
                  <div className="space-y-1 text-right">
                    <p className="text-[9px] text-orange-500/80 font-bold uppercase tracking-tight">Pending</p>
                    <p className="text-xs font-bold text-orange-600">₹{project.leftAmount.toLocaleString()}</p>
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                   <div className="flex justify-between items-center text-[10px] font-bold">
                     <span className="text-slate-400">PAYMENT PROGRESS</span>
                     <span className="text-blue-500">{percentage.toFixed(0)}%</span>
                   </div>
                   <Progress value={percentage} className="h-1.5" />
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold pt-1 border-t border-slate-50 dark:border-slate-800/50">
                   <div className="flex space-x-3">
                     <span>START: {project.startDate ? new Date(project.startDate).toLocaleDateString() : 'N/A'}</span>
                     <span>END: {project.endDate ? new Date(project.endDate).toLocaleDateString() : 'N/A'}</span>
                   </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="hidden md:block border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#040E2A] overflow-hidden shadow-sm">
        <Table>
          <TableHeader className="bg-slate-50 dark:bg-[#020817]">
            <TableRow>
              <TableHead className="font-semibold">Project Name</TableHead>
              <TableHead className="font-semibold text-right">Total Value</TableHead>
              <TableHead className="font-semibold text-right">Received</TableHead>
              <TableHead className="font-semibold text-right">Pending</TableHead>
              <TableHead className="font-semibold w-[200px]">Progress</TableHead>
              <TableHead className="font-semibold text-center">Timeline</TableHead>
              <TableHead className="font-semibold text-center">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                 <TableCell colSpan={7} className="text-center py-10 text-slate-500">
                    Loading projects...
                 </TableCell>
              </TableRow>
            ) : filteredProjects.length === 0 ? (
              <TableRow>
                 <TableCell colSpan={7} className="text-center py-10 text-slate-500">
                    No projects found
                 </TableCell>
              </TableRow>
            ) : (
              filteredProjects.map((project) => {
                const percentage = project.totalAmount > 0 
                  ? (project.receivedAmount / project.totalAmount) * 100 
                  : 0;

                return (
                  <TableRow 
                    key={project._id} 
                    className="hover:bg-slate-50 dark:hover:bg-slate-900/50 cursor-pointer transition-colors group" 
                    onClick={() => router.push(`/admin/dashboard/revenue/projects/${project._id}`)}
                  >
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium text-slate-900 dark:text-white group-hover:text-blue-500 transition-colors">
                          {project.projectName}
                        </span>
                        <span className="text-xs text-slate-500">
                          {getClientDisplay(project).name}
                          {getClientDisplay(project).phone && <span className="ml-1 text-slate-400">({getClientDisplay(project).phone})</span>}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-medium">₹{project.totalAmount.toLocaleString()}</TableCell>
                    <TableCell className="text-right text-emerald-600 font-medium">₹{project.receivedAmount.toLocaleString()}</TableCell>
                    <TableCell className="text-right text-orange-600 font-medium">₹{project.leftAmount.toLocaleString()}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={percentage} className="h-2" />
                        <span className="text-xs font-medium w-9 text-right">{percentage.toFixed(0)}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex flex-col items-center">
                         <span className="text-[10px] text-slate-500 uppercase tracking-wide">Start: {project.startDate ? new Date(project.startDate).toLocaleDateString() : '-'}</span>
                         <span className="text-[10px] text-slate-500 uppercase tracking-wide">End: {project.endDate ? new Date(project.endDate).toLocaleDateString() : '-'}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className={cn(
                        "px-[3px] py-1 rounded-full text-[10px] font-bold uppercase tracking-wide border",
                        project.status === "completed" ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" :
                        project.status === "in-progress" ? "bg-blue-500/10 text-blue-500 border-blue-500/20" :
                        "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:border-slate-700"
                      )}>
                        {project.status.replace("-", " ")}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
  }
