"use client"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import {
  TrendingUp,
  Target,
  Clock,
  CheckCircle,
  AlertTriangle,
  Calendar,
  FileText,
  Award,
  BookOpen,
  Loader2,
} from "lucide-react"
import { StudentSidebar } from "@/components/student-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { AuthGuard } from "@/components/auth-guard"
import { useAuth } from "@/contexts/auth-context"
import { useToast } from "@/components/ui/use-toast"
import { authenticatedFetch } from "@/lib/fetch-client"

export default function StudentProgress() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(true)
  const [project, setProject] = useState<any>(null)
  const [milestones, setMilestones] = useState<any[]>([])
  const [documents, setDocuments] = useState<any[]>([])
  const [messages, setMessages] = useState<any[]>([])

  // Calculate progress from real data
  const calculateProgress = () => {
    if (!milestones || milestones.length === 0) {
      return 0
    }
    const completedCount = milestones.filter((m: any) => m.completed === true || m.status === 'completed').length
    if (completedCount === 0) {
      return 0
    }
    return Math.round((completedCount / milestones.length) * 100)
  }

  // Calculate monthly progress from milestone completion dates
  const calculateMonthlyProgress = () => {
    if (!milestones || milestones.length === 0) {
      return []
    }
    
    const now = new Date()
    const months: { [key: string]: { completed: number; total: number } } = {}
    
    // Group milestones by month based on completion
    milestones.forEach((milestone: any) => {
      if (milestone.completed_date || milestone.completed) {
        const date = milestone.completed_date ? new Date(milestone.completed_date) : new Date(milestone.updated_at || milestone.created_at)
        const monthKey = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
        
        if (!months[monthKey]) {
          months[monthKey] = { completed: 0, total: 0 }
        }
        months[monthKey].completed++
      }
      
      // Count total milestones created in each month
      const createdDate = new Date(milestone.created_at)
      const createdMonthKey = createdDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
      if (!months[createdMonthKey]) {
        months[createdMonthKey] = { completed: 0, total: 0 }
      }
      months[createdMonthKey].total++
    })
    
    // Convert to array and calculate percentages
    return Object.entries(months)
      .map(([month, data]) => ({
        month,
        progress: data.total > 0 ? Math.round((data.completed / data.total) * 100) : 0,
      }))
      .sort((a, b) => {
        const dateA = new Date(a.month)
        const dateB = new Date(b.month)
        return dateA.getTime() - dateB.getTime()
      })
      .slice(-6) // Last 6 months
  }

  const milestoneData = milestones.map((m: any) => ({
    name: m.name || m.title,
    completed: (m.completed === true || m.status === 'completed') ? 100 : 0,
    total: 100,
  }))

  // Get upcoming deadlines from milestones
  const upcomingDeadlines = milestones
    .filter((m: any) => m.due_date && new Date(m.due_date) > new Date() && !m.completed)
    .map((m: any) => {
      const dueDate = new Date(m.due_date)
      const now = new Date()
      const daysLeft = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      return {
        task: m.name || m.title,
        dueDate: dueDate.toLocaleDateString(),
        daysLeft,
        priority: daysLeft <= 7 ? "high" : daysLeft <= 30 ? "medium" : "low",
      }
    })
    .sort((a, b) => a.daysLeft - b.daysLeft)
    .slice(0, 5)

  // Get achievements from completed milestones
  const achievements = milestones
    .filter((m: any) => m.completed === true || m.status === 'completed')
    .map((m: any, index: number) => ({
      id: m.id || index.toString(),
      title: `${m.name || m.title} Completed`,
      description: m.description || `Successfully completed ${m.name || m.title}`,
      date: m.completed_date || m.updated_at || m.created_at,
      type: "milestone",
      icon: BookOpen,
    }))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 4)

  const stats = {
    overallProgress: calculateProgress(),
    completedMilestones: milestones.filter((m: any) => m.completed === true || m.status === 'completed').length,
    totalMilestones: milestones.length,
    hoursThisWeek: 0, // TODO: Track time if needed
    documentsSubmitted: documents.length,
    averageGrade: "N/A", // TODO: Calculate from grades if available
  }

  const progressData = calculateMonthlyProgress()
  
  // Time distribution - calculate from actual data if available
  // For now, show empty state or calculate from documents/milestones
  const timeDistribution = documents.length > 0 || milestones.length > 0 ? [
    { name: "Research", value: Math.min(40, Math.round((documents.length / Math.max(documents.length + milestones.length, 1)) * 100)), color: "#16a34a" },
    { name: "Writing", value: Math.min(30, Math.round((milestones.filter((m: any) => m.completed).length / Math.max(milestones.length, 1)) * 100)), color: "#10b981" },
    { name: "Meetings", value: 15, color: "#f59e0b" },
    { name: "Admin", value: 15, color: "#ef4444" },
  ] : []

  // Fetch data
  useEffect(() => {
    const fetchData = async () => {
      if (!user) return
      
      setIsLoading(true)
      try {
        // Fetch project
        const projectResponse = await authenticatedFetch("/api/projects")
        if (projectResponse.ok) {
          const projects = await projectResponse.json()
          const studentProject = Array.isArray(projects) 
            ? projects.find((p: any) => p.student_id === user.id) || projects[0]
            : projects
          setProject(studentProject || null)

          if (studentProject) {
            // Fetch milestones
            const milestonesResponse = await authenticatedFetch(`/api/milestones?projectId=${studentProject.id}`)
            if (milestonesResponse.ok) {
              const milestonesData = await milestonesResponse.json()
              setMilestones(Array.isArray(milestonesData) ? milestonesData : [])
            }

            // Fetch documents
            const documentsResponse = await authenticatedFetch(`/api/projects/${studentProject.id}/documents`)
            if (documentsResponse.ok) {
              const documentsData = await documentsResponse.json()
              setDocuments(Array.isArray(documentsData) ? documentsData : [])
            }

            // Fetch messages
            const messagesResponse = await authenticatedFetch(`/api/messages?projectId=${studentProject.id}`)
            if (messagesResponse.ok) {
              const messagesData = await messagesResponse.json()
              setMessages(Array.isArray(messagesData) ? messagesData : [])
            }
          }
        }
      } catch (error) {
        console.error("Error fetching progress data:", error)
        toast({
          title: "Error",
          description: "Failed to fetch progress data",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [user, toast])

  return (
    <AuthGuard>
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
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">Progress Tracking</h1>
                    <p className="text-lg text-gray-600">Monitor your dissertation progress and achievements</p>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
                  <Button className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-200">
                    <FileText className="h-5 w-5 mr-2" />
                    Generate Report
                  </Button>
                </div>
              </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 overflow-auto p-6">
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                </div>
              ) : !project ? (
                <Card className="bg-white border-0 shadow-lg">
                  <CardContent className="p-12 text-center">
                    <Target className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No project found</h3>
                    <p className="text-gray-600">You need to have a project assigned to track progress.</p>
                  </CardContent>
                </Card>
              ) : (
                <>
                  {/* Overview Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6 mb-8">
              <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-semibold text-gray-700">Overall Progress</p>
                      <p className="text-3xl font-bold text-gray-900">{stats.overallProgress}%</p>
                    </div>
                    <div className="p-3 bg-green-100 rounded-full">
                      <TrendingUp className="h-8 w-8 text-green-600" />
                    </div>
                  </div>
                  <Progress value={stats.overallProgress} className="mt-4 h-3" />
                </CardContent>
              </Card>

              <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-semibold text-gray-700">Milestones</p>
                      <p className="text-3xl font-bold text-gray-900">
                        {stats.completedMilestones}/{stats.totalMilestones}
                      </p>
                    </div>
                    <div className="p-3 bg-green-100 rounded-full">
                      <Target className="h-8 w-8 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-semibold text-gray-700">This Week</p>
                      <p className="text-3xl font-bold text-gray-900">N/A</p>
                    </div>
                    <div className="p-3 bg-green-100 rounded-full">
                      <Clock className="h-8 w-8 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-semibold text-gray-700">Documents</p>
                      <p className="text-3xl font-bold text-gray-900">{stats.documentsSubmitted}</p>
                    </div>
                    <div className="p-3 bg-green-100 rounded-full">
                      <FileText className="h-8 w-8 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-semibold text-gray-700">Avg. Grade</p>
                      <p className="text-3xl font-bold text-gray-900">{stats.averageGrade}</p>
                    </div>
                    <div className="p-3 bg-green-100 rounded-full">
                      <Award className="h-8 w-8 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-semibold text-gray-700">Next Deadline</p>
                      <p className="text-3xl font-bold text-gray-900">
                        {upcomingDeadlines.length > 0 ? `${upcomingDeadlines[0].daysLeft}d` : "N/A"}
                      </p>
                    </div>
                    <div className="p-3 bg-red-100 rounded-full">
                      <Calendar className="h-8 w-8 text-red-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Tabs defaultValue="overview" className="space-y-8">
              <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                <TabsTrigger
                  value="overview"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger
                  value="milestones"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                >
                  Milestones
                </TabsTrigger>
                <TabsTrigger
                  value="achievements"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                >
                  Achievements
                </TabsTrigger>
                <TabsTrigger
                  value="analytics"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                >
                  Analytics
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Progress Chart */}
                  <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                    <CardHeader>
                      <CardTitle className="text-2xl font-bold text-gray-900">Progress Over Time</CardTitle>
                      <CardDescription className="text-lg text-gray-600">
                        Your dissertation progress by month
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {progressData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                          <LineChart data={progressData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="month" />
                            <YAxis />
                            <Tooltip />
                            <Line type="monotone" dataKey="progress" stroke="#16a34a" strokeWidth={3} />
                          </LineChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex items-center justify-center h-[300px] text-gray-500">
                          <p>No progress data available yet</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Upcoming Deadlines */}
                  <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                    <CardHeader>
                      <CardTitle className="text-2xl font-bold text-gray-900">Upcoming Deadlines</CardTitle>
                      <CardDescription className="text-lg text-gray-600">
                        Important dates to keep track of
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {upcomingDeadlines.length > 0 ? (
                        <div className="space-y-6">
                          {upcomingDeadlines.map((deadline, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between p-4 border border-green-100 rounded-lg hover:bg-green-50/50 transition-colors"
                          >
                            <div className="flex items-center space-x-4">
                              <AlertTriangle
                                className={`h-6 w-6 ${
                                  deadline.priority === "high" ? "text-red-500" : "text-yellow-500"
                                }`}
                              />
                              <div>
                                <h4 className="font-semibold text-lg text-gray-900">{deadline.task}</h4>
                                <p className="text-base text-gray-600">{deadline.dueDate}</p>
                              </div>
                            </div>
                            <Badge
                              variant={deadline.priority === "high" ? "destructive" : "secondary"}
                              className="px-3 py-1 text-base font-semibold"
                            >
                              {deadline.daysLeft} days
                            </Badge>
                          </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <Calendar className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                          <p>No upcoming deadlines</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="milestones" className="space-y-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                    <CardHeader>
                      <CardTitle className="text-2xl font-bold text-gray-900">Milestone Progress</CardTitle>
                      <CardDescription className="text-lg text-gray-600">
                        Progress on each major milestone
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {milestoneData.length > 0 ? (
                        <div className="space-y-6">
                          {milestoneData.map((milestone, index) => (
                          <div key={index} className="space-y-3">
                            <div className="flex justify-between items-center">
                              <span className="font-semibold text-lg text-gray-900">{milestone.name}</span>
                              <span className="text-base text-gray-600">{milestone.completed}%</span>
                            </div>
                            <Progress value={milestone.completed} className="h-3" />
                          </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <Target className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                          <p>No milestones yet</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                    <CardHeader>
                      <CardTitle className="text-2xl font-bold text-gray-900">Milestone Chart</CardTitle>
                      <CardDescription className="text-lg text-gray-600">
                        Visual representation of milestone completion
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {milestoneData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                          <BarChart data={milestoneData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} />
                            <YAxis />
                            <Tooltip />
                            <Bar dataKey="completed" fill="#16a34a" />
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex items-center justify-center h-[300px] text-gray-500">
                          <p>No milestone data available</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="achievements" className="space-y-8">
                <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-2xl font-bold text-gray-900">Recent Achievements</CardTitle>
                    <CardDescription className="text-lg text-gray-600">
                      Your accomplishments and milestones reached
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {achievements.length > 0 ? (
                      <div className="space-y-6">
                        {achievements.map((achievement) => (
                        <div
                          key={achievement.id}
                          className="flex items-start space-x-6 p-6 border border-green-100 rounded-lg hover:bg-green-50/50 transition-colors"
                        >
                          <div className="flex-shrink-0">
                            <div className="p-3 bg-green-100 rounded-full">
                              <achievement.icon className="h-6 w-6 text-green-600" />
                            </div>
                          </div>
                          <div className="flex-1">
                            <h4 className="font-semibold text-lg text-gray-900">{achievement.title}</h4>
                            <p className="text-base text-gray-600 mt-1">{achievement.description}</p>
                            <p className="text-sm text-gray-400 mt-2">{achievement.date}</p>
                          </div>
                          <Badge variant="outline" className="px-3 py-1 text-base border-green-200 text-green-700">
                            {achievement.type}
                          </Badge>
                        </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <Award className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                        <p>No achievements yet. Complete milestones to earn achievements!</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="analytics" className="space-y-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                    <CardHeader>
                      <CardTitle className="text-2xl font-bold text-gray-900">Time Distribution</CardTitle>
                      <CardDescription className="text-lg text-gray-600">
                        How you spend your research time
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {timeDistribution.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                          <PieChart>
                            <Pie
                              data={timeDistribution}
                              cx="50%"
                              cy="50%"
                              outerRadius={80}
                              fill="#8884d8"
                              dataKey="value"
                              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                            >
                              {timeDistribution.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex items-center justify-center h-[300px] text-gray-500">
                          <p>No time distribution data available yet</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                    <CardHeader>
                      <CardTitle className="text-2xl font-bold text-gray-900">Performance Metrics</CardTitle>
                      <CardDescription className="text-lg text-gray-600">Key performance indicators</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {timeDistribution.length > 0 ? (
                        <div className="space-y-8">
                          <div>
                            <div className="flex justify-between items-center mb-3">
                              <span className="text-base font-semibold text-gray-700">Overall Progress</span>
                              <span className="text-base text-gray-600">{stats.overallProgress}%</span>
                            </div>
                            <Progress value={stats.overallProgress} className="h-3" />
                          </div>
                          <div>
                            <div className="flex justify-between items-center mb-3">
                              <span className="text-base font-semibold text-gray-700">Milestone Completion</span>
                              <span className="text-base text-gray-600">{stats.completedMilestones}/{stats.totalMilestones}</span>
                            </div>
                            <Progress value={stats.totalMilestones > 0 ? Math.round((stats.completedMilestones / stats.totalMilestones) * 100) : 0} className="h-3" />
                          </div>
                          <div>
                            <div className="flex justify-between items-center mb-3">
                              <span className="text-base font-semibold text-gray-700">Documents Submitted</span>
                              <span className="text-base text-gray-600">{stats.documentsSubmitted}</span>
                            </div>
                            <Progress value={Math.min(100, stats.documentsSubmitted * 10)} className="h-3" />
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <Target className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                          <p>No performance data available yet</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
                </>
              )}
          </main>
        </div>
      </div>
    </SidebarProvider>
    </AuthGuard>
  )
}
