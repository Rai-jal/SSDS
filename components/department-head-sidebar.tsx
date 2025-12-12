"use client"

import { useState, useEffect } from "react"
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
} from "@/components/ui/sidebar"
import {
  LayoutDashboard,
  Users,
  FileText,
  UserPlus,
  TrendingUp,
  ShieldCheck,
  CalendarDays,
  BarChart3,
  LogOut,
  Loader2,
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useAuth } from "@/contexts/auth-context"
import { authenticatedFetch } from "@/lib/fetch-client"
import { NotificationBadge } from "@/components/notification-badge"

// Sidebar links map to the in-page tabs via query params to land the user directly on each tab.
const menuItems = [
  {
    title: "Dashboard",
    url: "/dashboard/department-head",
    icon: LayoutDashboard,
  },
  {
    title: "Student Management",
    url: "/dashboard/department-head?tab=student-management",
    icon: Users,
  },
  {
    title: "Topic Proposals",
    url: "/dashboard/department-head?tab=topic-proposals",
    icon: FileText,
  },
  {
    title: "Assign Supervisor",
    url: "/dashboard/department-head?tab=assign-supervisor",
    icon: UserPlus,
  },
  {
    title: "Progress Tracker",
    url: "/dashboard/department-head?tab=progress-tracker",
    icon: TrendingUp,
  },
]

// Tools section hosts quality, viva, and analytics per request.
const toolsItems = [
  {
    title: "Quality Assurance",
    url: "/dashboard/department-head?tab=quality-assurance",
    icon: ShieldCheck,
  },
  {
    title: "Viva / Defense",
    url: "/dashboard/department-head?tab=viva-panel",
    icon: CalendarDays,
  },
  {
    title: "Department Analytics",
    url: "/dashboard/department-head?tab=department-analytics",
    icon: BarChart3,
  },
]

export function DepartmentHeadSidebar() {
  const { signOut, signingOut, user } = useAuth()
  const [userProfile, setUserProfile] = useState<any>(null)
  const [isLoadingProfile, setIsLoadingProfile] = useState(true)

  // Fetch user profile
  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!user) return

      setIsLoadingProfile(true)
      try {
        const profileResponse = await authenticatedFetch("/api/auth/user")
        if (profileResponse.ok) {
          const profile = await profileResponse.json()
          setUserProfile(profile)
        }
      } catch (error) {
        console.error("Error fetching user profile:", error)
      } finally {
        setIsLoadingProfile(false)
      }
    }

    fetchUserProfile()
  }, [user])

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center space-x-2 px-2 py-2">
          <div className="h-8 w-8 bg-green-600 rounded-lg flex items-center justify-center flex-shrink-0">
            <span className="text-white font-bold text-sm">A+</span>
          </div>
          <div className="group-data-[collapsible=icon]:hidden">
            <h2 className="font-semibold text-gray-900">A+ Creation</h2>
            <p className="text-xs text-gray-600">Department Head</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Management</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild tooltip={item.title}>
                    <a href={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Tools</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {toolsItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild tooltip={item.title}>
                    <a href={item.url} className="relative">
                      <item.icon />
                      <span>{item.title}</span>
                      {item.title === "Notifications" && (
                        <span className="absolute right-2">
                          <NotificationBadge showCount={false} flashOnNew />
                        </span>
                      )}
                    </a>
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
                {userProfile?.avatar_url && (
                  <AvatarImage 
                    src={userProfile.avatar_url} 
                    alt={userProfile ? `${userProfile.first_name} ${userProfile.last_name}` : "Department Head"} 
                  />
                )}
                <AvatarFallback className="bg-green-100 text-green-700 text-sm font-semibold">
                  {isLoadingProfile ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : userProfile?.first_name && userProfile?.last_name ? (
                    `${(userProfile.first_name[0] || '').toUpperCase()}${(userProfile.last_name[0] || '').toUpperCase()}`
                  ) : userProfile?.first_name ? (
                    (userProfile.first_name[0] || 'D').toUpperCase()
                  ) : userProfile?.last_name ? (
                    (userProfile.last_name[0] || 'D').toUpperCase()
                  ) : user?.email ? (
                    (user.email[0] || 'D').toUpperCase()
                  ) : (
                    'D'
                  )}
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
                      {userProfile?.first_name && userProfile?.last_name
                        ? `${userProfile.first_name} ${userProfile.last_name}`
                        : userProfile?.first_name 
                          ? userProfile.first_name
                          : userProfile?.last_name
                            ? userProfile.last_name
                            : 'Department Head'}
                    </p>
                    <p className="text-xs text-gray-600 truncate">
                      {userProfile?.department || "Department Head"}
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
  )
}

