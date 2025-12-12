"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/auth-context"
import { authenticatedFetch } from "@/lib/fetch-client"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CalendarIcon, Clock, Plus, Video, MapPin, Users, ChevronLeft, ChevronRight, AlertTriangle } from "lucide-react"
import { StudentSidebar } from "@/components/student-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"

export default function StudentCalendar() {
  const { user } = useAuth()
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [events, setEvents] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [project, setProject] = useState<any>(null)

  // Fetch meetings and milestones
  useEffect(() => {
    const fetchData = async () => {
      if (!user) return
      
      setIsLoading(true)
      try {
        // Fetch project first
        const projectResponse = await authenticatedFetch("/api/projects")
        if (projectResponse.ok) {
          const projects = await projectResponse.json()
          const studentProject = Array.isArray(projects) 
            ? projects.find((p: any) => p.student_id === user.id) || projects[0]
            : projects
          setProject(studentProject || null)

          if (studentProject) {
            // Fetch meetings
            const meetingsResponse = await authenticatedFetch(`/api/meetings?projectId=${studentProject.id}`)
            if (meetingsResponse.ok) {
              const meetings = await meetingsResponse.json()
              
              // Transform meetings to events
              const meetingEvents = (meetings || []).map((meeting: any) => {
                const scheduledDate = new Date(meeting.scheduled_at)
                const endTime = new Date(scheduledDate.getTime() + (meeting.duration_minutes || 60) * 60000)
                
                return {
                  id: meeting.id,
                  title: meeting.title,
                  date: scheduledDate.toISOString().split("T")[0],
                  time: scheduledDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                  duration: `${meeting.duration_minutes || 60} minutes`,
                  type: "meeting",
                  location: meeting.location || "TBD",
                  attendees: meeting.supervisor ? [`${meeting.supervisor.first_name} ${meeting.supervisor.last_name}`] : [],
                  description: meeting.description || meeting.agenda || "",
                  status: meeting.status === "scheduled" ? "confirmed" : meeting.status,
                }
              })

              // Fetch milestones with due dates
              const milestonesResponse = await authenticatedFetch(`/api/milestones?projectId=${studentProject.id}`)
              if (milestonesResponse.ok) {
                const milestones = await milestonesResponse.json()
                
                // Transform milestones to deadline events
                const milestoneEvents = (milestones || [])
                  .filter((m: any) => m.due_date)
                  .map((milestone: any) => ({
                    id: `milestone-${milestone.id}`,
                    title: `${milestone.name} Deadline`,
                    date: new Date(milestone.due_date).toISOString().split("T")[0],
                    time: "11:59 PM",
                    duration: "Deadline",
                    type: "deadline",
                    location: "Submission Portal",
                    attendees: [],
                    description: milestone.description || "",
                    status: milestone.completed ? "completed" : "upcoming",
                  }))

                setEvents([...meetingEvents, ...milestoneEvents])
              } else {
                setEvents(meetingEvents)
              }
            }
          }
        }
      } catch (error) {
        console.error("Error fetching calendar data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [user])

  const upcomingEvents = events
    .filter((event) => new Date(event.date) >= new Date())
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 5)

  const getEventTypeColor = (type: string) => {
    switch (type) {
      case "meeting":
        return "bg-blue-100 text-blue-800"
      case "seminar":
        return "bg-green-100 text-green-800"
      case "review":
        return "bg-yellow-100 text-yellow-800"
      case "research":
        return "bg-purple-100 text-purple-800"
      case "deadline":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getEventIcon = (type: string) => {
    switch (type) {
      case "meeting":
        return <Users className="h-4 w-4" />
      case "seminar":
        return <CalendarIcon className="h-4 w-4" />
      case "review":
        return <Clock className="h-4 w-4" />
      case "research":
        return <MapPin className="h-4 w-4" />
      case "deadline":
        return <AlertTriangle className="h-4 w-4" />
      default:
        return <CalendarIcon className="h-4 w-4" />
    }
  }

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  }

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay()
  }

  const renderCalendar = () => {
    const daysInMonth = getDaysInMonth(currentDate)
    const firstDay = getFirstDayOfMonth(currentDate)
    const days = []

    // Empty cells for days before the first day of the month
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="h-12"></div>)
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
      const hasEvents = events.some((event) => event.date === dateStr)
      const isToday = new Date().toDateString() === new Date(dateStr).toDateString()

      days.push(
        <div
          key={day}
          className={`h-12 flex items-center justify-center cursor-pointer rounded-lg text-base font-medium transition-colors ${
            isToday
              ? "bg-green-600 text-white shadow-lg"
              : hasEvents
                ? "bg-green-100 text-green-800 font-semibold hover:bg-green-200"
                : "hover:bg-green-50"
          }`}
          onClick={() => setSelectedDate(new Date(dateStr))}
        >
          {day}
        </div>,
      )
    }

    return days
  }

  const navigateMonth = (direction: "prev" | "next") => {
    const newDate = new Date(currentDate)
    if (direction === "prev") {
      newDate.setMonth(newDate.getMonth() - 1)
    } else {
      newDate.setMonth(newDate.getMonth() + 1)
    }
    setCurrentDate(newDate)
  }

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
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">Calendar</h1>
                  <p className="text-lg text-gray-600">Manage your meetings, deadlines, and events</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-200">
                      <Plus className="h-5 w-5 mr-2" />
                      New Event
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle className="text-2xl font-bold text-gray-900">Create New Event</DialogTitle>
                      <DialogDescription className="text-lg text-gray-600">
                        Add a new event to your calendar
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-6">
                      <div>
                        <Label htmlFor="title" className="text-base font-semibold text-gray-700">
                          Event Title
                        </Label>
                        <Input id="title" placeholder="Enter event title" className="mt-2 h-12 text-base" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="date" className="text-base font-semibold text-gray-700">
                            Date
                          </Label>
                          <Input id="date" type="date" className="mt-2 h-12 text-base" />
                        </div>
                        <div>
                          <Label htmlFor="time" className="text-base font-semibold text-gray-700">
                            Time
                          </Label>
                          <Input id="time" type="time" className="mt-2 h-12 text-base" />
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="type" className="text-base font-semibold text-gray-700">
                          Event Type
                        </Label>
                        <Select>
                          <SelectTrigger className="mt-2 h-12 text-base">
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="meeting">Meeting</SelectItem>
                            <SelectItem value="seminar">Seminar</SelectItem>
                            <SelectItem value="research">Research</SelectItem>
                            <SelectItem value="deadline">Deadline</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="location" className="text-base font-semibold text-gray-700">
                          Location
                        </Label>
                        <Input id="location" placeholder="Enter location" className="mt-2 h-12 text-base" />
                      </div>
                      <div>
                        <Label htmlFor="description" className="text-base font-semibold text-gray-700">
                          Description
                        </Label>
                        <Textarea
                          id="description"
                          placeholder="Enter description"
                          rows={3}
                          className="mt-2 text-base"
                        />
                      </div>
                      <Button className="w-full bg-green-600 hover:bg-green-700 py-3 text-base font-semibold">
                        Create Event
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-auto p-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Calendar */}
              <div className="lg:col-span-2">
                <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-2xl font-bold text-gray-900">
                        {currentDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                      </CardTitle>
                      <div className="flex items-center space-x-3">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigateMonth("prev")}
                          className="hover:bg-green-50 hover:border-green-200"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentDate(new Date())}
                          className="hover:bg-green-50 hover:border-green-200"
                        >
                          Today
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigateMonth("next")}
                          className="hover:bg-green-50 hover:border-green-200"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-7 gap-2 mb-6">
                      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                        <div
                          key={day}
                          className="h-12 flex items-center justify-center text-base font-semibold text-gray-700"
                        >
                          {day}
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-2">{renderCalendar()}</div>
                  </CardContent>
                </Card>

                {/* Today's Events */}
                <Card className="mt-8 bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                  <CardHeader>
                    <CardTitle className="text-2xl font-bold text-gray-900">Today's Events</CardTitle>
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
                    <div className="space-y-4">
                      {events
                        .filter((event) => event.date === new Date().toISOString().split("T")[0])
                        .map((event) => (
                          <div
                            key={event.id}
                            className="flex items-center space-x-6 p-6 border border-green-100 rounded-lg hover:bg-green-50/50 transition-colors"
                          >
                            <div className={`p-3 rounded-full ${getEventTypeColor(event.type)}`}>
                              {getEventIcon(event.type)}
                            </div>
                            <div className="flex-1">
                              <h4 className="font-semibold text-lg text-gray-900">{event.title}</h4>
                              <p className="text-base text-gray-600">
                                {event.time} • {event.duration} • {event.location}
                              </p>
                            </div>
                            <Badge variant="outline" className="px-3 py-1 text-base border-green-200 text-green-700">
                              {event.status}
                            </Badge>
                          </div>
                        ))}
                      {events.filter((event) => event.date === new Date().toISOString().split("T")[0]).length === 0 && (
                        <div className="text-center py-12">
                          <CalendarIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                          <p className="text-lg text-gray-500">No events scheduled for today</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Upcoming Events */}
              <div>
                <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                  <CardHeader>
                    <CardTitle className="text-2xl font-bold text-gray-900">Upcoming Events</CardTitle>
                    <CardDescription className="text-lg text-gray-600">Next 5 events</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-6">
                      {upcomingEvents.map((event) => (
                        <div
                          key={event.id}
                          className="p-4 border border-green-100 rounded-lg hover:bg-green-50/50 transition-colors"
                        >
                          <div className="flex items-start justify-between mb-3">
                            <h4 className="font-semibold text-base text-gray-900">{event.title}</h4>
                            <Badge variant="outline" className="text-sm border-green-200 text-green-700">
                              {event.type}
                            </Badge>
                          </div>
                          <div className="space-y-2 text-sm text-gray-600">
                            <div className="flex items-center space-x-2">
                              <CalendarIcon className="h-4 w-4" />
                              <span>{new Date(event.date).toLocaleDateString()}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Clock className="h-4 w-4" />
                              <span>{event.time}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <MapPin className="h-4 w-4" />
                              <span>{event.location}</span>
                            </div>
                          </div>
                          {event.attendees.length > 0 && (
                            <div className="mt-3 flex items-center space-x-2">
                              <div className="flex -space-x-1">
                                {event.attendees.slice(0, 2).map((attendee, index) => (
                                  <Avatar key={index} className="h-6 w-6 border-2 border-white">
                                    <AvatarImage src={`/placeholder.svg?height=24&width=24`} />
                                    <AvatarFallback className="text-xs">
                                      {attendee
                                        .split(" ")
                                        .map((n) => n[0])
                                        .join("")}
                                    </AvatarFallback>
                                  </Avatar>
                                ))}
                              </div>
                              {event.attendees.length > 2 && (
                                <span className="text-xs text-gray-500">+{event.attendees.length - 2} more</span>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Quick Actions */}
                <Card className="mt-8 bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                  <CardHeader>
                    <CardTitle className="text-2xl font-bold text-gray-900">Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <Button
                        variant="outline"
                        className="w-full justify-start py-3 text-base hover:bg-green-50 hover:border-green-200"
                      >
                        <Video className="h-5 w-5 mr-3" />
                        Schedule Video Call
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full justify-start py-3 text-base hover:bg-green-50 hover:border-green-200"
                      >
                        <Users className="h-5 w-5 mr-3" />
                        Book Supervisor Meeting
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full justify-start py-3 text-base hover:bg-green-50 hover:border-green-200"
                      >
                        <CalendarIcon className="h-5 w-5 mr-3" />
                        View All Events
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
            )}
          </main>
        </div>
      </div>
    </SidebarProvider>
  )
}
