"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { 
  Search, 
  UserPlus, 
  ChevronLeft, 
  ChevronRight, 
  RefreshCw,
  MoreHorizontal,
  Mail,
  Phone,
  ShieldAlert,
  ShieldCheck,
  User as UserIcon
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type UserType = {
  _id: string;
  name: string;
  email?: string;
  phone: string;
  role: "admin" | "sales";
  isActive: boolean;
  totalLeads?: number;
  activeLeads?: number;
  createdAt: string;
};

const UsersPage = () => {
  const router = useRouter();
  const [users, setUsers] = useState<UserType[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const limit = 10;

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setCurrentPage(1); // reset page on search
    }, 500);

    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Fetch users
  useEffect(() => {
    const fetchUsers = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem("accessToken");
        if (!token) {
          // In a real app, maybe redirect to login here
          setLoading(false);
          return;
        }

        const res = await fetch(
          `/api/admin/team?search=${debouncedQuery}&page=${currentPage}&limit=${limit}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        const data = await res.json();
        if (!res.ok) {
          console.error(data.message || "Failed to fetch users");
          setLoading(false);
          return;
        }

        setUsers(data.data);
        setTotal(data.pagination.total);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [debouncedQuery, currentPage]);

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="p-4 md:p-6 space-y-6 animate-in fade-in duration-500 min-h-screen bg-slate-50 dark:bg-[#020817] text-slate-900 dark:text-slate-200">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
             <div className="p-2 bg-blue-500/10 rounded-xl text-blue-500">
               <UserIcon className="w-6 h-6 md:w-8 md:h-8" />
             </div>
             Team Members
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Manage access and roles for your team.</p>
        </div>
        <Button 
          onClick={() => router.push("/admin/dashboard/users/add")}
          className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20 rounded-xl h-11 px-6 font-medium w-full md:w-auto"
        >
          <UserPlus className="mr-2 h-4 w-4" />
          Add Member
        </Button>
      </div>

      {/* Filters & Search */}
      <Card className="shadow-lg border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-2xl overflow-hidden">
        <CardContent className="p-4 flex flex-col md:flex-row gap-4 items-center">
          <div className="relative w-full md:w-96 group">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
            <Input 
              placeholder="Search team members..." 
              className="pl-11 h-12 bg-slate-50 dark:bg-[#08153F] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-500 focus:ring-2 focus:ring-blue-500/50 transition-all rounded-xl"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 ml-auto hidden md:block">
             Total <span className="text-slate-900 dark:text-white font-black">{total}</span> members
          </div>
        </CardContent>
      </Card>

      {/* Content */}
      {loading ? (
         <div className="flex h-64 w-full items-center justify-center">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
         </div>
      ) : users.length === 0 ? (
        <div className="text-center py-16 md:py-32 bg-white dark:bg-[#040E2A] rounded-3xl border border-slate-200 dark:border-slate-800/50 shadow-lg px-4">
           <div className="w-20 h-20 md:w-24 md:h-24 bg-slate-100 dark:bg-slate-800/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <UserIcon className="h-8 w-8 md:h-10 md:w-10 text-slate-400 dark:text-slate-600" />
           </div>
           <h3 className="text-xl md:text-2xl font-medium text-slate-900 dark:text-white">No members found</h3>
           <p className="text-slate-500 mt-2 max-w-xs mx-auto font-medium text-sm">Try adjusting your search or add a new member.</p>
        </div>
      ) : (
        <>
          {/* Desktop/Tablet Table View */}
          <div className="hidden md:block bg-white dark:bg-[#040E2A] rounded-3xl shadow-xl border border-slate-200 dark:border-slate-800/50 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-separate border-spacing-0 min-w-[1000px] lg:min-w-full">
                <thead className="bg-slate-50 dark:bg-[#08153F]/80 backdrop-blur-md text-slate-500 dark:text-slate-400 font-bold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-6 py-4 uppercase tracking-widest text-[10px]">Name</th>
                    <th className="px-6 py-4 uppercase tracking-widest text-[10px]">Contact</th>
                    <th className="px-6 py-4 uppercase tracking-widest text-[10px]">Role</th>
                    <th className="px-6 py-4 uppercase tracking-widest text-[10px]">Leads</th>
                    <th className="px-6 py-4 uppercase tracking-widest text-[10px]">Won</th>
                    <th className="px-6 py-4 uppercase tracking-widest text-[10px]">Status</th>
                    <th className="px-6 py-4 uppercase tracking-widest text-[10px]">Joined</th>
                    <th className="px-6 py-4 text-right uppercase tracking-widest text-[10px]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                   {users.map((user) => (
                    <tr key={user._id} className="hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors group cursor-pointer" onClick={() => router.push(`/admin/dashboard/users/${user._id}`)}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                           {/* <div className="h-9 w-9 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center text-xs font-black border border-blue-500/10 shadow-lg shadow-blue-500/5">
                              {user.name.charAt(0)}
                           </div> */}
                           <div className="font-bold text-slate-900 dark:text-white text-base tracking-tight">{user.name}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-medium">
                             <Phone className="h-3 w-3 text-blue-500" /> {user.phone}
                          </div>
                          {user.email && (
                            <div className="flex items-center gap-2 text-slate-500 text-xs">
                               <Mail className="h-3 w-3" /> {user.email}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                         <span className={cn(
                            "px-3 py-1 rounded-lg text-[10px] font-bold border capitalize flex items-center w-fit gap-1 tracking-widest uppercase",
                            user.role === 'admin' 
                              ? "bg-purple-500/10 text-purple-400 border-purple-500/20 shadow-lg shadow-purple-500/5" 
                              : "bg-blue-500/10 text-blue-400 border-blue-500/20 shadow-lg shadow-blue-500/5"
                         )}>
                            {user.role === 'admin' ? <ShieldAlert className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
                            {user.role}
                         </span>
                      </td>
                      <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">
                         {user.totalLeads || 0}
                      </td>
                      <td className="px-6 py-4 font-bold text-emerald-600 dark:text-emerald-400">
                         {user.activeLeads || 0}
                      </td>
                      <td className="px-6 py-4">
                         <span className={cn(
                            "px-3 py-1 rounded-lg text-[10px] font-bold border tracking-widest uppercase",
                            user.isActive 
                               ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-lg shadow-emerald-500/5"
                               : "bg-slate-800 text-slate-500 border-slate-700"
                         )}>
                            {user.isActive ? "Active" : "Inactive"}
                         </span>
                      </td>
                      <td className="px-2 py-4 text-slate-500 font-bold text-[10px] tracking-widest uppercase">
                         {new Date(user.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td className="px-6 py-4 text-right">
                         <Button 
                           variant="ghost" 
                           size="sm"
                           className="h-9 px-4 text-blue-500 hover:text-black hover:bg-blue-600/20 rounded-xl transition-all font-bold uppercase tracking-widest text-[10px] cursor-pointer"
                         >
                           View Profile
                         </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden grid grid-cols-1 gap-4">
             {users.map((user) => (
                <Card key={user._id} className="shadow-xl border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-2xl cursor-pointer hover:border-blue-500/50 transition-all border-l-4 border-l-transparent hover:border-l-blue-500" onClick={() => router.push(`/admin/dashboard/users/${user._id}`)}>
                   <CardContent className="p-5 space-y-4">
                      <div className="flex justify-between items-start">
                         <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center text-sm font-black border border-blue-500/20 shadow-lg shadow-blue-500/5">
                               {user.name.charAt(0)}
                            </div>
                            <div>
                               <h3 className="font-medium text-slate-900 dark:text-white text-lg tracking-tight">{user.name}</h3>
                               <div className="flex gap-2 mt-1">
                                  <span className={cn(
                                     "px-2 py-0.5 rounded-lg text-[10px] font-bold border capitalize tracking-widest uppercase", 
                                     user.role === 'admin' ? "bg-purple-500/10 text-purple-400 border-purple-500/20" : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                                  )}>
                                     {user.role}
                                  </span>
                                  <span className={cn(
                                     "px-2 py-0.5 rounded-lg text-[10px] font-bold border tracking-widest uppercase",
                                     user.isActive ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                                  )}>
                                     {user.isActive ? "Active" : "Inactive"}
                                  </span>
                               </div>
                            </div>
                         </div>
                         <Button 
                            variant="ghost" 
                            size="icon" 
                            className="-mr-2 -mt-2 text-slate-400 hover:text-blue-500"
                         >
                            <MoreHorizontal className="h-5 w-5" />
                         </Button>
                      </div>

                      {/* Stats for Mobile */}
                      <div className="grid grid-cols-2 gap-3">
                         <div className="bg-slate-50 dark:bg-[#08153F] p-3 rounded-xl border border-slate-100 dark:border-slate-800/50 text-center">
                            <div className="text-xl font-bold text-blue-600 dark:text-blue-500">{user.totalLeads || 0}</div>
                            <div className="text-[8px] text-slate-500 font-bold uppercase tracking-widest">Leads</div>
                         </div>
                         <div className="bg-slate-50 dark:bg-[#08153F] p-3 rounded-xl border border-slate-100 dark:border-slate-800/50 text-center">
                            <div className="text-xl font-bold text-emerald-600 dark:text-emerald-500">{user.activeLeads || 0}</div>
                            <div className="text-[8px] text-slate-500 font-bold uppercase tracking-widest">Won</div>
                         </div>
                      </div>
  
                      <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-white/5">
                         <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300 font-medium">
                             <Phone className="h-4 w-4 text-blue-500" /> {user.phone}
                         </div>
                         {user.email && (
                            <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                                <Mail className="h-4 w-4" /> {user.email}
                            </div>
                         )}
                         <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-2 pt-1">
                             Joined: <span className="text-slate-500">{new Date(user.createdAt).toLocaleDateString()}</span>
                         </div>
                      </div>
                   </CardContent>
                </Card>
             ))}
          </div>

          {/* Pagination Section */}
          {totalPages > 1 && (
            <div className="flex flex-col md:flex-row items-center justify-between p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#08153F]/50 rounded-b-3xl mt-4">
               <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4 md:mb-0">
                 Page <span className="text-slate-900 dark:text-white font-black">{currentPage}</span> of <span className="text-slate-900 dark:text-white font-black">{totalPages}</span>
               </div>
               <div className="flex gap-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="h-11 px-6 border-slate-200 dark:border-slate-800 bg-white dark:bg-[#08153F] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl transition-all font-bold hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <ChevronLeft className="h-4 w-4 mr-2" /> Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="h-11 px-6 border-slate-200 dark:border-slate-800 bg-white dark:bg-[#08153F] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl transition-all font-bold hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Next <ChevronRight className="h-4 w-4 ml-2" />
                  </Button>
               </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default UsersPage;
