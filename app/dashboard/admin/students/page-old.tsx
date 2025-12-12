"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Search,
  Plus,
  Eye,
  Edit,
  Trash2,
  Download,
  Filter,
  GraduationCap,
  Clock,
  CheckCircle,
  AlertTriangle,
} from "lucide-react"
import { AdminSidebar } from "@/components/admin-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"

export default function AdminStudentsPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterDepartment, setFilterDepartment] = useState("all")

  // Mock data
  const students = [
    {
      id: 1,
      name: "Alice Smith",
      studentId: "CS2024001",
      email: "alice.smith@student.edu",
      department: "Computer Science",
      supervisor: "Dr. Sarah Johnson",
      project: "Machine Learning in Healthcare",
      progress: 75,
      status: "on-track",
      enrollmentDate: "2024-01-15",
      expectedCompletion: "2024-12-15",
      avatar: "/placeholder.svg?height=40&width=40",
    },
    {
      id: 2,
      name: "Bob Wilson",
      studentId: "ENG2024002",
      email: "bob.wilson@student.edu",
      department: "Engineering",
      supervisor: "Prof. Michael Chen",
      project: "Blockchain Security Analysis",
      progress: 45,
      status: "behind",
      enrollmentDate: "2024-01-20",
      expectedCompletion: "2024-12-20",
      avatar: "/placeholder.svg?height=40&width=40",
    },
    {
      id: 3,
      name: "Carol Davis",
      studentId: "BIO2024003",
      email: "carol.davis@student.edu",
      department: "Biology",
      supervisor: "Dr. Emily Rodriguez",
      project: "AI Ethics Framework",
      progress: 90,
      status: "ahead",
      enrollmentDate: "2024-01-10",
      expectedCompletion: "2024-11-10",
      avatar: "/placeholder.svg?height=40&width=40",
    },
    {
      id: 4,
      name: "David Brown",
      studentId: "PHY2024004",
      email: "david.brown@student.edu",
      department: "Physics",
      supervisor: "Dr. James Wilson",
      project: "Quantum Computing Applications",
      progress: 60,
      status: "on-track",
      enrollmentDate: "2024-02-01",
      expectedCompletion: "2025-01-01",
      avatar: "/placeholder.svg?height=40&width=40",
    },
    {
      id: 5,
      name: "Emma Johnson",
      studentId: "CHEM2024005",
      email: "emma.johnson@student.edu",
      department: "Chemistry",
      supervisor: "Dr. Lisa Anderson",
      project: "Green Chemistry Solutions",
      progress: 30,
      status: "behind",
      enrollmentDate: "2024-02-15",
      expectedCompletion: "2025-02-15",
      avatar: "/placeholder.svg?height=40&width=40",
    },
  ]

  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.studentId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.project.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = filterStatus === "all" || student.status === filterStatus
    const matchesDepartment = filterDepartment === "all" || student.department === filterDepartment

    return matchesSearch && matchesStatus && matchesDepartment
  })

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "on-track":
        return <CheckCircle className="h-5 w-5 text-green-600" />
      case "ahead":
        return <CheckCircle className="h-5 w-5 text-blue-600" />
      case "behind":
        return <AlertTriangle className="h-5 w-5 text-red-600" />
      default:
        return <Clock className="h-5 w-5 text-gray-400" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "on-track":
        return "bg-green-600 text-white"
      case "ahead":
        return "bg-blue-600 text-white"
      case "behind":
        return "bg-red-600 text-white"
      default:
        return "bg-gray-200 text-gray-700"
    }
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
                <h1 className="text-3xl font-bold text-black mb-2">Student Management</h1>
                <p className="text-lg text-gray-600">Manage all students and their dissertation progress</p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
                <Button className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-base font-medium">
                  <Download className="h-5 w-5 mr-2" />
                  Export Data
                </Button>
                <Button className="bg-black hover:bg-gray-800 text-white px-6 py-3 text-base font-medium">
                  <Plus className="h-5 w-5 mr-2" />
                  Add Student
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
                  <CardTitle className="text-base font-semibold text-gray-700">Total Students</CardTitle>
                  <div className="p-3 bg-green-100 rounded-full">
                    <GraduationCap className="h-6 w-6 text-green-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black mb-1">{students.length}</div>
                  <p className="text-sm text-green-600 font-medium">Active dissertations</p>
                </CardContent>
              </Card>

              <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base font-semibold text-gray-700">On Track</CardTitle>
                  <div className="p-3 bg-green-100 rounded-full">
                    <CheckCircle className="h-6 w-6 text-green-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black mb-1">
                    {students.filter((s) => s.status === "on-track").length}
                  </div>
                  <p className="text-sm text-green-600 font-medium">Meeting deadlines</p>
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
                  <div className="text-3xl font-bold text-black mb-1">
                    {students.filter((s) => s.status === "behind").length}
                  </div>
                  <p className="text-sm text-red-600 font-medium">Need attention</p>
                </CardContent>
              </Card>

              <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base font-semibold text-gray-700">Ahead of Schedule</CardTitle>
                  <div className="p-3 bg-blue-100 rounded-full">
                    <CheckCircle className="h-6 w-6 text-blue-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black mb-1">
                    {students.filter((s) => s.status === "ahead").length}
                  </div>
                  <p className="text-sm text-blue-600 font-medium">Excellent progress</p>
                </CardContent>
              </Card>
            </div>

            {/* Filters and Search */}
            <Card className="bg-white border-0 shadow-lg mb-8">
              <CardHeader className="pb-6">
                <CardTitle className="text-2xl font-bold text-black">Filter Students</CardTitle>
                <CardDescription className="text-lg text-gray-600">
                  Search and filter students by various criteria
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <Input
                      placeholder="Search students..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-12 py-3 text-base border-gray-300 focus:border-green-500 focus:ring-green-500"
                    />
                  </div>

                  <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger className="py-3 border-gray-300 focus:border-green-500 focus:ring-green-500">
                      <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="on-track">On Track</SelectItem>
                      <SelectItem value="ahead">Ahead</SelectItem>
                      <SelectItem value="behind">Behind</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={filterDepartment} onValueChange={setFilterDepartment}>
                    <SelectTrigger className="py-3 border-gray-300 focus:border-green-500 focus:ring-green-500">
                      <SelectValue placeholder="Filter by department" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Departments</SelectItem>
                      <SelectItem value="Computer Science">Computer Science</SelectItem>
                      <SelectItem value="Engineering">Engineering</SelectItem>
                      <SelectItem value="Biology">Biology</SelectItem>
                      <SelectItem value="Physics">Physics</SelectItem>
                      <SelectItem value="Chemistry">Chemistry</SelectItem>
                    </SelectContent>
                  </Select>

                  <Button className="bg-green-600 hover:bg-green-700 text-white py-3 text-base font-medium">
                    <Filter className="h-5 w-5 mr-2" />
                    Apply Filters
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Students Table */}
            <Card className="bg-white border-0 shadow-lg">
              <CardHeader className="pb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl font-bold text-black">
                      Students ({filteredStudents.length})
                    </CardTitle>
                    <CardDescription className="text-lg text-gray-600">
                      Detailed view of all students and their progress
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-gray-200">
                        <TableHead className="text-black font-semibold text-base py-4">Student</TableHead>
                        <TableHead className="text-black font-semibold text-base py-4">Project</TableHead>
                        <TableHead className="text-black font-semibold text-base py-4">Supervisor</TableHead>
                        <TableHead className="text-black font-semibold text-base py-4">Progress</TableHead>
                        <TableHead className="text-black font-semibold text-base py-4">Status</TableHead>
                        <TableHead className="text-black font-semibold text-base py-4">Department</TableHead>
                        <TableHead className="text-black font-semibold text-base py-4">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredStudents.map((student) => (
                        <TableRow key={student.id} className="border-gray-100 hover:bg-green-50 transition-colors">
                          <TableCell className="py-4">
                            <div className="flex items-center space-x-4">
                              <Avatar className="h-12 w-12">
                                <AvatarImage src={student.avatar || "/placeholder.svg"} alt={student.name} />
                                <AvatarFallback className="bg-green-100 text-green-700 font-semibold">
                                  {student.name
                                    .split(" ")
                                    .map((n) => n[0])
                                    .join("")}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <div className="font-semibold text-black text-base">{student.name}</div>
                                <div className="text-gray-600 text-sm">{student.studentId}</div>
                                <div className="text-gray-500 text-sm">{student.email}</div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="max-w-xs">
                              <div className="font-medium text-black text-base truncate">{student.project}</div>
                              <div className="text-gray-600 text-sm">Expected: {student.expectedCompletion}</div>
                            </div>
                          </TableCell>
                          <TableCell className="text-gray-700 py-4 text-base">{student.supervisor}</TableCell>
                          <TableCell className="py-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-20 bg-gray-200 rounded-full h-3">
                                <div
                                  className="bg-green-600 h-3 rounded-full transition-all duration-300"
                                  style={{ width: `${student.progress}%` }}
                                ></div>
                              </div>
                              <span className="text-sm font-medium text-black min-w-[3rem]">{student.progress}%</span>
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="flex items-center space-x-2">
                              {getStatusIcon(student.status)}
                              <Badge className={`${getStatusColor(student.status)} px-3 py-1`}>{student.status}</Badge>
                            </div>
                          </TableCell>
                          <TableCell className="text-gray-700 py-4 text-base">{student.department}</TableCell>
                          <TableCell className="py-4">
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
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </main>
        </div>
      </div>
    </SidebarProvider>
  )
}
