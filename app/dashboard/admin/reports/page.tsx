"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import {
  Download,
  FileText,
  TrendingUp,
  TrendingDown,
  Users,
  GraduationCap,
  CheckCircle,
  AlertTriangle,
  BarChart3,
  Loader2,
} from "lucide-react"
import { AdminSidebar } from "@/components/admin-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { AuthGuard } from "@/components/auth-guard"
import { useToast } from "@/components/ui/use-toast"
import { ThemeToggle } from "@/components/theme-toggle"

interface User {
  id: string
  role: "admin" | "supervisor" | "student"
  department?: string
  is_active: boolean
}

interface Project {
  id: string
  status: string
  progress_percentage: number
  student_id: string
  supervisor_id?: string
  created_at: string
  actual_completion_date?: string
  student?: {
    department?: string
  }
  supervisor?: {
    department?: string
  }
}

export default function AdminReportsPage() {
  const { toast } = useToast()
  const [selectedPeriod, setSelectedPeriod] = useState("month")
  const [selectedDepartment, setSelectedDepartment] = useState("all")
  const [selectedReportType, setSelectedReportType] = useState("overview")
  const [isLoading, setIsLoading] = useState(true)
  const [users, setUsers] = useState<User[]>([])
  const [projects, setProjects] = useState<Project[]>([])

  // Fetch real data
  const fetchData = async () => {
    setIsLoading(true)
    try {
      // Fetch users
      const usersResponse = await fetch("/api/admin/users")
      if (!usersResponse.ok) throw new Error("Failed to fetch users")
      const usersData: User[] = await usersResponse.json()
      setUsers(usersData)

      // Fetch projects
      const projectsResponse = await fetch("/api/projects")
      if (!projectsResponse.ok) throw new Error("Failed to fetch projects")
      const projectsData: Project[] = await projectsResponse.json()
      setProjects(projectsData)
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
    fetchData()
  }, [])

  // Calculate real statistics
  const calculateStats = () => {
    const students = users.filter((u) => u.role === "student" && u.is_active)
    const supervisors = users.filter((u) => u.role === "supervisor" && u.is_active)
    const admins = users.filter((u) => u.role === "admin" && u.is_active)
    const inactiveUsers = users.filter((u) => !u.is_active)

    const totalProjects = projects.length
    const activeProjects = projects.filter((p) => p.status === "active" || !p.status)
    const completedProjects = projects.filter((p) => p.status === "completed")
    const thisMonth = new Date()
    thisMonth.setDate(1)
    const completedThisMonth = completedProjects.filter(
      (p) => p.actual_completion_date && new Date(p.actual_completion_date) >= thisMonth
    ).length

    const totalProgress = projects.reduce((sum, p) => sum + (p.progress_percentage || 0), 0)
    const averageProgress = projects.length > 0 ? Math.round(totalProgress / projects.length) : 0

    const onTrackStudents = projects.filter((p) => (p.progress_percentage || 0) >= 50 && (p.progress_percentage || 0) < 80).length
    const behindSchedule = projects.filter((p) => (p.progress_percentage || 0) < 50).length
    const aheadOfSchedule = projects.filter((p) => (p.progress_percentage || 0) >= 80).length

    return {
      totalStudents: students.length,
      totalSupervisors: supervisors.length,
      totalAdmins: admins.length,
      inactiveUsers: inactiveUsers.length,
      totalProjects,
      activeProjects: activeProjects.length,
      completedThisMonth,
      averageProgress,
      onTrackStudents,
      behindSchedule,
      aheadOfSchedule,
    }
  }

  // Calculate department statistics
  const calculateDepartmentStats = () => {
    const departmentMap = new Map<string, { students: number; projects: Project[] }>()

    users.forEach((user) => {
      if (user.role === "student" && user.department && user.is_active) {
        const dept = user.department
        if (!departmentMap.has(dept)) {
          departmentMap.set(dept, { students: 0, projects: [] })
        }
        const deptData = departmentMap.get(dept)!
        deptData.students++
      }
    })

    projects.forEach((project) => {
      const dept = project.student?.department || project.supervisor?.department
      if (dept) {
        if (!departmentMap.has(dept)) {
          departmentMap.set(dept, { students: 0, projects: [] })
        }
        departmentMap.get(dept)!.projects.push(project)
      }
    })

    return Array.from(departmentMap.entries()).map(([name, data]) => {
      const totalProgress = data.projects.reduce((sum, p) => sum + (p.progress_percentage || 0), 0)
      const avgProgress = data.projects.length > 0 ? Math.round(totalProgress / data.projects.length) : 0
      const completed = data.projects.filter((p) => p.status === "completed").length
      const completion = data.projects.length > 0 ? Math.round((completed / data.projects.length) * 100) : 0

      return {
        name,
        students: data.students,
        completion,
        avgProgress,
        trend: avgProgress >= 70 ? "up" : "down",
      }
    })
  }

  // Calculate supervisor statistics
  const calculateSupervisorStats = () => {
    const supervisorMap = new Map<string, { name: string; department?: string; projects: Project[] }>()

    projects.forEach((project) => {
      if (project.supervisor_id && project.supervisor) {
        const supervisorId = project.supervisor_id
        if (!supervisorMap.has(supervisorId)) {
          const supervisor = users.find((u) => u.id === supervisorId)
          supervisorMap.set(supervisorId, {
            name: supervisor ? `${supervisor.first_name} ${supervisor.last_name}` : "Unknown",
            department: supervisor?.department,
            projects: [],
          })
        }
        supervisorMap.get(supervisorId)!.projects.push(project)
      }
    })

    return Array.from(supervisorMap.values()).map((supervisor) => {
      const totalProgress = supervisor.projects.reduce((sum, p) => sum + (p.progress_percentage || 0), 0)
      const avgProgress = supervisor.projects.length > 0 ? Math.round(totalProgress / supervisor.projects.length) : 0
      const completed = supervisor.projects.filter((p) => p.status === "completed").length
      const completionRate = supervisor.projects.length > 0 ? Math.round((completed / supervisor.projects.length) * 100) : 0

      return {
        name: supervisor.name,
        department: supervisor.department || "N/A",
        students: supervisor.projects.length,
        avgProgress,
        completionRate,
        responseTime: "N/A", // Would need messages/feedback data
      }
    })
  }

  const stats = calculateStats()
  const departmentStats = calculateDepartmentStats()
  const supervisorStats = calculateSupervisorStats()

  const generateReport = () => {
    toast({
      title: "Report Generated",
      description: `Generating ${selectedReportType} report for ${selectedPeriod}`,
    })
  }

  if (isLoading) {
    return (
      <AuthGuard requiredRole="admin">
        <SidebarProvider>
          <div className="flex h-screen bg-gradient-to-br from-background to-primary/5">
            <AdminSidebar />
            <div className="flex-1 flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          </div>
        </SidebarProvider>
      </AuthGuard>
    )
  }

  return (
    <AuthGuard requiredRole="admin">
      <SidebarProvider>
        <div className="flex h-screen bg-gradient-to-br from-background to-primary/5">
          <AdminSidebar />

          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Header */}
            <header className="bg-white/80 border-b border-gray-200 px-6 py-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <SidebarTrigger className="-ml-1" />
                  <div>
                    <h1 className="text-3xl font-bold text-black mb-2">Reports & Analytics</h1>
                    <p className="text-lg text-gray-600">Generate comprehensive reports and view analytics</p>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
                  <ThemeToggle />
                  <Button className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-3 text-base font-medium">
                    <Download className="h-5 w-5 mr-2" />
                    Export All Data
                  </Button>
                </div>
              </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 overflow-auto p-6 space-y-8">
              <section>
                <div className="mb-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Monitoring & Analytics
                  </p>
                  <h2 className="text-2xl font-semibold text-gray-900">
                    Institution-wide metrics
                  </h2>
                  <p className="text-sm text-gray-600">
                    Overview of students, research progress, completions, and risk areas.
                  </p>
                </div>
              {/* Key Metrics Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <Card className="bg-white border border-gray-100 shadow-lg hover:shadow-xl transition-all duration-300">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                    <CardTitle className="text-base font-semibold text-gray-700">Total Students</CardTitle>
                    <div className="p-3 bg-primary/10 rounded-full text-primary">
                      <GraduationCap className="h-6 w-6" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-black mb-1">{stats.totalStudents}</div>
                    <div className="flex items-center space-x-2">
                      <TrendingUp className="h-4 w-4 text-primary" />
                      <p className="text-sm text-primary font-medium">Active students</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white border border-gray-100 shadow-lg hover:shadow-xl transition-all duration-300">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                    <CardTitle className="text-base font-semibold text-gray-700">Avg Progress</CardTitle>
                    <div className="p-3 bg-accent/20 rounded-full text-accent-foreground">
                      <BarChart3 className="h-6 w-6" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-black mb-1">{stats.averageProgress}%</div>
                    <div className="flex items-center space-x-2">
                      <TrendingUp className="h-4 w-4 text-primary" />
                      <p className="text-sm text-primary font-medium">Across all projects</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white border border-gray-100 shadow-lg hover:shadow-xl transition-all duration-300">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                    <CardTitle className="text-base font-semibold text-gray-700">Completed</CardTitle>
                    <div className="p-3 bg-secondary/20 rounded-full text-secondary-foreground">
                      <CheckCircle className="h-6 w-6" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-black mb-1">{stats.completedThisMonth}</div>
                    <div className="flex items-center space-x-2">
                      <TrendingUp className="h-4 w-4 text-primary" />
                      <p className="text-sm text-primary font-medium">This month</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white border border-gray-100 shadow-lg hover:shadow-xl transition-all duration-300">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                    <CardTitle className="text-base font-semibold text-gray-700">Behind Schedule</CardTitle>
                    <div className="p-3 bg-destructive/10 rounded-full text-destructive">
                      <AlertTriangle className="h-6 w-6" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-black mb-1">{stats.behindSchedule}</div>
                    <div className="flex items-center space-x-2">
                      <TrendingDown className="h-4 w-4 text-destructive" />
                      <p className="text-sm text-destructive font-medium">Need attention</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
              </section>

              <section>
                <div className="mb-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    System Composition
                  </p>
                  <h3 className="text-xl font-semibold text-gray-900">
                    Platform-wide counts
                  </h3>
                  <p className="text-sm text-gray-600">
                    Track who can access the system and overall research load.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  <Card className="bg-white border border-gray-100 shadow-sm">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base font-semibold text-gray-700">
                        Supervisors
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-3xl font-bold text-gray-900">
                        {stats.totalSupervisors}
                      </p>
                      <p className="text-sm text-gray-500">
                        Actively mentoring students
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="bg-white border border-gray-100 shadow-sm">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base font-semibold text-gray-700">
                        Admin Users
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-3xl font-bold text-gray-900">
                        {stats.totalAdmins}
                      </p>
                      <p className="text-sm text-gray-500">
                        Managing institutional access
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="bg-white border border-gray-100 shadow-sm">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base font-semibold text-gray-700">
                        Total Projects
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-3xl font-bold text-gray-900">
                        {stats.totalProjects}
                      </p>
                      <p className="text-sm text-gray-500">
                        Across all departments
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="bg-white border border-gray-100 shadow-sm">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base font-semibold text-gray-700">
                        Inactive Accounts
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-3xl font-bold text-gray-900">
                        {stats.inactiveUsers}
                      </p>
                      <p className="text-sm text-gray-500">
                        Require reactivation or cleanup
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </section>

              {/* Report Generation */}
              <Card className="bg-white border-0 shadow-lg mb-8">
                <CardHeader className="pb-6">
                  <CardTitle className="text-2xl font-bold text-black">Generate Custom Report</CardTitle>
                  <CardDescription className="text-lg text-gray-600">Create detailed reports with custom parameters</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="space-y-2">
                      <label className="text-base font-medium text-black">Time Period</label>
                      <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                        <SelectTrigger className="border-gray-300 focus:border-primary focus:ring-primary">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="week">This Week</SelectItem>
                          <SelectItem value="month">This Month</SelectItem>
                          <SelectItem value="quarter">This Quarter</SelectItem>
                          <SelectItem value="year">This Year</SelectItem>
                          <SelectItem value="custom">Custom Range</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-base font-medium text-black">Department</label>
                      <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                        <SelectTrigger className="border-gray-300 focus:border-primary focus:ring-primary">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Departments</SelectItem>
                          {Array.from(new Set(users.map((u) => u.department).filter(Boolean))).map((dept) => (
                            <SelectItem key={dept} value={dept}>
                              {dept}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-base font-medium text-black">Report Type</label>
                      <Select value={selectedReportType} onValueChange={setSelectedReportType}>
                        <SelectTrigger className="border-gray-300 focus:border-primary focus:ring-primary">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="overview">Overview</SelectItem>
                          <SelectItem value="progress">Progress Report</SelectItem>
                          <SelectItem value="supervisor">Supervisor Performance</SelectItem>
                          <SelectItem value="department">Department Analysis</SelectItem>
                          <SelectItem value="completion">Completion Rates</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-end">
                      <Button
                        onClick={generateReport}
                        className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-3 text-base font-medium"
                      >
                        <FileText className="h-5 w-5 mr-2" />
                        Generate Report
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Analytics Tabs */}
              <Tabs defaultValue="departments" className="space-y-8">
                <TabsList className="bg-white border border-gray-200 p-1 rounded-xl shadow-sm">
                  <TabsTrigger
                    value="departments"
                    className="px-6 py-3 text-base font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                  >
                    Department Analysis
                  </TabsTrigger>
                  <TabsTrigger
                    value="supervisors"
                    className="px-6 py-3 text-base font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                  >
                    Supervisor Performance
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="departments" className="space-y-6">
                  <Card className="bg-white border-0 shadow-lg">
                    <CardHeader>
                      <CardTitle className="text-2xl font-bold text-black">Department Performance</CardTitle>
                      <CardDescription className="text-lg text-gray-600">Compare performance across different departments</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {departmentStats.length === 0 ? (
                        <div className="text-center py-12">
                          <p className="text-gray-600">No department data available</p>
                        </div>
                      ) : (
                        <div className="space-y-6">
                          {departmentStats.map((dept, index) => (
                            <div
                              key={index}
                              className="p-6 border border-gray-200 rounded-xl hover:bg-primary/10 transition-colors"
                            >
                              <div className="flex items-center justify-between mb-4">
                                <div>
                                  <h4 className="font-semibold text-black text-lg">{dept.name}</h4>
                                  <p className="text-gray-600 text-base">{dept.students} students</p>
                                </div>
                                <div className="flex items-center space-x-2">
                                  {dept.trend === "up" ? (
                                    <TrendingUp className="h-5 w-5 text-primary" />
                                  ) : (
                                    <TrendingDown className="h-5 w-5 text-destructive" />
                                  )}
                                  <Badge
                                    className={
                                      dept.trend === "up"
                                        ? "bg-primary text-primary-foreground px-3 py-1"
                                        : "bg-destructive text-destructive-foreground px-3 py-1"
                                    }
                                  >
                                    {dept.trend === "up" ? "Improving" : "Declining"}
                                  </Badge>
                                </div>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                                <div>
                                  <div className="flex justify-between items-center mb-2">
                                    <span className="text-base font-medium text-black">Average Progress</span>
                                    <span className="text-base font-bold text-black">{dept.avgProgress}%</span>
                                  </div>
                                  <Progress value={dept.avgProgress} className="h-3 bg-gray-200" />
                                </div>
                                <div>
                                  <div className="flex justify-between items-center mb-2">
                                    <span className="text-base font-medium text-black">Completion Rate</span>
                                    <span className="text-base font-bold text-black">{dept.completion}%</span>
                                  </div>
                                  <Progress value={dept.completion} className="h-3 bg-gray-200" />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="supervisors" className="space-y-6">
                  <Card className="bg-white border-0 shadow-lg">
                    <CardHeader>
                      <CardTitle className="text-2xl font-bold text-black">Supervisor Performance</CardTitle>
                      <CardDescription className="text-lg text-gray-600">Track supervisor effectiveness and student progress</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {supervisorStats.length === 0 ? (
                        <div className="text-center py-12">
                          <p className="text-gray-600">No supervisor data available</p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {supervisorStats.map((supervisor, index) => (
                            <div
                              key={index}
                              className="p-6 border border-gray-200 rounded-xl hover:bg-primary/10 transition-colors"
                            >
                              <div className="flex items-center justify-between mb-4">
                                <div>
                                  <h4 className="font-semibold text-black text-lg">{supervisor.name}</h4>
                                  <p className="text-gray-600 text-base">{supervisor.department}</p>
                                </div>
                                <Badge className="bg-primary text-primary-foreground px-3 py-1">
                                  {supervisor.students} students
                                </Badge>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                                <div>
                                  <div className="flex justify-between items-center mb-2">
                                    <span className="text-base font-medium text-black">Avg Progress</span>
                                    <span className="text-base font-bold text-black">{supervisor.avgProgress}%</span>
                                  </div>
                                  <Progress value={supervisor.avgProgress} className="h-3 bg-gray-200" />
                                </div>
                                <div>
                                  <div className="flex justify-between items-center mb-2">
                                    <span className="text-base font-medium text-black">Completion Rate</span>
                                    <span className="text-base font-bold text-black">{supervisor.completionRate}%</span>
                                  </div>
                                  <Progress value={supervisor.completionRate} className="h-3 bg-gray-200" />
                                </div>
                              </div>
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
    </AuthGuard>
  )
}

