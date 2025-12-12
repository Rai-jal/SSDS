"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  GraduationCap,
  Users,
  BookOpen,
  TrendingUp,
  Plus,
  Search,
  Download,
  Eye,
  Edit,
  Trash2,
  UserPlus,
  CheckCircle,
  AlertCircle,
} from "lucide-react"
import { AdminSidebar } from "@/components/admin-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { showToast, dashboardActions } from "@/lib/dashboard-utils"
import { AuthGuard } from "@/components/auth-guard"

export default function AdminDashboard() {
  const [searchTerm, setSearchTerm] = useState("")
  const [departmentFilter, setDepartmentFilter] = useState("all")
  const [isLoading, setIsLoading] = useState(false)
  const [activeTab, setActiveTab] = useState("supervisors")

  /* ──────────────────────────  MOCK DATA  ────────────────────────── */
  const [stats, setStats] = useState({
    totalStudents: 245,
    totalSupervisors: 32,
    activeProjects: 189,
    completionRate: 87,
  })

  const [supervisors, setSupervisors] = useState([
    {
      id: 1,
      name: "Dr. Sarah Johnson",
      department: "Computer Science",
      students: 8,
      email: "s.johnson@cu.sl",
      status: "active",
    },
    {
      id: 2,
      name: "Prof. Michael Kamara",
      department: "Engineering",
      students: 12,
      email: "m.kamara@cu.sl",
      status: "active",
    },
    {
      id: 3,
      name: "Dr. Emily Bangura",
      department: "Biology",
      students: 6,
      email: "e.bangura@cu.sl",
      status: "inactive",
    },
  ])

  const [students, setStudents] = useState([
    {
      id: 1,
      name: "Alice Koroma",
      studentId: "CU2024001",
      supervisor: "Dr. Sarah Johnson",
      progress: 75,
      status: "on-track",
    },
    {
      id: 2,
      name: "Bob Sesay",
      studentId: "CU2024002",
      supervisor: "Prof. Michael Kamara",
      progress: 45,
      status: "behind",
    },
    {
      id: 3,
      name: "Carol Turay",
      studentId: "CU2024003",
      supervisor: "Dr. Emily Bangura",
      progress: 90,
      status: "ahead",
    },
  ])

  // Filter supervisors based on search and department
  const filteredSupervisors = supervisors.filter(sv => {
    const matchesSearch = sv.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         sv.email.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesDepartment = departmentFilter === "all" || 
                             sv.department.toLowerCase().replace(/\s/g, "-") === departmentFilter
    return matchesSearch && matchesDepartment
  })

  // Handle export reports
  const handleExportReports = async () => {
    setIsLoading(true)
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      // Create and download CSV file
      const csvContent = `Name,Department,Students,Email,Status\n${supervisors.map(sv => 
        `${sv.name},${sv.department},${sv.students},${sv.email},${sv.status}`
      ).join('\n')}`
      
      const blob = new Blob([csvContent], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'supervisors-report.csv'
      a.click()
      window.URL.revokeObjectURL(url)
      
      showToast("Report exported", "Supervisors report has been downloaded successfully")
    } finally {
      setIsLoading(false)
    }
  }

  // Handle add user
  const handleAddUser = () => {
    showToast("Add User", "Redirecting to user creation form...")
    // In a real app, this would open a modal or navigate to a form
  }

  // Handle add supervisor
  const handleAddSupervisor = () => {
    showToast("Add Supervisor", "Opening supervisor creation form...")
    // In a real app, this would open a modal
  }

  // Handle add student
  const handleAddStudent = () => {
    showToast("Add Student", "Opening student registration form...")
    // In a real app, this would open a modal
  }

  // Handle view supervisor
  const handleViewSupervisor = (supervisor: any) => {
    showToast("View Supervisor", `Viewing details for ${supervisor.name}`)
    // In a real app, this would open a modal or navigate to supervisor details
  }

  // Handle edit supervisor
  const handleEditSupervisor = (supervisor: any) => {
    showToast("Edit Supervisor", `Editing ${supervisor.name}'s information`)
    // In a real app, this would open an edit modal
  }

  // Handle delete supervisor
  const handleDeleteSupervisor = async (supervisor: any) => {
    if (confirm(`Are you sure you want to delete ${supervisor.name}?`)) {
      setIsLoading(true)
      try {
        // Simulate API call
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        setSupervisors(prev => prev.filter(s => s.id !== supervisor.id))
        setStats(prev => ({ ...prev, totalSupervisors: prev.totalSupervisors - 1 }))
        
        showToast("Supervisor deleted", `${supervisor.name} has been removed successfully`)
      } finally {
        setIsLoading(false)
      }
    }
  }

  // Handle view student
  const handleViewStudent = (student: any) => {
    showToast("View Student", `Viewing details for ${student.name}`)
    // In a real app, this would open a modal or navigate to student details
  }

  // Handle edit student
  const handleEditStudent = (student: any) => {
    showToast("Edit Student", `Editing ${student.name}'s information`)
    // In a real app, this would open an edit modal
  }

  // Handle toggle supervisor status
  const handleToggleSupervisorStatus = async (supervisor: any) => {
    setIsLoading(true)
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 800))
      
      setSupervisors(prev => prev.map(s => 
        s.id === supervisor.id 
          ? { ...s, status: s.status === "active" ? "inactive" : "active" }
          : s
      ))
      
      const newStatus = supervisor.status === "active" ? "inactive" : "active"
      showToast("Status updated", `${supervisor.name} is now ${newStatus}`)
    } finally {
      setIsLoading(false)
    }
  }

  /* ──────────────────────────  RENDER  ────────────────────────── */
  return (
    <AuthGuard>
      <SidebarProvider>
        <div className="flex h-screen bg-gradient-to-br from-gray-50 to-green-50">
          {/* ───── Sidebar ───── */}
          <AdminSidebar />

          {/* ───── Main Area ───── */}
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* Header */}
            <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 px-6 py-6 shadow-sm">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <SidebarTrigger className="-ml-1" />
                  <div>
                    <h1 className="mb-2 text-3xl font-bold text-black">Admin Dashboard</h1>
                    <p className="text-lg text-gray-600">Central University</p>
                  </div>
                </div>

                <div className="flex flex-col items-stretch space-y-3 sm:flex-row sm:items-center sm:space-y-0 sm:space-x-4">
                  <Button 
                    onClick={handleExportReports} 
                    disabled={isLoading}
                    className="bg-green-600 text-white hover:bg-green-700"
                  >
                    {isLoading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Exporting...
                      </>
                    ) : (
                      <>
                        <Download className="mr-2 h-5 w-5" />
                        Export Reports
                      </>
                    )}
                  </Button>
                  <Button 
                    onClick={handleAddUser}
                    className="bg-black text-white hover:bg-gray-800"
                  >
                    <UserPlus className="mr-2 h-5 w-5" />
                    Add User
                  </Button>
                </div>
              </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 overflow-auto p-6">
              {/* ───── Stats Cards ───── */}
              <div className="mb-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    title: "Total Students",
                    icon: <GraduationCap className="h-6 w-6 text-green-600" />,
                    value: stats.totalStudents,
                    subtitle: "+12% from last month",
                  },
                  {
                    title: "Supervisors",
                    icon: <Users className="h-6 w-6 text-green-600" />,
                    value: stats.totalSupervisors,
                    subtitle: "+2 new this month",
                  },
                  {
                    title: "Active Projects",
                    icon: <BookOpen className="h-6 w-6 text-green-600" />,
                    value: stats.activeProjects,
                    subtitle: "77% of total students",
                  },
                  {
                    title: "Completion Rate",
                    icon: <TrendingUp className="h-6 w-6 text-green-600" />,
                    value: `${stats.completionRate}%`,
                    subtitle: "+5% from last year",
                  },
                ].map(({ title, icon, value, subtitle }) => (
                  <Card key={title} className="bg-white border-0 shadow-lg transition-all duration-300 hover:shadow-xl">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                      <CardTitle className="text-base font-semibold text-gray-700">{title}</CardTitle>
                      <div className="rounded-full bg-green-100 p-3">{icon}</div>
                    </CardHeader>
                    <CardContent>
                      <div className="mb-1 text-3xl font-bold text-black">{value}</div>
                      <p className="text-sm font-medium text-green-600">{subtitle}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* ───── Management Tabs ───── */}
              <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
                <TabsList className="rounded-xl border border-gray-200 bg-white p-1 shadow-sm">
                  {["supervisors", "students", "reports", "settings"].map((tab) => (
                    <TabsTrigger
                      key={tab}
                      value={tab}
                      className="px-6 py-3 text-base font-medium data-[state=active]:bg-green-600 data-[state=active]:text-white"
                    >
                      {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </TabsTrigger>
                  ))}
                </TabsList>

                {/* ───── Supervisors Tab ───── */}
                <TabsContent value="supervisors" className="space-y-6">
                  <Card className="bg-white border-0 shadow-lg">
                    <CardHeader className="pb-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="mb-2 text-2xl font-bold text-black">Supervisor Management</CardTitle>
                          <CardDescription className="text-lg text-gray-600">
                            Manage supervisors and their assignments
                          </CardDescription>
                        </div>

                        <Button 
                          onClick={handleAddSupervisor}
                          className="bg-green-600 text-white hover:bg-green-700"
                        >
                          <Plus className="mr-2 h-5 w-5" />
                          Add Supervisor
                        </Button>
                      </div>

                      {/* Search & Filter */}
                      <div className="mt-6 flex flex-col space-y-4 sm:flex-row sm:items-center sm:space-y-0 sm:space-x-4">
                        <div className="relative flex-1">
                          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 transform text-gray-400" />
                          <Input
                            placeholder="Search supervisors..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="py-3 pl-12 text-base focus:border-green-500 focus:ring-green-500"
                          />
                        </div>

                        <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                          <SelectTrigger className="w-full py-3 focus:border-green-500 focus:ring-green-500 sm:w-48">
                            <SelectValue placeholder="Filter by department" />
                          </SelectTrigger>
                          <SelectContent>
                            {["All Departments", "Computer Science", "Engineering", "Biology"].map((dept) => (
                              <SelectItem key={dept} value={dept.toLowerCase().replace(/\s/g, "-") || "all"}>
                                {dept}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </CardHeader>

                    {/* Table */}
                    <CardContent>
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow className="border-gray-200">
                              {["Name", "Department", "Students", "Email", "Status", "Actions"].map((head) => (
                                <TableHead key={head} className="py-4 text-base font-semibold text-black">
                                  {head}
                                </TableHead>
                              ))}
                            </TableRow>
                          </TableHeader>

                          <TableBody>
                            {filteredSupervisors.map((sv) => (
                              <TableRow key={sv.id} className="border-gray-100 transition-colors hover:bg-green-50">
                                <TableCell className="py-4 font-medium text-black">{sv.name}</TableCell>
                                <TableCell className="py-4 text-gray-700">{sv.department}</TableCell>
                                <TableCell className="py-4 text-gray-700">{sv.students}</TableCell>
                                <TableCell className="py-4 text-gray-700">{sv.email}</TableCell>
                                <TableCell className="py-4">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleToggleSupervisorStatus(sv)}
                                    disabled={isLoading}
                                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                                      sv.status === "active" 
                                        ? "bg-green-100 text-green-800 hover:bg-green-200" 
                                        : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                                    }`}
                                  >
                                    {sv.status === "active" ? (
                                      <CheckCircle className="h-3 w-3 mr-1" />
                                    ) : (
                                      <AlertCircle className="h-3 w-3 mr-1" />
                                    )}
                                    {sv.status}
                                  </Button>
                                </TableCell>
                                <TableCell className="py-4">
                                  <div className="flex items-center space-x-2">
                                    <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      onClick={() => handleViewSupervisor(sv)}
                                      className="hover:bg-green-100 hover:text-green-700"
                                    >
                                      <Eye className="h-4 w-4" />
                                    </Button>
                                    <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      onClick={() => handleEditSupervisor(sv)}
                                      className="hover:bg-green-100 hover:text-green-700"
                                    >
                                      <Edit className="h-4 w-4" />
                                    </Button>
                                    <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      onClick={() => handleDeleteSupervisor(sv)}
                                      disabled={isLoading}
                                      className="hover:bg-red-100 hover:text-red-700"
                                    >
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
                </TabsContent>

                {/* ───── Students Tab ───── */}
                <TabsContent value="students" className="space-y-6">
                  <Card className="bg-white border-0 shadow-lg">
                    <CardHeader className="pb-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="mb-2 text-2xl font-bold text-black">Student Management</CardTitle>
                          <CardDescription className="text-lg text-gray-600">
                            Monitor student progress and assignments
                          </CardDescription>
                        </div>

                        <Button 
                          onClick={handleAddStudent}
                          className="bg-green-600 text-white hover:bg-green-700"
                        >
                          <Plus className="mr-2 h-5 w-5" />
                          Add Student
                        </Button>
                      </div>
                    </CardHeader>

                    {/* Students Table */}
                    <CardContent>
                      <Table>
                        <TableHeader>
                          <TableRow className="border-gray-200">
                            {["Name", "Student ID", "Supervisor", "Progress", "Status", "Actions"].map((head) => (
                              <TableHead key={head} className="py-4 text-base font-semibold text-black">
                                {head}
                              </TableHead>
                            ))}
                          </TableRow>
                        </TableHeader>

                        <TableBody>
                          {students.map((st) => (
                            <TableRow key={st.id} className="border-gray-100 transition-colors hover:bg-green-50">
                              <TableCell className="py-4 font-medium text-black">{st.name}</TableCell>
                              <TableCell className="py-4 text-gray-700">{st.studentId}</TableCell>
                              <TableCell className="py-4 text-gray-700">{st.supervisor}</TableCell>
                              <TableCell className="py-4">
                                <div className="flex items-center space-x-3">
                                  <div className="h-3 w-20 rounded-full bg-gray-200">
                                    <div
                                      className="h-3 rounded-full bg-green-600 transition-all duration-300"
                                      style={{ width: `${st.progress}%` }}
                                    />
                                  </div>
                                  <span className="text-sm font-medium text-black">{st.progress}%</span>
                                </div>
                              </TableCell>
                              <TableCell className="py-4">
                                <Badge
                                  variant={
                                    st.status === "on-track"
                                      ? "default"
                                      : st.status === "ahead"
                                        ? "secondary"
                                        : "destructive"
                                  }
                                  className={
                                    st.status === "on-track"
                                      ? "bg-green-600 text-white"
                                      : st.status === "ahead"
                                        ? "bg-blue-600 text-white"
                                        : "bg-red-600 text-white"
                                  }
                                >
                                  {st.status}
                                </Badge>
                              </TableCell>
                              <TableCell className="py-4">
                                <div className="flex items-center space-x-2">
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    onClick={() => handleViewStudent(st)}
                                    className="hover:bg-green-100 hover:text-green-700"
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    onClick={() => handleEditStudent(st)}
                                    className="hover:bg-green-100 hover:text-green-700"
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ───── Reports Tab ───── */}
                <TabsContent value="reports">
                  <Card className="bg-white border-0 shadow-lg">
                    <CardHeader>
                      <CardTitle className="text-xl font-bold text-black">Reports & Analytics</CardTitle>
                      <CardDescription className="text-gray-600">
                        Generate and view detailed analytics reports
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Button 
                          onClick={handleExportReports}
                          disabled={isLoading}
                          className="h-32 flex flex-col items-center justify-center space-y-2 bg-green-50 hover:bg-green-100 border-2 border-dashed border-green-300"
                        >
                          <Download className="h-8 w-8 text-green-600" />
                          <span className="font-semibold text-green-800">Export All Data</span>
                          <span className="text-sm text-green-600">Download comprehensive reports</span>
                        </Button>
                        
                        <Button 
                          onClick={() => showToast("Coming Soon", "Advanced analytics dashboard will be available soon")}
                          className="h-32 flex flex-col items-center justify-center space-y-2 bg-blue-50 hover:bg-blue-100 border-2 border-dashed border-blue-300"
                        >
                          <TrendingUp className="h-8 w-8 text-blue-600" />
                          <span className="font-semibold text-blue-800">Analytics Dashboard</span>
                          <span className="text-sm text-blue-600">View detailed insights</span>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ───── Settings Tab ───── */}
                <TabsContent value="settings">
                  <Card className="bg-white border-0 shadow-lg">
                    <CardHeader>
                      <CardTitle className="text-xl font-bold text-black">System Settings</CardTitle>
                      <CardDescription className="text-gray-600">Configure platform preferences and system settings</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Button 
                          onClick={() => showToast("Coming Soon", "User management settings will be available soon")}
                          className="h-32 flex flex-col items-center justify-center space-y-2 bg-purple-50 hover:bg-purple-100 border-2 border-dashed border-purple-300"
                        >
                          <Users className="h-8 w-8 text-purple-600" />
                          <span className="font-semibold text-purple-800">User Management</span>
                          <span className="text-sm text-purple-600">Manage user roles and permissions</span>
                        </Button>
                        
                        <Button 
                          onClick={() => showToast("Coming Soon", "System configuration will be available soon")}
                          className="h-32 flex flex-col items-center justify-center space-y-2 bg-orange-50 hover:bg-orange-100 border-2 border-dashed border-orange-300"
                        >
                          <BookOpen className="h-8 w-8 text-orange-600" />
                          <span className="font-semibold text-orange-800">System Config</span>
                          <span className="text-sm text-orange-600">Configure system parameters</span>
                        </Button>
                      </div>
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
