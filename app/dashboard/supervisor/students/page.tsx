"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Search,
  Eye,
  MessageSquare,
  FileText,
  Loader2,
} from "lucide-react"
import { SupervisorSidebar } from "@/components/supervisor-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { AuthGuard } from "@/components/auth-guard"
import { useAuth } from "@/contexts/auth-context"
import { useToast } from "@/components/ui/use-toast"

interface Project {
  id: string
  title: string
  description?: string
  status: string
  progress_percentage: number
  student?: {
    id: string
    first_name: string
    last_name: string
    email: string
    student_id?: string
  }
  student_id: string
}

export default function SupervisorStudentsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [projects, setProjects] = useState<Project[]>([])

  // Fetch supervisor's projects (which represent assigned students)
  const fetchData = async () => {
    setIsLoading(true)
    try {
      const projectsResponse = await fetch("/api/projects")
      if (!projectsResponse.ok) throw new Error("Failed to fetch projects")
      const projectsData: Project[] = await projectsResponse.json()
      setProjects(projectsData)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to fetch students"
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
    if (user) {
      fetchData()
    }
  }, [user])

  const getStatusBadge = (progress: number) => {
    if (progress >= 80) return { label: "Ahead", variant: "default" as const, className: "bg-green-600" }
    if (progress >= 50) return { label: "On Track", variant: "secondary" as const, className: "bg-blue-600" }
    return { label: "Behind", variant: "outline" as const, className: "bg-red-600" }
  }

  const filteredProjects = projects.filter((project) => {
    if (!project.student) return false
    const matchesSearch =
      project.student.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      project.student.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      project.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      project.student.email.toLowerCase().includes(searchTerm.toLowerCase())
    
    const statusBadge = getStatusBadge(project.progress_percentage)
    const matchesFilter = filterStatus === "all" || statusBadge.label.toLowerCase().replace(" ", "-") === filterStatus
    
    return matchesSearch && matchesFilter
  })

  return (
    <AuthGuard requiredRole="supervisor">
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
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900">My Students</h1>
                    <p className="text-sm sm:text-base text-gray-600">View and manage your assigned students</p>
                  </div>
                </div>
              </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 overflow-auto p-4 sm:p-6">
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                </div>
              ) : (
                <>
                  {/* Filters */}
                  <Card className="mb-6">
                    <CardContent className="p-4 sm:p-6">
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
                            <SelectValue placeholder="Filter by status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Students</SelectItem>
                            <SelectItem value="ahead">Ahead</SelectItem>
                            <SelectItem value="on-track">On Track</SelectItem>
                            <SelectItem value="behind">Behind</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Students List */}
                  {filteredProjects.length === 0 ? (
                    <Card>
                      <CardContent className="p-12 text-center">
                        <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-gray-900 mb-2">No students found</h3>
                        <p className="text-gray-600">
                          {projects.length === 0
                            ? "You don't have any students assigned to you yet."
                            : "Try adjusting your filters"}
                        </p>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                      {filteredProjects.map((project) => {
                        if (!project.student) return null
                        const statusBadge = getStatusBadge(project.progress_percentage)
                        return (
                          <Card key={project.id} className="hover:shadow-lg transition-shadow">
                            <CardHeader>
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-4">
                                  <Avatar className="h-12 w-12">
                                    <AvatarFallback className="bg-green-100 text-green-700 text-base font-semibold">
                                      {project.student.first_name[0]}
                                      {project.student.last_name[0]}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div>
                                    <CardTitle className="text-lg font-bold">
                                      {project.student.first_name} {project.student.last_name}
                                    </CardTitle>
                                    <CardDescription className="text-sm">
                                      {project.student.email}
                                      {project.student.student_id && ` • ${project.student.student_id}`}
                                    </CardDescription>
                                  </div>
                                </div>
                                <Badge className={statusBadge.className}>{statusBadge.label}</Badge>
                              </div>
                            </CardHeader>
                            <CardContent>
                              <div className="space-y-4">
                                <div>
                                  <div className="flex items-center justify-between mb-2">
                                    <span className="text-sm font-medium text-gray-700">Project Progress</span>
                                    <span className="text-sm font-semibold text-gray-900">
                                      {project.progress_percentage}%
                                    </span>
                                  </div>
                                  <Progress value={project.progress_percentage} className="h-2" />
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-700 mb-1">Project</p>
                                  <p className="text-base text-gray-900">{project.title}</p>
                                </div>
                                <div className="flex space-x-2 pt-2">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => router.push(`/dashboard/supervisor/students/${project.student?.id}`)}
                                    className="flex-1 hover:bg-green-50 hover:border-green-200"
                                  >
                                    <Eye className="h-4 w-4 mr-2" />
                                    View Details
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => router.push(`/dashboard/supervisor/messages`)}
                                    className="flex-1 hover:bg-green-50 hover:border-green-200"
                                  >
                                    <MessageSquare className="h-4 w-4 mr-2" />
                                    Message
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => router.push(`/dashboard/supervisor/submissions`)}
                                    className="flex-1 hover:bg-green-50 hover:border-green-200"
                                  >
                                    <FileText className="h-4 w-4 mr-2" />
                                    Submissions
                                  </Button>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        )
                      })}
                    </div>
                  )}
                </>
              )}
            </main>
          </div>
        </div>
      </SidebarProvider>
    </AuthGuard>
  )
}

