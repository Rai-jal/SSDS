"use client"

import { useState } from "react"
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
  PieChart,
  Calendar,
} from "lucide-react"
import { AdminSidebar } from "@/components/admin-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"

export default function AdminReportsPage() {
  const [selectedPeriod, setSelectedPeriod] = useState("month")
  const [selectedDepartment, setSelectedDepartment] = useState("all")
  const [selectedReportType, setSelectedReportType] = useState("overview")

  // Mock data
  const reportData = {
    overview: {
      totalStudents: 245,
      activeProjects: 189,
      completedThisMonth: 12,
      averageProgress: 67,
      onTrackStudents: 156,
      behindSchedule: 33,
      aheadOfSchedule: 56,
    },
    departments: [
      {
        name: "Computer Science",
        students: 89,
        completion: 78,
        avgProgress: 72,
        trend: "up",
      },
      {
        name: "Engineering",
        students: 67,
        completion: 65,
        avgProgress: 68,
        trend: "up",
      },
      {
        name: "Biology",
        students: 45,
        completion: 82,
        avgProgress: 75,
        trend: "down",
      },
      {
        name: "Physics",
        students: 32,
        completion: 71,
        avgProgress: 69,
        trend: "up",
      },
      {
        name: "Chemistry",
        students: 12,
        completion: 58,
        avgProgress: 61,
        trend: "down",
      },
    ],
    supervisors: [
      {
        name: "Dr. Sarah Johnson",
        department: "Computer Science",
        students: 8,
        avgProgress: 78,
        completionRate: 85,
        responseTime: "2.1 days",
      },
      {
        name: "Prof. Michael Chen",
        department: "Engineering",
        students: 12,
        avgProgress: 72,
        completionRate: 79,
        responseTime: "1.8 days",
      },
      {
        name: "Dr. Emily Rodriguez",
        department: "Biology",
        students: 6,
        avgProgress: 81,
        completionRate: 92,
        responseTime: "1.5 days",
      },
      {
        name: "Dr. James Wilson",
        department: "Physics",
        students: 9,
        avgProgress: 69,
        completionRate: 73,
        responseTime: "2.8 days",
      },
    ],
    monthlyProgress: [
      { month: "Jan", completed: 8, started: 15 },
      { month: "Feb", completed: 12, started: 18 },
      { month: "Mar", completed: 15, started: 22 },
      { month: "Apr", completed: 10, started: 12 },
      { month: "May", completed: 14, started: 16 },
      { month: "Jun", completed: 18, started: 20 },
    ],
  }

  const generateReport = () => {
    console.log("Generating report:", {
      period: selectedPeriod,
      department: selectedDepartment,
      type: selectedReportType,
    })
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
                <h1 className="text-3xl font-bold text-black mb-2">Reports & Analytics</h1>
                <p className="text-lg text-gray-600">Generate comprehensive reports and view analytics</p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
                <Button className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-base font-medium">
                  <Download className="h-5 w-5 mr-2" />
                  Export All Data
                </Button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-auto p-6">
            {/* Key Metrics Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base font-semibold text-gray-700">Total Students</CardTitle>
                  <div className="p-3 bg-green-100 rounded-full">
                    <GraduationCap className="h-6 w-6 text-green-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black mb-1">{reportData.overview.totalStudents}</div>
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="h-4 w-4 text-green-600" />
                    <p className="text-sm text-green-600 font-medium">+12% from last month</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base font-semibold text-gray-700">Avg Progress</CardTitle>
                  <div className="p-3 bg-blue-100 rounded-full">
                    <BarChart3 className="h-6 w-6 text-blue-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black mb-1">{reportData.overview.averageProgress}%</div>
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="h-4 w-4 text-green-600" />
                    <p className="text-sm text-green-600 font-medium">+5% from last month</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base font-semibold text-gray-700">Completed</CardTitle>
                  <div className="p-3 bg-purple-100 rounded-full">
                    <CheckCircle className="h-6 w-6 text-purple-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black mb-1">{reportData.overview.completedThisMonth}</div>
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="h-4 w-4 text-green-600" />
                    <p className="text-sm text-green-600 font-medium">This month</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base font-semibold text-gray-700">Behind Schedule</CardTitle>
                  <div className="p-3 bg-red-100 rounded-full">
                    <AlertTriangle className="h-6 w-6 text-red-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black mb-1">{reportData.overview.behindSchedule}</div>
                  <div className="flex items-center space-x-2">
                    <TrendingDown className="h-4 w-4 text-red-600" />
                    <p className="text-sm text-red-600 font-medium">Need attention</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Report Generation */}
            <Card className="bg-white border-0 shadow-lg mb-8">
              <CardHeader className="pb-6">
                <CardTitle className="text-2xl font-bold text-black">Generate Custom Report</CardTitle>
                <CardDescription className="text-lg text-gray-600">
                  Create detailed reports with custom parameters
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div className="space-y-2">
                    <label className="text-base font-medium text-black">Time Period</label>
                    <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                      <SelectTrigger className="border-gray-300 focus:border-green-500 focus:ring-green-500">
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
                      <SelectTrigger className="border-gray-300 focus:border-green-500 focus:ring-green-500">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Departments</SelectItem>
                        <SelectItem value="cs">Computer Science</SelectItem>
                        <SelectItem value="eng">Engineering</SelectItem>
                        <SelectItem value="bio">Biology</SelectItem>
                        <SelectItem value="phy">Physics</SelectItem>
                        <SelectItem value="chem">Chemistry</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-base font-medium text-black">Report Type</label>
                    <Select value={selectedReportType} onValueChange={setSelectedReportType}>
                      <SelectTrigger className="border-gray-300 focus:border-green-500 focus:ring-green-500">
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
                      className="w-full bg-green-600 hover:bg-green-700 text-white py-3 text-base font-medium"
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
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white px-6 py-3 text-base font-medium"
                >
                  Department Analysis
                </TabsTrigger>
                <TabsTrigger
                  value="supervisors"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white px-6 py-3 text-base font-medium"
                >
                  Supervisor Performance
                </TabsTrigger>
                <TabsTrigger
                  value="trends"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white px-6 py-3 text-base font-medium"
                >
                  Trends & Insights
                </TabsTrigger>
              </TabsList>

              <TabsContent value="departments" className="space-y-6">
                <Card className="bg-white border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-2xl font-bold text-black">Department Performance</CardTitle>
                    <CardDescription className="text-lg text-gray-600">
                      Compare performance across different departments
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-6">
                      {reportData.departments.map((dept, index) => (
                        <div
                          key={index}
                          className="p-6 border border-gray-200 rounded-xl hover:bg-green-50 transition-colors"
                        >
                          <div className="flex items-center justify-between mb-4">
                            <div>
                              <h4 className="font-semibold text-black text-lg">{dept.name}</h4>
                              <p className="text-gray-600 text-base">{dept.students} students</p>
                            </div>
                            <div className="flex items-center space-x-2">
                              {dept.trend === "up" ? (
                                <TrendingUp className="h-5 w-5 text-green-600" />
                              ) : (
                                <TrendingDown className="h-5 w-5 text-red-600" />
                              )}
                              <Badge
                                className={
                                  dept.trend === "up"
                                    ? "bg-green-600 text-white px-3 py-1"
                                    : "bg-red-600 text-white px-3 py-1"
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
                            <div className="flex items-center justify-center">
                              <Button
                                variant="outline"
                                className="border-green-600 text-green-600 hover:bg-green-50 px-6 py-2"
                              >
                                <FileText className="h-4 w-4 mr-2" />
                                View Details
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="supervisors" className="space-y-6">
                <Card className="bg-white border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-2xl font-bold text-black">Supervisor Performance</CardTitle>
                    <CardDescription className="text-lg text-gray-600">
                      Analyze supervisor effectiveness and student outcomes
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-6">
                      {reportData.supervisors.map((supervisor, index) => (
                        <div
                          key={index}
                          className="p-6 border border-gray-200 rounded-xl hover:bg-green-50 transition-colors"
                        >
                          <div className="flex items-center justify-between mb-4">
                            <div>
                              <h4 className="font-semibold text-black text-lg">{supervisor.name}</h4>
                              <p className="text-gray-600 text-base">
                                {supervisor.department} • {supervisor.students} students
                              </p>
                            </div>
                            <Badge
                              className={
                                supervisor.completionRate >= 80
                                  ? "bg-green-600 text-white px-3 py-1"
                                  : supervisor.completionRate >= 70
                                    ? "bg-yellow-600 text-white px-3 py-1"
                                    : "bg-red-600 text-white px-3 py-1"
                              }
                            >
                              {supervisor.completionRate >= 80
                                ? "Excellent"
                                : supervisor.completionRate >= 70
                                  ? "Good"
                                  : "Needs Improvement"}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
                            <div>
                              <div className="text-center">
                                <div className="text-2xl font-bold text-black">{supervisor.avgProgress}%</div>
                                <div className="text-gray-600 text-sm">Avg Progress</div>
                              </div>
                            </div>
                            <div>
                              <div className="text-center">
                                <div className="text-2xl font-bold text-black">{supervisor.completionRate}%</div>
                                <div className="text-gray-600 text-sm">Completion Rate</div>
                              </div>
                            </div>
                            <div>
                              <div className="text-center">
                                <div className="text-2xl font-bold text-black">{supervisor.responseTime}</div>
                                <div className="text-gray-600 text-sm">Response Time</div>
                              </div>
                            </div>
                            <div className="flex items-center justify-center">
                              <Button
                                variant="outline"
                                className="border-green-600 text-green-600 hover:bg-green-50 px-6 py-2"
                              >
                                <Users className="h-4 w-4 mr-2" />
                                View Students
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="trends" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card className="bg-white border-0 shadow-lg">
                    <CardHeader>
                      <CardTitle className="text-xl font-bold text-black">Monthly Progress Trends</CardTitle>
                      <CardDescription className="text-gray-600">
                        Track completion and enrollment trends over time
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="h-64 bg-gray-50 rounded-xl flex items-center justify-center border-2 border-dashed border-gray-300">
                        <div className="text-center">
                          <BarChart3 className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                          <h3 className="text-lg font-semibold text-gray-700 mb-2">Progress Chart</h3>
                          <p className="text-gray-600">Monthly progress visualization would be here</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white border-0 shadow-lg">
                    <CardHeader>
                      <CardTitle className="text-xl font-bold text-black">Department Distribution</CardTitle>
                      <CardDescription className="text-gray-600">
                        Student distribution across departments
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="h-64 bg-gray-50 rounded-xl flex items-center justify-center border-2 border-dashed border-gray-300">
                        <div className="text-center">
                          <PieChart className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                          <h3 className="text-lg font-semibold text-gray-700 mb-2">Distribution Chart</h3>
                          <p className="text-gray-600">Department distribution pie chart would be here</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Card className="bg-white border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-xl font-bold text-black">Key Insights</CardTitle>
                    <CardDescription className="text-gray-600">
                      Important trends and recommendations based on data analysis
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="p-4 bg-green-50 rounded-xl border border-green-200">
                        <div className="flex items-center space-x-3 mb-3">
                          <div className="p-2 bg-green-100 rounded-full">
                            <TrendingUp className="h-5 w-5 text-green-600" />
                          </div>
                          <h4 className="font-semibold text-green-800">Positive Trend</h4>
                        </div>
                        <p className="text-green-700">
                          Overall completion rates have improved by 15% compared to last semester, with Computer Science
                          leading the improvement.
                        </p>
                      </div>

                      <div className="p-4 bg-yellow-50 rounded-xl border border-yellow-200">
                        <div className="flex items-center space-x-3 mb-3">
                          <div className="p-2 bg-yellow-100 rounded-full">
                            <AlertTriangle className="h-5 w-5 text-yellow-600" />
                          </div>
                          <h4 className="font-semibold text-yellow-800">Area for Improvement</h4>
                        </div>
                        <p className="text-yellow-700">
                          Chemistry department shows declining trends. Consider additional support or resource
                          allocation.
                        </p>
                      </div>

                      <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
                        <div className="flex items-center space-x-3 mb-3">
                          <div className="p-2 bg-blue-100 rounded-full">
                            <Users className="h-5 w-5 text-blue-600" />
                          </div>
                          <h4 className="font-semibold text-blue-800">Supervisor Performance</h4>
                        </div>
                        <p className="text-blue-700">
                          Dr. Emily Rodriguez shows exceptional performance with 92% completion rate and fastest
                          response times.
                        </p>
                      </div>

                      <div className="p-4 bg-purple-50 rounded-xl border border-purple-200">
                        <div className="flex items-center space-x-3 mb-3">
                          <div className="p-2 bg-purple-100 rounded-full">
                            <Calendar className="h-5 w-5 text-purple-600" />
                          </div>
                          <h4 className="font-semibold text-purple-800">Seasonal Pattern</h4>
                        </div>
                        <p className="text-purple-700">
                          March shows highest completion rates, suggesting optimal timing for milestone deadlines.
                        </p>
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
