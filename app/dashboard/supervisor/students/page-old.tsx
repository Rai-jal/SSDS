"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Search,
  Plus,
  Eye,
  MessageSquare,
  Calendar,
  FileText,
  Clock,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
} from "lucide-react"
import { SupervisorSidebar } from "@/components/supervisor-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"

export default function SupervisorStudentsPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")

  const students = [
    {
      id: 1,
      name: "Alice Smith",
      studentId: "CS2024001",
      email: "alice.smith@student.edu",
      avatar: "/placeholder.svg?height=40&width=40",
      project: "Machine Learning in Healthcare",
      progress: 75,
      status: "on-track",
      lastSubmission: "2 days ago",
      nextMeeting: "Tomorrow, 2:00 PM",
      joinDate: "Sep 2023",
      year: "Final Year",
      department: "Computer Science",
    },
    {
      id: 2,
      name: "Bob Wilson",
      studentId: "CS2024002",
      email: "bob.wilson@student.edu",
      avatar: "/placeholder.svg?height=40&width=40",
      project: "Blockchain Security Analysis",
      progress: 45,
      status: "behind",
      lastSubmission: "1 week ago",
      nextMeeting: "Friday, 10:00 AM",
      joinDate: "Sep 2023",
      year: "Final Year",
      department: "Computer Science",
    },
    {
      id: 3,
      name: "Carol Davis",
      studentId: "CS2024003",
      email: "carol.davis@student.edu",
      avatar: "/placeholder.svg?height=40&width=40",
      project: "AI Ethics Framework",
      progress: 90,
      status: "ahead",
      lastSubmission: "Yesterday",
      nextMeeting: "Next Monday, 3:00 PM",
      joinDate: "Sep 2023",
      year: "Final Year",
      department: "Computer Science",
    },
    {
      id: 4,
      name: "David Chen",
      studentId: "CS2024004",
      email: "david.chen@student.edu",
      avatar: "/placeholder.svg?height=40&width=40",
      project: "Quantum Computing Applications",
      progress: 60,
      status: "on-track",
      lastSubmission: "3 days ago",
      nextMeeting: "Next Tuesday, 1:00 PM",
      joinDate: "Sep 2023",
      year: "Final Year",
      department: "Computer Science",
    },
  ]

  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.project.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.studentId.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesFilter = filterStatus === "all" || student.status === filterStatus
    return matchesSearch && matchesFilter
  })

  return (
    <SidebarProvider>
      <div className="flex h-screen bg-gradient-to-br from-gray-50 to-green-50">
        <SupervisorSidebar />

        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <header className="bg-white/80 backdrop-blur-sm border-b border-green-100 px-6 py-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex items-center gap-3">
                <SidebarTrigger className="-ml-1" />
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">My Students</h1>
                  <p className="text-lg text-gray-600">Manage and monitor your supervised students</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
                <Button className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-200">
                  <Plus className="h-5 w-5 mr-2" />
                  Add Student
                </Button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-auto p-6">
            {/* Stats Overview */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-lg font-semibold text-gray-700">Total Students</CardTitle>
                  <div className="p-3 bg-green-100 rounded-full">
                    <TrendingUp className="h-6 w-6 text-green-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gray-900">{students.length}</div>
                  <p className="text-base text-green-600 font-medium">Active supervisions</p>
                </CardContent>
              </Card>

              <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-lg font-semibold text-gray-700">On Track</CardTitle>
                  <div className="p-3 bg-green-100 rounded-full">
                    <CheckCircle className="h-6 w-6 text-green-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gray-900">{students.filter((s) => s.status === "on-track").length}</div>
                  <p className="text-base text-green-600 font-medium">Students progressing well</p>
                </CardContent>
              </Card>

              <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-lg font-semibold text-gray-700">Behind Schedule</CardTitle>
                  <div className="p-3 bg-red-100 rounded-full">
                    <AlertTriangle className="h-6 w-6 text-red-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gray-900">{students.filter((s) => s.status === "behind").length}</div>
                  <p className="text-base text-red-600 font-medium">Need attention</p>
                </CardContent>
              </Card>

              <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-lg font-semibold text-gray-700">Average Progress</CardTitle>
                  <div className="p-3 bg-green-100 rounded-full">
                    <TrendingUp className="h-6 w-6 text-green-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gray-900">
                    {Math.round(students.reduce((acc, s) => acc + s.progress, 0) / students.length)}%
                  </div>
                  <p className="text-base text-green-600 font-medium">Overall completion</p>
                </CardContent>
              </Card>
            </div>

            {/* Filters and Search */}
            <Card className="mb-8 bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <CardTitle className="text-2xl font-bold text-gray-900">Student Management</CardTitle>
                    <CardDescription className="text-lg text-gray-600">Monitor progress and manage your supervised students</CardDescription>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-4 sm:space-y-0 sm:space-x-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <Input
                      placeholder="Search students, projects, or IDs..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-12 h-12 text-base"
                    />
                  </div>
                  <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger className="w-full sm:w-64 h-12 text-base">
                      <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Students</SelectItem>
                      <SelectItem value="on-track">On Track</SelectItem>
                      <SelectItem value="behind">Behind Schedule</SelectItem>
                      <SelectItem value="ahead">Ahead of Schedule</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
            </Card>

            {/* Students Grid */}
            <Tabs defaultValue="grid" className="space-y-8">
              <TabsList className="grid w-full grid-cols-3 bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                <TabsTrigger value="grid" className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3">Grid View</TabsTrigger>
                <TabsTrigger value="list" className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3">List View</TabsTrigger>
                <TabsTrigger value="analytics" className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3">Analytics</TabsTrigger>
              </TabsList>

              <TabsContent value="grid" className="space-y-8">
                <div className="grid gap-8">
                  {filteredStudents.map((student) => (
                    <Card key={student.id} className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-6">
                            <Avatar className="h-16 w-16">
                              <AvatarImage src={student.avatar || "/placeholder.svg"} alt={student.name} />
                              <AvatarFallback className="text-lg">
                                {student.name
                                  .split(" ")
                                  .map((n) => n[0])
                                  .join("")}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <CardTitle className="text-2xl font-bold text-gray-900">{student.name}</CardTitle>
                              <CardDescription className="text-lg text-gray-600 mt-1">
                                {student.studentId} • {student.department}
                              </CardDescription>
                              <p className="text-base text-gray-600 mt-1">{student.email}</p>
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
                            className={`px-4 py-2 text-base font-semibold ${
                              student.status === "on-track" ? "bg-green-600 hover:bg-green-700" : ""
                            }`}
                          >
                            {student.status}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-6">
                          <div>
                            <h4 className="font-semibold text-lg text-gray-900 mb-3">{student.project}</h4>
                            <div className="flex justify-between text-base mb-3">
                              <span className="font-medium text-gray-700">Progress</span>
                              <span className="font-bold text-gray-900">{student.progress}%</span>
                            </div>
                            <Progress value={student.progress} className="h-3" />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-base">
                            <div className="flex items-center space-x-3">
                              <Clock className="h-5 w-5 text-gray-400" />
                              <span className="truncate">Last: {student.lastSubmission}</span>
                            </div>
                            <div className="flex items-center space-x-3">
                              <Calendar className="h-5 w-5 text-gray-400" />
                              <span className="truncate">Next: {student.nextMeeting}</span>
                              <span className="truncate">Next: {student.nextMeeting}</span>
                            </div>
                            <div className="flex items-center space-x-3">
                              <TrendingUp className="h-5 w-5 text-gray-400" />
                              <span className="truncate">Since: {student.joinDate}</span>
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-3">
                            <Button size="sm" className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white px-4 py-2 text-base font-semibold">
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </Button>
                            <Button size="sm" variant="outline" className="w-full sm:w-auto px-4 py-2 text-base border-green-200 hover:bg-green-50">
                              <MessageSquare className="h-4 w-4 mr-2" />
                              Message
                            </Button>
                            <Button size="sm" variant="outline" className="w-full sm:w-auto px-4 py-2 text-base border-green-200 hover:bg-green-50">
                              <Calendar className="h-4 w-4 mr-2" />
                              Schedule
                            </Button>
                            <Button size="sm" variant="outline" className="w-full sm:w-auto px-4 py-2 text-base border-green-200 hover:bg-green-50">
                              <FileText className="h-4 w-4 mr-2" />
                              Feedback
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="list" className="space-y-8">
                <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                  <CardContent className="p-0">
                    <div className="divide-y divide-green-100">
                      {filteredStudents.map((student) => (
                        <div key={student.id} className="p-6 hover:bg-green-50/50 transition-colors">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-6">
                              <Avatar className="h-12 w-12">
                                <AvatarImage src={student.avatar || "/placeholder.svg"} alt={student.name} />
                                <AvatarFallback>
                                  {student.name
                                    .split(" ")
                                    .map((n) => n[0])
                                    .join("")}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <h4 className="font-semibold text-lg text-gray-900">{student.name}</h4>
                                <p className="text-base text-gray-600">{student.project}</p>
                                <p className="text-sm text-gray-400">{student.studentId}</p>
                              </div>
                            </div>
                            <div className="flex items-center space-x-6">
                              <div className="text-right">
                                <div className="text-base font-semibold text-gray-900">{student.progress}%</div>
                                <Progress value={student.progress} className="w-24 h-3 mt-1" />
                              </div>
                              <Badge
                                variant={
                                  student.status === "on-track"
                                    ? "default"
                                    : student.status === "ahead"
                                      ? "secondary"
                                      : "destructive"
                                }
                                className={`px-3 py-1 text-base font-semibold ${
                                  student.status === "on-track" ? "bg-green-600 hover:bg-green-700" : ""
                                }`}
                              >
                                {student.status}
                              </Badge>
                              <div className="flex space-x-2">
                                <Button size="sm" variant="ghost" className="hover:bg-green-100 hover:text-green-700">
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button size="sm" variant="ghost" className="hover:bg-green-100 hover:text-green-700">
                                  <MessageSquare className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="analytics" className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                    <CardHeader>
                      <CardTitle className="text-2xl font-bold text-gray-900">Progress Distribution</CardTitle>
                      <CardDescription className="text-lg text-gray-600">Student progress breakdown</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-6">
                        <div className="flex justify-between items-center">
                          <span className="text-base font-medium text-gray-700">Ahead of Schedule</span>
                          <div className="flex items-center space-x-3">
                            <div className="w-24 bg-gray-200 rounded-full h-3">
                              <div className="bg-green-600 h-3 rounded-full" style={{ width: "25%" }}></div>
                            </div>
                            <span className="text-base font-semibold text-gray-900">1</span>
                          </div>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-base font-medium text-gray-700">On Track</span>
                          <div className="flex items-center space-x-3">
                            <div className="w-24 bg-gray-200 rounded-full h-3">
                              <div className="bg-green-600 h-3 rounded-full" style={{ width: "50%" }}></div>
                            </div>
                            <span className="text-base font-semibold text-gray-900">2</span>
                          </div>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-base font-medium text-gray-700">Behind Schedule</span>
                          <div className="flex items-center space-x-3">
                            <div className="w-24 bg-gray-200 rounded-full h-3">
                              <div className="bg-red-600 h-3 rounded-full" style={{ width: "25%" }}></div>
                            </div>
                            <span className="text-base font-semibold text-gray-900">1</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                    <CardHeader>
                      <CardTitle className="text-2xl font-bold text-gray-900">Supervision Metrics</CardTitle>
                      <CardDescription className="text-lg text-gray-600">Your supervision statistics</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-6">
                        <div className="flex justify-between">
                          <span className="text-base font-medium text-gray-700">Average Progress</span>
                          <span className="font-bold text-lg text-green-600">67.5%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-base font-medium text-gray-700">Meetings This Month</span>
                          <span className="font-bold text-lg text-green-600">12</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-base font-medium text-gray-700">Feedback Given</span>
                          <span className="font-bold text-lg text-green-600">28</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-base font-medium text-gray-700">Response Time</span>
                          <span className="font-bold text-lg text-green-600">2.3 days</span>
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
  )
}
