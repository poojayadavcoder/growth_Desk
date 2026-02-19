"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

// Simplified Tabs without Radix UI for simplicity if packages are missing
// But implementing Full Tabs logic manually is better safe than sorry if radix is missing.

const TabsContext = React.createContext<{
  activeTab: string;
  setActiveTab: (value: string) => void;
} | null>(null);

const Tabs = ({ 
  defaultValue, 
  value, 
  onValueChange, 
  children, 
  className 
}: { 
  defaultValue?: string; 
  value?: string; 
  onValueChange?: (value: string) => void; 
  children: React.ReactNode; 
  className?: string; 
}) => {
  // Controlled or Uncontrolled
  const [internalState, setInternalState] = React.useState(defaultValue || "");
  const activeTab = value !== undefined ? value : internalState;
  
  const setActiveTab = React.useCallback((newValue: string) => {
    if (onValueChange) {
      onValueChange(newValue);
    }
    setInternalState(newValue);
  }, [onValueChange]);

  return (
    <TabsContext.Provider value={{ activeTab, setActiveTab }}>
      <div className={cn("", className)}>
        {children}
      </div>
    </TabsContext.Provider>
  );
};

const TabsList = ({ className, children }: { className?: string; children: React.ReactNode }) => {
  return (
    <div className={cn(
      "inline-flex h-10 items-center justify-center rounded-md bg-slate-100 dark:bg-slate-800 p-1 text-slate-500 dark:text-slate-400",
      className
    )}>
      {children}
    </div>
  );
};

const TabsTrigger = ({ 
  value, 
  className, 
  children 
}: { 
  value: string; 
  className?: string; 
  children: React.ReactNode; 
}) => {
  const context = React.useContext(TabsContext);
  if (!context) throw new Error("TabsTrigger must be used within Tabs");
  
  const isActive = context.activeTab === value;

  return (
    <button
      onClick={() => context.setActiveTab(value)}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
        isActive 
          ? "bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm" 
          : "hover:bg-slate-200/50 dark:hover:bg-slate-700/50 hover:text-slate-900 dark:hover:text-slate-100",
        className
      )}
    >
      {children}
    </button>
  );
};

const TabsContent = ({ 
  value, 
  className, 
  children 
}: { 
  value: string; 
  className?: string; 
  children: React.ReactNode; 
}) => {
  const context = React.useContext(TabsContext);
  if (!context) throw new Error("TabsContent must be used within Tabs");
  
  if (context.activeTab !== value) return null;

  return (
    <div className={cn(
      "mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 animate-in fade-in slide-in-from-bottom-2 duration-300",
      className
    )}>
      {children}
    </div>
  );
};

export { Tabs, TabsList, TabsTrigger, TabsContent }
