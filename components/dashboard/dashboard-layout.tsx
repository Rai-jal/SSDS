/**
 * Standardized Dashboard Layout Component
 * Provides consistent layout structure across all role dashboards
 */

"use client";

import { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AuthGuard } from "@/components/auth-guard";
import { useAuth } from "@/contexts/auth-context";
import { useAcademicYear } from "@/hooks/use-academic-year";
import { useRealtimeStatus } from "@/hooks/use-realtime-status";
import { RealtimeChip } from "@/components/dashboard/realtime-chip";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";

interface DashboardLayoutProps {
  children: ReactNode;
  sidebar: React.ComponentType;
  requiredRole?: "admin" | "supervisor" | "student" | "department_head";
}

export function DashboardLayout({
  children,
  sidebar: Sidebar,
  requiredRole,
}: DashboardLayoutProps) {
  const SidebarComponent = Sidebar;

  return (
    <AuthGuard requiredRole={requiredRole}>
      <SidebarProvider>
        <div className="flex h-screen bg-gradient-to-br from-background to-primary/5">
          <SidebarComponent />
          <div className="flex-1 flex flex-col overflow-hidden">{children}</div>
        </div>
      </SidebarProvider>
    </AuthGuard>
  );
}

interface DashboardHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function DashboardHeader({
  title,
  description,
  actions,
}: DashboardHeaderProps) {
  const { currentYear, loading: yearLoading } = useAcademicYear();
  const realtimeStatus = useRealtimeStatus();
  const { user } = useAuth();
  const role = user?.user_metadata?.role || "user";

  const formatRole = (value: string) =>
    value.replace("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());

  return (
    <header className="bg-white/90 backdrop-blur-sm border-b border-gray-200 px-6 py-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <SidebarTrigger className="-ml-1" />
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{title}</h1>
            {description && (
              <p className="text-lg text-gray-800 font-medium">{description}</p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-gray-800">
              <RealtimeChip status={realtimeStatus} />
              <Badge
                variant="outline"
                className="bg-white text-gray-800 font-medium"
              >
                {yearLoading
                  ? "Loading academic year..."
                  : currentYear
                  ? `Academic Year: ${currentYear.name}`
                  : "Academic year not set"}
              </Badge>
              <Badge className="bg-primary text-primary-foreground font-medium">
                Role: {formatRole(role)}
              </Badge>
            </div>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
          <ThemeToggle />
          {actions}
        </div>
      </div>
    </header>
  );
}

interface DashboardMainProps {
  children: ReactNode;
  className?: string;
}

export function DashboardMain({
  children,
  className = "",
}: DashboardMainProps) {
  return (
    <main className={`flex-1 overflow-auto p-6 space-y-6 ${className}`}>
      {children}
    </main>
  );
}
