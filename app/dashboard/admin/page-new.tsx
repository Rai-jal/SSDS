"use client"

import { useState, useEffect } from "react"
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
  Loader2,
} from "lucide-react"
import { AdminSidebar } from "@/components/admin-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { AuthGuard } from "@/components/auth-guard"
import { AddUserDialog } from "@/components/admin/add-user-dialog"
import { EditUserDialog } from "@/components/admin/edit-user-dialog"
import { DeleteUserDialog } from "@/components/admin/delete-user-dialog"
import { useToast } from "@/components/ui/use-toast"

interface User {
  id: string
  email: string
  first_name: string
  last_name: string
  role: "admin" | "supervisor" | "student"
  department?: string
  student_id?: string
  is_active: boolean
  created_at: string
}

export default function AdminDashboard() {
  const { toast } = useToast()
  const [searchTerm, setSearchTerm] = useState("")
  const [departmentFilter, setDepartmentFilter] = useState("all")
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState("supervisors")
  
  // Dialog states
  const [addUserOpen, setAddUserOpen] = useState(false)
  const [editUserOpen, setEditUserOpen] = useState(false)
  const [deleteUserOpen, setDeleteUserOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)

  // Data states
  const [allUsers, setAllUsers] = useState<User[]>([])
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalSupervisors: 0,
    activeProjects: 0,
    completionRate: 0,
  })

  // Fetch users from API
  const fetchUsers = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/admin/users")
      if (!response.ok) {
        throw new Error("Failed to fetch users")
      }
      const users: User[] = await response.json()
      setAllUsers(users)

      // Calculate stats
      const students = users.filter((u) => u.role === "student" && u.is_active)
      const supervisors = users.filter((u) => u.role === "supervisor" && u.is_active)
      
      setStats({
        totalStudents: students.length,
        totalSupervisors: supervisors.length,
        activeProjects: 0, // TODO: Fetch from projects API
        completionRate: 0, // TODO: Calculate from projects
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to fetch users"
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
    fetchUsers()
  }, [])

  // Filter users based on active tab, search, and department
  const getFilteredUsers = () => {
    let filtered = allUsers.filter((user) => {
      // Filter by role based on active tab
      if (activeTab === "supervisors" && user.role !== "supervisor") return false
      if (activeTab === "students" && user.role !== "student") return false

      // Filter by search term
      const matchesSearch =
        user.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user.student_id && user.student_id.toLowerCase().includes(searchTerm.toLowerCase()))

      // Filter by department
      const matchesDepartment =
        departmentFilter === "all" ||
        (user.department && user.department.toLowerCase().replace(/\s/g, "-") === departmentFilter)

      return matchesSearch && matchesDepartment
    })

    return filtered
  }

  const filteredUsers = getFilteredUsers()

  // Handle CRUD operations
  const handleAddUser = () => {
    setAddUserOpen(true)
  }

  const handleEditUser = (user: User) => {
    setSelectedUser(user)
    setEditUserOpen(true)
  }

  const handleDeleteUser = (user: User) => {
    setSelectedUser(user)
    setDeleteUserOpen(true)
  }

  const handleViewUser = (user: User) => {
    // TODO: Navigate to user detail page or open view modal
    toast({
      title: "View User",
      description: `Viewing details for ${user.first_name} ${user.last_name}`,
    })
  }

  const handleToggleUserStatus = async (user: User) => {
    try {
      const response = await fetch("/api/admin/users", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: user.id,
          is_active: !user.is_active,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to update user status")
      }

      await fetchUsers()
      toast({
        title: "Status updated",
        description: `${user.first_name} ${user.last_name} is now ${!user.is_active ? "active" : "inactive"}`,
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to update user status"
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    }
  }

  const handleExportReports = async () => {
    setIsLoading(true)
    try {
      const csvContent = `Name,Email,Role,Department,Status\n${filteredUsers
        .map((user) =>
          `${user.first_name} ${user.last_name},${user.email},${user.role},${user.department || "N/A"},${user.is_active ? "active" : "inactive"}`
        )
        .join("\n")}`

      const blob = new Blob([csvContent], { type: "text/csv" })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${activeTab}-report.csv`
      a.click()
      window.URL.revokeObjectURL(url)

      toast({
        title: "Report exported",
        description: `${activeTab} report has been downloaded successfully`,
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to export report",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Get unique departments for filter
  const departments = Array.from(
    new Set(allUsers.map((u) => u.department).filter(Boolean) as string[])
  )

  return (
    <AuthGuard requiredRole="admin">
      <SidebarProvider>
        <div className="flex h-screen bg-gradient-to-br from-gray-50 to-green-50">
          <AdminSidebar />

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
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Exporting...
                      </>
                    ) : (
                      <>
                        <Download className="mr-2 h-5 w-5" />
                        Export Reports
                      </>
                    )}
                  </Button>
                  <Button onClick={handleAddUser} className="bg-black text-white hover:bg-gray-800">
                    <UserPlus className="mr-2 h-5 w-5" />
                    Add User
                  </Button>
                </div>
              </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 overflow-auto p-6">
              {/* Stats Cards */}
              <div className="mb-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    title: "Total Students",
                    icon: <GraduationCap className="h-6 w-6 text-green-600" />,
                    value: stats.totalStudents,
                    subtitle: "Active students",
                  },
                  {
                    title: "Supervisors",
                    icon: <Users className="h-6 w-6 text-green-600" />,
                    value: stats.totalSupervisors,
                    subtitle: "Active supervisors",
                  },
                  {
                    title: "Active Projects",
                    icon: <BookOpen className="h-6 w-6 text-green-600" />,
                    value: stats.activeProjects,
                    subtitle: "Ongoing projects",
                  },
                  {
                    title: "Completion Rate",
                    icon: <TrendingUp className="h-6 w-6 text-green-600" />,
                    value: `${stats.completionRate}%`,
                    subtitle: "Overall completion",
                  },
                ].map(({ title, icon, value, subtitle }) => (
                  <Card
                    key={title}
                    className="bg-white border-0 shadow-lg transition-all duration-300 hover:shadow-xl"
                  >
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

              {/* Management Tabs */}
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

                {/* Supervisors Tab */}
                <TabsContent value="supervisors" className="space-y-6">
                  <Card className="bg-white border-0 shadow-lg">
                    <CardHeader className="pb-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="mb-2 text-2xl font-bold text-black">
                            Supervisor Management
                          </CardTitle>
                          <CardDescription className="text-lg text-gray-600">
                            Manage supervisors and their assignments
                          </CardDescription>
                        </div>

                        <Button
                          onClick={handleAddUser}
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
                            <SelectItem value="all">All Departments</SelectItem>
                            {departments.map((dept) => (
                              <SelectItem key={dept} value={dept.toLowerCase().replace(/\s/g, "-")}>
                                {dept}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </CardHeader>

                    {/* Table */}
                    <CardContent>
                      {isLoading ? (
                        <div className="flex items-center justify-center py-12">
                          <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow className="border-gray-200">
                                {["Name", "Department", "Email", "Status", "Actions"].map((head) => (
                                  <TableHead key={head} className="py-4 text-base font-semibold text-black">
                                    {head}
                                  </TableHead>
                                ))}
                              </TableRow>
                            </TableHeader>

                            <TableBody>
                              {filteredUsers.length === 0 ? (
                                <TableRow>
                                  <TableCell colSpan={5} className="text-center py-12 text-gray-500">
                                    No supervisors found
                                  </TableCell>
                                </TableRow>
                              ) : (
                                filteredUsers.map((user) => (
                                  <TableRow
                                    key={user.id}
                                    className="border-gray-100 transition-colors hover:bg-green-50"
                                  >
                                    <TableCell className="py-4 font-medium text-black">
                                      {user.first_name} {user.last_name}
                                    </TableCell>
                                    <TableCell className="py-4 text-gray-700">
                                      {user.department || "N/A"}
                                    </TableCell>
                                    <TableCell className="py-4 text-gray-700">{user.email}</TableCell>
                                    <TableCell className="py-4">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleToggleUserStatus(user)}
                                        disabled={isLoading}
                                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                                          user.is_active
                                            ? "bg-green-100 text-green-800 hover:bg-green-200"
                                            : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                                        }`}
                                      >
                                        {user.is_active ? (
                                          <CheckCircle className="h-3 w-3 mr-1" />
                                        ) : (
                                          <AlertCircle className="h-3 w-3 mr-1" />
                                        )}
                                        {user.is_active ? "active" : "inactive"}
                                      </Button>
                                    </TableCell>
                                    <TableCell className="py-4">
                                      <div className="flex items-center space-x-2">
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => handleViewUser(user)}
                                          className="hover:bg-green-100 hover:text-green-700"
                                        >
                                          <Eye className="h-4 w-4" />
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => handleEditUser(user)}
                                          className="hover:bg-green-100 hover:text-green-700"
                                        >
                                          <Edit className="h-4 w-4" />
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => handleDeleteUser(user)}
                                          disabled={isLoading}
                                          className="hover:bg-red-100 hover:text-red-700"
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </Button>
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                ))
                              )}
                            </TableBody>
                          </Table>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Students Tab */}
                <TabsContent value="students" className="space-y-6">
                  <Card className="bg-white border-0 shadow-lg">
                    <CardHeader className="pb-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="mb-2 text-2xl font-bold text-black">
                            Student Management
                          </CardTitle>
                          <CardDescription className="text-lg text-gray-600">
                            Monitor student progress and assignments
                          </CardDescription>
                        </div>

                        <Button
                          onClick={handleAddUser}
                          className="bg-green-600 text-white hover:bg-green-700"
                        >
                          <Plus className="mr-2 h-5 w-5" />
                          Add Student
                        </Button>
                      </div>
                    </CardHeader>

                    {/* Students Table */}
                    <CardContent>
                      {isLoading ? (
                        <div className="flex items-center justify-center py-12">
                          <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow className="border-gray-200">
                                {["Name", "Student ID", "Email", "Department", "Status", "Actions"].map(
                                  (head) => (
                                    <TableHead key={head} className="py-4 text-base font-semibold text-black">
                                      {head}
                                    </TableHead>
                                  )
                                )}
                              </TableRow>
                            </TableHeader>

                            <TableBody>
                              {filteredUsers.length === 0 ? (
                                <TableRow>
                                  <TableCell colSpan={6} className="text-center py-12 text-gray-500">
                                    No students found
                                  </TableCell>
                                </TableRow>
                              ) : (
                                filteredUsers.map((user) => (
                                  <TableRow
                                    key={user.id}
                                    className="border-gray-100 transition-colors hover:bg-green-50"
                                  >
                                    <TableCell className="py-4 font-medium text-black">
                                      {user.first_name} {user.last_name}
                                    </TableCell>
                                    <TableCell className="py-4 text-gray-700">
                                      {user.student_id || "N/A"}
                                    </TableCell>
                                    <TableCell className="py-4 text-gray-700">{user.email}</TableCell>
                                    <TableCell className="py-4 text-gray-700">
                                      {user.department || "N/A"}
                                    </TableCell>
                                    <TableCell className="py-4">
                                      <Badge
                                        className={
                                          user.is_active
                                            ? "bg-green-600 text-white"
                                            : "bg-gray-400 text-white"
                                        }
                                      >
                                        {user.is_active ? "active" : "inactive"}
                                      </Badge>
                                    </TableCell>
                                    <TableCell className="py-4">
                                      <div className="flex items-center space-x-2">
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => handleViewUser(user)}
                                          className="hover:bg-green-100 hover:text-green-700"
                                        >
                                          <Eye className="h-4 w-4" />
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => handleEditUser(user)}
                                          className="hover:bg-green-100 hover:text-green-700"
                                        >
                                          <Edit className="h-4 w-4" />
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => handleDeleteUser(user)}
                                          disabled={isLoading}
                                          className="hover:bg-red-100 hover:text-red-700"
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </Button>
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                ))
                              )}
                            </TableBody>
                          </Table>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Reports Tab */}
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
                          onClick={() =>
                            toast({
                              title: "Coming Soon",
                              description: "Advanced analytics dashboard will be available soon",
                            })
                          }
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

                {/* Settings Tab */}
                <TabsContent value="settings">
                  <Card className="bg-white border-0 shadow-lg">
                    <CardHeader>
                      <CardTitle className="text-xl font-bold text-black">System Settings</CardTitle>
                      <CardDescription className="text-gray-600">
                        Configure platform preferences and system settings
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Button
                          onClick={() =>
                            toast({
                              title: "Coming Soon",
                              description: "User management settings will be available soon",
                            })
                          }
                          className="h-32 flex flex-col items-center justify-center space-y-2 bg-purple-50 hover:bg-purple-100 border-2 border-dashed border-purple-300"
                        >
                          <Users className="h-8 w-8 text-purple-600" />
                          <span className="font-semibold text-purple-800">User Management</span>
                          <span className="text-sm text-purple-600">Manage user roles and permissions</span>
                        </Button>

                        <Button
                          onClick={() =>
                            toast({
                              title: "Coming Soon",
                              description: "System configuration will be available soon",
                            })
                          }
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

        {/* CRUD Dialogs */}
        <AddUserDialog
          open={addUserOpen}
          onOpenChange={setAddUserOpen}
          onSuccess={fetchUsers}
        />
        <EditUserDialog
          open={editUserOpen}
          onOpenChange={setEditUserOpen}
          user={selectedUser}
          onSuccess={fetchUsers}
        />
        <DeleteUserDialog
          open={deleteUserOpen}
          onOpenChange={setDeleteUserOpen}
          user={selectedUser}
          onSuccess={fetchUsers}
        />
      </SidebarProvider>
    </AuthGuard>
  )
}

