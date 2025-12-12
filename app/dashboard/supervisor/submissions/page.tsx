"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Search,
  FileText,
  Eye,
  MessageSquare,
  Clock,
  CheckCircle,
  AlertTriangle,
  Loader2,
} from "lucide-react"
import { SupervisorSidebar } from "@/components/supervisor-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { AuthGuard } from "@/components/auth-guard"
import { useAuth } from "@/contexts/auth-context"
import { useToast } from "@/components/ui/use-toast"
import { authenticatedFetch } from "@/lib/fetch-client"

interface ChapterSubmission {
  id: string
  chapter_number: number
  status: string
  submitted_at?: string
  updated_at?: string
  document_id?: string
  project?: {
    id: string
    title?: string
    student?: {
      id: string
      first_name?: string
      last_name?: string
      email?: string
    }
  } | null
  student?: {
    id: string
    first_name?: string
    last_name?: string
    email?: string
  } | null
}

export default function SupervisorSubmissionsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [chapters, setChapters] = useState<ChapterSubmission[]>([])
  
  // Review dialog state
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false)
  const [selectedSubmission, setSelectedSubmission] = useState<ChapterSubmission | null>(null)
  const [reviewDecision, setReviewDecision] = useState<"approved" | "needs_revision" | "">("")
  const [reviewFeedback, setReviewFeedback] = useState("")
  const [submitting, setSubmitting] = useState(false)

  // Fetch supervisor's chapter submissions
  const fetchData = async () => {
    setIsLoading(true)
    try {
      const response = await authenticatedFetch("/api/chapters")
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}))
        throw new Error(payload?.error || payload?.message || "Failed to fetch chapter submissions")
      }
      const submissions: ChapterSubmission[] = await response.json()
      setChapters(submissions)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to fetch submissions"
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

  const handleReview = (submission: ChapterSubmission) => {
    setSelectedSubmission(submission)
    setReviewDecision("")
    setReviewFeedback("")
    setReviewDialogOpen(true)
  }

  const handleSubmitReview = async () => {
    if (!selectedSubmission || !reviewDecision) {
      toast({
        title: "Validation Error",
        description: "Please select a status",
        variant: "destructive",
      })
      return
    }

    setSubmitting(true)
    try {
      const response = await authenticatedFetch(`/api/chapters/${selectedSubmission.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision: reviewDecision,
          comments: reviewFeedback.trim() || undefined,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to submit review")
      }

      toast({
        title: "Success",
        description: `Chapter ${selectedSubmission.chapter_number} ${reviewDecision === "approved" ? "approved" : "sent back for revisions"}`,
      })

      setReviewDialogOpen(false)
      setSelectedSubmission(null)
      setReviewDecision("")
      setReviewFeedback("")
      await fetchData()
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to submit review",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const formatTimestamp = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

    if (diffInSeconds < 60) return "just now"
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`
    return date.toLocaleDateString()
  }

  const getStatusIcon = (status?: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle className="h-5 w-5 text-green-600" />
      case "needs_revision":
        return <AlertTriangle className="h-5 w-5 text-red-600" />
      case "submitted":
      default:
        return <Clock className="h-5 w-5 text-gray-400" />
    }
  }

  const getStatusColor = (status?: string) => {
    switch (status) {
      case "approved":
        return "bg-green-600 text-white"
      case "submitted":
        return "bg-yellow-600 text-white"
      case "needs_revision":
        return "bg-red-600 text-white"
      default:
        return "bg-gray-400 text-white"
    }
  }

  const filteredChapters = chapters.filter((chapter) => {
    const studentName = `${chapter.student?.first_name ?? ""} ${chapter.student?.last_name ?? ""}`
      .trim()
      .toLowerCase()
    const matchesSearch =
      studentName.includes(searchTerm.toLowerCase()) ||
      `chapter ${chapter.chapter_number}`.includes(searchTerm.toLowerCase())
    const matchesFilter =
      filterStatus === "all" || chapter.status === filterStatus || (filterStatus === "pending" && chapter.status === "submitted")
    return matchesSearch && matchesFilter
  })

  const pendingCount = chapters.filter((c) => c.status === "submitted").length
  const approvedCount = chapters.filter((c) => c.status === "approved").length
  const needsRevisionCount = chapters.filter((c) => c.status === "needs_revision").length
  const totalChapters = chapters.length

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
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Submissions</h1>
                    <p className="text-sm sm:text-base text-gray-600">
                      Review and provide feedback on student submissions
                    </p>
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
                  {/* Stats Overview */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6">
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
                        <Clock className="h-4 w-4 text-orange-600" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{pendingCount}</div>
                        <p className="text-xs text-muted-foreground">Awaiting feedback</p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Submissions</CardTitle>
                        <FileText className="h-4 w-4 text-blue-600" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{totalChapters}</div>
                        <p className="text-xs text-muted-foreground">Chapters in queue</p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Approved</CardTitle>
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{approvedCount}</div>
                        <p className="text-xs text-muted-foreground">Accepted</p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Needs Revision</CardTitle>
                        <AlertTriangle className="h-4 w-4 text-red-600" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{needsRevisionCount}</div>
                        <p className="text-xs text-muted-foreground">Requires changes</p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Filters */}
                  <Card className="mb-6">
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex flex-col sm:flex-row gap-4">
                        <div className="flex-1">
                          <div className="relative">
                            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                            <Input
                              placeholder="Search submissions..."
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
                            <SelectItem value="all">All Status</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="approved">Approved</SelectItem>
                            <SelectItem value="needs_revision">Needs Revision</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Submissions List */}
                  {filteredChapters.length === 0 ? (
                    <Card>
                      <CardContent className="p-12 text-center">
                        <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-gray-900 mb-2">No submissions found</h3>
                        <p className="text-gray-600">
                          {chapters.length === 0
                            ? "No chapters have been submitted for review yet."
                            : "Try adjusting your filters"}
                        </p>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="space-y-4">
                      {filteredChapters.map((submission) => (
                        <Card key={submission.id} className="hover:shadow-lg transition-shadow">
                          <CardContent className="p-4 sm:p-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                              <div className="flex items-start space-x-4 flex-1 min-w-0">
                                <div className="flex-shrink-0">
                                  <div className="p-3 bg-blue-100 rounded-full">
                                    <FileText className="h-8 w-8 text-blue-600" />
                                  </div>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center space-x-3 mb-2">
                                    <h4 className="font-semibold text-lg text-gray-900 truncate">
                                      Chapter {submission.chapter_number}
                                    </h4>
                                    <Badge className={getStatusColor(submission.status)}>
                                      {submission.status}
                                    </Badge>
                                  </div>
                                  {submission.student && (
                                    <p className="text-base text-gray-600 mb-1">
                                      {submission.student.first_name} {submission.student.last_name}
                                    </p>
                                  )}
                                  <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                                    <span>•</span>
                                    <span>
                                      Submitted{" "}
                                      {formatTimestamp(
                                        submission.submitted_at ||
                                          submission.updated_at ||
                                          new Date().toISOString(),
                                      )}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2 flex-shrink-0">
                                {submission.project?.id && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      router.push(`/dashboard/supervisor/students/${submission.project?.id}`)
                                    }
                                    className="hover:bg-green-50 hover:border-green-200"
                                  >
                                    <Eye className="h-4 w-4 mr-2" />
                                    View Project
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  onClick={() => handleReview(submission)}
                                  className="bg-green-600 hover:bg-green-700 text-white"
                                >
                                  <MessageSquare className="h-4 w-4 mr-2" />
                                  Review
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </>
              )}
            </main>
          </div>
        </div>

        {/* Review Dialog */}
        <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
          <DialogContent className="sm:max-w-[700px]">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold">Review Submission</DialogTitle>
              <DialogDescription className="text-lg">
                {selectedSubmission
                  ? `Chapter ${selectedSubmission.chapter_number} for ${
                      selectedSubmission.student?.first_name ?? ""
                    } ${selectedSubmission.student?.last_name ?? ""}`
                  : ""}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6">
              <div>
                <Label htmlFor="status" className="text-base font-semibold text-gray-700 mb-3 block">
                  Status *
                </Label>
                <Select value={reviewDecision} onValueChange={(value) => setReviewDecision(value as any)} disabled={submitting}>
                  <SelectTrigger className="h-12 text-base">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="approved">Approve</SelectItem>
                    <SelectItem value="needs_revision">Request Revisions</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="feedback" className="text-base font-semibold text-gray-700 mb-3 block">
                  Feedback
                </Label>
                <Textarea
                  id="feedback"
                  value={reviewFeedback}
                  onChange={(e) => setReviewFeedback(e.target.value)}
                  placeholder="Provide detailed feedback for the student..."
                  rows={6}
                  className="text-base"
                  disabled={submitting}
                />
                <p className="text-sm text-gray-500 mt-2">
                  Provide constructive feedback to help the student improve their work.
                </p>
              </div>
              {selectedSubmission?.document_id && (
                <p className="text-sm text-gray-500">
                  Document ID: {selectedSubmission.document_id}. Open the student's project workspace to download the file.
                </p>
              )}
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setReviewDialogOpen(false)
                  setSelectedSubmission(null)
                  setReviewDecision("")
                  setReviewFeedback("")
                }}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmitReview}
                disabled={submitting || !reviewDecision}
                className="bg-green-600 hover:bg-green-700"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Submit Review"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </SidebarProvider>
    </AuthGuard>
  )
}

