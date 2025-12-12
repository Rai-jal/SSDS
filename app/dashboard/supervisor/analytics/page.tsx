"use client"

import { useState, useEffect, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TrendingUp, Users, Clock, CheckCircle, AlertTriangle, Download, Calendar, FileText, Loader2 } from "lucide-react"
import { SupervisorSidebar } from "@/components/supervisor-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { useAuth } from "@/contexts/auth-context"
import { authenticatedFetch } from "@/lib/fetch-client"
import { useToast } from "@/components/ui/use-toast"

interface Project {
  id: string
  title: string
  status: string
  progress_percentage: number
  student?: {
    first_name: string
    last_name: string
  }
  student_id: string
}

interface Document {
  id: string
  title: string
  file_name: string
  created_at: string
  status?: string
}

export default function SupervisorAnalyticsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(true)
  const [projects, setProjects] = useState<Project[]>([])
  const [documents, setDocuments] = useState<Document[]>([])
  const [meetings, setMeetings] = useState<any[]>([])
  const [messages, setMessages] = useState<any[]>([])

  // Fetch real data
  useEffect(() => {
    const fetchData = async () => {
      if (!user) return

      setIsLoading(true)
      try {
        // Fetch projects
        const projectsResponse = await authenticatedFetch("/api/projects")
        let projectsData: Project[] = []
        if (projectsResponse.ok) {
          const fetchedProjects = await projectsResponse.json()
          projectsData = Array.isArray(fetchedProjects) ? fetchedProjects : []
          setProjects(projectsData)
        }

        // Fetch documents from all projects
        const allDocuments: Document[] = []
        for (const project of projectsData) {
          try {
            const docsResponse = await authenticatedFetch(`/api/projects/${project.id}/documents`)
            if (docsResponse.ok) {
              const docs = await docsResponse.json()
              allDocuments.push(...(Array.isArray(docs) ? docs : []))
            }
          } catch (err) {
            // Continue if one project fails
          }
        }
        setDocuments(allDocuments)

        // Fetch meetings
        try {
          const meetingsResponse = await authenticatedFetch("/api/meetings")
          if (meetingsResponse.ok) {
            const meetingsData = await meetingsResponse.json()
            setMeetings(Array.isArray(meetingsData) ? meetingsData : [])
          }
        } catch (err) {
          console.error("Failed to fetch meetings:", err)
        }

        // Fetch messages for feedback count
        try {
          const messagesResponse = await authenticatedFetch("/api/messages")
          if (messagesResponse.ok) {
            const messagesData = await messagesResponse.json()
            setMessages(Array.isArray(messagesData) ? messagesData : [])
          }
        } catch (err) {
          console.error("Failed to fetch messages:", err)
        }
      } catch (error) {
        console.error("Error fetching analytics data:", error)
        toast({
          title: "Error",
          description: "Failed to fetch analytics data",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [user, toast])

  // Calculate analytics from real data
  const analyticsData = useMemo(() => {
    const totalStudents = projects.length
    const activeProjects = projects.filter((p) => p.status === "active")
    const averageProgress = activeProjects.length > 0
      ? Math.round(activeProjects.reduce((sum, p) => sum + (p.progress_percentage || 0), 0) / activeProjects.length)
      : 0

    // Meetings this month
    const now = new Date()
    const thisMonthMeetings = meetings.filter((m) => {
      const meetingDate = new Date(m.meeting_date || m.date || m.created_at)
      return meetingDate.getMonth() === now.getMonth() && meetingDate.getFullYear() === now.getFullYear()
    }).length

    // Feedback given (messages from supervisor)
    const feedbackGiven = messages.filter((m) => m.sender_id === user?.id).length

    // Calculate progress distribution
    const ahead = activeProjects.filter((p) => (p.progress_percentage || 0) >= 75).length
    const onTrack = activeProjects.filter((p) => (p.progress_percentage || 0) >= 50 && (p.progress_percentage || 0) < 75).length
    const behind = activeProjects.filter((p) => (p.progress_percentage || 0) < 50).length
    const totalActive = activeProjects.length

    const progressDistribution = [
      { status: "Ahead", count: ahead, percentage: totalActive > 0 ? Math.round((ahead / totalActive) * 100) : 0, color: "bg-green-500" },
      { status: "On Track", count: onTrack, percentage: totalActive > 0 ? Math.round((onTrack / totalActive) * 100) : 0, color: "bg-blue-500" },
      { status: "Behind", count: behind, percentage: totalActive > 0 ? Math.round((behind / totalActive) * 100) : 0, color: "bg-red-500" },
    ]

    // Student performance from projects
    const studentPerformance = activeProjects.map((project) => {
      const projectDocs = documents.filter((d) => d.id === project.id).length
      const projectMeetings = meetings.filter((m) => m.project_id === project.id).length
      const progress = project.progress_percentage || 0
      let status = "on-track"
      if (progress >= 75) status = "ahead"
      else if (progress < 50) status = "behind"

      return {
        name: project.student ? `${project.student.first_name} ${project.student.last_name}` : "Unknown Student",
        progress,
        meetings: projectMeetings,
        submissions: projectDocs,
        status,
      }
    })

    return {
      overview: {
        totalStudents,
        averageProgress,
        meetingsThisMonth: thisMonthMeetings,
        feedbackGiven,
        responseTime: 0, // This would need to be calculated from message timestamps
      },
      progressDistribution,
      studentPerformance,
    }
  }, [projects, documents, meetings, messages, user])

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
                  <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Analytics</h1>
                  <p className="text-sm sm:text-base text-gray-600">Supervision insights and performance metrics</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
                <Select defaultValue="this-month">
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="Select period" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="this-week">This Week</SelectItem>
                    <SelectItem value="this-month">This Month</SelectItem>
                    <SelectItem value="this-quarter">This Quarter</SelectItem>
                    <SelectItem value="this-year">This Year</SelectItem>
                  </SelectContent>
                </Select>
                <Button className="w-full sm:w-auto">
                  <Download className="h-4 w-4 mr-2" />
                  Export Report
                </Button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-auto p-4 sm:p-6">
            {/* Key Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-6 mb-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Students</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  ) : (
                    <>
                      <div className="text-2xl font-bold">{analyticsData.overview.totalStudents}</div>
                      <p className="text-xs text-muted-foreground">Active supervisions</p>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Avg Progress</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  ) : (
                    <>
                      <div className="text-2xl font-bold">{analyticsData.overview.averageProgress}%</div>
                      <p className="text-xs text-muted-foreground">Average across all students</p>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Meetings</CardTitle>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  ) : (
                    <>
                      <div className="text-2xl font-bold">{analyticsData.overview.meetingsThisMonth}</div>
                      <p className="text-xs text-muted-foreground">This month</p>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Feedback Given</CardTitle>
                  <FileText className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  ) : (
                    <>
                      <div className="text-2xl font-bold">{analyticsData.overview.feedbackGiven}</div>
                      <p className="text-xs text-muted-foreground">Messages sent</p>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Response Time</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  ) : (
                    <>
                      <div className="text-2xl font-bold">N/A</div>
                      <p className="text-xs text-muted-foreground">Not calculated</p>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Analytics Tabs */}
            <Tabs defaultValue="overview" className="space-y-6">
              <TabsList>
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="progress">Progress Tracking</TabsTrigger>
                <TabsTrigger value="performance">Student Performance</TabsTrigger>
                <TabsTrigger value="trends">Trends</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Progress Distribution</CardTitle>
                      <CardDescription>Student progress breakdown</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {isLoading ? (
                        <div className="flex items-center justify-center py-12">
                          <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                        </div>
                      ) : analyticsData.progressDistribution.length === 0 ? (
                        <div className="text-center py-12 text-gray-500">
                          <p>No active projects to analyze</p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {analyticsData.progressDistribution.map((item) => (
                          <div key={item.status} className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <div className={`w-3 h-3 rounded-full ${item.color}`}></div>
                              <span className="text-sm font-medium">{item.status}</span>
                            </div>
                            <div className="flex items-center space-x-3">
                              <div className="w-24 bg-gray-200 rounded-full h-2">
                                <div
                                  className={`h-2 rounded-full ${item.color}`}
                                  style={{ width: `${item.percentage}%` }}
                                ></div>
                              </div>
                              <span className="text-sm text-gray-600 w-8">{item.count}</span>
                            </div>
                          </div>
                        ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Supervision Quality</CardTitle>
                      <CardDescription>Key performance indicators</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {isLoading ? (
                        <div className="flex items-center justify-center py-12">
                          <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                        </div>
                      ) : (
                        <div className="text-center py-12 text-gray-500">
                          <p>Quality metrics will be calculated from student feedback and engagement data</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="progress" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Student Progress Overview</CardTitle>
                    <CardDescription>Individual student progress tracking</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isLoading ? (
                      <div className="flex items-center justify-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                      </div>
                    ) : analyticsData.studentPerformance.length === 0 ? (
                      <div className="text-center py-12 text-gray-500">
                        <p>No students to display</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {analyticsData.studentPerformance.map((student) => (
                        <div key={student.name} className="p-4 border rounded-lg">
                          <div className="flex items-center justify-between mb-3">
                            <h4 className="font-medium">{student.name}</h4>
                            <Badge
                              variant={
                                student.status === "on-track"
                                  ? "default"
                                  : student.status === "ahead"
                                    ? "secondary"
                                    : "destructive"
                              }
                            >
                              {student.status}
                            </Badge>
                          </div>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span>Overall Progress</span>
                              <span>{student.progress}%</span>
                            </div>
                            <Progress value={student.progress} className="h-2" />
                            <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mt-2">
                              <div>Meetings: {student.meetings}</div>
                              <div>Submissions: {student.submissions}</div>
                            </div>
                          </div>
                        </div>
                      ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="performance" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Top Performers</CardTitle>
                      <CardDescription>Students excelling in their research</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {isLoading ? (
                        <div className="flex items-center justify-center py-12">
                          <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                        </div>
                      ) : analyticsData.studentPerformance.length === 0 ? (
                        <div className="text-center py-12 text-gray-500">
                          <p>No students to display</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {analyticsData.studentPerformance
                            .sort((a, b) => b.progress - a.progress)
                            .slice(0, 3)
                            .map((student, index) => (
                            <div key={student.name} className="flex items-center space-x-3">
                              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-sm font-medium text-blue-600">
                                {index + 1}
                              </div>
                              <div className="flex-1">
                                <h4 className="font-medium">{student.name}</h4>
                                <div className="flex items-center space-x-2 text-sm text-gray-600">
                                  <span>{student.progress}% complete</span>
                                  <span>•</span>
                                  <span>{student.submissions} submissions</span>
                                </div>
                              </div>
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Needs Attention</CardTitle>
                      <CardDescription>Students requiring additional support</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {isLoading ? (
                        <div className="flex items-center justify-center py-12">
                          <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                        </div>
                      ) : analyticsData.studentPerformance.filter((student) => student.status === "behind").length === 0 ? (
                        <div className="text-center py-12 text-gray-500">
                          <p>All students are on track!</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {analyticsData.studentPerformance
                            .filter((student) => student.status === "behind")
                            .map((student) => (
                            <div key={student.name} className="flex items-center space-x-3">
                              <AlertTriangle className="h-5 w-5 text-red-500 flex-shrink-0" />
                              <div className="flex-1">
                                <h4 className="font-medium">{student.name}</h4>
                                <div className="flex items-center space-x-2 text-sm text-gray-600">
                                  <span>{student.progress}% complete</span>
                                  <span>•</span>
                                  <span>{student.meetings} meetings</span>
                                </div>
                              </div>
                              <Button size="sm" variant="outline">
                                Schedule Meeting
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="trends" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Monthly Trends</CardTitle>
                    <CardDescription>Supervision activity over time</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isLoading ? (
                      <div className="flex items-center justify-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                      </div>
                    ) : (
                      <div className="text-center py-12 text-gray-500">
                        <p>Monthly trends will be calculated from historical data</p>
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
