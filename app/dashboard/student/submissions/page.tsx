/**
 * Student Submissions Page
 * Allows students to create and manage submissions
 */

"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  FileText,
  Plus,
  Upload,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  Eye,
} from "lucide-react"
import { StudentSidebar } from "@/components/student-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { AuthGuard } from "@/components/auth-guard"
import { useToast } from "@/components/ui/use-toast"
import { fetchWithCsrf } from "@/lib/csrf-client"

interface Submission {
  id: string
  project_id: string
  submission_type_id: string
  title: string
  version: string
  status: string
  submission_date?: string | null
  deadline_date?: string | null
  is_late: boolean
  created_at: string
  submission_type?: {
    id: string
    name: string
    workflow_stage: string
  }
  project?: {
    id: string
    title: string
  }
}

interface SubmissionType {
  id: string
  name: string
  description?: string
  workflow_stage?: string
  is_mandatory: boolean
}

interface Project {
  id: string
  title: string
}

export default function StudentSubmissionsPage() {
  const { toast } = useToast()
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [submissionTypes, setSubmissionTypes] = useState<SubmissionType[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [formData, setFormData] = useState({
    project_id: "",
    submission_type_id: "",
    title: "",
    deadline_date: "",
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [submissionsRes, typesRes, projectsRes] = await Promise.all([
        fetchWithCsrf("/api/submissions"),
        fetchWithCsrf("/api/submission-types"),
        fetchWithCsrf("/api/projects"),
      ])

      if (submissionsRes.ok) {
        const submissionsData = await submissionsRes.json()
        setSubmissions(submissionsData)
      }

      if (typesRes.ok) {
        const typesData = await typesRes.json()
        setSubmissionTypes(typesData)
      }

      if (projectsRes.ok) {
        const projectsData = await projectsRes.json()
        setProjects(projectsData)
      }
    } catch (error) {
      console.error("Error fetching data:", error)
      toast({
        title: "Error",
        description: "Failed to load data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSubmission = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const response = await fetchWithCsrf("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || "Failed to create submission")
      }

      toast({
        title: "Success",
        description: "Submission created successfully",
      })
      setIsDialogOpen(false)
      setFormData({
        project_id: "",
        submission_type_id: "",
        title: "",
        deadline_date: "",
      })
      fetchData()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create submission",
        variant: "destructive",
      })
    }
  }

  const handleSubmit = async (submissionId: string) => {
    try {
      const response = await fetchWithCsrf(`/api/submissions/${submissionId}`, {
        method: "POST",
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || "Failed to submit")
      }

      toast({
        title: "Success",
        description: "Submission submitted for review",
      })
      fetchData()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to submit",
        variant: "destructive",
      })
    }
  }

  const getStatusBadge = (status: string, isLate: boolean) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive"; icon: any }> = {
      draft: { variant: "secondary", icon: FileText },
      submitted: { variant: "default", icon: Clock },
      "under-review": { variant: "default", icon: Eye },
      "revision-required": { variant: "destructive", icon: AlertCircle },
      approved: { variant: "default", icon: CheckCircle },
      rejected: { variant: "destructive", icon: XCircle },
      resubmitted: { variant: "default", icon: Upload },
    }

    const config = variants[status] || { variant: "secondary" as const, icon: FileText }
    const Icon = config.icon

    return (
      <Badge variant={config.variant} className={isLate ? "border-red-500" : ""}>
        <Icon className="mr-1 h-3 w-3" />
        {status.replace("-", " ")}
        {isLate && " (Late)"}
      </Badge>
    )
  }

  return (
    <AuthGuard requiredRole="student">
      <SidebarProvider>
        <div className="flex min-h-screen w-full">
          <StudentSidebar />
          <div className="flex-1 flex flex-col">
            <header className="flex h-16 items-center gap-4 border-b px-6">
              <SidebarTrigger />
              <h1 className="text-2xl font-semibold">My Submissions</h1>
            </header>

            <main className="flex-1 p-6">
              <div className="mb-6 flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-semibold">Submissions</h2>
                  <p className="text-sm text-muted-foreground">
                    Create and manage your project submissions
                  </p>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="mr-2 h-4 w-4" />
                      New Submission
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create Submission</DialogTitle>
                      <DialogDescription>
                        Create a new submission for your project
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateSubmission}>
                      <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                          <Label htmlFor="project_id">Project</Label>
                          <Select
                            value={formData.project_id}
                            onValueChange={(value) =>
                              setFormData({ ...formData, project_id: value })
                            }
                            required
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select project" />
                            </SelectTrigger>
                            <SelectContent>
                              {projects.map((project) => (
                                <SelectItem key={project.id} value={project.id}>
                                  {project.title}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="submission_type_id">Submission Type</Label>
                          <Select
                            value={formData.submission_type_id}
                            onValueChange={(value) =>
                              setFormData({ ...formData, submission_type_id: value })
                            }
                            required
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select submission type" />
                            </SelectTrigger>
                            <SelectContent>
                              {submissionTypes.map((type) => (
                                <SelectItem key={type.id} value={type.id}>
                                  {type.name}
                                  {type.is_mandatory && " (Required)"}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="title">Title</Label>
                          <Input
                            id="title"
                            placeholder="Submission title"
                            value={formData.title}
                            onChange={(e) =>
                              setFormData({ ...formData, title: e.target.value })
                            }
                            required
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="deadline_date">Deadline (Optional)</Label>
                          <Input
                            id="deadline_date"
                            type="date"
                            value={formData.deadline_date}
                            onChange={(e) =>
                              setFormData({ ...formData, deadline_date: e.target.value })
                            }
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button type="submit">Create Submission</Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              ) : submissions.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-muted-foreground">No submissions found</p>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Title</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Project</TableHead>
                          <TableHead>Version</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Deadline</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {submissions.map((submission) => (
                          <TableRow key={submission.id}>
                            <TableCell className="font-medium">{submission.title}</TableCell>
                            <TableCell>
                              {submission.submission_type?.name || "Unknown"}
                            </TableCell>
                            <TableCell>
                              {submission.project?.title || "Unknown"}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">{submission.version}</Badge>
                            </TableCell>
                            <TableCell>
                              {getStatusBadge(submission.status, submission.is_late)}
                            </TableCell>
                            <TableCell>
                              {submission.deadline_date
                                ? new Date(submission.deadline_date).toLocaleDateString()
                                : "—"}
                            </TableCell>
                            <TableCell>
                              {submission.status === "draft" && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleSubmit(submission.id)}
                                >
                                  Submit
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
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

