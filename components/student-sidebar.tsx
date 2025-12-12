"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard,
  IdCard,
  FileText,
  BookOpen,
  MessageSquare,
  ShieldCheck,
  GraduationCap,
  Bell,
  LogOut,
  Loader2,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/contexts/auth-context";
import { NotificationBadge } from "@/components/notification-badge";
import { authenticatedFetch } from "@/lib/fetch-client";

// Sidebar navigation with direct routes to existing pages
const menuItems = [
  { title: "Dashboard", url: "/dashboard/student", icon: LayoutDashboard },
  {
    title: "My Project",
    url: "/dashboard/student/project",
    icon: FileText,
  },
  {
    title: "Progress & Milestones",
    url: "/dashboard/student/progress",
    icon: IdCard,
  },
  {
    title: "Upload Documents",
    url: "/dashboard/student/upload",
    icon: BookOpen,
  },
  {
    title: "My Submissions",
    url: "/dashboard/student/submissions",
    icon: ShieldCheck,
  },
  {
    title: "Messages",
    url: "/dashboard/student/messages",
    icon: MessageSquare,
  },
  {
    title: "Calendar",
    url: "/dashboard/student/calendar",
    icon: GraduationCap,
  },
];

const toolsItems = [
  {
    title: "Notifications",
    url: "/dashboard/student/notifications",
    icon: Bell,
    badge: true,
  },
];

export function StudentSidebar() {
  const { signOut, signingOut, user } = useAuth();
  const [userProfile, setUserProfile] = useState<any>(null);
  const [progress, setProgress] = useState<number>(0);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

  // Fetch user profile and progress
  useEffect(() => {
    const fetchUserData = async () => {
      if (!user) return;

      setIsLoadingProfile(true);
      try {
        // Fetch user profile
        const profileResponse = await authenticatedFetch("/api/auth/user");
        if (profileResponse.ok) {
          const profile = await profileResponse.json();
          setUserProfile(profile);
        }

        // Fetch project and calculate progress
        const projectResponse = await authenticatedFetch("/api/projects");
        if (projectResponse.ok) {
          const projects = await projectResponse.json();
          const studentProject = Array.isArray(projects)
            ? projects.find((p: any) => p.student_id === user.id) || projects[0]
            : projects;

          if (studentProject) {
            // Fetch milestones to calculate progress
            const milestonesResponse = await authenticatedFetch(
              `/api/milestones?projectId=${studentProject.id}`
            );
            if (milestonesResponse.ok) {
              const milestones = await milestonesResponse.json();
              const milestonesArray = Array.isArray(milestones)
                ? milestones
                : [];

              if (milestonesArray.length > 0) {
                const completedCount = milestonesArray.filter(
                  (m: any) => m.completed === true || m.status === "completed"
                ).length;
                const calculatedProgress =
                  completedCount > 0
                    ? Math.round(
                        (completedCount / milestonesArray.length) * 100
                      )
                    : 0;
                setProgress(calculatedProgress);
              } else {
                setProgress(0);
              }
            }
          }
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
      } finally {
        setIsLoadingProfile(false);
      }
    };

    fetchUserData();
  }, [user]);

  // Calculate progress status message
  const getProgressStatus = () => {
    if (progress === 0) return "Getting started";
    if (progress < 25) return "Early stage";
    if (progress < 50) return "Making progress";
    if (progress < 75) return "On track";
    if (progress < 100) return "Almost there";
    return "Completed";
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center space-x-2 px-2 py-2">
          <div className="h-8 w-8 bg-green-600 rounded-lg flex items-center justify-center flex-shrink-0">
            <span className="text-white font-bold text-sm">A+</span>
          </div>
          <div className="group-data-[collapsible=icon]:hidden">
            <h2 className="font-semibold text-gray-900 group-data-[collapsible=icon]:hidden">
              A+ Creation
            </h2>
            <p className="text-xs text-gray-600 group-data-[collapsible=icon]:hidden">
              Student Portal
            </p>
          </div>
        </div>

        {/* Progress Widget */}
        <div className="px-2 py-3 bg-gray-50 rounded-lg mx-2 mt-2 group-data-[collapsible=icon]:hidden">
          {isLoadingProfile ? (
            <div className="flex items-center justify-center py-2">
              <Loader2 className="h-4 w-4 animate-spin text-green-600" />
            </div>
          ) : (
            <>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-900">
                  Overall Progress
                </span>
                <span className="text-sm font-bold text-gray-900">
                  {progress}%
                </span>
              </div>
              <Progress value={progress} className="h-2" />
              <p className="text-xs text-gray-600 mt-1">
                {getProgressStatus()}
              </p>
            </>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>My Dissertation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild tooltip={item.title}>
                    <Link href={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Tools & Resources</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {toolsItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild tooltip={item.title}>
                    <Link href={item.url} className="relative">
                      <item.icon />
                      <span>{item.title}</span>
                      {item.title === "Notifications" && (
                        <span className="absolute right-2">
                          <NotificationBadge showCount={false} flashOnNew />
                        </span>
                      )}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="flex items-center space-x-3 px-2 py-2 group-data-[collapsible=icon]:justify-center">
              <Avatar className="h-8 w-8 flex-shrink-0">
                <AvatarImage
                  src="/placeholder.svg?height=32&width=32"
                  alt={
                    userProfile
                      ? `${userProfile.first_name} ${userProfile.last_name}`
                      : "Student"
                  }
                />
                <AvatarFallback>
                  {userProfile
                    ? `${userProfile.first_name?.[0] || ""}${
                        userProfile.last_name?.[0] || ""
                      }`
                    : user?.email?.[0]?.toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                {isLoadingProfile ? (
                  <div className="flex items-center space-x-2">
                    <Loader2 className="h-3 w-3 animate-spin text-gray-400" />
                    <span className="text-xs text-gray-400">Loading...</span>
                  </div>
                ) : (
                  <>
                    <p className="text-sm font-medium truncate text-gray-900">
                      {userProfile
                        ? `${userProfile.first_name || ""} ${
                            userProfile.last_name || ""
                          }`.trim() || user?.email
                        : user?.email || "Student"}
                    </p>
                    <p className="text-xs text-gray-600 truncate">
                      {userProfile?.student_id || user?.email || ""}
                    </p>
                  </>
                )}
              </div>
            </div>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={signOut}
              disabled={signingOut}
              tooltip="Sign Out"
              className="text-red-600 hover:text-red-700 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {signingOut ? (
                <>
                  <Loader2 className="animate-spin" />
                  <span>Signing Out...</span>
                </>
              ) : (
                <>
                  <LogOut />
                  <span>Sign Out</span>
                </>
              )}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
