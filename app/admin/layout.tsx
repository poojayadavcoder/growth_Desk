"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminNavbar from "@/components/admin/AdminNavbar";
import "./ui/globals.css";
import "@fontsource/lora";
import "@fontsource/lora/700.css";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { data: session } = useSession();
  
  // Robustly sync accessToken for hybrid API compatibility
  React.useEffect(() => {
    if (session?.user && (session.user as any).accessToken) {
      localStorage.setItem("accessToken", (session.user as any).accessToken);
    }
  }, [session]);
  
  // Check if we are on a login page
  const isLoginPage = pathname.includes("/login");

  if (isLoginPage) {
    return <div className="min-h-screen bg-slate-950">{children}</div>;
  }

   const currentYear = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 flex transition-colors duration-300">
      {/* Sidebar */}
      <AdminSidebar />

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-64 transition-all duration-300">
        {/* Navbar */}
        <AdminNavbar />

        {/* Page Content */}
        <main className="flex-1 overflow-x-hidden">
          <div className="animate-in fade-in duration-700 h-full">
            {children}
          </div>
        </main>

        {/* Footer */}
        <footer className="py-6 px-8 border-t border-slate-100 dark:border-slate-900 text-center">
          <p className="text-slate-400 dark:text-slate-600 text-[10px] tracking-widest uppercase">
            © {currentYear} Admin Sales Management 
          </p>
        </footer>
      </div>
    </div>
  );
}
