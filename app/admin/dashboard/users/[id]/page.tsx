"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { 
  ArrowLeft, 
  User, 
  Mail, 
  Phone, 
  Shield, 
  Calendar, 
  Clock, 
  TrendingUp, 
  CheckCircle2,
  Flame,
  Thermometer,
  Snowflake,
  Save,
  KeyRound,
  UserX,
  RefreshCw,
  Loader2,
  AlertTriangle
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Stats = {
  totalLeads: number;
  activeLeads: number;
  byTemperature: {
    hot: number;
    warm: number;
    cold: number;
  };
};

type UserDetail = {
  _id: string;
  name: string;
  email?: string;
  phone: string;
  role: "admin" | "sales";
  isActive: boolean;
  totalLeads: number;
  activeLeads: number;
  stats: Stats;
  createdAt: string;
  updatedAt: string;
};

const UserDetailPage = () => {
  const params = useParams();
  const router = useRouter();
  const id = params?.id;

  const [user, setUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [password, setPassword] = useState("");

  const token = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;

  const fetchUser = async () => {
    if (!id || !token) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/team/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        // Handle error quietly or show toast
        console.error(data.message || "Failed to fetch user details");
        return;
      }
      setUser(data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, [id]);

  // Update User Details
  const handleUpdate = async () => {
    if (!user || !token) return;
    setUpdating(true);
    try {
      const res = await fetch(`/api/admin/team/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: user.name,
          email: user.email,
          phone: user.phone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || "Failed to update user");
        return;
      }
      alert("User updated successfully");
      fetchUser();
    } catch (err) {
      console.error(err);
      alert("Something went wrong");
    } finally {
      setUpdating(false);
    }
  };

  // Reset Password
  const handleResetPassword = async () => {
    if (!password) {
      alert("Please enter a new password");
      return;
    }
    if (!token) return;
    setUpdating(true);
    try {
      const res = await fetch(`/api/admin/team/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ newPassword: password }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || "Failed to reset password");
        return;
      }
      alert("Password reset successfully");
      setPassword("");
    } catch (err) {
      console.error(err);
      alert("Something went wrong");
    } finally {
      setUpdating(false);
    }
  };

  // Deactivate User
  const handleDeactivate = async () => {
    if (!token) return;
    if (!confirm("Are you sure you want to deactivate this user?")) return;
    setUpdating(true);
    try {
      const res = await fetch(`/api/admin/team/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || "Failed to deactivate user");
        return;
      }
      alert("User deactivated successfully");
      router.push("/admin/dashboard/users");
    } catch (err) {
      console.error(err);
      alert("Something went wrong");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
     return (
        <div className="flex h-[80vh] w-full items-center justify-center">
           <div className="flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              <p className="text-sm font-medium text-slate-500">Loading Profile...</p>
           </div>
        </div>
     );
  }

  if (!user) {
     return (
        <div className="flex h-[50vh] w-full items-center justify-center cursor-pointer">
           <div className="text-center">
              <UserX className="h-12 w-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-lg font-medium text-slate-900 dark:text-white">User Not Found</h3>
              <Button variant="link" onClick={() => router.push("/admin/dashboard/users")}>
                 Back to Team
              </Button>
           </div>
        </div>
     );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#020817] p-6 space-y-6 animate-in fade-in duration-500">
      <Button 
        variant="ghost" 
        size="sm" 
        onClick={() => router.push("/admin/dashboard/users")}
        className="text-slate-500 hover:text-slate-900 dark:hover:text-white pl-0 transition-colors"
      >
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Team
      </Button>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-6">
           <div className="h-20 w-20 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-600 dark:text-blue-500 border border-blue-500/20 shadow-lg shadow-blue-500/5">
              <User className="h-10 w-10" />
           </div>
           <div>
              <h1 className="text-3xl font-medium tracking-tight text-slate-900 dark:text-white">{user.name}</h1>
              <div className="flex items-center gap-3 mt-2">
                 <span className={cn(
                    "px-3 py-1 rounded-lg text-[10px] font-bold tracking-widest uppercase border",
                    user.role === 'admin' ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20" : "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
                 )}>
                    {user.role}
                 </span>
                 <span className={cn(
                    "px-3 py-1 rounded-lg text-[10px] font-bold tracking-widest uppercase border",
                    user.isActive ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-500 border-slate-200 dark:border-slate-700"
                 )}>
                    {user.isActive ? "Active" : "Inactive"}
                 </span>
              </div>
           </div>
        </div>
        <div className="flex gap-2">
           <Button variant="destructive" onClick={handleDeactivate} disabled={updating} className="h-11 rounded-xl shadow-lg shadow-red-500/10 cursor-pointer">
              <UserX className="w-4 h-4 mr-2" /> Deactivate
           </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
         {/* Profile Edit Card */}
         <Card className="lg:col-span-2 shadow-xl border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-2xl overflow-hidden">
            <CardHeader className="border-b border-slate-100 dark:border-white/5 pb-4">
               <CardTitle className="text-slate-900 dark:text-white font-medium">Profile Details</CardTitle>
               <CardDescription className="text-slate-500 dark:text-slate-500 uppercase text-[10px] font-bold tracking-widest mt-1">Manage personal information and contact details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                  <div className="space-y-2">
                     <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                        <Mail className="w-4 h-4" /> Email Address
                     </label>
                     <Input 
                        value={user.email || ""} 
                        onChange={(e) => setUser({ ...user, email: e.target.value })} 
                        className="bg-slate-50 dark:bg-[#08153F] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:border-blue-500/50 focus:ring-blue-500/10 h-11 rounded-xl"
                     />
                  </div>
                  <div className="space-y-2">
                     <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                        <Phone className="w-4 h-4" /> Phone Number
                     </label>
                     <Input 
                        value={user.phone} 
                        onChange={(e) => setUser({ ...user, phone: e.target.value })} 
                        className="bg-slate-50 dark:bg-[#08153F] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:border-blue-500/50 focus:ring-blue-500/10 h-11 rounded-xl"
                     />
                  </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-100 dark:border-white/5">
                  <div className="space-y-2">
                     <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                        <Calendar className="w-4 h-4" /> Joined Date
                     </div>
                     <div className="text-slate-900 dark:text-white font-medium px-1 underline underline-offset-8 decoration-blue-500/30">{new Date(user.createdAt).toLocaleDateString()}</div>
                  </div>
                  <div className="space-y-2">
                     <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                        <Clock className="w-4 h-4" /> Last Updated
                     </div>
                     <div className="text-slate-900 dark:text-white font-medium px-1 underline underline-offset-8 decoration-slate-200 dark:decoration-slate-800">{new Date(user.updatedAt).toLocaleString()}</div>
                  </div>
               </div>

               <div className="flex justify-end pt-6">
                  <Button onClick={handleUpdate} disabled={updating} className="bg-blue-600 hover:bg-blue-700 h-11 rounded-xl px-8 font-bold shadow-lg shadow-blue-500/20 transition-all hover:scale-[1.02] text-white cursor-pointer">
                     {updating ? <RefreshCw className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                     Save Changes
                  </Button>
               </div>
            </CardContent>
         </Card>

         {/* Security & Stats Column */}
         <div className="space-y-6">
            <Card className="shadow-lg border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-2xl overflow-hidden">
               <CardHeader className="border-b border-slate-100 dark:border-white/5 pb-4">
                  <CardTitle className="text-slate-900 dark:text-white font-medium text-base">Performance</CardTitle>
               </CardHeader>
               <CardContent className="p-6 space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                     <div className="bg-slate-50 dark:bg-[#08153F] p-4 rounded-2xl border border-slate-200 dark:border-slate-800/50 text-center group hover:bg-blue-500/5 transition-colors">
                        <div className="text-3xl font-bold text-blue-600 dark:text-blue-500 tracking-tighter transition-transform group-hover:scale-110">{user.stats.totalLeads}</div>
                        <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Total Leads</div>
                     </div>
                     <div className="bg-slate-50 dark:bg-[#08153F] p-4 rounded-2xl border border-slate-200 dark:border-slate-800/50 text-center group hover:bg-emerald-500/5 transition-colors">
                        <div className="text-3xl font-bold text-emerald-600 dark:text-emerald-500 tracking-tighter transition-transform group-hover:scale-110">{user.stats.activeLeads}</div>
                        <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Won Leads</div>
                     </div>
                  </div>

                  <div className="space-y-4 pt-2">
                     <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Leads Breakdown</p>
                     
                     <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                           <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 font-bold uppercase tracking-widest text-[10px]">
                              <Flame className="w-3.5 h-3.5 text-red-500" /> Hot
                           </div>
                           <span className="text-slate-900 dark:text-white font-medium">{user.stats.byTemperature.hot}</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 dark:bg-[#08153F] rounded-full overflow-hidden border border-slate-200 dark:border-slate-800/50">
                           <div className="h-full bg-red-500 rounded-full" style={{ width: `${(user.stats.byTemperature.hot / (user.totalLeads || 1)) * 100}%` }} />
                        </div>
                     </div>

                     <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                           <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 font-bold uppercase tracking-widest text-[10px]">
                              <Thermometer className="w-3.5 h-3.5 text-orange-500" /> Warm
                           </div>
                           <span className="text-slate-900 dark:text-white font-medium">{user.stats.byTemperature.warm}</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 dark:bg-[#08153F] rounded-full overflow-hidden border border-slate-200 dark:border-slate-800/50">
                           <div className="h-full bg-orange-500 rounded-full" style={{ width: `${(user.stats.byTemperature.warm / (user.totalLeads || 1)) * 100}%` }} />
                        </div>
                     </div>

                     <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                           <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 font-bold uppercase tracking-widest text-[10px]">
                              <Snowflake className="w-3.5 h-3.5 text-blue-500" /> Cold
                           </div>
                           <span className="text-slate-900 dark:text-white font-medium">{user.stats.byTemperature.cold}</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 dark:bg-[#08153F] rounded-full overflow-hidden border border-slate-200 dark:border-slate-800/50">
                           <div className="h-full bg-blue-500 rounded-full" style={{ width: `${(user.stats.byTemperature.cold / (user.totalLeads || 1)) * 100}%` }} />
                        </div>
                     </div>
                  </div>
               </CardContent>
            </Card>

            <Card className="shadow-lg border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-2xl overflow-hidden">
               <CardHeader className="border-b border-slate-100 dark:border-white/5 pb-4">
                  <CardTitle className="text-slate-900 dark:text-white font-medium text-base">Security</CardTitle>
               </CardHeader>
               <CardContent className="p-6 space-y-4">
                  <div className="space-y-3">
                     <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Reset Password</label>
                     <div className="flex gap-2">
                        <Input 
                           type="password" 
                           placeholder="New Password" 
                           value={password}
                           onChange={(e) => setPassword(e.target.value)}
                           className="bg-slate-50 dark:bg-[#08153F] mt-2 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:border-blue-500/50 focus:ring-blue-500/10 h-11 rounded-xl"
                        />
                        <Button variant="outline" onClick={handleResetPassword} disabled={updating} className="h-11 w-11 p-0 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-900 rounded-xl transition-all">
                           <KeyRound className="w-4 h-4" />
                        </Button>
                     </div>
                  </div>
               </CardContent>
            </Card>
         </div>
      </div>
    </div>
  );
};

export default UserDetailPage;
