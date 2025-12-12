"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  FileText,
  Upload,
  Download,
  Eye,
  MessageSquare,
  Clock,
  CheckCircle,
  AlertTriangle,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  Loader2,
} from "lucide-react"
import { StudentSidebar } from "@/components/student-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { AuthGuard } from "@/components/auth-guard"
import { useAuth } from "@/contexts/auth-context"
import { useToast } from "@/components/ui/use-toast"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface Document {
  id: string
  title: string
  file_name: string
  file_size?: number
  file_path?: string
  document_type?: string
  status?: string
  feedback?: string
  created_at: string
  updated_at?: string
  reviewed_by?: string
  reviewed_at?: string
  project_id: string
}

export default function StudentDocuments() {
  const { user } = useAuth()
  const { toast } = useToast()
  const router = useRouter()
  const [searchTerm, setSearchTerm] = useState("")
  const [filterType, setFilterType] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")
  const [isLoading, setIsLoading] = useState(true)
  const [documents, setDocuments] = useState<Document[]>([])
  const [project, setProject] = useState<any>(null)
  
  // Dialog states
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null)
  
  // Upload form state
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadTitle, setUploadTitle] = useState("")
  const [uploadType, setUploadType] = useState("")
  const [uploading, setUploading] = useState(false)

  // Fetch project and documents
  const fetchData = async () => {
    setIsLoading(true)
    try {
      // First get the project
      const projectsResponse = await fetch("/api/projects")
      if (!projectsResponse.ok) throw new Error("Failed to fetch project")
      const projects = await projectsResponse.json()
      const studentProject = projects.find((p: any) => p.student_id === user?.id) || projects[0]
      
      if (!studentProject) {
        setIsLoading(false)
        return
      }
      
      setProject(studentProject)

      // Fetch documents for the project
      const docsResponse = await fetch(`/api/projects/${studentProject.id}/documents`)
      if (!docsResponse.ok) throw new Error("Failed to fetch documents")
      const docs = await docsResponse.json()
      setDocuments(docs)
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
    if (user) {
      fetchData()
    }
  }, [user])

  const handleUpload = async () => {
    if (!uploadFile || !uploadTitle || !uploadType || !project) {
      toast({
        title: "Validation Error",
        description: "Please fill in all fields and select a file",
        variant: "destructive",
      })
      return
    }

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append("file", uploadFile)
      formData.append("projectId", project.id)
      formData.append("title", uploadTitle)
      formData.append("documentType", uploadType)

      const response = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to upload document")
      }

      toast({
        title: "Success",
        description: "Document uploaded successfully",
      })

      // Reset form
      setUploadFile(null)
      setUploadTitle("")
      setUploadType("")
      setUploadDialogOpen(false)

      // Refresh documents
      await fetchData()
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to upload document"
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setUploading(false)
    }
  }

  const handleEdit = async (newTitle: string) => {
    if (!selectedDocument || !newTitle.trim()) return

    try {
      const response = await fetch(`/api/documents/${selectedDocument.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle }),
      })

      if (!response.ok) {
        throw new Error("Failed to update document")
      }

      toast({
        title: "Success",
        description: "Document updated successfully",
      })

      setEditDialogOpen(false)
      setSelectedDocument(null)
      await fetchData()
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update document",
        variant: "destructive",
      })
    }
  }

  const handleDelete = async () => {
    if (!selectedDocument) return

    try {
      const response = await fetch(`/api/documents/${selectedDocument.id}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error("Failed to delete document")
      }

      toast({
        title: "Success",
        description: "Document deleted successfully",
      })

      setDeleteDialogOpen(false)
      setSelectedDocument(null)
      await fetchData()
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete document",
        variant: "destructive",
      })
    }
  }

  const handleDownload = async (doc: Document) => {
    if (!doc.file_path) {
      toast({
        title: "Error",
        description: "File path not available",
        variant: "destructive",
      })
      return
    }

    try {
      // Create a link and trigger download
      const link = document.createElement("a")
      link.href = doc.file_path
      link.download = doc.file_name || doc.title
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to download document",
        variant: "destructive",
      })
    }
  }

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "Unknown size"
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  const formatTimestamp = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  const getStatusIcon = (status?: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle className="h-5 w-5 text-green-600" />
      case "reviewed":
        return <MessageSquare className="h-5 w-5 text-blue-600" />
      case "under-review":
        return <Clock className="h-5 w-5 text-yellow-600" />
      case "needs-revision":
        return <AlertTriangle className="h-5 w-5 text-red-600" />
      case "pending":
      default:
        return <AlertTriangle className="h-5 w-5 text-gray-400" />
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
    const matchesSearch = doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         doc.file_name?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesType = filterType === "all" || doc.document_type?.toLowerCase() === filterType.toLowerCase()
    const matchesStatus = filterStatus === "all" || doc.status === filterStatus
    return matchesSearch && matchesType && matchesStatus
  })

  const documentsWithFeedback = documents.filter((doc) => doc.feedback)

  return (
    <AuthGuard>
      <SidebarProvider>
        <div className="flex h-screen bg-gradient-to-br from-gray-50 to-green-50">
          <StudentSidebar />

          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Header */}
            <header className="bg-white/80 backdrop-blur-sm border-b border-green-100 px-6 py-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <SidebarTrigger className="-ml-1" />
                  <div>
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">Documents</h1>
                    <p className="text-lg text-gray-600">Manage your dissertation documents and submissions</p>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
                  <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
                    <DialogTrigger asChild>
                      <Button className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-200">
                        <Upload className="h-5 w-5 mr-2" />
                        Upload Document
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[600px]">
                      <DialogHeader>
                        <DialogTitle className="text-2xl font-bold text-gray-900">Upload New Document</DialogTitle>
                        <DialogDescription className="text-lg text-gray-600">
                          Upload a new version of your document for review
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-6">
                        <div>
                          <Label htmlFor="title" className="text-base font-semibold text-gray-700 mb-3 block">
                            Document Title *
                          </Label>
                          <Input
                            id="title"
                            value={uploadTitle}
                            onChange={(e) => setUploadTitle(e.target.value)}
                            placeholder="e.g., Methodology Chapter v3.2"
                            className="h-12 text-base"
                            disabled={uploading}
                          />
                        </div>
                        <div>
                          <Label htmlFor="type" className="text-base font-semibold text-gray-700 mb-3 block">
                            Document Type *
                          </Label>
                          <Select value={uploadType} onValueChange={setUploadType} disabled={uploading}>
                            <SelectTrigger className="h-12 text-base">
                              <SelectValue placeholder="Select document type" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="chapter">Chapter</SelectItem>
                              <SelectItem value="proposal">Proposal</SelectItem>
                              <SelectItem value="literature-review">Literature Review</SelectItem>
                              <SelectItem value="methodology">Methodology</SelectItem>
                              <SelectItem value="results">Results</SelectItem>
                              <SelectItem value="discussion">Discussion</SelectItem>
                              <SelectItem value="plan">Plan</SelectItem>
                              <SelectItem value="application">Application</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label htmlFor="file" className="text-base font-semibold text-gray-700 mb-3 block">
                            File *
                          </Label>
                          <div className="border-2 border-dashed border-green-300 rounded-lg p-8 text-center hover:border-green-400 transition-colors">
                            <input
                              type="file"
                              id="file"
                              accept=".pdf,.doc,.docx"
                              onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                              className="hidden"
                              disabled={uploading}
                            />
                            <label htmlFor="file" className="cursor-pointer">
                              <Upload className="h-12 w-12 mx-auto text-green-400 mb-4" />
                              <p className="text-base text-gray-600 mb-2">
                                {uploadFile ? uploadFile.name : "Click to upload or drag and drop"}
                              </p>
                              <p className="text-sm text-gray-400">PDF, DOC, DOCX up to 10MB</p>
                            </label>
                          </div>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button
                          variant="outline"
                          onClick={() => {
                            setUploadDialogOpen(false)
                            setUploadFile(null)
                            setUploadTitle("")
                            setUploadType("")
                          }}
                          disabled={uploading}
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={handleUpload}
                          disabled={uploading || !uploadFile || !uploadTitle || !uploadType}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          {uploading ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Uploading...
                            </>
                          ) : (
                            "Upload Document"
                          )}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 overflow-auto p-6">
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                </div>
              ) : !project ? (
                <Card className="bg-white border-0 shadow-lg">
                  <CardContent className="p-12 text-center">
                    <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No project found</h3>
                    <p className="text-gray-600">You need to have a project assigned to upload documents.</p>
                  </CardContent>
                </Card>
              ) : (
                <Tabs defaultValue="my-documents" className="space-y-8">
                  <TabsList className="grid w-full grid-cols-3 bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                    <TabsTrigger
                      value="my-documents"
                      className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                    >
                      My Documents ({documents.length})
                    </TabsTrigger>
                    <TabsTrigger
                      value="feedback"
                      className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                    >
                      Feedback ({documentsWithFeedback.length})
                    </TabsTrigger>
                    <TabsTrigger
                      value="templates"
                      className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                    >
                      Templates
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="my-documents" className="space-y-8">
                    {/* Filters */}
                    <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                      <CardContent className="p-6">
                        <div className="flex flex-col sm:flex-row gap-6">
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
                          <div className="flex flex-col sm:flex-row gap-4">
                            <Select value={filterType} onValueChange={setFilterType}>
                              <SelectTrigger className="w-full sm:w-48 h-12 text-base">
                                <SelectValue placeholder="Type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Types</SelectItem>
                                <SelectItem value="chapter">Chapter</SelectItem>
                                <SelectItem value="proposal">Proposal</SelectItem>
                                <SelectItem value="literature-review">Literature Review</SelectItem>
                                <SelectItem value="methodology">Methodology</SelectItem>
                                <SelectItem value="results">Results</SelectItem>
                                <SelectItem value="discussion">Discussion</SelectItem>
                              </SelectContent>
                            </Select>
                            <Select value={filterStatus} onValueChange={setFilterStatus}>
                              <SelectTrigger className="w-full sm:w-48 h-12 text-base">
                                <SelectValue placeholder="Status" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                <SelectItem value="approved">Approved</SelectItem>
                                <SelectItem value="reviewed">Reviewed</SelectItem>
                                <SelectItem value="under-review">Under Review</SelectItem>
                                <SelectItem value="needs-revision">Needs Revision</SelectItem>
                                <SelectItem value="pending">Pending</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Documents List */}
                    {filteredDocuments.length === 0 ? (
                      <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                        <CardContent className="p-12 text-center">
                          <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                          <h3 className="text-xl font-semibold text-gray-900 mb-2">No documents found</h3>
                          <p className="text-gray-600 mb-4">
                            {documents.length === 0
                              ? "Upload your first document to get started"
                              : "Try adjusting your filters"}
                          </p>
                          {documents.length === 0 && (
                            <Button onClick={() => setUploadDialogOpen(true)} className="bg-green-600 hover:bg-green-700">
                              <Upload className="h-4 w-4 mr-2" />
                              Upload Document
                            </Button>
                          )}
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="space-y-6">
                        {filteredDocuments.map((doc) => (
                          <Card
                            key={doc.id}
                            className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200"
                          >
                            <CardContent className="p-6">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-6 flex-1 min-w-0">
                                  <div className="flex-shrink-0">
                                    <div className="p-3 bg-green-100 rounded-full">
                                      <FileText className="h-8 w-8 text-green-600" />
                                    </div>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <h4 className="font-semibold text-lg text-gray-900 truncate">{doc.title}</h4>
                                    <div className="flex items-center space-x-6 text-base text-gray-600 mt-2 flex-wrap gap-2">
                                      {doc.document_type && <span>{doc.document_type}</span>}
                                      {doc.file_size && (
                                        <>
                                          <span>•</span>
                                          <span>{formatFileSize(doc.file_size)}</span>
                                        </>
                                      )}
                                      <span>•</span>
                                      <span>Uploaded {formatTimestamp(doc.created_at)}</span>
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center space-x-4 flex-shrink-0">
                                  <div className="flex items-center space-x-3">
                                    {getStatusIcon(doc.status)}
                                    <Badge className={`px-3 py-1 text-base font-semibold ${getStatusColor(doc.status)}`}>
                                      {doc.status || "pending"}
                                    </Badge>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => router.push(`/dashboard/student/documents/${doc.id}`)}
                                      className="hover:bg-green-50 hover:border-green-200"
                                    >
                                      <Eye className="h-4 w-4" />
                                    </Button>
                                    {doc.file_path && (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                          window.open(doc.file_path, '_blank')
                                        }}
                                        className="hover:bg-green-50 hover:border-green-200"
                                      >
                                        <Download className="h-4 w-4" />
                                      </Button>
                                    )}
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button size="sm" variant="outline" className="hover:bg-green-50 hover:border-green-200">
                                          <MoreHorizontal className="h-4 w-4" />
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end">
                                        <DropdownMenuItem
                                          onClick={() => {
                                            setSelectedDocument(doc)
                                            setEditDialogOpen(true)
                                          }}
                                        >
                                          <Edit className="h-4 w-4 mr-2" />
                                          Edit Title
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                          onClick={() => {
                                            setSelectedDocument(doc)
                                            setDeleteDialogOpen(true)
                                          }}
                                          className="text-red-600"
                                        >
                                          <Trash2 className="h-4 w-4 mr-2" />
                                          Delete
                                        </DropdownMenuItem>
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  </div>
                                </div>
                              </div>
                              {doc.feedback && (
                                <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                                  <div className="flex items-start space-x-3">
                                    <MessageSquare className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                                    <div className="flex-1">
                                      <p className="text-base text-green-900">{doc.feedback}</p>
                                      {doc.reviewed_at && (
                                        <p className="text-sm text-green-600 mt-2">
                                          Reviewed on {formatTimestamp(doc.reviewed_at)}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="feedback" className="space-y-8">
                    <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                      <CardHeader>
                        <CardTitle className="text-2xl font-bold text-gray-900">Recent Feedback</CardTitle>
                        <CardDescription className="text-lg text-gray-600">
                          Feedback and comments from your supervisors
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        {documentsWithFeedback.length === 0 ? (
                          <div className="text-center py-12">
                            <MessageSquare className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                            <h3 className="text-xl font-semibold text-gray-900 mb-2">No feedback yet</h3>
                            <p className="text-gray-600">Your supervisor's feedback will appear here once they review your documents.</p>
                          </div>
                        ) : (
                          <div className="space-y-6">
                            {documentsWithFeedback.map((doc) => (
                              <div
                                key={doc.id}
                                className="p-6 border border-green-100 rounded-lg hover:bg-green-50/50 transition-colors"
                              >
                                <div className="flex items-start justify-between mb-4">
                                  <div>
                                    <h4 className="font-semibold text-lg text-gray-900">{doc.title}</h4>
                                    <p className="text-base text-gray-600">{doc.document_type}</p>
                                  </div>
                                  <div className="flex items-center space-x-3">
                                    <Badge className={getStatusColor(doc.status)}>{doc.status}</Badge>
                                    {doc.reviewed_at && (
                                      <span className="text-sm text-gray-400">{formatTimestamp(doc.reviewed_at)}</span>
                                    )}
                                  </div>
                                </div>
                                <p className="text-base text-gray-700 mb-4">{doc.feedback}</p>
                                <div className="flex space-x-3">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => router.push(`/dashboard/student/documents/${doc.id}`)}
                                    className="hover:bg-green-50 hover:border-green-200"
                                  >
                                    <Eye className="h-4 w-4 mr-2" />
                                    View Document
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => router.push(`/dashboard/student/messages`)}
                                    className="hover:bg-green-50 hover:border-green-200"
                                  >
                                    <MessageSquare className="h-4 w-4 mr-2" />
                                    Reply
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="templates" className="space-y-8">
                    <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                      <CardHeader>
                        <CardTitle className="text-2xl font-bold text-gray-900">Document Templates</CardTitle>
                        <CardDescription className="text-lg text-gray-600">
                          Download templates to help structure your documents
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {[
                            { name: "Chapter Template", description: "Standard chapter format", type: "docx" },
                            { name: "Thesis Template", description: "Complete thesis structure", type: "docx" },
                            { name: "Presentation Template", description: "Defense presentation", type: "pptx" },
                            { name: "Citation Guide", description: "APA/IEEE citation examples", type: "pdf" },
                          ].map((template, index) => (
                            <div
                              key={index}
                              className="p-6 border border-green-100 rounded-lg hover:bg-green-50/50 transition-colors"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-4">
                                  <div className="p-3 bg-green-100 rounded-full">
                                    <FileText className="h-8 w-8 text-green-600" />
                                  </div>
                                  <div>
                                    <h4 className="font-semibold text-lg text-gray-900">{template.name}</h4>
                                    <p className="text-base text-gray-600">{template.description}</p>
                                  </div>
                                </div>
                                <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white">
                                  <Download className="h-4 w-4 mr-2" />
                                  Download
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              )}
            </main>
          </div>
        </div>

        {/* Edit Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Document Title</DialogTitle>
              <DialogDescription>Update the title of your document</DialogDescription>
            </DialogHeader>
            {selectedDocument && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="edit-title">Title</Label>
                  <Input
                    id="edit-title"
                    defaultValue={selectedDocument.title}
                    onBlur={(e) => {
                      if (e.target.value.trim() && e.target.value !== selectedDocument.title) {
                        handleEdit(e.target.value)
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        const input = e.target as HTMLInputElement
                        if (input.value.trim() && input.value !== selectedDocument.title) {
                          handleEdit(input.value)
                        }
                      }
                    }}
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                Cancel
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete "{selectedDocument?.title}". This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SidebarProvider>
    </AuthGuard>
  )
}

