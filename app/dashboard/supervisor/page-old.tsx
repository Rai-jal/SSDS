"use client"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Users, Calendar, FileText, MessageSquare, Clock, CheckCircle, Plus, Eye, Edit, Download } from "lucide-react"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { SupervisorSidebar } from "@/components/supervisor-sidebar"
import { showToast, dashboardActions } from "@/lib/dashboard-utils"
import { AuthGuard } from "@/components/auth-guard"

export default function SupervisorDashboard() {
  const [selectedPeriod, setSelectedPeriod] = useState("week")
  const [isLoading, setIsLoading] = useState(false)
  const [activeTab, setActiveTab] = useState("students")

  // Mock data
  const stats = {
    totalStudents: 8,
    upcomingMeetings: 3,
    pendingReviews: 5,
    completedProjects: 12,
  }

  const students = [
    {
      id: 1,
      name: "Alice Koroma",
      avatar: "/placeholder.svg?height=40&width=40",
      project: "Machine Learning in Healthcare",
      progress: 75,
      status: "on-track",
      lastSubmission: "2 days ago",
      nextMeeting: "Tomorrow, 2:00 PM",
    },
    {
      id: 2,
      name: "Bob Sesay",
      avatar: "/placeholder.svg?height=40&width=40",
      project: "Blockchain Security Analysis",
      progress: 45,
      status: "behind",
      lastSubmission: "1 week ago",
      nextMeeting: "Friday, 10:00 AM",
    },
    {
      id: 3,
      name: "Carol Turay",
      avatar: "/placeholder.svg?height=40&width=40",
      project: "AI Ethics Framework",
      progress: 90,
      status: "ahead",
      lastSubmission: "Yesterday",
      nextMeeting: "Next Monday, 3:00 PM",
    },
  ]

  const recentSubmissions = [
    {
      id: 1,
      student: "Alice Koroma",
      document: "Chapter 3 - Methodology",
      submittedAt: "2 hours ago",
      status: "pending",
    },
    {
      id: 2,
      student: "Carol Turay",
      document: "Literature Review Update",
      submittedAt: "1 day ago",
      status: "reviewed",
    },
    {
      id: 3,
      student: "Bob Sesay",
      document: "Research Proposal Draft",
      submittedAt: "3 days ago",
      status: "needs-revision",
    },
  ]

  const upcomingMeetings = [
    {
      id: 1,
      student: "Alice Koroma",
      time: "Tomorrow, 2:00 PM",
      type: "Progress Review",
      location: "Office 204",
    },
    {
      id: 2,
      student: "Bob Sesay",
      time: "Friday, 10:00 AM",
      type: "Methodology Discussion",
      location: "Virtual",
    },
    {
      id: 3,
      student: "Carol Turay",
      time: "Next Monday, 3:00 PM",
      type: "Final Review",
      location: "Conference Room A",
    },
  ]

  // Action handlers
  const handleScheduleMeeting = async () => {
    setIsLoading(true)
    try {
      await dashboardActions.scheduleMeeting(
        ["Alice Koroma", "Bob Sesay", "Carol Turay"], 
        "2024-02-15", 
        "2:00 PM"
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddFeedback = () => {
    showToast("Add Feedback", "Opening feedback form...")
  }

  const handleViewStudentDetails = (student: any) => {
    showToast("View Details", `Opening details for ${student.name}`)
  }

  const handleMessageStudent = async (student: any) => {
    setIsLoading(true)
    try {
      await dashboardActions.sendMessage(student.name, "Hello, I have some feedback for you.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddStudentFeedback = (student: any) => {
    showToast("Add Feedback", `Adding feedback for ${student.name}`)
  }

  const handleReviewSubmission = async (submission: any) => {
    setIsLoading(true)
    try {
      showToast("Review Submission", `Reviewing ${submission.document} by ${submission.student}`)
    } finally {
      setIsLoading(false)
    }
  }

  const handleRescheduleMeeting = (meeting: any) => {
    showToast("Reschedule", `Rescheduling meeting with ${meeting.student}`)
  }

  const handleJoinMeeting = (meeting: any) => {
    showToast("Join Meeting", `Joining meeting with ${meeting.student}`)
  }

  const handleExportAnalytics = async () => {
    setIsLoading(true)
    try {
      await dashboardActions.exportData(students, "supervisor-analytics")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthGuard>
      <SidebarProvider>
        <div className="flex flex-col lg:flex-row min-h-screen bg-gradient-to-br from-gray-50 to-green-50">
          <div className="lg:hidden">
            <SupervisorSidebar />
          </div>
          <div className="hidden lg:block">
            <SupervisorSidebar />
          </div>

          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Mobile-Optimized Header */}
            <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 px-3 sm:px-6 py-4 sm:py-6 shadow-sm">
              <div className="flex flex-col space-y-4 sm:space-y-0 sm:flex-row sm:items-center justify-between">
                <div className="flex items-center gap-2 sm:gap-4">
                  <SidebarTrigger className="-ml-1" />
                  <div className="min-w-0 flex-1">
                    <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-black mb-1 sm:mb-2 truncate">
                      Supervisor Dashboard
                    </h1>
                    <p className="text-sm sm:text-base lg:text-lg text-gray-600 truncate">
                      Dr. Sarah Johnson - Computer Science
                    </p>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-3">
                  <Button 
                    onClick={handleScheduleMeeting}
                    disabled={isLoading}
                    className="bg-green-600 hover:bg-green-700 text-white px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base font-medium"
                  >
                    {isLoading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Scheduling...
                      </>
                    ) : (
                      <>
                        <Calendar className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                        <span className="hidden sm:inline">Schedule Meeting</span>
                        <span className="sm:hidden">Schedule</span>
                      </>
                    )}
                  </Button>
                  <Button 
                    onClick={handleAddFeedback}
                    className="bg-black hover:bg-gray-800 text-white px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base font-medium"
                  >
                    <Plus className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                    <span className="hidden sm:inline">Add Feedback</span>
                    <span className="sm:hidden">Feedback</span>
                  </Button>
                </div>
              </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 overflow-auto p-3 sm:p-6">
              {/* Mobile-Optimized Stats Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 mb-6 sm:mb-8">
                <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 sm:pb-3 p-3 sm:p-6">
                    <CardTitle className="text-xs sm:text-sm lg:text-base font-semibold text-gray-700 leading-tight">
                      My Students
                    </CardTitle>
                    <div className="p-2 sm:p-3 bg-green-100 rounded-full">
                      <Users className="h-4 w-4 sm:h-6 sm:w-6 text-green-600" />
                    </div>
                  </CardHeader>
                  <CardContent className="p-3 sm:p-6 pt-0">
                    <div className="text-xl sm:text-2xl lg:text-3xl font-bold text-black mb-1">{stats.totalStudents}</div>
                    <p className="text-xs sm:text-sm text-green-600 font-medium">Active supervisions</p>
                  </CardContent>
                </Card>

                <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 sm:pb-3 p-3 sm:p-6">
                    <CardTitle className="text-xs sm:text-sm lg:text-base font-semibold text-gray-700 leading-tight">
                      Upcoming Meetings
                    </CardTitle>
                    <div className="p-2 sm:p-3 bg-green-100 rounded-full">
                      <Calendar className="h-4 w-4 sm:h-6 sm:w-6 text-green-600" />
                    </div>
                  </CardHeader>
                  <CardContent className="p-3 sm:p-6 pt-0">
                    <div className="text-xl sm:text-2xl lg:text-3xl font-bold text-black mb-1">
                      {stats.upcomingMeetings}
                    </div>
                    <p className="text-xs sm:text-sm text-green-600 font-medium">This week</p>
                  </CardContent>
                </Card>

                <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 sm:pb-3 p-3 sm:p-6">
                    <CardTitle className="text-xs sm:text-sm lg:text-base font-semibold text-gray-700 leading-tight">
                      Pending Reviews
                    </CardTitle>
                    <div className="p-2 sm:p-3 bg-green-100 rounded-full">
                      <FileText className="h-4 w-4 sm:h-6 sm:w-6 text-green-600" />
                    </div>
                  </CardHeader>
                  <CardContent className="p-3 sm:p-6 pt-0">
                    <div className="text-xl sm:text-2xl lg:text-3xl font-bold text-black mb-1">
                      {stats.pendingReviews}
                    </div>
                    <p className="text-xs sm:text-sm text-green-600 font-medium">Awaiting feedback</p>
                  </CardContent>
                </Card>

                <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 sm:pb-3 p-3 sm:p-6">
                    <CardTitle className="text-xs sm:text-sm lg:text-base font-semibold text-gray-700 leading-tight">
                      Completed Projects
                    </CardTitle>
                    <div className="p-2 sm:p-3 bg-green-100 rounded-full">
                      <CheckCircle className="h-4 w-4 sm:h-6 sm:w-6 text-green-600" />
                    </div>
                  </CardHeader>
                  <CardContent className="p-3 sm:p-6 pt-0">
                    <div className="text-xl sm:text-2xl lg:text-3xl font-bold text-black mb-1">
                      {stats.completedProjects}
                    </div>
                    <p className="text-xs sm:text-sm text-green-600 font-medium">All time</p>
                  </CardContent>
                </Card>
              </div>

              {/* Mobile-Optimized Tabs */}
              <Tabs defaultValue="students" className="space-y-6 sm:space-y-8">
                <div className="overflow-x-auto">
                  <TabsList className="bg-white border border-gray-200 p-1 rounded-xl shadow-sm w-full min-w-max">
                    <TabsTrigger
                      value="students"
                      className="data-[state=active]:bg-green-600 data-[state=active]:text-white px-3 sm:px-6 py-2 sm:py-3 text-sm sm:text-base font-medium whitespace-nowrap"
                    >
                      My Students
                    </TabsTrigger>
                    <TabsTrigger
                      value="submissions"
                      className="data-[state=active]:bg-green-600 data-[state=active]:text-white px-3 sm:px-6 py-2 sm:py-3 text-sm sm:text-base font-medium whitespace-nowrap"
                    >
                      Submissions
                    </TabsTrigger>
                    <TabsTrigger
                      value="meetings"
                      className="data-[state=active]:bg-green-600 data-[state=active]:text-white px-3 sm:px-6 py-2 sm:py-3 text-sm sm:text-base font-medium whitespace-nowrap"
                    >
                      Meetings
                    </TabsTrigger>
                    <TabsTrigger
                      value="analytics"
                      className="data-[state=active]:bg-green-600 data-[state=active]:text-white px-3 sm:px-6 py-2 sm:py-3 text-sm sm:text-base font-medium whitespace-nowrap"
                    >
                      Analytics
                    </TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value="students" className="space-y-4 sm:space-y-6">
                  <div className="grid gap-4 sm:gap-6">
                    {students.map((student) => (
                      <Card
                        key={student.id}
                        className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300"
                      >
                        <CardHeader className="pb-3 sm:pb-4 p-4 sm:p-6">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between space-y-3 sm:space-y-0">
                            <div className="flex items-center space-x-3 sm:space-x-4 min-w-0 flex-1">
                              <Avatar className="h-12 w-12 sm:h-16 sm:w-16 flex-shrink-0">
                                <AvatarImage src={student.avatar || "/placeholder.svg"} alt={student.name} />
                                <AvatarFallback className="bg-green-100 text-green-700 text-sm sm:text-lg font-semibold">
                                  {student.name
                                    .split(" ")
                                    .map((n) => n[0])
                                    .join("")}
                                </AvatarFallback>
                              </Avatar>
                              <div className="min-w-0 flex-1">
                                <CardTitle className="text-lg sm:text-xl font-bold text-black truncate">
                                  {student.name}
                                </CardTitle>
                                <CardDescription className="text-sm sm:text-base lg:text-lg text-gray-600 line-clamp-2">
                                  {student.project}
                                </CardDescription>
                              </div>
                            </div>
                            <Badge
                              variant={
                                student.status === "on-track"
                                  ? "default"
                                  : student.status === "ahead"
                                    ? "secondary"
                                    : "destructive"
                              }
                              className={`${
                                student.status === "on-track"
                                  ? "bg-green-600 text-white"
                                  : student.status === "ahead"
                                    ? "bg-blue-600 text-white"
                                    : "bg-red-600 text-white"
                              } px-2 sm:px-3 py-1 text-xs sm:text-base whitespace-nowrap flex-shrink-0`}
                            >
                              {student.status}
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="p-4 sm:p-6">
                          <div className="space-y-4 sm:space-y-6">
                            <div>
                              <div className="flex justify-between text-sm sm:text-base mb-2 sm:mb-3">
                                <span className="font-medium text-black">Progress</span>
                                <span className="font-bold text-black">{student.progress}%</span>
                              </div>
                              <Progress value={student.progress} className="h-2 sm:h-3 bg-gray-200" />
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:gap-4 text-sm sm:text-base">
                              <div className="flex items-center space-x-3">
                                <div className="p-2 bg-gray-100 rounded-full flex-shrink-0">
                                  <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-gray-400" />
                                </div>
                                <span className="text-gray-700 truncate">Last submission: {student.lastSubmission}</span>
                              </div>
                              <div className="flex items-center space-x-3">
                                <div className="p-2 bg-green-100 rounded-full flex-shrink-0">
                                  <Calendar className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" />
                                </div>
                                <span className="text-gray-700 truncate">Next meeting: {student.nextMeeting}</span>
                              </div>
                            </div>

                            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
                              <Button 
                                onClick={() => handleViewStudentDetails(student)}
                                className="bg-green-600 hover:bg-green-700 text-white px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base font-medium"
                              >
                                <Eye className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                                View Details
                              </Button>
                              <Button
                                onClick={() => handleMessageStudent(student)}
                                disabled={isLoading}
                                variant="outline"
                                className="border-green-600 text-green-600 hover:bg-green-50 px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base font-medium"
                              >
                                <MessageSquare className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                                Message
                              </Button>
                              <Button
                                onClick={() => handleAddStudentFeedback(student)}
                                variant="outline"
                                className="border-black text-black hover:bg-gray-50 px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base font-medium"
                              >
                                <FileText className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                                Add Feedback
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </TabsContent>

                <TabsContent value="submissions" className="space-y-4 sm:space-y-6">
                  <Card className="bg-white border-0 shadow-lg">
                    <CardHeader className="p-4 sm:p-6">
                      <CardTitle className="text-xl sm:text-2xl font-bold text-black">Recent Submissions</CardTitle>
                      <CardDescription className="text-sm sm:text-base lg:text-lg text-gray-600">
                        Documents awaiting your review
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-4 sm:p-6">
                      <div className="space-y-4 sm:space-y-6">
                        {recentSubmissions.map((submission) => (
                          <div
                            key={submission.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-6 border border-gray-200 rounded-xl hover:bg-green-50 transition-colors space-y-3 sm:space-y-0"
                          >
                            <div className="flex items-center space-x-3 sm:space-x-4 min-w-0 flex-1">
                              <div className="p-2 sm:p-3 bg-blue-100 rounded-full flex-shrink-0">
                                <FileText className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <h4 className="font-semibold text-black text-base sm:text-lg truncate">
                                  {submission.document}
                                </h4>
                                <p className="text-gray-600 text-sm sm:text-base">by {submission.student}</p>
                                <p className="text-xs sm:text-sm text-gray-400">{submission.submittedAt}</p>
                              </div>
                            </div>
                            <div className="flex items-center justify-between sm:justify-end space-x-3 sm:flex-shrink-0">
                              <Badge
                                variant={
                                  submission.status === "pending"
                                    ? "default"
                                    : submission.status === "reviewed"
                                      ? "secondary"
                                      : "destructive"
                                }
                                className={`${
                                  submission.status === "pending"
                                    ? "bg-green-600 text-white"
                                    : submission.status === "reviewed"
                                      ? "bg-gray-200 text-gray-700"
                                      : "bg-red-600 text-white"
                                } px-2 sm:px-3 py-1 text-xs sm:text-sm whitespace-nowrap`}
                              >
                                {submission.status}
                              </Badge>
                              <Button 
                                onClick={() => handleReviewSubmission(submission)}
                                disabled={isLoading}
                                className="bg-green-600 hover:bg-green-700 text-white px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base font-medium"
                              >
                                {isLoading ? (
                                  <>
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                    Reviewing...
                                  </>
                                ) : (
                                  <>
                                    <Eye className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                                    Review
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="meetings" className="space-y-4 sm:space-y-6">
                  <Card className="bg-white border-0 shadow-lg">
                    <CardHeader className="p-4 sm:p-6">
                      <CardTitle className="text-xl sm:text-2xl font-bold text-black">Upcoming Meetings</CardTitle>
                      <CardDescription className="text-sm sm:text-base lg:text-lg text-gray-600">
                        Your scheduled supervision meetings
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-4 sm:p-6">
                      <div className="space-y-4 sm:space-y-6">
                        {upcomingMeetings.map((meeting) => (
                          <div
                            key={meeting.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-6 border border-gray-200 rounded-xl hover:bg-green-50 transition-colors space-y-3 sm:space-y-0"
                          >
                            <div className="flex items-center space-x-3 sm:space-x-4 min-w-0 flex-1">
                              <div className="p-2 sm:p-3 bg-green-100 rounded-full flex-shrink-0">
                                <Calendar className="h-6 w-6 sm:h-8 sm:w-8 text-green-600" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <h4 className="font-semibold text-black text-base sm:text-lg truncate">{meeting.type}</h4>
                                <p className="text-gray-600 text-sm sm:text-base">with {meeting.student}</p>
                                <p className="text-xs sm:text-sm text-gray-400 truncate">
                                  {meeting.time} • {meeting.location}
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 sm:flex-shrink-0">
                              <Button
                                onClick={() => handleRescheduleMeeting(meeting)}
                                variant="outline"
                                className="border-gray-300 text-gray-700 hover:bg-gray-50 px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base"
                              >
                                Reschedule
                              </Button>
                              <Button 
                                onClick={() => handleJoinMeeting(meeting)}
                                className="bg-green-600 hover:bg-green-700 text-white px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base font-medium"
                              >
                                Join Meeting
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="analytics" className="space-y-4 sm:space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                    <Card className="bg-white border-0 shadow-lg">
                      <CardHeader className="p-4 sm:p-6">
                        <CardTitle className="text-lg sm:text-xl font-bold text-black">
                          Student Progress Overview
                        </CardTitle>
                        <CardDescription className="text-sm sm:text-base text-gray-600">
                          Average progress across all students
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="p-4 sm:p-6">
                        <div className="space-y-4 sm:space-y-6">
                          <div className="flex justify-between items-center">
                            <span className="text-sm sm:text-base font-medium text-black">On Track</span>
                            <span className="text-sm sm:text-base font-bold text-green-600">5 students</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm sm:text-base font-medium text-black">Behind Schedule</span>
                            <span className="text-sm sm:text-base font-bold text-red-600">2 students</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm sm:text-base font-medium text-black">Ahead of Schedule</span>
                            <span className="text-sm sm:text-base font-bold text-blue-600">1 student</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="bg-white border-0 shadow-lg">
                      <CardHeader className="p-4 sm:p-6">
                        <CardTitle className="text-lg sm:text-xl font-bold text-black">Supervision Metrics</CardTitle>
                        <CardDescription className="text-sm sm:text-base text-gray-600">
                          Your supervision statistics
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="p-4 sm:p-6">
                        <div className="space-y-4 sm:space-y-6">
                          <div className="flex justify-between items-center">
                            <span className="text-sm sm:text-base font-medium text-black">Average Response Time</span>
                            <span className="text-sm sm:text-base font-bold text-green-600">2.3 days</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm sm:text-base font-medium text-black">Meetings This Month</span>
                            <span className="text-sm sm:text-base font-bold text-green-600">12</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm sm:text-base font-medium text-black">Feedback Given</span>
                            <span className="text-sm sm:text-base font-bold text-green-600">28 items</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>
              </Tabs>
            </main>
          </div>
        </div>
      </SidebarProvider>
    </AuthGuard>
  )
}
