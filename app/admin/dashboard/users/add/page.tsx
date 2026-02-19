"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { 
  UserPlus, 
  ArrowLeft,
  Loader2,
  Info
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const AddUserPage = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);

    const body = {
      name: formData.get("name"),
      email: formData.get("email"),
      phone: formData.get("phone"),
      password: formData.get("password"),
      role: formData.get("role"),
    };

    try {
      const accessToken = localStorage.getItem("accessToken");

      if (!accessToken) {
        setError("Unauthorized: Admin token missing");
        setLoading(false);
        return;
      }

      const res = await fetch(`/api/admin/team`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Failed to create user");
        setLoading(false);
        return;
      }

      // Success - brief delay to show success state if we added it, or just push
      router.push("/admin/dashboard/users");
    } catch (error) {
      console.error(error);
      setError("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#020817] p-6 space-y-6 animate-in fade-in duration-500">
      <div className="max-w-2xl mx-auto space-y-6">
      <Button 
        variant="ghost" 
        size="sm" 
        onClick={() => router.back()}
        className="text-slate-500 hover:text-slate-900 dark:hover:text-white pl-0 transition-colors"
      >
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Team
      </Button>

      <div className="space-y-1">
        <h1 className="text-3xl font-medium tracking-tight text-slate-900 dark:text-white">Add New Member</h1>
        <p className="text-slate-500 dark:text-slate-400">Create a new account for your sales or admin team.</p>
      </div>

      <Card className="shadow-xl border border-slate-200 dark:border-0 bg-white dark:bg-[#040E2A] rounded-2xl overflow-hidden">
        <CardContent className="p-8">
          <form onSubmit={handleSubmit} className="space-y-8">
            
            <div className="space-y-6">
               <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 border-b border-slate-100 dark:border-white/5 pb-3">
                 Account Information
               </h3>

               <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400" htmlFor="name">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <Input
                    id="name"
                    name="name"
                    placeholder="e.g. John Doe"
                    required
                    className="bg-slate-50 dark:bg-[#08153F] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:border-blue-500/50 focus:ring-blue-500/10 h-11 rounded-xl"
                  />
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400" htmlFor="email">
                      Email Address
                    </label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="john@example.com"
                      className="bg-slate-50 dark:bg-[#08153F] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:border-blue-500/50 focus:ring-blue-500/10 h-11 rounded-xl"
                    />
                 </div>

                 <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400" htmlFor="phone">
                      Phone Number <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      placeholder="+91 9876543210"
                      required
                      className="bg-slate-50 dark:bg-[#08153F] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:border-blue-500/50 focus:ring-blue-500/10 h-11 rounded-xl"
                    />
                 </div>
               </div>
            </div>

            <div className="space-y-6">
               <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 border-b border-slate-100 dark:border-white/5 pb-3">
                 Security & Role
               </h3>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400" htmlFor="role">
                      Role <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="role"
                      name="role"
                      required
                      className="flex h-11 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#08153F] px-4 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500/50 focus:ring-blue-500/10 outline-none transition-all"
                    >
                      <option value="" className="bg-white dark:bg-[#040E2A]">Select Role</option>
                      <option value="sales" className="bg-white dark:bg-[#040E2A]">Sales Person</option>
                      <option value="admin" className="bg-white dark:bg-[#040E2A]">Admin</option>
                    </select>
                 </div>

                 <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400" htmlFor="password">
                      Password <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="password"
                      name="password"
                      type="password"
                      placeholder="••••••••"
                      required
                      className="bg-slate-50 dark:bg-[#08153F] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:border-blue-500/50 focus:ring-blue-500/10 h-11 rounded-xl"
                    />
                 </div>
               </div>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600 flex items-center">
                 <Info className="w-4 h-4 mr-2" /> {error}
              </div>
            )}

            <div className="pt-6 flex justify-end gap-3 border-t border-slate-100 dark:border-white/5">
               <Button 
                type="button" 
                variant="outline" 
                onClick={() => router.back()}
                className="border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white rounded-xl h-11 px-6 transition-all cursor-pointer"
               >
                 Cancel
               </Button>
               <Button 
                 type="submit" 
                 disabled={loading} 
                 className="bg-blue-600 hover:bg-blue-700 min-w-[160px] h-11 rounded-xl shadow-lg shadow-blue-500/20 font-bold transition-all hover:scale-[1.02] active:scale-95 text-white cursor-pointer"
               >
                 {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <UserPlus className="w-4 h-4 mr-2" />}
                 Create Account
               </Button>
            </div>

          </form>
        </CardContent>
      </Card>
      </div>
    </div>
  );
};

export default AddUserPage;
