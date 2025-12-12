"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Search,
  FileText,
  Download,
  Eye,
  MessageSquare,
  Clock,
  CheckCircle,
  AlertTriangle,
  Star,
  Calendar,
} from "lucide-react"
import { SupervisorSidebar } from "@/components/supervisor-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"

export default function SupervisorSubmissionsPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [selectedSubmission, setSelectedSubmission] = useState<number | null>(null)
  const [feedback, setFeedback] = useState("")

  const submissions = [
    {
      id: 1,
      student: "Alice Smith",
      studentId: "CS2024001",
      avatar: "/placeholder.svg?height=40&width=40",
      document: "Chapter 3 - Methodology",
      type: "Chapter",
      submittedAt: "2 hours ago",
      dueDate: "April 15, 2024",
      status: "pending",
      priority: "high",
      fileSize: "2.4 MB",
      version: "v3.2",
      description: "Updated methodology section with new data collection procedures and analysis framework.",
    },
    {
      id: 2,
      student: "Carol Davis",
      studentId: "CS2024003",
      avatar: "/placeholder.svg?height=40&width=40",
      document: "Literature Review Update",
      type: "Literature Review",
      submittedAt: "1 day ago",
      dueDate: "April 10, 2024",
      status: "reviewed",
      priority: "medium",
      fileSize: "1.8 MB",
      version: "v2.1",
      description: "Comprehensive literature review covering recent advances in AI ethics and governance.",
    },
    {
      id: 3,
      student: "Bob Wilson",
      studentId: "CS2024002",
      avatar: "/placeholder.svg?height=40&width=40",
      document: "Research Proposal Draft",
      type: "Proposal",
      submittedAt: "3 days ago",
      dueDate: "April 5, 2024",
      status: "needs-revision",
      priority: "high",
      fileSize: "3.1 MB",
      version: "v1.5",
      description: "Initial research proposal for blockchain security analysis with focus on smart contracts.",
    },
    {
      id: 4,
      student: "David Chen",
      studentId: "CS2024004",
      avatar: "/placeholder.svg?height=40&width=40",
      document: "Data Analysis Results",
      type: "Results",
      submittedAt: "5 days ago",
      dueDate: "April 1, 2024",
      status: "approved",
      priority: "medium",
      fileSize: "4.2 MB",
      version: "v1.0",
      description: "Preliminary results from quantum computing simulation experiments.",
    },
  ]

  const filteredSubmissions = submissions.filter((submission) => {
    const matchesSearch =
      submission.student.toLowerCase().includes(searchTerm.toLowerCase()) ||
      submission.document.toLowerCase().includes(searchTerm.toLowerCase()) ||
      submission.type.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesFilter = filterStatus === "all" || submission.status === filterStatus
    return matchesSearch && matchesFilter
  })

  const handleProvideFeedback = (submissionId: number) => {
    setSelectedSubmission(submissionId)
    // In a real app, this would open a modal or navigate to a feedback form
  }

  return (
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
            {/* Stats Overview */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
                  <Clock className="h-4 w-4 text-orange-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{submissions.filter((s) => s.status === "pending").length}</div>
                  <p className="text-xs text-muted-foreground">Awaiting feedback</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Reviewed</CardTitle>
                  <CheckCircle className="h-4 w-4 text-green-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{submissions.filter((s) => s.status === "reviewed").length}</div>
                  <p className="text-xs text-muted-foreground">Feedback provided</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Needs Revision</CardTitle>
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {submissions.filter((s) => s.status === "needs-revision").length}
                  </div>
                  <p className="text-xs text-muted-foreground">Requires changes</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Approved</CardTitle>
                  <Star className="h-4 w-4 text-blue-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{submissions.filter((s) => s.status === "approved").length}</div>
                  <p className="text-xs text-muted-foreground">Final approval</p>
                </CardContent>
              </Card>
            </div>

            {/* Filters and Search */}
            <Card className="mb-6">
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <CardTitle>Document Submissions</CardTitle>
                    <CardDescription>Review and manage student document submissions</CardDescription>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-4 sm:space-y-0 sm:space-x-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search submissions, students, or document types..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger className="w-full sm:w-48">
                      <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Submissions</SelectItem>
                      <SelectItem value="pending">Pending Review</SelectItem>
                      <SelectItem value="reviewed">Reviewed</SelectItem>
                      <SelectItem value="needs-revision">Needs Revision</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
            </Card>

            {/* Submissions List */}
            <Tabs defaultValue="list" className="space-y-6">
              <TabsList>
                <TabsTrigger value="list">List View</TabsTrigger>
                <TabsTrigger value="priority">Priority Queue</TabsTrigger>
                <TabsTrigger value="calendar">Calendar View</TabsTrigger>
              </TabsList>

              <TabsContent value="list" className="space-y-6">
                <div className="space-y-4">
                  {filteredSubmissions.map((submission) => (
                    <Card key={submission.id}>
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start space-x-4">
                            <Avatar>
                              <AvatarImage src={submission.avatar || "/placeholder.svg"} alt={submission.student} />
                              <AvatarFallback>
                                {submission.student
                                  .split(" ")
                                  .map((n) => n[0])
                                  .join("")}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <div className="flex items-center space-x-2 mb-2">
                                <h4 className="font-medium text-lg">{submission.document}</h4>
                                <Badge variant="outline">{submission.type}</Badge>
                                <Badge variant="outline">{submission.version}</Badge>
                                {submission.priority === "high" && <Badge variant="destructive">High Priority</Badge>}
                              </div>
                              <p className="text-sm text-gray-600 mb-2">
                                by {submission.student} ({submission.studentId})
                              </p>
                              <p className="text-sm text-gray-700 mb-3">{submission.description}</p>
                              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                                <div className="flex items-center space-x-1">
                                  <Clock className="h-4 w-4" />
                                  <span>Submitted {submission.submittedAt}</span>
                                </div>
                                <div className="flex items-center space-x-1">
                                  <Calendar className="h-4 w-4" />
                                  <span>Due {submission.dueDate}</span>
                                </div>
                                <div className="flex items-center space-x-1">
                                  <FileText className="h-4 w-4" />
                                  <span>{submission.fileSize}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Badge
                              variant={
                                submission.status === "pending"
                                  ? "default"
                                  : submission.status === "reviewed"
                                    ? "secondary"
                                    : submission.status === "approved"
                                      ? "default"
                                      : "destructive"
                              }
                            >
                              {submission.status}
                            </Badge>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2 mt-4">
                          <Button size="sm" className="w-full sm:w-auto">
                            <Eye className="h-4 w-4 mr-2" />
                            Review Document
                          </Button>
                          <Button size="sm" variant="outline" className="w-full sm:w-auto">
                            <Download className="h-4 w-4 mr-2" />
                            Download
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full sm:w-auto"
                            onClick={() => handleProvideFeedback(submission.id)}
                          >
                            <MessageSquare className="h-4 w-4 mr-2" />
                            Provide Feedback
                          </Button>
                        </div>

                        {selectedSubmission === submission.id && (
                          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                            <h5 className="font-medium mb-2">Provide Feedback</h5>
                            <Textarea
                              placeholder="Enter your feedback here..."
                              value={feedback}
                              onChange={(e) => setFeedback(e.target.value)}
                              rows={4}
                              className="mb-3"
                            />
                            <div className="flex space-x-2">
                              <Button size="sm">Submit Feedback</Button>
                              <Button size="sm" variant="outline" onClick={() => setSelectedSubmission(null)}>
                                Cancel
                              </Button>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="priority" className="space-y-6">
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-red-600">High Priority</CardTitle>
                      <CardDescription>Urgent submissions requiring immediate attention</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {submissions
                          .filter((s) => s.priority === "high")
                          .map((submission) => (
                            <div
                              key={submission.id}
                              className="flex items-center justify-between p-3 border rounded-lg"
                            >
                              <div className="flex items-center space-x-3">
                                <Avatar className="h-8 w-8">
                                  <AvatarImage src={submission.avatar || "/placeholder.svg"} alt={submission.student} />
                                  <AvatarFallback>
                                    {submission.student
                                      .split(" ")
                                      .map((n) => n[0])
                                      .join("")}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <h4 className="font-medium">{submission.document}</h4>
                                  <p className="text-sm text-gray-600">{submission.student}</p>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2">
                                <Badge variant="destructive">{submission.status}</Badge>
                                <Button size="sm">Review</Button>
                              </div>
                            </div>
                          ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-orange-600">Medium Priority</CardTitle>
                      <CardDescription>Standard submissions for review</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {submissions
                          .filter((s) => s.priority === "medium")
                          .map((submission) => (
                            <div
                              key={submission.id}
                              className="flex items-center justify-between p-3 border rounded-lg"
                            >
                              <div className="flex items-center space-x-3">
                                <Avatar className="h-8 w-8">
                                  <AvatarImage src={submission.avatar || "/placeholder.svg"} alt={submission.student} />
                                  <AvatarFallback>
                                    {submission.student
                                      .split(" ")
                                      .map((n) => n[0])
                                      .join("")}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <h4 className="font-medium">{submission.document}</h4>
                                  <p className="text-sm text-gray-600">{submission.student}</p>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2">
                                <Badge variant="secondary">{submission.status}</Badge>
                                <Button size="sm" variant="outline">
                                  Review
                                </Button>
                              </div>
                            </div>
                          ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="calendar" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Submission Calendar</CardTitle>
                    <CardDescription>View submissions by due date</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="text-center py-8 text-gray-500">
                        <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <p>Calendar view coming soon</p>
                        <p className="text-sm">This will show submissions organized by due dates</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </main>
        </div>
      </div>
    </SidebarProvider>
  )
}
