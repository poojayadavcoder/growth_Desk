"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { 
  Search, 
  Bell, 
  User, 
  Settings, 
  LogOut,
  ChevronDown,
  Globe,
  Plus
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sun,Moon } from "lucide-react";
import { useTheme } from "@/app/context/theme-context";
export default function AdminNavbar() {
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  // Generate title from pathname
  const getPageTitle = (path: string) => {
    const parts = path.split("/").filter(Boolean);
    if (parts.length <= 1) return "Dashboard";
    
    const lastPart = parts[parts.length - 1];
    return lastPart.charAt(0).toUpperCase() + lastPart.slice(1).replace(/-/g, " ");
  };

  const pageTitle = getPageTitle(pathname);

  return (
    <header className="h-20 border-b border-slate-200 dark:border-slate-800/50 bg-white/50 dark:bg-slate-950/50 backdrop-blur-md sticky top-0 z-30 px-8 flex items-center justify-between">
      <div className="flex items-center gap-8">
        {/* Page Title */}
        <h2 className="text-xl ml-10 lg:ml-0 font-semibold text-slate-900 dark:text-white tracking-tight hidden md:block">
          {pageTitle}
        </h2>

        {/* Search Bar */}
        {/* <div className="relative w-64 lg:w-96 hidden sm:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
          <Input 
            type="text" 
            placeholder="Search everything..." 
            className="pl-10 bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-300 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus-visible:ring-blue-500/20 focus-visible:border-blue-500/50 rounded-xl h-10 transition-all"
          />
        </div> */}
      </div>
     

      <div className="flex items-center gap-3">
        <div>
           <button className="text-slate-900 dark:text-white cursor-pointer" onClick={toggleTheme}>
            {mounted ? (theme==="dark"?<Sun size={23} />:<Moon size={23} />) : <div className="w-[23px] h-[23px]" />}
           </button>
        </div>
        {/* Quick Actions */}
        {/* <div className="flex items-center gap-2 border-r border-slate-200 dark:border-slate-800 pr-3 mr-1 hidden md:flex">
          <Button variant="ghost" size="icon" className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg h-9 w-9">
            <Globe size={18} />
          </Button>
          <Button variant="ghost" size="icon" className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg h-9 w-9 relative">
            <Bell size={18} />
            <span className="absolute top-2 right-2 w-2 h-2 bg-blue-500 rounded-full border-2 border-white dark:border-slate-950" />
          </Button>
        </div> */}

        {/* Create Button */}
        {/* <Button className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl px-4 h-10 gap-2 font-medium hidden sm:flex transition-all hover:scale-[1.02] active:scale-95 shadow-lg shadow-blue-500/20">
          <Plus size={18} />
          <span>Create</span>
        </Button> */}

        {/* User Profile Dropdown */}
        {mounted && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                id="admin-profile-dropdown-trigger"
                variant="ghost" 
                className="p-1 h-auto rounded-xl flex items-center gap-3 pr-2 hover:bg-slate-100 dark:hover:bg-slate-900/50"
              >
                {/* <Avatar className="h-9 w-9 border border-slate-200 dark:border-slate-800">
                  <AvatarFallback className="bg-blue-600 text-white text-xs">AD</AvatarFallback>
                </Avatar> */}
                <span className="text-left hidden lg:block">
                  <span className="block text-sm font-medium text-slate-900 dark:text-white leading-none">Admin User</span>
                  <span className="block text-[10px] text-slate-500 dark:text-slate-500 mt-1">Super Admin</span>
                </span>
                {/* <ChevronDown size={14} className="text-slate-400 hidden lg:block" /> */}
              </Button>
            </DropdownMenuTrigger>
            {/* <DropdownMenuContent align="end" className="w-56 bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 p-2">
              <DropdownMenuLabel className="text-slate-500 dark:text-slate-400 font-normal px-2 py-1.5 text-xs uppercase tracking-wider">Account</DropdownMenuLabel>
              <DropdownMenuItem className="focus:bg-slate-100 dark:focus:bg-slate-900 focus:text-slate-900 dark:focus:text-white rounded-lg cursor-pointer gap-2">
                <User size={16} />
                <span>Profile</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="focus:bg-slate-100 dark:focus:bg-slate-900 focus:text-slate-900 dark:focus:text-white rounded-lg cursor-pointer gap-2">
                <Settings size={16} />
                <span>Settings</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-slate-200 dark:bg-slate-800 my-2" />
              <DropdownMenuItem className="focus:bg-red-50 dark:focus:bg-red-500/10 focus:text-red-600 dark:focus:text-red-400 rounded-lg cursor-pointer gap-2 text-red-500">
                <LogOut size={16} />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent> */}
          </DropdownMenu>
        )}
      </div>
    </header>
  );
}
