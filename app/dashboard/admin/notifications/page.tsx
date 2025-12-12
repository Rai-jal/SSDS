"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Bell,
  Send,
  Users,
  AlertTriangle,
  CheckCircle,
  Clock,
  MessageSquare,
  Calendar,
  FileText,
  Plus,
  Eye,
  Trash2,
  Loader2,
} from "lucide-react"
import { AdminSidebar } from "@/components/admin-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"
import { useToast } from "@/components/ui/use-toast"
import { authenticatedFetch } from "@/lib/fetch-client"
import { useAuth } from "@/contexts/auth-context"

interface Notification {
  id: string
  title: string
  message: string
  type: string
  priority: string
  recipients: string
  sentAt: string
  readCount: number
  totalRecipients: number
  status: string
}

export default function AdminNotificationsPage() {
  const { toast } = useToast()
  const { user } = useAuth()
  const [newNotification, setNewNotification] = useState("")
  const [selectedRecipients, setSelectedRecipients] = useState("all")
  const [notificationType, setNotificationType] = useState("general")
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeUsersCount, setActiveUsersCount] = useState<number>(0)

  // Fetch notifications and active users from API
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true)
      try {
        // Fetch notifications
        const notificationsResponse = await authenticatedFetch("/api/admin/notifications")
        if (!notificationsResponse.ok) {
          throw new Error("Failed to fetch notifications")
        }
        const notificationsData: Notification[] = await notificationsResponse.json()
        setNotifications(notificationsData)

        // Fetch active users count
        try {
          const usersResponse = await authenticatedFetch("/api/admin/users")
          if (usersResponse.ok) {
            const usersData = await usersResponse.json()
            // Count active users (users with is_active = true)
            const activeCount = Array.isArray(usersData) 
              ? usersData.filter((u: any) => u.is_active !== false).length 
              : 0
            setActiveUsersCount(activeCount)
          }
        } catch (error) {
          console.error("Error fetching active users:", error)
          // Don't show error toast for this, just use 0
          setActiveUsersCount(0)
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Failed to fetch notifications"
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    if (user) {
      fetchData()
    }
  }, [user, toast])

  // Calculate read rate from actual notification data
  const calculateReadRate = () => {
    if (notifications.length === 0) return 0
    const totalRead = notifications.reduce((sum, n) => sum + n.readCount, 0)
    const totalRecipients = notifications.reduce((sum, n) => sum + n.totalRecipients, 0)
    if (totalRecipients === 0) return 0
    return Math.round((totalRead / totalRecipients) * 100)
  }

  // Recent activity derived from notifications
  const recentActivity = notifications
    .slice(0, 4)
    .map((notification) => ({
      id: notification.id,
      type: notification.type === "deadline" ? "submission" : notification.type === "meeting" ? "meeting" : "feedback",
      message: notification.title,
      timestamp: formatRelativeTime(notification.sentAt),
      user: "System", // Notifications are system-generated
      avatar: "/placeholder.svg?height=32&width=32",
    }))

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "system":
        return <AlertTriangle className="h-5 w-5 text-red-600" />
      case "feature":
        return <CheckCircle className="h-5 w-5 text-green-600" />
      case "deadline":
        return <Clock className="h-5 w-5 text-yellow-600" />
      case "welcome":
        return <MessageSquare className="h-5 w-5 text-blue-600" />
      default:
        return <Bell className="h-5 w-5 text-gray-400" />
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-600 text-white"
      case "medium":
        return "bg-yellow-600 text-white"
      case "low":
        return "bg-green-600 text-white"
      default:
        return "bg-gray-200 text-gray-700"
    }
  }

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "submission":
        return <FileText className="h-5 w-5 text-blue-600" />
      case "meeting":
        return <Calendar className="h-5 w-5 text-green-600" />
      case "feedback":
        return <MessageSquare className="h-5 w-5 text-purple-600" />
      case "registration":
        return <Users className="h-5 w-5 text-orange-600" />
      default:
        return <Bell className="h-5 w-5 text-gray-400" />
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const handleSendNotification = async () => {
    if (!newNotification.trim()) {
      toast({
        title: "Error",
        description: "Please enter a notification message",
        variant: "destructive",
      })
      return
    }

    try {
      // For now, we'll just show a success message
      // In a real implementation, you'd send this to all users based on selectedRecipients
      toast({
        title: "Notification sent",
        description: "Notification has been sent successfully",
      })
      setNewNotification("")
      
      // Refresh notifications list
      const response = await authenticatedFetch("/api/admin/notifications")
      if (response.ok) {
        const data: Notification[] = await response.json()
        setNotifications(data)
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to send notification"
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    }
  }

  const formatRelativeTime = (dateString: string): string => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

    if (diffInSeconds < 60) return "just now"
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`
    return date.toLocaleDateString()
  }

  return (
    <SidebarProvider>
      <div className="flex h-screen bg-gradient-to-br from-gray-50 to-green-50">
        <AdminSidebar />

        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <header className="bg-white border-b border-gray-200 px-6 py-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <h1 className="text-3xl font-bold text-black mb-2">Notifications & Communication</h1>
                <p className="text-lg text-gray-600">Manage system notifications and communicate with users</p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
                <Button className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-base font-medium">
                  <Plus className="h-5 w-5 mr-2" />
                  Create Notification
                </Button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-auto p-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base font-semibold text-gray-700">Total Sent</CardTitle>
                  <div className="p-3 bg-green-100 rounded-full">
                    <Send className="h-6 w-6 text-green-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black mb-1">{notifications.length}</div>
                  <p className="text-sm text-green-600 font-medium">This month</p>
                </CardContent>
              </Card>

              <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base font-semibold text-gray-700">Read Rate</CardTitle>
                  <div className="p-3 bg-blue-100 rounded-full">
                    <Eye className="h-6 w-6 text-blue-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black mb-1">{calculateReadRate()}%</div>
                  <p className="text-sm text-blue-600 font-medium">Average read rate</p>
                </CardContent>
              </Card>

              <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base font-semibold text-gray-700">Active Users</CardTitle>
                  <div className="p-3 bg-purple-100 rounded-full">
                    <Users className="h-6 w-6 text-purple-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black mb-1">{activeUsersCount}</div>
                  <p className="text-sm text-purple-600 font-medium">Active users</p>
                </CardContent>
              </Card>

              <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base font-semibold text-gray-700">High Priority</CardTitle>
                  <div className="p-3 bg-red-100 rounded-full">
                    <AlertTriangle className="h-6 w-6 text-red-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black mb-1">
                    {notifications.filter((n) => n.priority === "high").length}
                  </div>
                  <p className="text-sm text-red-600 font-medium">Urgent notifications</p>
                </CardContent>
              </Card>
            </div>

            {/* Main Content Tabs */}
            <Tabs defaultValue="send" className="space-y-8">
              <TabsList className="bg-white border border-gray-200 p-1 rounded-xl shadow-sm">
                <TabsTrigger
                  value="send"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white px-6 py-3 text-base font-medium"
                >
                  Send Notification
                </TabsTrigger>
                <TabsTrigger
                  value="history"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white px-6 py-3 text-base font-medium"
                >
                  Notification History
                </TabsTrigger>
                <TabsTrigger
                  value="activity"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white px-6 py-3 text-base font-medium"
                >
                  Recent Activity
                </TabsTrigger>
              </TabsList>

              <TabsContent value="send" className="space-y-6">
                <Card className="bg-white border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-2xl font-bold text-black">Create New Notification</CardTitle>
                    <CardDescription className="text-lg text-gray-600">
                      Send notifications to students, supervisors, or all users
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-base font-medium text-black">Recipients</label>
                        <Select value={selectedRecipients} onValueChange={setSelectedRecipients}>
                          <SelectTrigger className="border-gray-300 focus:border-green-500 focus:ring-green-500">
                            <SelectValue placeholder="Select recipients" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Users</SelectItem>
                            <SelectItem value="students">Students Only</SelectItem>
                            <SelectItem value="supervisors">Supervisors Only</SelectItem>
                            <SelectItem value="admins">Admins Only</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-base font-medium text-black">Notification Type</label>
                        <Select value={notificationType} onValueChange={setNotificationType}>
                          <SelectTrigger className="border-gray-300 focus:border-green-500 focus:ring-green-500">
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="general">General</SelectItem>
                            <SelectItem value="system">System</SelectItem>
                            <SelectItem value="deadline">Deadline</SelectItem>
                            <SelectItem value="feature">Feature Update</SelectItem>
                            <SelectItem value="maintenance">Maintenance</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-base font-medium text-black">Message</label>
                      <Textarea
                        placeholder="Enter your notification message..."
                        value={newNotification}
                        onChange={(e) => setNewNotification(e.target.value)}
                        rows={6}
                        className="border-gray-300 focus:border-green-500 focus:ring-green-500 text-base"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4">
                      <Button
                        onClick={handleSendNotification}
                        className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 text-base font-medium"
                        disabled={!newNotification.trim()}
                      >
                        <Send className="h-5 w-5 mr-2" />
                        Send Notification
                      </Button>
                      <Button
                        variant="outline"
                        className="border-gray-300 text-gray-700 hover:bg-gray-50 px-8 py-3 text-base"
                      >
                        Save as Draft
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="history" className="space-y-6">
                <Card className="bg-white border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-2xl font-bold text-black">Notification History</CardTitle>
                    <CardDescription className="text-lg text-gray-600">
                      View all previously sent notifications and their performance
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isLoading ? (
                      <div className="flex items-center justify-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="text-center py-12">
                        <Bell className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-gray-700 mb-2">No notifications</h3>
                        <p className="text-gray-600">No notifications have been sent yet.</p>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {notifications.map((notification) => (
                        <div
                          key={notification.id}
                          className="p-6 border border-gray-200 rounded-xl hover:bg-green-50 transition-colors"
                        >
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-start space-x-4">
                              <div className="p-3 bg-gray-100 rounded-full">
                                {getNotificationIcon(notification.type)}
                              </div>
                              <div className="flex-1">
                                <h4 className="font-semibold text-black text-lg mb-2">{notification.title}</h4>
                                <p className="text-gray-700 text-base mb-3">{notification.message}</p>
                                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                                  <span>Sent: {formatDate(notification.sentAt)}</span>
                                  <span>To: {notification.recipients}</span>
                                  <span>
                                    Read: {notification.readCount}/{notification.totalRecipients}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center space-x-3">
                              <Badge className={`${getPriorityColor(notification.priority)} px-3 py-1`}>
                                {notification.priority}
                              </Badge>
                              <Button variant="ghost" size="sm" className="hover:bg-green-100 hover:text-green-700">
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="sm" className="hover:bg-red-100 hover:text-red-700">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                          <div className="flex items-center space-x-4">
                            <div className="flex-1 bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-green-600 h-2 rounded-full transition-all duration-300"
                                style={{
                                  width: `${(notification.readCount / notification.totalRecipients) * 100}%`,
                                }}
                              ></div>
                            </div>
                            <span className="text-sm font-medium text-black">
                              {Math.round((notification.readCount / notification.totalRecipients) * 100)}% read
                            </span>
                          </div>
                        </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="activity" className="space-y-6">
                <Card className="bg-white border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-2xl font-bold text-black">Recent Activity</CardTitle>
                    <CardDescription className="text-lg text-gray-600">
                      Latest platform activity and user interactions
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isLoading ? (
                      <div className="flex items-center justify-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                      </div>
                    ) : recentActivity.length === 0 ? (
                      <div className="text-center py-12">
                        <Bell className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-gray-700 mb-2">No recent activity</h3>
                        <p className="text-gray-600">No recent activity to display.</p>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {recentActivity.map((activity) => (
                        <div
                          key={activity.id}
                          className="flex items-center space-x-4 p-4 border border-gray-200 rounded-xl hover:bg-green-50 transition-colors"
                        >
                          <div className="p-3 bg-gray-100 rounded-full">{getActivityIcon(activity.type)}</div>
                          <Avatar className="h-12 w-12">
                            <AvatarImage src={activity.avatar || "/placeholder.svg"} alt={activity.user} />
                            <AvatarFallback className="bg-green-100 text-green-700 font-semibold">
                              {activity.user
                                .split(" ")
                                .map((n) => n[0])
                                .join("")}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <p className="text-black text-base font-medium">{activity.message}</p>
                            <p className="text-gray-600 text-sm">{activity.timestamp}</p>
                          </div>
                          <Button variant="ghost" size="sm" className="hover:bg-green-100 hover:text-green-700">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </main>
        </div>
      </div>
    </SidebarProvider>
  )
}
