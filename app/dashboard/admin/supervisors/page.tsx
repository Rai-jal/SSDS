"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Search, Eye, Edit, Trash2, Plus, Users, Loader2 } from "lucide-react"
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
  is_active: boolean
  created_at: string
}

interface Project {
  id: string
  student_id: string
  supervisor_id: string
}

export default function AdminSupervisorsPage() {
  const { toast } = useToast()
  const router = useRouter()
  const [searchTerm, setSearchTerm] = useState("")
  const [filterDepartment, setFilterDepartment] = useState("all")
  const [isLoading, setIsLoading] = useState(true)
  const [supervisors, setSupervisors] = useState<User[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  
  // Dialog states
  const [addUserOpen, setAddUserOpen] = useState(false)
  const [editUserOpen, setEditUserOpen] = useState(false)
  const [deleteUserOpen, setDeleteUserOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)

  // Fetch supervisors and projects
  const fetchData = async () => {
    setIsLoading(true)
    try {
      // Fetch all supervisors
      const usersResponse = await authenticatedFetch("/api/admin/users?role=supervisor")
      if (!usersResponse.ok) {
        const errorData = await usersResponse.json().catch(() => ({}))
        throw new Error(errorData.error || "Failed to fetch supervisors")
      }
      const usersData: User[] = await usersResponse.json()
      setSupervisors(usersData)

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

  const getSupervisorStudentCount = (supervisorId: string) => {
    return projects.filter((p) => p.supervisor_id === supervisorId).length
  }

  const filteredSupervisors = supervisors.filter((supervisor) => {
    const matchesSearch =
      `${supervisor.first_name} ${supervisor.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
      supervisor.email.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesDepartment = filterDepartment === "all" || 
      supervisor.department?.toLowerCase() === filterDepartment.toLowerCase()
    
    return matchesSearch && matchesDepartment
  })

  const departments = Array.from(new Set(supervisors.map((s) => s.department).filter(Boolean)))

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
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">Supervisors</h1>
                    <p className="text-lg text-gray-600">Manage all supervisor accounts</p>
                  </div>
                </div>
                <Button
                  onClick={() => setAddUserOpen(true)}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-200"
                >
                  <Plus className="h-5 w-5 mr-2" />
                  Add Supervisor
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
                          placeholder="Search supervisors..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-12 h-12 text-base"
                        />
                      </div>
                    </div>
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

              {/* Supervisors Table */}
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                </div>
              ) : filteredSupervisors.length === 0 ? (
                <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                  <CardContent className="p-12 text-center">
                    <Users className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No supervisors found</h3>
                    <p className="text-gray-600">
                      {supervisors.length === 0 ? "Add your first supervisor to get started" : "Try adjusting your filters"}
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
                            <TableHead>Supervisor</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Department</TableHead>
                            <TableHead>Students</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredSupervisors.map((supervisor) => {
                            const studentCount = getSupervisorStudentCount(supervisor.id)
                            return (
                              <TableRow key={supervisor.id}>
                                <TableCell>
                                  <div className="flex items-center space-x-3">
                                    <Avatar className="h-10 w-10">
                                      <AvatarFallback className="bg-blue-100 text-blue-700">
                                        {supervisor.first_name[0]}
                                        {supervisor.last_name[0]}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div className="font-semibold">
                                      {supervisor.first_name} {supervisor.last_name}
                                    </div>
                                  </div>
                                </TableCell>
                                <TableCell>{supervisor.email}</TableCell>
                                <TableCell>{supervisor.department || "N/A"}</TableCell>
                                <TableCell>
                                  <div className="flex items-center space-x-2">
                                    <Users className="h-4 w-4 text-gray-400" />
                                    <span>{studentCount}</span>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <Badge
                                    variant={supervisor.is_active ? "default" : "secondary"}
                                    className={supervisor.is_active ? "bg-green-600" : ""}
                                  >
                                    {supervisor.is_active ? "Active" : "Inactive"}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center space-x-2">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => router.push(`/dashboard/admin/supervisors/${supervisor.id}`)}
                                      className="hover:bg-green-50 hover:border-green-200"
                                    >
                                      <Eye className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => {
                                        setSelectedUser(supervisor)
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
                                        setSelectedUser(supervisor)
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
          defaultRole="supervisor"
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

