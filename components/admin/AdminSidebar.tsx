"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { 
  LayoutDashboard, 
  Users, 
  UserPlus, 
  FileText, 
  Settings, 
  LogOut, 
  ChevronLeft, 
  ChevronRight,
  Menu,
  X,
  PieChart,
  ShieldCheck,
  Briefcase,
  DollarSign,
  ClipboardList,
  Target,
  Receipt
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import Image from "next/image";

const menuItems = [
  {
    title: "Overview",
    items: [
      { title: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
      { title: "Analytics", href: "/admin/dashboard/analytics", icon: PieChart },
    ],
  },
  {
    title: "Management",
    items: [
      { title: "All Users", href: "/admin/dashboard/users", icon: Users },
       { title: "All Leads", href: "/admin/dashboard/allLeads", icon:Target },
       { title: "Employees", href: "/admin/dashboard/employees", icon: Briefcase },
      // { title: "Add User", href: "/admin/dashboard/users/add", icon: UserPlus },
      { title: "Proposals", href: "/admin/dashboard/proposals", icon: FileText },
      { title: "Revenue", href: "/admin/dashboard/revenue", icon: DollarSign },
       { title: "Expense Management", href: "/admin/dashboard/expense", icon: Receipt },
    ],
  },
  // {
  //   title: "System",
  //   items: [
  //     { title: "Expenses", href: "/admin/dashboard/expense", icon: Receipt },
  //   ],
  // },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const router = useRouter();

  // Close mobile sidebar on route change
  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

  const toggleSidebar = () => setIsCollapsed(!isCollapsed);
  const toggleMobileSidebar = () => setIsMobileOpen(!isMobileOpen);

  const handleLogout = async () => {
    // Clear auth data fallback
    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");
    // next-auth signOut
    await signOut({ callbackUrl: "/admin/login" });
  };

  return (
    <>
      {/* Mobile Menu Button */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <Button 
          variant="outline" 
          size="icon" 
          onClick={toggleMobileSidebar}
          className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          {isMobileOpen ? <X size={20} /> : <Menu size={20} />}
        </Button>
      </div>

      {/* Backdrop for mobile */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={cn(
          "fixed top-0 left-0 h-screen z-40 transition-all duration-300 ease-in-out border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 flex flex-col",
          isCollapsed ? "w-20" : "w-64",
          isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Logo Section */}
        <div className="h-20 flex items-center px-6 border-b border-slate-100 dark:border-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="p-[3px] rounded-xl bg-slate-100 dark:bg-gray-900">
              {/* <ShieldCheck className="w-6 h-6 text-white" /> */}
              <div className="relative">
                    <Image src='/logo.webp' width={32} height={32} alt='logo'/>
              </div>
            </div>
            {!isCollapsed && (
              <span className="font-bold text-xl tracking-tight text-slate-900 dark:text-white">
                Admin
              </span>
            )}
          </div>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto py-6 px-3 space-y-8 scrollbar-hide">
          {menuItems.map((section, idx) => (
            <div key={idx} className="space-y-2">
              {!isCollapsed && (
                <h3 className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  {section.title}
                </h3>
              )}
              <div className="space-y-1">
                {section.items.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative",
                        isActive 
                          ? "bg-blue-600/10 text-blue-500 dark:text-blue-400" 
                          : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white"
                      )}
                    >
                      <item.icon className={cn(
                        "w-5 h-5 transition-transform duration-200 group-hover:scale-110",
                        isActive ? "text-blue-500 dark:text-blue-400" : "text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white"
                      )} />
                      {!isCollapsed && (
                        <span className="font-medium text-sm">{item.title}</span>
                      )}
                      {isActive && (
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-blue-500 rounded-r-full" />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Footer / Logout */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800/50">
          <button 
            onClick={handleLogout}
            className={cn(
              "flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 transition-all duration-200 group cursor-pointer",
              isCollapsed && "justify-center"
            )}
          >
            <LogOut className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            {!isCollapsed && <span className="font-medium text-sm">Logout</span>}
          </button>
        </div>

        {/* Collapse Toggle (Desktop only) */}
        {/* <button 
          onClick={toggleSidebar}
          className="hidden lg:flex absolute -right-3 top-24 w-6 h-6 bg-slate-800 border border-slate-700 rounded-full items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700 transition-colors z-50"
        >
          {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button> */}
      </aside>
    </>
  );
}
