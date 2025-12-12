"use client"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Users, Calendar, FileText, MessageSquare, Clock, CheckCircle, Plus, Eye, Loader2 } from "lucide-react"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { SupervisorSidebar } from "@/components/supervisor-sidebar"
import { AuthGuard } from "@/components/auth-guard"
import { useAuth } from "@/contexts/auth-context"
import { useToast } from "@/components/ui/use-toast"

interface Project {
  id: string
  title: string
  description?: string
  status: string
  progress_percentage: number
  student?: {
    first_name: string
    last_name: string
    email: string
  }
  student_id: string
}

interface Document {
  id: string
  title: string
  file_name: string
  created_at: string
  uploaded_by?: {
    first_name: string
    last_name: string
  }
  status?: string
}

export default function SupervisorDashboard() {
  const { user } = useAuth()
  const { toast } = useToast()
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState("students")
  const [projects, setProjects] = useState<Project[]>([])
  const [documents, setDocuments] = useState<Document[]>([])
  const [stats, setStats] = useState({
    totalStudents: 0,
    upcomingMeetings: 0,
    pendingReviews: 0,
    completedProjects: 0,
  })

  // Fetch supervisor's data
  const fetchData = async () => {
    setIsLoading(true)
    try {
      // Fetch projects (which includes assigned students)
      const projectsResponse = await fetch("/api/projects")
      if (!projectsResponse.ok) {
        throw new Error("Failed to fetch projects")
      }
      const projectsData: Project[] = await projectsResponse.json()
      setProjects(projectsData)

      // Fetch all documents from supervisor's projects
      const allDocuments: Document[] = []
      for (const project of projectsData) {
        try {
          const docsResponse = await fetch(`/api/projects/${project.id}/documents`)
          if (docsResponse.ok) {
            const docs: Document[] = await docsResponse.json()
            allDocuments.push(...docs)
          }
        } catch (err) {
          // Continue if one project fails
        }
      }
      setDocuments(allDocuments)

      // Calculate stats
      const pendingDocs = allDocuments.filter((d) => d.status === "pending" || !d.status)
      setStats({
        totalStudents: projectsData.length,
        upcomingMeetings: 0, // TODO: Fetch from meetings API
        pendingReviews: pendingDocs.length,
        completedProjects: projectsData.filter((p) => p.status === "completed").length,
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to fetch data"
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (user) {
      fetchData()
    }
  }, [user])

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

  const handleViewStudentDetails = (project: Project) => {
    router.push(`/dashboard/supervisor/students/${project.student_id}`)
  }

  const handleMessageStudent = (project: Project) => {
    router.push(`/dashboard/supervisor/messages?studentId=${project.student_id}`)
  }

  const handleReviewSubmission = (document: Document) => {
    // Find the project this document belongs to
    const project = projects.find((p) => p.id === document.id) // This needs proper relation
    if (project) {
      router.push(`/dashboard/supervisor/submissions/${document.id}`)
    } else {
      router.push(`/dashboard/supervisor/submissions`)
    }
  }

  const handleScheduleMeeting = () => {
    router.push("/dashboard/supervisor/calendar")
  }

  const handleAddFeedback = () => {
    router.push("/dashboard/supervisor/submissions")
  }

  return (
    <AuthGuard requiredRole="supervisor">
      <SidebarProvider>
        <div className="flex flex-col lg:flex-row min-h-screen bg-gradient-to-br from-gray-50 to-green-50">
          <SupervisorSidebar />

          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Header */}
            <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 px-3 sm:px-6 py-4 sm:py-6 shadow-sm">
              <div className="flex flex-col space-y-4 sm:space-y-0 sm:flex-row sm:items-center justify-between">
                <div className="flex items-center gap-2 sm:gap-4">
                  <SidebarTrigger className="-ml-1" />
                  <div className="min-w-0 flex-1">
                    <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-black mb-1 sm:mb-2 truncate">
                      Supervisor Dashboard
                    </h1>
                    <p className="text-sm sm:text-base lg:text-lg text-gray-600 truncate">
                      {user?.user_metadata?.first_name} {user?.user_metadata?.last_name} - {user?.user_metadata?.department || "Supervisor"}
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
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Loading...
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
              {/* Stats Cards */}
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
                    <div className="text-xl sm:text-2xl lg:text-3xl font-bold text-black mb-1">
                      {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.totalStudents}
                    </div>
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
                      {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.upcomingMeetings}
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
                      {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.pendingReviews}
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
                      {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.completedProjects}
                    </div>
                    <p className="text-xs sm:text-sm text-green-600 font-medium">All time</p>
                  </CardContent>
                </Card>
              </div>

              {/* Tabs */}
              <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6 sm:space-y-8">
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
                      value="analytics"
                      className="data-[state=active]:bg-green-600 data-[state=active]:text-white px-3 sm:px-6 py-2 sm:py-3 text-sm sm:text-base font-medium whitespace-nowrap"
                    >
                      Analytics
                    </TabsTrigger>
                  </TabsList>
                </div>

                {/* Students Tab */}
                <TabsContent value="students" className="space-y-4 sm:space-y-6">
                  {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                    </div>
                  ) : projects.length === 0 ? (
                    <Card className="bg-white border-0 shadow-lg">
                      <CardContent className="p-12 text-center">
                        <Users className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-gray-900 mb-2">No students assigned</h3>
                        <p className="text-gray-600">You don't have any students assigned to you yet.</p>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="grid gap-4 sm:gap-6">
                      {projects.map((project) => (
                        <Card
                          key={project.id}
                          className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300"
                        >
                          <CardHeader className="pb-3 sm:pb-4 p-4 sm:p-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between space-y-3 sm:space-y-0">
                              <div className="flex items-center space-x-3 sm:space-x-4 min-w-0 flex-1">
                                <Avatar className="h-12 w-12 sm:h-16 sm:w-16 flex-shrink-0">
                                  <AvatarFallback className="bg-green-100 text-green-700 text-sm sm:text-lg font-semibold">
                                    {project.student
                                      ? `${project.student.first_name[0]}${project.student.last_name[0]}`
                                      : "??"}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0 flex-1">
                                  <CardTitle className="text-lg sm:text-xl font-bold text-black truncate">
                                    {project.student
                                      ? `${project.student.first_name} ${project.student.last_name}`
                                      : "Unknown Student"}
                                  </CardTitle>
                                  <CardDescription className="text-sm sm:text-base lg:text-lg text-gray-600 line-clamp-2">
                                    {project.title}
                                  </CardDescription>
                                </div>
                              </div>
                              <Badge
                                variant={project.status === "active" ? "default" : project.status === "completed" ? "secondary" : "destructive"}
                                className={`${
                                  project.status === "active"
                                    ? "bg-green-600 text-white"
                                    : project.status === "completed"
                                      ? "bg-blue-600 text-white"
                                      : "bg-gray-400 text-white"
                                } px-2 sm:px-3 py-1 text-xs sm:text-base whitespace-nowrap flex-shrink-0`}
                              >
                                {project.status}
                              </Badge>
                            </div>
                          </CardHeader>
                          <CardContent className="p-4 sm:p-6">
                            <div className="space-y-4 sm:space-y-6">
                              <div>
                                <div className="flex justify-between text-sm sm:text-base mb-2 sm:mb-3">
                                  <span className="font-medium text-black">Progress</span>
                                  <span className="font-bold text-black">{project.progress_percentage}%</span>
                                </div>
                                <Progress value={project.progress_percentage} className="h-2 sm:h-3 bg-gray-200" />
                              </div>

                              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
                                <Button
                                  onClick={() => handleViewStudentDetails(project)}
                                  className="bg-green-600 hover:bg-green-700 text-white px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base font-medium"
                                >
                                  <Eye className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                                  View Details
                                </Button>
                                <Button
                                  onClick={() => handleMessageStudent(project)}
                                  variant="outline"
                                  className="border-green-600 text-green-600 hover:bg-green-50 px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base font-medium"
                                >
                                  <MessageSquare className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                                  Message
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </TabsContent>

                {/* Submissions Tab */}
                <TabsContent value="submissions" className="space-y-4 sm:space-y-6">
                  <Card className="bg-white border-0 shadow-lg">
                    <CardHeader className="p-4 sm:p-6">
                      <CardTitle className="text-xl sm:text-2xl font-bold text-black">Recent Submissions</CardTitle>
                      <CardDescription className="text-sm sm:text-base lg:text-lg text-gray-600">
                        Documents awaiting your review
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-4 sm:p-6">
                      {isLoading ? (
                        <div className="flex items-center justify-center py-12">
                          <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                        </div>
                      ) : documents.length === 0 ? (
                        <div className="text-center py-12">
                          <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                          <h3 className="text-xl font-semibold text-gray-900 mb-2">No submissions</h3>
                          <p className="text-gray-600">No documents have been submitted for review yet.</p>
                        </div>
                      ) : (
                        <div className="space-y-4 sm:space-y-6">
                          {documents.slice(0, 10).map((document) => (
                            <div
                              key={document.id}
                              className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-6 border border-gray-200 rounded-xl hover:bg-green-50 transition-colors space-y-3 sm:space-y-0"
                            >
                              <div className="flex items-center space-x-3 sm:space-x-4 min-w-0 flex-1">
                                <div className="p-2 sm:p-3 bg-blue-100 rounded-full flex-shrink-0">
                                  <FileText className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <h4 className="font-semibold text-black text-base sm:text-lg truncate">
                                    {document.title || document.file_name}
                                  </h4>
                                  {document.uploaded_by && (
                                    <p className="text-gray-600 text-sm sm:text-base">
                                      by {document.uploaded_by.first_name} {document.uploaded_by.last_name}
                                    </p>
                                  )}
                                  <p className="text-xs sm:text-sm text-gray-400">{formatTimestamp(document.created_at)}</p>
                                </div>
                              </div>
                              <div className="flex items-center justify-between sm:justify-end space-x-3 sm:flex-shrink-0">
                                <Badge
                                  variant={document.status === "pending" || !document.status ? "default" : "secondary"}
                                  className={`${
                                    document.status === "pending" || !document.status
                                      ? "bg-green-600 text-white"
                                      : "bg-gray-200 text-gray-700"
                                  } px-2 sm:px-3 py-1 text-xs sm:text-sm whitespace-nowrap`}
                                >
                                  {document.status || "pending"}
                                </Badge>
                                <Button
                                  onClick={() => handleReviewSubmission(document)}
                                  className="bg-green-600 hover:bg-green-700 text-white px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base font-medium"
                                >
                                  <Eye className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                                  Review
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Analytics Tab */}
                <TabsContent value="analytics" className="space-y-4 sm:space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                    <Card className="bg-white border-0 shadow-lg">
                      <CardHeader className="p-4 sm:p-6">
                        <CardTitle className="text-lg sm:text-xl font-bold text-black">Student Progress Overview</CardTitle>
                        <CardDescription className="text-sm sm:text-base text-gray-600">
                          Progress distribution across all students
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="p-4 sm:p-6">
                        <div className="space-y-4 sm:space-y-6">
                          <div className="flex justify-between items-center">
                            <span className="text-sm sm:text-base font-medium text-black">On Track</span>
                            <span className="text-sm sm:text-base font-bold text-green-600">
                              {projects.filter((p) => p.progress_percentage >= 50 && p.status === "active").length} students
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm sm:text-base font-medium text-black">Behind Schedule</span>
                            <span className="text-sm sm:text-base font-bold text-red-600">
                              {projects.filter((p) => p.progress_percentage < 50 && p.status === "active").length} students
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm sm:text-base font-medium text-black">Completed</span>
                            <span className="text-sm sm:text-base font-bold text-blue-600">
                              {projects.filter((p) => p.status === "completed").length} students
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="bg-white border-0 shadow-lg">
                      <CardHeader className="p-4 sm:p-6">
                        <CardTitle className="text-lg sm:text-xl font-bold text-black">Supervision Metrics</CardTitle>
                        <CardDescription className="text-sm sm:text-base text-gray-600">Your supervision statistics</CardDescription>
                      </CardHeader>
                      <CardContent className="p-4 sm:p-6">
                        <div className="space-y-4 sm:space-y-6">
                          <div className="flex justify-between items-center">
                            <span className="text-sm sm:text-base font-medium text-black">Total Students</span>
                            <span className="text-sm sm:text-base font-bold text-green-600">{stats.totalStudents}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm sm:text-base font-medium text-black">Pending Reviews</span>
                            <span className="text-sm sm:text-base font-bold text-green-600">{stats.pendingReviews}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm sm:text-base font-medium text-black">Completed Projects</span>
                            <span className="text-sm sm:text-base font-bold text-green-600">{stats.completedProjects}</span>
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

