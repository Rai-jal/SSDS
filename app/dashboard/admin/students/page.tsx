"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Search,
  Eye,
  Edit,
  Trash2,
  Download,
  Filter,
  GraduationCap,
  Clock,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Plus,
} from "lucide-react"
import { AdminSidebar } from "@/components/admin-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { AuthGuard } from "@/components/auth-guard"
import { useToast } from "@/components/ui/use-toast"
import { authenticatedFetch } from "@/lib/fetch-client"
import { AddUserDialog } from "@/components/admin/add-user-dialog"
import { EditUserDialog } from "@/components/admin/edit-user-dialog"
import { DeleteUserDialog } from "@/components/admin/delete-user-dialog"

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

interface Project {
  id: string
  title: string
  progress_percentage: number
  status: string
  student_id: string
  supervisor_id?: string
}

export default function AdminStudentsPage() {
  const { toast } = useToast()
  const router = useRouter()
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterDepartment, setFilterDepartment] = useState("all")
  const [isLoading, setIsLoading] = useState(true)
  const [students, setStudents] = useState<User[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  
  // Dialog states
  const [addUserOpen, setAddUserOpen] = useState(false)
  const [editUserOpen, setEditUserOpen] = useState(false)
  const [deleteUserOpen, setDeleteUserOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)

  // Fetch students and projects
  const fetchData = async () => {
    setIsLoading(true)
    try {
      // Fetch all users
      const usersResponse = await authenticatedFetch("/api/admin/users?role=student")
      if (!usersResponse.ok) {
        const errorData = await usersResponse.json().catch(() => ({}))
        throw new Error(errorData.error || "Failed to fetch students")
      }
      const usersData: User[] = await usersResponse.json()
      setStudents(usersData)

      // Fetch all projects
      const projectsResponse = await authenticatedFetch("/api/projects")
      if (projectsResponse.ok) {
        const projectsData: Project[] = await projectsResponse.json()
        setProjects(projectsData)
      }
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

  const getStudentProject = (studentId: string) => {
    return projects.find((p) => p.student_id === studentId)
  }

  const getStatusBadge = (progress: number) => {
    if (progress >= 80) return { label: "Ahead", className: "bg-green-600" }
    if (progress >= 50) return { label: "On Track", className: "bg-blue-600" }
    return { label: "Behind", className: "bg-red-600" }
  }

  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      `${student.first_name} ${student.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.student_id?.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesStatus = filterStatus === "all" || 
      (filterStatus === "active" && student.is_active) ||
      (filterStatus === "inactive" && !student.is_active)
    
    const matchesDepartment = filterDepartment === "all" || 
      student.department?.toLowerCase() === filterDepartment.toLowerCase()
    
    return matchesSearch && matchesStatus && matchesDepartment
  })

  const departments = Array.from(new Set(students.map((s) => s.department).filter(Boolean)))

  return (
    <AuthGuard requiredRole="admin">
      <SidebarProvider>
        <div className="flex h-screen bg-gradient-to-br from-gray-50 to-green-50">
          <AdminSidebar />

          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Header */}
            <header className="bg-white/80 backdrop-blur-sm border-b border-green-100 px-6 py-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <SidebarTrigger className="-ml-1" />
                  <div>
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">Students</h1>
                    <p className="text-lg text-gray-600">Manage all student accounts and their progress</p>
                  </div>
                </div>
                <Button
                  onClick={() => setAddUserOpen(true)}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-200"
                >
                  <Plus className="h-5 w-5 mr-2" />
                  Add Student
                </Button>
              </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 overflow-auto p-6">
              {/* Filters */}
              <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg mb-6">
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1">
                      <div className="relative">
                        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <Input
                          placeholder="Search students..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-12 h-12 text-base"
                        />
                      </div>
                    </div>
                    <Select value={filterStatus} onValueChange={setFilterStatus}>
                      <SelectTrigger className="w-full sm:w-48 h-12 text-base">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={filterDepartment} onValueChange={setFilterDepartment}>
                      <SelectTrigger className="w-full sm:w-48 h-12 text-base">
                        <SelectValue placeholder="Department" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Departments</SelectItem>
                        {departments.map((dept) => (
                          <SelectItem key={dept} value={dept}>
                            {dept}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>

              {/* Students Table */}
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                </div>
              ) : filteredStudents.length === 0 ? (
                <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                  <CardContent className="p-12 text-center">
                    <GraduationCap className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No students found</h3>
                    <p className="text-gray-600">
                      {students.length === 0 ? "Add your first student to get started" : "Try adjusting your filters"}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Student</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Department</TableHead>
                            <TableHead>Project</TableHead>
                            <TableHead>Progress</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredStudents.map((student) => {
                            const project = getStudentProject(student.id)
                            const statusBadge = project ? getStatusBadge(project.progress_percentage) : null
                            return (
                              <TableRow key={student.id}>
                                <TableCell>
                                  <div className="flex items-center space-x-3">
                                    <Avatar className="h-10 w-10">
                                      <AvatarFallback className="bg-green-100 text-green-700">
                                        {student.first_name[0]}
                                        {student.last_name[0]}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <div className="font-semibold">
                                        {student.first_name} {student.last_name}
                                      </div>
                                      {student.student_id && (
                                        <div className="text-sm text-gray-500">{student.student_id}</div>
                                      )}
                                    </div>
                                  </div>
                                </TableCell>
                                <TableCell>{student.email}</TableCell>
                                <TableCell>{student.department || "N/A"}</TableCell>
                                <TableCell>
                                  {project ? (
                                    <span className="text-sm">{project.title}</span>
                                  ) : (
                                    <span className="text-sm text-gray-400">No project</span>
                                  )}
                                </TableCell>
                                <TableCell>
                                  {project ? (
                                    <div className="flex items-center space-x-2">
                                      <Progress value={project.progress_percentage} className="w-24 h-2" />
                                      <span className="text-sm font-medium">{project.progress_percentage}%</span>
                                    </div>
                                  ) : (
                                    <span className="text-sm text-gray-400">N/A</span>
                                  )}
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center space-x-2">
                                    <Badge
                                      variant={student.is_active ? "default" : "secondary"}
                                      className={student.is_active ? "bg-green-600" : ""}
                                    >
                                      {student.is_active ? "Active" : "Inactive"}
                                    </Badge>
                                    {statusBadge && (
                                      <Badge className={statusBadge.className}>{statusBadge.label}</Badge>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center space-x-2">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => router.push(`/dashboard/admin/students/${student.id}`)}
                                      className="hover:bg-green-50 hover:border-green-200"
                                    >
                                      <Eye className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => {
                                        setSelectedUser(student)
                                        setEditUserOpen(true)
                                      }}
                                      className="hover:bg-green-50 hover:border-green-200"
                                    >
                                      <Edit className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => {
                                        setSelectedUser(student)
                                        setDeleteUserOpen(true)
                                      }}
                                      className="hover:bg-red-50 hover:border-red-200 text-red-600"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            )
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              )}
            </main>
          </div>
        </div>

        {/* Dialogs */}
        <AddUserDialog
          open={addUserOpen}
          onOpenChange={setAddUserOpen}
          onSuccess={() => {
            fetchData()
            setAddUserOpen(false)
          }}
          defaultRole="student"
        />
        {selectedUser && (
          <>
            <EditUserDialog
              open={editUserOpen}
              onOpenChange={setEditUserOpen}
              user={selectedUser}
              onSuccess={() => {
                fetchData()
                setEditUserOpen(false)
                setSelectedUser(null)
              }}
            />
            <DeleteUserDialog
              open={deleteUserOpen}
              onOpenChange={setDeleteUserOpen}
              user={selectedUser}
              onSuccess={() => {
                fetchData()
                setDeleteUserOpen(false)
                setSelectedUser(null)
              }}
            />
          </>
        )}
      </SidebarProvider>
    </AuthGuard>
  )
}

