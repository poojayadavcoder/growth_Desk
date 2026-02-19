"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Lock, Loader2, ArrowRight, ShieldCheck, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { useTheme } from "@/app/context/theme-context";

export default function AdminLoginPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await signIn("credentials", {
        redirect: false,
        username: email,
        password: password,
      });

      if (result?.error) {
        toast.error("Login failed. Please check your credentials.");
        setLoading(false);
        return;
      }

      // Sync custom JWT to localStorage for hybrid API compatibility
      const { getSession } = await import("next-auth/react");
      const session = await getSession();
      if (session?.user && (session.user as any).accessToken) {
        localStorage.setItem("accessToken", (session.user as any).accessToken);
      }

      toast.success("Login successful! Redirecting...");
      
      // Small delay for the toast to be seen
      setTimeout(() => {
        // Force full reload to ensure cookies are sent and middleware re-runs
        window.location.href = "/admin/dashboard";
      }, 1000);
    } catch (err) {
      toast.error("Something went wrong. Please try again later.");
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center overflow-hidden bg-slate-100 dark:bg-slate-950 transition-colors duration-300">
      
      {/* Theme Toggle */}
      <div className="absolute top-6 right-6 z-50">
        <button 
          onClick={toggleTheme}
          className="p-3 rounded-full bg-white/10 dark:bg-black/20 backdrop-blur-md border border-slate-200 dark:border-white/10 shadow-lg hover:scale-110 active:scale-95 transition-all group"
        >
          {theme === 'dark' ? (
            <Sun className="w-5 h-5 text-yellow-400 group-hover:rotate-90 transition-transform" />
          ) : (
            <Moon className="w-5 h-5 text-slate-600 group-hover:-rotate-12 transition-transform" />
          )}
        </button>
      </div>

      {/* Background Image with Overlay */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-10 dark:opacity-40 scale-105 animate-pulse-slow"
        style={{ backgroundImage: "url('/admin_login_bg.png')" }}
      />
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-white/50 via-white/80 to-white dark:from-slate-950/50 dark:via-slate-950/80 dark:to-slate-950 transition-colors duration-300" />

      {/* Animated Shapes - adjusted colors for light mode */}
      <div className="absolute top-1/4 -left-20 w-72 h-72 bg-blue-300/30 dark:bg-blue-600/20 rounded-full blur-[120px] animate-blob" />
      <div className="absolute bottom-1/4 -right-20 w-72 h-72 bg-purple-300/30 dark:bg-purple-600/20 rounded-full blur-[120px] animate-blob animation-delay-2000" />

      <Card className="relative z-10 w-full max-w-md border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/5 backdrop-blur-xl shadow-2xl transition-all duration-300 hover:border-slate-300 dark:hover:border-white/20 mx-4">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <div className="p-3 rounded-2xl bg-blue-100 dark:bg-blue-600/20 border border-blue-200 dark:border-blue-500/30 shadow-inner">
              <ShieldCheck className="w-10 h-10 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <CardTitle className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Admin Portal
          </CardTitle>
          <CardDescription className="text-slate-600 dark:text-slate-400 text-base">
            Enter your credentials to access the dashboard
          </CardDescription>
        </CardHeader>
        
        <form onSubmit={handleLogin}>
          <CardContent className="space-y-4 pt-4">
            <div className="space-y-2">
              <div className="relative group">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-500 transition-colors group-focus-within:text-blue-500 dark:group-focus-within:text-blue-400" />
                <Input
                  type="email"
                  placeholder="admin@Admin.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 h-12 bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500 focus:ring-blue-500/20 transition-all"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="relative group">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-500 transition-colors group-focus-within:text-blue-500 dark:group-focus-within:text-blue-400" />
                <Input
                  type="password"
                  placeholder="••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 h-12 bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500 focus:ring-blue-500/20 transition-all"
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-slate-600 dark:text-slate-400 cursor-pointer hover:text-slate-900 dark:hover:text-slate-300 transition-colors">
                <input type="checkbox" className="rounded border-slate-300 dark:border-white/10 bg-white dark:bg-white/5 text-blue-600 focus:ring-blue-500/20" />
                <span>Remember me</span>
              </label>
              {/* <button type="button" className="text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300 transition-colors font-medium">
                Forgot password?
              </button> */}
            </div>
          </CardContent>
          
          <CardFooter className="flex flex-col space-y-4 pb-8">
            <Button 
              type="submit" 
              disabled={loading}
              className="w-full h-12 bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white font-semibold rounded-xl shadow-lg shadow-blue-600/20 transition-all active:scale-[0.98] disabled:opacity-70"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Authenticating...</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span>Sign In</span>
                  <ArrowRight className="w-5 h-5" />
                </div>
              )}
            </Button>
            <p className="text-center text-sm text-slate-500 dark:text-slate-500">
              Protected by Admin Security
            </p>
          </CardFooter>
        </form>
      </Card>

      {/* Footer Info */}
      <div className="absolute bottom-6 text-slate-500 dark:text-slate-600 text-[10px] sm:text-xs tracking-widest uppercase text-center px-4">
        © 2026 Admin Sales Admin • All Rights Reserved
      </div>
    </div>
  );
}
