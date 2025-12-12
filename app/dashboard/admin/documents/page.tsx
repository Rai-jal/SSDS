"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Search, Download, Eye, FileText, Clock, CheckCircle, AlertTriangle, Loader2 } from "lucide-react"
import { AdminSidebar } from "@/components/admin-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { AuthGuard } from "@/components/auth-guard"
import { useToast } from "@/components/ui/use-toast"
import { authenticatedFetch } from "@/lib/fetch-client"

interface Document {
  id: string
  title: string
  file_name: string
  file_size?: number
  file_path?: string
  document_type?: string
  status?: string
  created_at: string
  project_id: string
  uploaded_by?: string
  project?: {
    id: string
    title: string
    student?: {
      id: string
      first_name: string
      last_name: string
      student_id?: string
    }
    supervisor?: {
      id: string
      first_name: string
      last_name: string
    }
  }
}

export default function AdminDocumentsPage() {
  const { toast } = useToast()
  const router = useRouter()
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterType, setFilterType] = useState("all")
  const [isLoading, setIsLoading] = useState(true)
  const [documents, setDocuments] = useState<Document[]>([])
  const [projects, setProjects] = useState<any[]>([])

  // Fetch all documents from all projects
  const fetchData = async () => {
    setIsLoading(true)
    try {
      // Fetch all projects
      const projectsResponse = await authenticatedFetch("/api/projects")
      if (!projectsResponse.ok) throw new Error("Failed to fetch projects")
      const projectsData = await projectsResponse.json()
      setProjects(projectsData)

      // Fetch documents from all projects
      const allDocuments: Document[] = []
      for (const project of projectsData) {
        try {
          const docsResponse = await authenticatedFetch(`/api/projects/${project.id}/documents`)
          if (docsResponse.ok) {
            const docs: Document[] = await docsResponse.json()
            allDocuments.push(...docs.map((doc) => ({ ...doc, project })))
          }
        } catch (err) {
          // Continue if one project fails
        }
      }
      setDocuments(allDocuments)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to fetch documents"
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

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "Unknown size"
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const getStatusIcon = (status?: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle className="h-5 w-5 text-green-600" />
      case "reviewed":
        return <CheckCircle className="h-5 w-5 text-blue-600" />
      case "under-review":
        return <Clock className="h-5 w-5 text-yellow-600" />
      case "needs-revision":
        return <AlertTriangle className="h-5 w-5 text-red-600" />
      case "pending":
      default:
        return <Clock className="h-5 w-5 text-gray-400" />
    }
  }

  const getStatusColor = (status?: string) => {
    switch (status) {
      case "approved":
        return "bg-green-600 text-white"
      case "reviewed":
        return "bg-blue-600 text-white"
      case "under-review":
        return "bg-yellow-600 text-white"
      case "needs-revision":
        return "bg-red-600 text-white"
      case "pending":
      default:
        return "bg-gray-400 text-white"
    }
  }

  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch =
      doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.project?.student?.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.project?.student?.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.project?.student?.student_id?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = filterStatus === "all" || doc.status === filterStatus
    const matchesType = filterType === "all" || doc.document_type?.toLowerCase() === filterType.toLowerCase()
    return matchesSearch && matchesStatus && matchesType
  })

  const documentTypes = Array.from(new Set(documents.map((d) => d.document_type).filter(Boolean)))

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
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">Documents</h1>
                    <p className="text-lg text-gray-600">View and manage all submitted documents</p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  onClick={fetchData}
                  disabled={isLoading}
                  className="flex items-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Refreshing...
                    </>
                  ) : (
                    "Refresh"
                  )}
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
                          placeholder="Search documents..."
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
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="under-review">Under Review</SelectItem>
                        <SelectItem value="reviewed">Reviewed</SelectItem>
                        <SelectItem value="approved">Approved</SelectItem>
                        <SelectItem value="needs-revision">Needs Revision</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={filterType} onValueChange={setFilterType}>
                      <SelectTrigger className="w-full sm:w-48 h-12 text-base">
                        <SelectValue placeholder="Type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        {documentTypes.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>

              {/* Documents Table */}
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                </div>
              ) : filteredDocuments.length === 0 ? (
                <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                  <CardContent className="p-12 text-center">
                    <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No documents found</h3>
                    <p className="text-gray-600">
                      {documents.length === 0 ? "No documents have been submitted yet" : "Try adjusting your filters"}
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
                            <TableHead>Document</TableHead>
                            <TableHead>Student</TableHead>
                            <TableHead>Supervisor</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Size</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Submitted</TableHead>
                            <TableHead>Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredDocuments.map((doc) => (
                            <TableRow key={doc.id}>
                              <TableCell>
                                <div className="flex items-center space-x-3">
                                  <FileText className="h-5 w-5 text-gray-400" />
                                  <span className="font-medium">{doc.title}</span>
                                </div>
                              </TableCell>
                              <TableCell>
                                {doc.project?.student ? (
                                  <div>
                                    <div className="font-medium">
                                      {doc.project.student.first_name} {doc.project.student.last_name}
                                    </div>
                                    {doc.project.student.student_id && (
                                      <div className="text-sm text-gray-500">{doc.project.student.student_id}</div>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-gray-400">N/A</span>
                                )}
                              </TableCell>
                              <TableCell>
                                {doc.project?.supervisor ? (
                                  <span>
                                    {doc.project.supervisor.first_name} {doc.project.supervisor.last_name}
                                  </span>
                                ) : (
                                  <span className="text-gray-400">N/A</span>
                                )}
                              </TableCell>
                              <TableCell>{doc.document_type || "N/A"}</TableCell>
                              <TableCell>{formatFileSize(doc.file_size)}</TableCell>
                              <TableCell>
                                <div className="flex items-center space-x-2">
                                  {getStatusIcon(doc.status)}
                                  <Badge className={getStatusColor(doc.status)}>{doc.status || "pending"}</Badge>
                                </div>
                              </TableCell>
                              <TableCell>{formatDate(doc.created_at)}</TableCell>
                              <TableCell>
                                <div className="flex items-center space-x-2">
                                  {doc.file_path && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => window.open(doc.file_path, "_blank")}
                                      className="hover:bg-green-50 hover:border-green-200"
                                    >
                                      <Download className="h-4 w-4" />
                                    </Button>
                                  )}
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => router.push(`/dashboard/admin/documents/${doc.id}`)}
                                    className="hover:bg-green-50 hover:border-green-200"
                                  >
                                    <Eye className="h-4 w-4" />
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
              )}
            </main>
          </div>
        </div>
      </SidebarProvider>
    </AuthGuard>
  )
}

