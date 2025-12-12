"use client"

import { useState, useEffect } from "react"
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar"
import { SupervisorSidebar } from "@/components/supervisor-sidebar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Bell,
  Search,
  Filter,
  MoreVertical,
  FileText,
  Calendar,
  MessageSquare,
  AlertTriangle,
  CheckCircle,
  Clock,
  User,
  Trash2,
  Loader2,
} from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useToast } from "@/components/ui/use-toast"
import { authenticatedFetch } from "@/lib/fetch-client"
import { useAuth } from "@/contexts/auth-context"

interface Notification {
  id: string
  type: "submission" | "meeting" | "message" | "deadline" | "system" | "feedback" | "info"
  title: string
  description: string
  student?: string
  timestamp: string
  isRead: boolean
  priority: "low" | "medium" | "high"
}

export default function SupervisorNotifications() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [activeTab, setActiveTab] = useState("all")

  // Fetch notifications from API
  useEffect(() => {
    const fetchNotifications = async () => {
      if (!user) return
      
      setIsLoading(true)
      try {
        const response = await authenticatedFetch("/api/notifications")
        if (!response.ok) {
          throw new Error("Failed to fetch notifications")
        }
        
        const data = await response.json()
        
        // Transform API data to match component interface
        const transformedNotifications: Notification[] = data.map((notif: any) => {
          // Map notification_type to our type
          let type: Notification["type"] = "info"
          if (notif.notification_type === "submission") type = "submission"
          else if (notif.notification_type === "meeting") type = "meeting"
          else if (notif.notification_type === "message") type = "message"
          else if (notif.notification_type === "deadline") type = "deadline"
          else if (notif.notification_type === "system") type = "system"
          else if (notif.notification_type === "feedback") type = "feedback"
          
          // Determine priority based on type
          let priority: "low" | "medium" | "high" = "medium"
          if (type === "deadline" || type === "submission") priority = "high"
          else if (type === "system") priority = "low"
          
          // Format timestamp
          const timestamp = formatTimestamp(notif.created_at)
          
          return {
            id: notif.id,
            type,
            title: notif.title,
            description: notif.content || notif.title,
            timestamp,
            isRead: notif.is_read || false,
            priority,
          }
        })
        
        setNotifications(transformedNotifications)
      } catch (error) {
        console.error("Error fetching notifications:", error)
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to fetch notifications",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    fetchNotifications()
  }, [user, toast])

  // Format timestamp to relative time
  const formatTimestamp = (dateString: string): string => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

    if (diffInSeconds < 60) return "just now"
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`
    return date.toLocaleDateString()
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "submission":
        return <FileText className="h-5 w-5" />
      case "meeting":
        return <Calendar className="h-5 w-5" />
      case "message":
        return <MessageSquare className="h-5 w-5" />
      case "deadline":
        return <AlertTriangle className="h-5 w-5" />
      case "system":
        return <Bell className="h-5 w-5" />
      default:
        return <Bell className="h-5 w-5" />
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-destructive/10 text-destructive border-destructive/30"
      case "medium":
        return "bg-primary/10 text-primary border-primary/30"
      case "low":
        return "bg-gray-50 text-gray-700 border-gray-200"
      default:
        return "bg-gray-50 text-gray-700 border-gray-200"
    }
  }

  const getNotificationTypeColor = (type: string) => {
    switch (type) {
      case "submission":
        return "bg-primary/10 text-primary border-primary/30"
      case "meeting":
        return "bg-secondary/20 text-secondary-foreground border-secondary/40"
      case "message":
        return "bg-accent/10 text-accent-foreground border-accent/30"
      case "deadline":
        return "bg-destructive/10 text-destructive border-destructive/30"
      case "system":
        return "bg-gray-100 text-gray-700 border-gray-200"
      default:
        return "bg-gray-100 text-gray-700 border-gray-200"
    }
  }

  const markAsRead = async (id: string) => {
    try {
      const response = await authenticatedFetch(`/api/notifications/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ is_read: true }),
      })
      
      if (response.ok) {
        setNotifications((prev) => prev.map((notif) => (notif.id === id ? { ...notif, isRead: true } : notif)))
      }
    } catch (error) {
      console.error("Error marking notification as read:", error)
    }
  }

  const markAllAsRead = async () => {
    try {
      // Mark all unread notifications
      const unreadIds = notifications.filter((n) => !n.isRead).map((n) => n.id)
      await Promise.all(
        unreadIds.map((id) =>
          authenticatedFetch(`/api/notifications/${id}`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ is_read: true }),
          })
        )
      )
      
      setNotifications((prev) => prev.map((notif) => ({ ...notif, isRead: true })))
    } catch (error) {
      console.error("Error marking all as read:", error)
      toast({
        title: "Error",
        description: "Failed to mark all notifications as read",
        variant: "destructive",
      })
    }
  }

  const deleteNotification = async (id: string) => {
    try {
      const response = await authenticatedFetch(`/api/notifications/${id}`, {
        method: "DELETE",
      })
      
      if (response.ok) {
        setNotifications((prev) => prev.filter((notif) => notif.id !== id))
      }
    } catch (error) {
      console.error("Error deleting notification:", error)
      toast({
        title: "Error",
        description: "Failed to delete notification",
        variant: "destructive",
      })
    }
  }

  const filteredNotifications = notifications.filter((notification) => {
    const matchesSearch =
      notification.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      notification.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      notification.student?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesTab =
      activeTab === "all" ||
      (activeTab === "unread" && !notification.isRead) ||
      (activeTab === "read" && notification.isRead) ||
      notification.type === activeTab

    return matchesSearch && matchesTab
  })

  const unreadCount = notifications.filter((n) => !n.isRead).length

  return (
    <SidebarProvider>
      <SupervisorSidebar />
      <SidebarInset>
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-primary/10">
          <div className="flex-1 space-y-8 p-6 md:p-10">
            {/* Header Section */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
              <div className="flex items-center gap-4">
                <SidebarTrigger className="-ml-1" />
                <div className="space-y-2">
                  <h1 className="text-4xl font-bold tracking-tight text-black">Notifications</h1>
                  <p className="text-lg text-gray-600">Stay updated with student activities and important alerts</p>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <Badge
                  variant="outline"
                  className="px-4 py-2 text-sm font-semibold bg-primary/10 text-primary border-primary/30"
                >
                  {unreadCount} unread
                </Badge>
                <Button
                  onClick={markAllAsRead}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-2 font-medium"
                >
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Mark all read
                </Button>
              </div>
            </div>

            {/* Search and Filter */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                  placeholder="Search notifications..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-12 h-12 border-gray-200 focus:border-primary focus:ring-primary bg-white"
                />
              </div>
              <Button
                variant="outline"
                className="h-12 px-6 border-gray-200 hover:bg-primary/10 hover:border-primary/40"
              >
                <Filter className="mr-2 h-4 w-4" />
                Filter
              </Button>
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              <TabsList className="grid w-full grid-cols-6 lg:w-auto lg:grid-cols-6 bg-white border border-gray-200 p-1">
                <TabsTrigger
                  value="all"
                  className="font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  All
                </TabsTrigger>
                <TabsTrigger
                  value="unread"
                  className="font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  Unread
                </TabsTrigger>
                <TabsTrigger
                  value="submission"
                  className="font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  Submissions
                </TabsTrigger>
                <TabsTrigger
                  value="meeting"
                  className="font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  Meetings
                </TabsTrigger>
                <TabsTrigger
                  value="message"
                  className="font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  Messages
                </TabsTrigger>
                <TabsTrigger
                  value="deadline"
                  className="font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  Deadlines
                </TabsTrigger>
              </TabsList>

              <TabsContent value={activeTab} className="space-y-4">
                {isLoading ? (
                  <Card className="border-0 shadow-lg bg-white">
                    <CardContent className="flex flex-col items-center justify-center py-16">
                      <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
                      <p className="text-gray-600">Loading notifications...</p>
                    </CardContent>
                  </Card>
                ) : filteredNotifications.length === 0 ? (
                  <Card className="border-0 shadow-lg bg-white">
                    <CardContent className="flex flex-col items-center justify-center py-16">
                      <div className="w-20 h-20 bg-primary/15 rounded-full flex items-center justify-center mb-6">
                        <Bell className="h-10 w-10 text-primary" />
                      </div>
                      <h3 className="text-xl font-semibold text-black mb-2">No notifications found</h3>
                      <p className="text-gray-600 text-center max-w-md">
                        {searchTerm
                          ? "Try adjusting your search terms to find what you're looking for"
                          : "You're all caught up! No new notifications at the moment."}
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {filteredNotifications.map((notification) => (
                      <Card
                        key={notification.id}
                        className={`border-0 shadow-md hover:shadow-lg transition-all duration-200 bg-white ${
                          !notification.isRead
                            ? "border-l-4 border-l-primary bg-gradient-to-r from-primary/10 to-white"
                            : ""
                        }`}
                      >
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between">
                            <div className="flex items-start space-x-4 flex-1">
                              <div className={`p-3 rounded-xl ${getNotificationTypeColor(notification.type)}`}>
                                {getNotificationIcon(notification.type)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center space-x-3 mb-2">
                                  <h4 className="text-lg font-semibold text-black">{notification.title}</h4>
                                  <Badge
                                    variant="outline"
                                    className={`text-xs font-medium ${getPriorityColor(notification.priority)}`}
                                  >
                                    {notification.priority.toUpperCase()}
                                  </Badge>
                                  {!notification.isRead && (
                                    <div className="w-3 h-3 bg-primary rounded-full animate-pulse"></div>
                                  )}
                                </div>
                                <p className="text-gray-700 mb-4 leading-relaxed">{notification.description}</p>
                                <div className="flex items-center space-x-6 text-sm text-gray-500">
                                  <div className="flex items-center space-x-2">
                                    <Clock className="h-4 w-4" />
                                    <span className="font-medium">{notification.timestamp}</span>
                                  </div>
                                  {notification.student && (
                                    <div className="flex items-center space-x-2">
                                      <User className="h-4 w-4" />
                                      <span className="font-medium">{notification.student}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0 hover:bg-gray-100">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-48">
                                {!notification.isRead && (
                                  <DropdownMenuItem
                                    onClick={() => markAsRead(notification.id)}
                                    className="hover:bg-primary/10"
                                  >
                                    <CheckCircle className="mr-2 h-4 w-4 text-primary" />
                                    Mark as read
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                  onClick={() => deleteNotification(notification.id)}
                                  className="hover:bg-red-50 text-red-600"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
