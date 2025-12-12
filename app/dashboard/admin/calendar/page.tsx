"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  CalendarIcon,
  Clock,
  Users,
  Plus,
  Eye,
  Edit,
  Trash2,
  MapPin,
  Video,
  AlertTriangle,
  CheckCircle,
  Loader2,
} from "lucide-react"
import { AdminSidebar } from "@/components/admin-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"
import { useToast } from "@/components/ui/use-toast"

interface CalendarEvent {
  id: string
  title: string
  type: string
  date: string
  time: string
  location: string
  attendees: string[]
  student: string | null
  status: string
  priority: string
  description?: string
}

export default function AdminCalendarPage() {
  const { toast } = useToast()
  const [selectedView, setSelectedView] = useState("month")
  const [selectedFilter, setSelectedFilter] = useState("all")
  const [upcomingEvents, setUpcomingEvents] = useState<CalendarEvent[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Fetch calendar events from API
  useEffect(() => {
    const fetchEvents = async () => {
      setIsLoading(true)
      try {
        const response = await fetch("/api/admin/calendar")
        if (!response.ok) {
          throw new Error("Failed to fetch calendar events")
        }
        const events: CalendarEvent[] = await response.json()
        
        // Filter to only show upcoming events
        const now = new Date()
        const upcoming = events.filter((event) => {
          const eventDate = new Date(event.date)
          return eventDate >= now || eventDate.toDateString() === now.toDateString()
        })
        
        setUpcomingEvents(upcoming)
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Failed to fetch calendar events"
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    fetchEvents()
  }, [toast])

  const todaysEvents = upcomingEvents.filter(
    (event) => new Date(event.date).toDateString() === new Date().toDateString(),
  )

  const thisWeekEvents = upcomingEvents.filter((event) => {
    const eventDate = new Date(event.date)
    const today = new Date()
    const weekFromNow = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)
    return eventDate >= today && eventDate <= weekFromNow
  })

  // Filter events based on selected filter
  const filteredEvents = selectedFilter === "all" 
    ? upcomingEvents 
    : upcomingEvents.filter((event) => event.type === selectedFilter)

  const getEventIcon = (type: string) => {
    switch (type) {
      case "defense":
        return <CheckCircle className="h-5 w-5 text-green-600" />
      case "supervision":
        return <Users className="h-5 w-5 text-blue-600" />
      case "committee":
        return <Users className="h-5 w-5 text-purple-600" />
      case "review":
        return <Eye className="h-5 w-5 text-orange-600" />
      case "deadline":
        return <AlertTriangle className="h-5 w-5 text-red-600" />
      case "seminar":
        return <CalendarIcon className="h-5 w-5 text-gray-600" />
      default:
        return <CalendarIcon className="h-5 w-5 text-gray-400" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed":
      case "completed":
        return "bg-green-600 text-white"
      case "pending":
        return "bg-yellow-600 text-white"
      case "cancelled":
        return "bg-red-600 text-white"
      case "overdue":
        return "bg-red-600 text-white"
      default:
        return "bg-gray-200 text-gray-700"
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  const getTypeLabel = (type: string) => {
    return type.charAt(0).toUpperCase() + type.slice(1)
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
                <h1 className="text-3xl font-bold text-black mb-2">Calendar & Events</h1>
                <p className="text-lg text-gray-600">Manage academic calendar and schedule events</p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
                <Button className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-base font-medium">
                  <Plus className="h-5 w-5 mr-2" />
                  Schedule Event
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
                  <CardTitle className="text-base font-semibold text-gray-700">Today's Events</CardTitle>
                  <div className="p-3 bg-green-100 rounded-full">
                    <CalendarIcon className="h-6 w-6 text-green-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black mb-1">{todaysEvents.length}</div>
                  <p className="text-sm text-green-600 font-medium">Scheduled today</p>
                </CardContent>
              </Card>

              <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base font-semibold text-gray-700">This Week</CardTitle>
                  <div className="p-3 bg-blue-100 rounded-full">
                    <Clock className="h-6 w-6 text-blue-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black mb-1">{thisWeekEvents.length}</div>
                  <p className="text-sm text-blue-600 font-medium">Upcoming events</p>
                </CardContent>
              </Card>

              <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base font-semibold text-gray-700">PhD Defenses</CardTitle>
                  <div className="p-3 bg-purple-100 rounded-full">
                    <CheckCircle className="h-6 w-6 text-purple-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black mb-1">
                    {upcomingEvents.filter((e) => e.type === "defense").length}
                  </div>
                  <p className="text-sm text-purple-600 font-medium">This month</p>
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
                    {upcomingEvents.filter((e) => e.priority === "high").length}
                  </div>
                  <p className="text-sm text-red-600 font-medium">Urgent events</p>
                </CardContent>
              </Card>
            </div>

            {/* Calendar Controls */}
            <Card className="bg-white border-0 shadow-lg mb-8">
              <CardHeader className="pb-6">
                <CardTitle className="text-2xl font-bold text-black">Calendar View</CardTitle>
                <CardDescription className="text-lg text-gray-600">
                  Choose your preferred calendar view and filters
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-4 sm:space-y-0 sm:space-x-6">
                  <div className="flex items-center space-x-3">
                    <label className="text-base font-medium text-black">View:</label>
                    <Select value={selectedView} onValueChange={setSelectedView}>
                      <SelectTrigger className="w-32 border-gray-300 focus:border-green-500 focus:ring-green-500">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="day">Day</SelectItem>
                        <SelectItem value="week">Week</SelectItem>
                        <SelectItem value="month">Month</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center space-x-3">
                    <label className="text-base font-medium text-black">Filter:</label>
                    <Select value={selectedFilter} onValueChange={setSelectedFilter}>
                      <SelectTrigger className="w-48 border-gray-300 focus:border-green-500 focus:ring-green-500">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Events</SelectItem>
                        <SelectItem value="defense">PhD Defenses</SelectItem>
                        <SelectItem value="supervision">Supervisions</SelectItem>
                        <SelectItem value="review">Reviews</SelectItem>
                        <SelectItem value="deadline">Deadlines</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Main Content Tabs */}
            <Tabs defaultValue="upcoming" className="space-y-8">
              <TabsList className="bg-white border border-gray-200 p-1 rounded-xl shadow-sm">
                <TabsTrigger
                  value="upcoming"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white px-6 py-3 text-base font-medium"
                >
                  Upcoming Events
                </TabsTrigger>
                <TabsTrigger
                  value="today"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white px-6 py-3 text-base font-medium"
                >
                  Today's Schedule
                </TabsTrigger>
                <TabsTrigger
                  value="calendar"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white px-6 py-3 text-base font-medium"
                >
                  Calendar View
                </TabsTrigger>
              </TabsList>

              <TabsContent value="upcoming" className="space-y-6">
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                  </div>
                ) : filteredEvents.length === 0 ? (
                  <Card className="bg-white border-0 shadow-lg">
                    <CardContent className="p-12 text-center">
                      <CalendarIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-xl font-semibold text-gray-700 mb-2">No upcoming events</h3>
                      <p className="text-gray-600">There are no upcoming events scheduled.</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid gap-6">
                    {filteredEvents.map((event) => (
                    <Card
                      key={event.id}
                      className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300"
                    >
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-start space-x-4">
                            <div className="p-3 bg-gray-100 rounded-full">{getEventIcon(event.type)}</div>
                            <div className="flex-1">
                              <h4 className="font-semibold text-black text-lg mb-2">{event.title}</h4>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-base text-gray-700">
                                <div className="flex items-center space-x-2">
                                  <CalendarIcon className="h-4 w-4" />
                                  <span>{formatDate(event.date)}</span>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <Clock className="h-4 w-4" />
                                  <span>{event.time}</span>
                                </div>
                                <div className="flex items-center space-x-2">
                                  {event.location === "Virtual" ? (
                                    <Video className="h-4 w-4" />
                                  ) : (
                                    <MapPin className="h-4 w-4" />
                                  )}
                                  <span>{event.location}</span>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <Users className="h-4 w-4" />
                                  <span>{event.attendees.length} attendees</span>
                                </div>
                              </div>
                              {event.student && (
                                <div className="mt-3 flex items-center space-x-3">
                                  <Avatar className="h-8 w-8">
                                    <AvatarImage src="/placeholder.svg?height=32&width=32" alt={event.student} />
                                    <AvatarFallback className="bg-green-100 text-green-700 text-sm font-semibold">
                                      {event.student
                                        .split(" ")
                                        .map((n) => n[0])
                                        .join("")}
                                    </AvatarFallback>
                                  </Avatar>
                                  <span className="text-gray-700 text-base">Student: {event.student}</span>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            <Badge className={`${getPriorityColor(event.priority)} px-3 py-1`}>{event.priority}</Badge>
                            <Badge className={`${getStatusColor(event.status)} px-3 py-1`}>{event.status}</Badge>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                          <Badge variant="outline" className="border-gray-300 text-gray-700 px-3 py-1">
                            {getTypeLabel(event.type)}
                          </Badge>
                          <div className="flex items-center space-x-2">
                            <Button variant="ghost" size="sm" className="hover:bg-green-100 hover:text-green-700">
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" className="hover:bg-green-100 hover:text-green-700">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" className="hover:bg-red-100 hover:text-red-700">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="today" className="space-y-6">
                <Card className="bg-white border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-2xl font-bold text-black">Today's Schedule</CardTitle>
                    <CardDescription className="text-lg text-gray-600">
                      {new Date().toLocaleDateString("en-US", {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isLoading ? (
                      <div className="flex items-center justify-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                      </div>
                    ) : todaysEvents.length > 0 ? (
                      <div className="space-y-6">
                        {todaysEvents.map((event) => (
                          <div
                            key={event.id}
                            className="flex items-center space-x-4 p-4 border border-gray-200 rounded-xl hover:bg-green-50 transition-colors"
                          >
                            <div className="p-3 bg-gray-100 rounded-full">{getEventIcon(event.type)}</div>
                            <div className="flex-1">
                              <h4 className="font-semibold text-black text-lg">{event.title}</h4>
                              <div className="flex items-center space-x-4 text-gray-700 text-base mt-1">
                                <span>{event.time}</span>
                                <span>•</span>
                                <span>{event.location}</span>
                              </div>
                            </div>
                            <div className="flex items-center space-x-3">
                              <Badge className={`${getStatusColor(event.status)} px-3 py-1`}>{event.status}</Badge>
                              <Button variant="ghost" size="sm" className="hover:bg-green-100 hover:text-green-700">
                                <Eye className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-12">
                        <CalendarIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-gray-700 mb-2">No events today</h3>
                        <p className="text-gray-600">You have a clear schedule for today.</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="calendar" className="space-y-6">
                <Card className="bg-white border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-2xl font-bold text-black">Calendar View</CardTitle>
                    <CardDescription className="text-lg text-gray-600">
                      Interactive calendar view (Calendar component would be implemented here)
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-96 bg-gray-50 rounded-xl flex items-center justify-center border-2 border-dashed border-gray-300">
                      <div className="text-center">
                        <CalendarIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-gray-700 mb-2">Calendar Component</h3>
                        <p className="text-gray-600">Interactive calendar view would be implemented here</p>
                      </div>
                    </div>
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
