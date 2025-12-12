"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/auth-context"
import { useToast } from "@/components/ui/use-toast"
import { useRouter, useSearchParams } from "next/navigation"
import { authenticatedFetch } from "@/lib/fetch-client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Upload,
  FileText,
  ImageIcon,
  Video,
  Archive,
  CheckCircle,
  AlertCircle,
  Clock,
  Download,
  Eye,
  Trash2,
  Plus,
} from "lucide-react"
import { StudentSidebar } from "@/components/student-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"

interface UploadedFile {
  id: string
  name: string
  size: string
  type: string
  uploadDate: string
  status: "uploading" | "completed" | "failed"
  progress: number
  category: string
  description?: string
}

export default function StudentUpload() {
  const { user } = useAuth()
  const { toast } = useToast()
  const router = useRouter()
  const searchParams = useSearchParams()
  const rawChapterParam = searchParams.get("chapter")
  const parsedChapter = rawChapterParam ? Number(rawChapterParam) : null
  const targetChapterNumber =
    parsedChapter && !Number.isNaN(parsedChapter) && parsedChapter > 0
      ? parsedChapter
      : null
  const isChapterUploadMode = targetChapterNumber !== null
  const [dragActive, setDragActive] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [project, setProject] = useState<any>(null)
  const [chapterSubmissionStatus, setChapterSubmissionStatus] = useState<string | null>(null)

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files)
    }
  }

  const handleFiles = async (files: FileList) => {
    if (!project) {
      toast({
        title: "Error",
        description: "No project found. Please create a project first.",
        variant: "destructive",
      })
      return
    }

    Array.from(files).forEach(async (file) => {
      const newFile: UploadedFile = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        name: file.name,
        size: formatFileSize(file.size),
        type: getFileType(file.name),
        uploadDate: new Date().toISOString().split("T")[0],
        status: "uploading",
        progress: 0,
        category: "Other",
      }

      setUploadedFiles((prev) => [...prev, newFile])

      // Upload file to server
      try {
        const formData = new FormData()
        formData.append("file", file)
        formData.append("title", file.name)

        const response = await authenticatedFetch(`/api/projects/${project.id}/documents`, {
          method: "POST",
          body: formData,
        })

        if (response.ok) {
          const uploadedDoc = await response.json()
          // Update file status
          setUploadedFiles((prev) =>
            prev.map((f) =>
              f.id === newFile.id
                ? {
                    ...f,
                    id: uploadedDoc.id,
                    status: "completed",
                    progress: 100,
                  }
                : f
            )
          )
          toast({
            title: "Success",
            description: "File uploaded successfully",
          })

          if (isChapterUploadMode && targetChapterNumber) {
            try {
              const chapterResponse = await authenticatedFetch("/api/chapters", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  chapterNumber: targetChapterNumber,
                  documentId: uploadedDoc.id,
                  projectId: project.id,
                }),
              })

              if (!chapterResponse.ok) {
                const errorPayload = await chapterResponse.json().catch(() => ({}))
                throw new Error(
                  errorPayload.error ||
                    errorPayload.message ||
                    "Chapter submission failed",
                )
              }

              setChapterSubmissionStatus(`Chapter ${targetChapterNumber} submitted for review.`)
              toast({
                title: "Chapter Submitted",
                description: `Chapter ${targetChapterNumber} has been submitted for supervisor review.`,
              })
            } catch (chapterError) {
              console.error("Chapter submission failed", chapterError)
              setChapterSubmissionStatus("Failed to submit chapter. Please try again.")
              toast({
                title: "Chapter Submission Failed",
                description:
                  chapterError instanceof Error
                    ? chapterError.message
                    : "Unable to submit chapter",
                variant: "destructive",
              })
            }
          }
        } else {
          throw new Error("Upload failed")
        }
      } catch (error) {
        setUploadedFiles((prev) =>
          prev.map((f) =>
            f.id === newFile.id
              ? {
                  ...f,
                  status: "error",
                }
              : f
          )
        )
        toast({
          title: "Error",
          description: "Failed to upload file",
          variant: "destructive",
        })
      }
    })
  }

  // Fetch real documents on mount
  useEffect(() => {
    const fetchDocuments = async () => {
      if (!user || !project) return
      
      setIsLoading(true)
      try {
        const response = await authenticatedFetch(`/api/projects/${project.id}/documents`)
        if (response.ok) {
          const docs = await response.json()
          // Transform documents to match UploadedFile interface
          const transformedFiles: UploadedFile[] = docs.map((doc: any) => ({
            id: doc.id,
            name: doc.file_name || doc.title,
            size: doc.file_size ? formatFileSize(doc.file_size) : "Unknown",
            type: getFileType(doc.file_name || doc.title),
            uploadDate: new Date(doc.created_at).toISOString().split("T")[0],
            status: "completed",
            progress: 100,
            category: doc.document_type || "Other",
            description: doc.description,
          }))
          setUploadedFiles(transformedFiles)
        }
      } catch (error) {
        console.error("Error fetching documents:", error)
      } finally {
        setIsLoading(false)
      }
    }

    if (user && project) {
      fetchDocuments()
    }
  }, [user, project])

  // Fetch project on mount
  useEffect(() => {
    const fetchProject = async () => {
      if (!user) return
      
      try {
        const response = await authenticatedFetch("/api/projects")
        if (response.ok) {
          const projects = await response.json()
          const studentProject = Array.isArray(projects) 
            ? projects.find((p: any) => p.student_id === user.id) || projects[0]
            : projects
          setProject(studentProject || null)
        }
      } catch (error) {
        console.error("Error fetching project:", error)
      }
    }

    if (user) {
      fetchProject()
    }
  }, [user])

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const getFileType = (filename: string) => {
    const extension = filename.split(".").pop()?.toLowerCase()
    if (["pdf", "doc", "docx", "txt"].includes(extension || "")) return "document"
    if (["jpg", "jpeg", "png", "gif", "svg"].includes(extension || "")) return "image"
    if (["mp4", "avi", "mov", "wmv"].includes(extension || "")) return "video"
    if (["zip", "rar", "7z"].includes(extension || "")) return "archive"
    if (["xls", "xlsx", "csv"].includes(extension || "")) return "spreadsheet"
    if (["ppt", "pptx"].includes(extension || "")) return "presentation"
    return "other"
  }

  const getFileIcon = (type: string) => {
    switch (type) {
      case "document":
        return <FileText className="h-8 w-8 text-accent" />
      case "image":
        return <ImageIcon className="h-8 w-8 text-primary" />
      case "video":
        return <Video className="h-8 w-8 text-secondary-foreground" />
      case "archive":
        return <Archive className="h-8 w-8 text-orange-600" />
      default:
        return <FileText className="h-8 w-8 text-gray-600" />
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-5 w-5 text-primary" />
      case "uploading":
        return <Clock className="h-5 w-5 text-accent" />
      case "failed":
        return <AlertCircle className="h-5 w-5 text-red-600" />
      default:
        return <Clock className="h-5 w-5 text-gray-600" />
    }
  }

  const deleteFile = (fileId: string) => {
    setUploadedFiles((prev) => prev.filter((file) => file.id !== fileId))
  }

  const categories = ["Chapter", "Data", "Presentation", "Image", "Reference", "Other"]

  return (
    <SidebarProvider>
    <div className="flex h-screen bg-gradient-to-br from-gray-50 to-primary/10">
        <StudentSidebar />

        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
        <header className="bg-white/80 backdrop-blur-sm border-b border-primary/20 px-6 py-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <SidebarTrigger className="-ml-1" />
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">File Upload</h1>
                  <p className="text-lg text-gray-600">Upload and manage your research documents</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-3 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-200">
                      <Plus className="h-5 w-5 mr-2" />
                      Upload Files
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle className="text-2xl font-bold text-gray-900">Upload New Files</DialogTitle>
                      <DialogDescription className="text-lg text-gray-600">
                        Add files to your research repository
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-6">
                      <div>
                        <Label htmlFor="category" className="text-base font-semibold text-gray-700">
                          Category
                        </Label>
                        <Select>
                          <SelectTrigger className="mt-2 h-12 text-base">
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                          <SelectContent>
                            {categories.map((category) => (
                              <SelectItem key={category} value={category.toLowerCase()}>
                                {category}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="description" className="text-base font-semibold text-gray-700">
                          Description (Optional)
                        </Label>
                        <Textarea
                          id="description"
                          placeholder="Brief description of the file"
                          rows={3}
                          className="mt-2 text-base"
                        />
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </header>

        {isChapterUploadMode && (
          <div className="mx-6 my-4 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-primary">
            <p className="font-semibold">
              Chapter {targetChapterNumber} submission mode
            </p>
            <p>
              The next file you upload will be attached to Chapter {targetChapterNumber} and sent
              for supervisor review automatically.
            </p>
            {chapterSubmissionStatus && (
              <p className="mt-1 text-primary/90">{chapterSubmissionStatus}</p>
            )}
          </div>
        )}

          {/* Main Content */}
          <main className="flex-1 overflow-auto p-6">
            <div className="max-w-6xl mx-auto space-y-8">
              {/* Upload Area */}
              <Card className="bg-white/80 backdrop-blur-sm border-primary/20 shadow-lg hover:shadow-xl transition-all duration-200">
                <CardHeader>
                  <CardTitle className="text-2xl font-bold text-gray-900">Upload Files</CardTitle>
                  <CardDescription className="text-lg text-gray-600">
                    Drag and drop files or click to browse
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div
                    className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
                      dragActive ? "border-primary bg-primary/10" : "border-primary/30 hover:border-primary/50"
                    }`}
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                  >
                    <Upload className="h-16 w-16 text-primary mx-auto mb-6" />
                    <h3 className="text-2xl font-semibold text-gray-900 mb-3">Drop files here</h3>
                    <p className="text-lg text-gray-600 mb-6">or click to browse from your computer</p>
                    <Input
                      type="file"
                      multiple
                      className="hidden"
                      id="file-upload"
                      onChange={(e) => e.target.files && handleFiles(e.target.files)}
                    />
                    <Label htmlFor="file-upload">
                      <Button asChild className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-3 text-lg font-semibold">
                        <span>Browse Files</span>
                      </Button>
                    </Label>
                    <p className="text-base text-gray-500 mt-6">
                      Supported formats: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, JPG, PNG, ZIP
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* File Statistics */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <Card className="bg-white/80 backdrop-blur-sm border-primary/20 shadow-lg hover:shadow-xl transition-all duration-200">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-base font-semibold text-gray-600">Total Files</p>
                        <p className="text-3xl font-bold text-gray-900">{uploadedFiles.length}</p>
                      </div>
                      <FileText className="h-12 w-12 text-primary" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white/80 backdrop-blur-sm border-primary/20 shadow-lg hover:shadow-xl transition-all duration-200">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-base font-semibold text-gray-600">Completed</p>
                        <p className="text-3xl font-bold text-primary">
                          {uploadedFiles.filter((f) => f.status === "completed").length}
                        </p>
                      </div>
                      <CheckCircle className="h-12 w-12 text-primary" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white/80 backdrop-blur-sm border-primary/20 shadow-lg hover:shadow-xl transition-all duration-200">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-base font-semibold text-gray-600">Uploading</p>
                        <p className="text-3xl font-bold text-accent">
                          {uploadedFiles.filter((f) => f.status === "uploading").length}
                        </p>
                      </div>
                      <Clock className="h-12 w-12 text-accent" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white/80 backdrop-blur-sm border-primary/20 shadow-lg hover:shadow-xl transition-all duration-200">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-base font-semibold text-gray-600">Total Size</p>
                        <p className="text-3xl font-bold text-gray-900">23.6 MB</p>
                      </div>
                      <Archive className="h-12 w-12 text-secondary-foreground" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Uploaded Files */}
              <Card className="bg-white/80 backdrop-blur-sm border-primary/20 shadow-lg hover:shadow-xl transition-all duration-200">
                <CardHeader>
                  <CardTitle className="text-2xl font-bold text-gray-900">Recent Uploads</CardTitle>
                  <CardDescription className="text-lg text-gray-600">Manage your uploaded files</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {uploadedFiles.map((file) => (
                      <div
                        key={file.id}
                        className="flex items-center space-x-6 p-6 border border-primary/20 rounded-lg hover:bg-primary/10 transition-colors"
                      >
                        <div className="flex-shrink-0">{getFileIcon(file.type)}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-semibold text-lg text-gray-900 truncate">{file.name}</h4>
                            <div className="flex items-center space-x-3">
                              {getStatusIcon(file.status)}
                              <Badge variant="outline" className="px-3 py-1 text-base border-primary/40 text-primary">
                                {file.category}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex items-center space-x-6 text-base text-gray-600">
                            <span>{file.size}</span>
                            <span>{new Date(file.uploadDate).toLocaleDateString()}</span>
                            {file.description && <span className="truncate">{file.description}</span>}
                          </div>
                          {file.status === "uploading" && (
                            <div className="mt-3">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-sm text-gray-600">Uploading...</span>
                                <span className="text-sm text-gray-600">{Math.round(file.progress)}%</span>
                              </div>
                              <Progress value={file.progress} className="h-2" />
                            </div>
                          )}
                        </div>
                        <div className="flex items-center space-x-3">
                          {file.status === "completed" && (
                            <>
                              <Button variant="outline" size="sm" className="hover:bg-primary/10 hover:border-primary/40">
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button variant="outline" size="sm" className="hover:bg-primary/10 hover:border-primary/40">
                                <Download className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => deleteFile(file.id)}
                            className="hover:bg-red-50 hover:border-red-200 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  )
}
