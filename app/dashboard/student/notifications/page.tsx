"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  Bell,
  MessageSquare,
  Calendar,
  FileText,
  AlertTriangle,
  CheckCircle,
  Clock,
  MoreHorizontal,
  Trash2,
  Eye,
  Settings,
} from "lucide-react"
import { StudentSidebar } from "@/components/student-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { useNotifications } from "@/hooks/use-notifications"

interface Notification {
  id: string
  title: string
  content: string
  notification_type: string
  is_read: boolean
  created_at: string
  user_id?: string
  resource_id?: string
}

export default function StudentNotifications() {
  const router = useRouter()
  const { notifications, loading, markAsRead, unreadCount } = useNotifications()
  const [activeTab, setActiveTab] = useState("all")

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "message":
        return <MessageSquare className="h-5 w-5 text-blue-600" />
      case "deadline":
        return <AlertTriangle className="h-5 w-5 text-red-600" />
      case "meeting":
        return <Calendar className="h-5 w-5 text-green-600" />
      case "document":
      case "feedback":
        return <FileText className="h-5 w-5 text-purple-600" />
      case "system":
        return <Settings className="h-5 w-5 text-gray-600" />
      default:
        return <Bell className="h-5 w-5 text-gray-600" />
    }
  }

  const formatTimestamp = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)
    
    if (diffInSeconds < 60) return "just now"
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`
    return date.toLocaleDateString()
  }

  const handleNotificationClick = (notification: Notification) => {
    // Mark as read when clicked
    if (!notification.is_read) {
      markAsRead(notification.id)
    }

    // Navigate based on notification type and resource_id
    if (notification.resource_id) {
      switch (notification.notification_type) {
        case "document":
        case "feedback":
          // Navigate to document detail page
          router.push(`/dashboard/student/documents/${notification.resource_id}`)
          break
        case "message":
          // Navigate to messages page
          router.push(`/dashboard/student/messages`)
          break
        case "meeting":
          // Navigate to calendar/meeting page
          router.push(`/dashboard/student/calendar`)
          break
        default:
          // For other types, just mark as read
          break
      }
    }
  }

  const markAllAsRead = async () => {
    // Mark all unread notifications as read
    const unreadNotifications = notifications.filter((n) => !n.is_read)
    for (const notification of unreadNotifications) {
      await markAsRead(notification.id)
    }
  }

  const getFilteredNotifications = () => {
    switch (activeTab) {
      case "unread":
        return notifications.filter((n) => !n.is_read)
      case "messages":
        return notifications.filter((n) => n.notification_type === "message")
      case "deadlines":
        return notifications.filter((n) => n.notification_type === "deadline")
      case "meetings":
        return notifications.filter((n) => n.notification_type === "meeting")
      default:
        return notifications
    }
  }

  // Calculate unread count from notifications if not provided by hook
  const calculatedUnreadCount = unreadCount ?? notifications.filter((n) => !n.is_read).length

  return (
    <SidebarProvider>
      <div className="flex h-screen bg-gradient-to-br from-gray-50 to-green-50">
        <StudentSidebar />

        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <header className="bg-white/80 backdrop-blur-sm border-b border-green-100 px-6 py-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <SidebarTrigger className="-ml-1" />
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">Notifications</h1>
                  <p className="text-lg text-gray-600">Stay updated with your research progress and communications</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
                <Badge variant="secondary" className="bg-green-100 text-green-800 px-4 py-2 text-base font-semibold">
                  {calculatedUnreadCount} Unread
                </Badge>
                <Button
                  variant="outline"
                  onClick={markAllAsRead}
                  className="hover:bg-green-50 hover:border-green-200 px-6 py-3 text-base font-semibold"
                >
                  <CheckCircle className="h-5 w-5 mr-2" />
                  Mark All Read
                </Button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-auto p-6">
            <div className="max-w-4xl mx-auto">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
                <TabsList className="grid w-full grid-cols-5 bg-white shadow-lg border-green-100">
                  <TabsTrigger
                    value="all"
                    className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                  >
                    All ({notifications.length})
                  </TabsTrigger>
                  <TabsTrigger
                    value="unread"
                    className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                  >
                    Unread ({calculatedUnreadCount})
                  </TabsTrigger>
                  <TabsTrigger
                    value="messages"
                    className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                  >
                    Messages
                  </TabsTrigger>
                  <TabsTrigger
                    value="deadlines"
                    className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                  >
                    Deadlines
                  </TabsTrigger>
                  <TabsTrigger
                    value="meetings"
                    className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                  >
                    Meetings
                  </TabsTrigger>
                </TabsList>

                <TabsContent value={activeTab} className="space-y-6">
                  {getFilteredNotifications().length === 0 ? (
                    <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                      <CardContent className="p-12 text-center">
                        <Bell className="h-16 w-16 text-gray-300 mx-auto mb-6" />
                        <h3 className="text-2xl font-semibold text-gray-900 mb-3">No notifications</h3>
                        <p className="text-lg text-gray-600">You're all caught up! No new notifications to show.</p>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="space-y-4">
                      {getFilteredNotifications().map((notification) => (
                        <Card
                          key={notification.id}
                          className={`bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200 ${
                            !notification.is_read ? "border-l-4 border-l-green-500" : ""
                          }`}
                        >
                          <CardContent className="p-6">
                            <div className="flex items-start space-x-4">
                              {/* Icon */}
                              <div className="flex-shrink-0 mt-1">{getNotificationIcon(notification.notification_type)}</div>


                              {/* Content */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between mb-2">
                                  <h4
                                    className={`font-semibold text-lg ${!notification.is_read ? "text-gray-900" : "text-gray-700"}`}
                                  >
                                    {notification.title}
                                  </h4>
                                  <div className="flex items-center space-x-3 ml-4">
                                    <Badge
                                      variant="outline"
                                      className="px-3 py-1 text-sm"
                                    >
                                      {notification.notification_type}
                                    </Badge>
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="sm" className="hover:bg-green-50">
                                          <MoreHorizontal className="h-4 w-4" />
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end">
                                        {!notification.is_read && (
                                          <DropdownMenuItem onClick={() => markAsRead(notification.id)}>
                                            <Eye className="h-4 w-4 mr-2" />
                                            Mark as read
                                          </DropdownMenuItem>
                                        )}
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  </div>
                                </div>
                                <p className="text-base text-gray-600 mb-3">{notification.content}</p>
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-3 text-sm text-gray-500">
                                    <Clock className="h-4 w-4" />
                                    <span>{formatTimestamp(notification.created_at)}</span>
                                  </div>
                                  {!notification.is_read && <div className="w-3 h-3 bg-green-500 rounded-full"></div>}
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  )
}
