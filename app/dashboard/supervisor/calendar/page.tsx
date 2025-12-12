"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CalendarIcon, Clock, Plus, Video, MapPin, Edit, Trash2, ChevronLeft, ChevronRight } from "lucide-react"
import { SupervisorSidebar } from "@/components/supervisor-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"

export default function SupervisorCalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)

  const meetings = [
    {
      id: 1,
      title: "Progress Review",
      student: "Alice Smith",
      studentId: "CS2024001",
      avatar: "/placeholder.svg?height=32&width=32",
      date: "2024-04-15",
      time: "14:00",
      duration: 60,
      type: "in-person",
      location: "Office 204",
      status: "confirmed",
      agenda: "Review methodology chapter and discuss data collection progress",
    },
    {
      id: 2,
      title: "Methodology Discussion",
      student: "Bob Wilson",
      studentId: "CS2024002",
      avatar: "/placeholder.svg?height=32&width=32",
      date: "2024-04-16",
      time: "10:00",
      duration: 45,
      type: "virtual",
      location: "Zoom Meeting",
      status: "confirmed",
      agenda: "Address methodology concerns and refine research approach",
    },
    {
      id: 3,
      title: "Final Review",
      student: "Carol Davis",
      studentId: "CS2024003",
      avatar: "/placeholder.svg?height=32&width=32",
      date: "2024-04-18",
      time: "15:00",
      duration: 90,
      type: "in-person",
      location: "Conference Room A",
      status: "pending",
      agenda: "Final dissertation review and defense preparation",
    },
    {
      id: 4,
      title: "Research Planning",
      student: "David Chen",
      studentId: "CS2024004",
      avatar: "/placeholder.svg?height=32&width=32",
      date: "2024-04-19",
      time: "11:00",
      duration: 60,
      type: "virtual",
      location: "Microsoft Teams",
      status: "confirmed",
      agenda: "Plan next phase of quantum computing experiments",
    },
  ]

  const upcomingMeetings = meetings
    .filter((meeting) => new Date(meeting.date) >= new Date())
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

  const todaysMeetings = meetings.filter((meeting) => {
    const today = new Date().toISOString().split("T")[0]
    return meeting.date === today
  })

  const thisWeekMeetings = meetings.filter((meeting) => {
    const meetingDate = new Date(meeting.date)
    const today = new Date()
    const weekFromNow = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)
    return meetingDate >= today && meetingDate <= weekFromNow
  })

  return (
    <SidebarProvider>
      <div className="flex h-screen bg-gray-50">
        <SupervisorSidebar />

        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <header className="bg-white border-b px-4 sm:px-6 py-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <SidebarTrigger className="-ml-1" />
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Calendar</h1>
                  <p className="text-sm sm:text-base text-gray-600">Manage your supervision meetings and schedule</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
                <Button className="w-full sm:w-auto">
                  <Plus className="h-4 w-4 mr-2" />
                  Schedule Meeting
                </Button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-auto p-4 sm:p-6">
            {/* Quick Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Today's Meetings</CardTitle>
                  <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{todaysMeetings.length}</div>
                  <p className="text-xs text-muted-foreground">Scheduled for today</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">This Week</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{thisWeekMeetings.length}</div>
                  <p className="text-xs text-muted-foreground">Meetings this week</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Virtual Meetings</CardTitle>
                  <Video className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{meetings.filter((m) => m.type === "virtual").length}</div>
                  <p className="text-xs text-muted-foreground">Online sessions</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">In-Person</CardTitle>
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{meetings.filter((m) => m.type === "in-person").length}</div>
                  <p className="text-xs text-muted-foreground">Face-to-face meetings</p>
                </CardContent>
              </Card>
            </div>

            {/* Calendar Views */}
            <Tabs defaultValue="upcoming" className="space-y-6">
              <TabsList>
                <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
                <TabsTrigger value="today">Today</TabsTrigger>
                <TabsTrigger value="week">This Week</TabsTrigger>
                <TabsTrigger value="month">Month View</TabsTrigger>
              </TabsList>

              <TabsContent value="upcoming" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Upcoming Meetings</CardTitle>
                    <CardDescription>Your scheduled supervision meetings</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {upcomingMeetings.map((meeting) => (
                        <div
                          key={meeting.id}
                          className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                        >
                          <div className="flex items-center space-x-4">
                            <Avatar>
                              <AvatarImage src={meeting.avatar || "/placeholder.svg"} alt={meeting.student} />
                              <AvatarFallback>
                                {meeting.student
                                  .split(" ")
                                  .map((n) => n[0])
                                  .join("")}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <h4 className="font-medium">{meeting.title}</h4>
                              <p className="text-sm text-gray-600">with {meeting.student}</p>
                              <div className="flex items-center space-x-4 text-xs text-gray-500 mt-1">
                                <div className="flex items-center space-x-1">
                                  <CalendarIcon className="h-3 w-3" />
                                  <span>{new Date(meeting.date).toLocaleDateString()}</span>
                                </div>
                                <div className="flex items-center space-x-1">
                                  <Clock className="h-3 w-3" />
                                  <span>
                                    {meeting.time} ({meeting.duration}min)
                                  </span>
                                </div>
                                <div className="flex items-center space-x-1">
                                  {meeting.type === "virtual" ? (
                                    <Video className="h-3 w-3" />
                                  ) : (
                                    <MapPin className="h-3 w-3" />
                                  )}
                                  <span>{meeting.location}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Badge variant={meeting.status === "confirmed" ? "default" : "secondary"}>
                              {meeting.status}
                            </Badge>
                            <Button size="sm" variant="ghost">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="ghost">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="today" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Today's Schedule</CardTitle>
                    <CardDescription>
                      {new Date().toLocaleDateString("en-US", {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {todaysMeetings.length > 0 ? (
                      <div className="space-y-4">
                        {todaysMeetings.map((meeting) => (
                          <div key={meeting.id} className="p-4 border-l-4 border-blue-500 bg-blue-50 rounded-r-lg">
                            <div className="flex items-center justify-between">
                              <div>
                                <h4 className="font-medium">{meeting.title}</h4>
                                <p className="text-sm text-gray-600">with {meeting.student}</p>
                                <p className="text-sm text-gray-500 mt-1">{meeting.agenda}</p>
                              </div>
                              <div className="text-right">
                                <div className="text-lg font-bold">{meeting.time}</div>
                                <div className="text-sm text-gray-500">{meeting.duration} min</div>
                                <Button size="sm" className="mt-2">
                                  {meeting.type === "virtual" ? "Join Meeting" : "View Details"}
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <CalendarIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <p>No meetings scheduled for today</p>
                        <Button className="mt-4">
                          <Plus className="h-4 w-4 mr-2" />
                          Schedule a Meeting
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="week" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>This Week's Meetings</CardTitle>
                    <CardDescription>All meetings scheduled for this week</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {thisWeekMeetings.map((meeting) => (
                        <div key={meeting.id} className="flex items-start space-x-4 p-4 border rounded-lg">
                          <div className="text-center min-w-[60px]">
                            <div className="text-sm font-medium text-gray-500">
                              {new Date(meeting.date).toLocaleDateString("en-US", { weekday: "short" })}
                            </div>
                            <div className="text-2xl font-bold">{new Date(meeting.date).getDate()}</div>
                            <div className="text-sm text-gray-500">{meeting.time}</div>
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-2">
                              <Avatar className="h-8 w-8">
                                <AvatarImage src={meeting.avatar || "/placeholder.svg"} alt={meeting.student} />
                                <AvatarFallback>
                                  {meeting.student
                                    .split(" ")
                                    .map((n) => n[0])
                                    .join("")}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <h4 className="font-medium">{meeting.title}</h4>
                                <p className="text-sm text-gray-600">{meeting.student}</p>
                              </div>
                            </div>
                            <p className="text-sm text-gray-700 mb-2">{meeting.agenda}</p>
                            <div className="flex items-center space-x-4 text-xs text-gray-500">
                              <div className="flex items-center space-x-1">
                                {meeting.type === "virtual" ? (
                                  <Video className="h-3 w-3" />
                                ) : (
                                  <MapPin className="h-3 w-3" />
                                )}
                                <span>{meeting.location}</span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <Clock className="h-3 w-3" />
                                <span>{meeting.duration} minutes</span>
                              </div>
                            </div>
                          </div>
                          <Badge variant={meeting.status === "confirmed" ? "default" : "secondary"}>
                            {meeting.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="month" className="space-y-6">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>
                        {currentDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                      </CardTitle>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1))
                          }
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>
                          Today
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1))
                          }
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center py-8 text-gray-500">
                      <CalendarIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>Monthly calendar view coming soon</p>
                      <p className="text-sm">This will show a full calendar with meeting indicators</p>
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
