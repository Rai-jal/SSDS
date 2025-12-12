"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
} from "lucide-react"
import { StudentSidebar } from "@/components/student-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"

export default function StudentDocuments() {
  const [searchTerm, setSearchTerm] = useState("")
  const [filterType, setFilterType] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")

  const documents = [
    {
      id: 1,
      name: "Methodology Chapter v3.2",
      type: "Chapter",
      size: "2.4 MB",
      uploadDate: "2024-01-15",
      status: "reviewed",
      version: "3.2",
      feedback:
        "Great progress on the methodology section. Consider adding more detail to the data preprocessing steps.",
      supervisor: "Dr. Sarah Johnson",
      feedbackDate: "2024-01-17",
    },
    {
      id: 2,
      name: "Literature Review v2.1",
      type: "Chapter",
      size: "3.1 MB",
      uploadDate: "2024-01-10",
      status: "approved",
      version: "2.1",
      feedback: "Excellent coverage of recent papers. The synthesis is well done.",
      supervisor: "Dr. Sarah Johnson",
      feedbackDate: "2024-01-12",
    },
    {
      id: 3,
      name: "Research Proposal Final",
      type: "Proposal",
      size: "1.8 MB",
      uploadDate: "2024-01-05",
      status: "approved",
      version: "Final",
      feedback: "Approved with minor revisions. Well-structured proposal.",
      supervisor: "Dr. Sarah Johnson",
      feedbackDate: "2024-01-08",
    },
    {
      id: 4,
      name: "Data Collection Plan",
      type: "Plan",
      size: "0.9 MB",
      uploadDate: "2024-01-20",
      status: "pending",
      version: "1.0",
      feedback: null,
      supervisor: null,
      feedbackDate: null,
    },
    {
      id: 5,
      name: "Ethics Application",
      type: "Application",
      size: "1.2 MB",
      uploadDate: "2024-01-18",
      status: "under-review",
      version: "1.1",
      feedback: null,
      supervisor: "Ethics Committee",
      feedbackDate: null,
    },
  ]

  const templates = [
    { name: "Chapter Template", description: "Standard chapter format", type: "docx" },
    { name: "Thesis Template", description: "Complete thesis structure", type: "docx" },
    { name: "Presentation Template", description: "Defense presentation", type: "pptx" },
    { name: "Citation Guide", description: "APA/IEEE citation examples", type: "pdf" },
  ]

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle className="h-5 w-5 text-green-600" />
      case "reviewed":
        return <MessageSquare className="h-5 w-5 text-blue-600" />
      case "under-review":
        return <Clock className="h-5 w-5 text-yellow-600" />
      case "pending":
        return <AlertTriangle className="h-5 w-5 text-gray-400" />
      default:
        return <FileText className="h-5 w-5 text-gray-400" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "default"
      case "reviewed":
        return "secondary"
      case "under-review":
        return "outline"
      case "pending":
        return "outline"
      default:
        return "outline"
    }
  }

  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch = doc.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesType = filterType === "all" || doc.type.toLowerCase() === filterType.toLowerCase()
    const matchesStatus = filterStatus === "all" || doc.status === filterStatus
    return matchesSearch && matchesType && matchesStatus
  })

  return (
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
                <Dialog>
                  <DialogTrigger asChild>
                    <Button className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-200">
                      <Upload className="h-5 w-5 mr-2" />
                      Upload Document
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle className="text-2xl font-bold text-gray-900">Upload New Document</DialogTitle>
                      <DialogDescription className="text-lg text-gray-600">
                        Upload a new version of your document for review
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-6">
                      <div>
                        <label className="block text-base font-semibold text-gray-700 mb-3">Document Type</label>
                        <Select>
                          <SelectTrigger className="h-12 text-base">
                            <SelectValue placeholder="Select document type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="chapter">Chapter</SelectItem>
                            <SelectItem value="proposal">Proposal</SelectItem>
                            <SelectItem value="plan">Plan</SelectItem>
                            <SelectItem value="application">Application</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label className="block text-base font-semibold text-gray-700 mb-3">File</label>
                        <div className="border-2 border-dashed border-green-300 rounded-lg p-8 text-center hover:border-green-400 transition-colors">
                          <Upload className="h-12 w-12 mx-auto text-green-400 mb-4" />
                          <p className="text-base text-gray-600 mb-2">Click to upload or drag and drop</p>
                          <p className="text-sm text-gray-400">PDF, DOC, DOCX up to 10MB</p>
                        </div>
                      </div>
                      <Button className="w-full bg-green-600 hover:bg-green-700 py-3 text-base font-semibold">
                        Upload Document
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-auto p-6">
            <Tabs defaultValue="my-documents" className="space-y-8">
              <TabsList className="grid w-full grid-cols-3 bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                <TabsTrigger
                  value="my-documents"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                >
                  My Documents
                </TabsTrigger>
                <TabsTrigger
                  value="feedback"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                >
                  Feedback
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
                            <SelectItem value="plan">Plan</SelectItem>
                            <SelectItem value="application">Application</SelectItem>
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
                            <SelectItem value="pending">Pending</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Documents List */}
                <div className="space-y-6">
                  {filteredDocuments.map((doc) => (
                    <Card
                      key={doc.id}
                      className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200"
                    >
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-6">
                            <div className="flex-shrink-0">
                              <div className="p-3 bg-green-100 rounded-full">
                                <FileText className="h-8 w-8 text-green-600" />
                              </div>
                            </div>
                            <div>
                              <h4 className="font-semibold text-lg text-gray-900">{doc.name}</h4>
                              <div className="flex items-center space-x-6 text-base text-gray-600 mt-2">
                                <span>{doc.type}</span>
                                <span>•</span>
                                <span>{doc.size}</span>
                                <span>•</span>
                                <span>v{doc.version}</span>
                                <span>•</span>
                                <span>Uploaded {doc.uploadDate}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-4">
                            <div className="flex items-center space-x-3">
                              {getStatusIcon(doc.status)}
                              <Badge
                                variant={getStatusColor(doc.status)}
                                className={`px-3 py-1 text-base font-semibold ${
                                  doc.status === "approved" ? "bg-green-600 hover:bg-green-700" : ""
                                }`}
                              >
                                {doc.status.replace("-", " ")}
                              </Badge>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Button size="sm" variant="outline" className="hover:bg-green-50 hover:border-green-200">
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button size="sm" variant="outline" className="hover:bg-green-50 hover:border-green-200">
                                <Download className="h-4 w-4" />
                              </Button>
                              <Button size="sm" variant="outline" className="hover:bg-green-50 hover:border-green-200">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                        {doc.feedback && (
                          <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                            <div className="flex items-start space-x-3">
                              <MessageSquare className="h-5 w-5 text-green-600 mt-0.5" />
                              <div>
                                <p className="text-base text-green-900">{doc.feedback}</p>
                                <p className="text-sm text-green-600 mt-2">
                                  {doc.supervisor} • {doc.feedbackDate}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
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
                    <div className="space-y-6">
                      {documents
                        .filter((doc) => doc.feedback)
                        .map((doc) => (
                          <div
                            key={doc.id}
                            className="p-6 border border-green-100 rounded-lg hover:bg-green-50/50 transition-colors"
                          >
                            <div className="flex items-start justify-between mb-4">
                              <div>
                                <h4 className="font-semibold text-lg text-gray-900">{doc.name}</h4>
                                <p className="text-base text-gray-600">by {doc.supervisor}</p>
                              </div>
                              <div className="flex items-center space-x-3">
                                <Badge variant="secondary" className="px-3 py-1 text-base">
                                  v{doc.version}
                                </Badge>
                                <span className="text-sm text-gray-400">{doc.feedbackDate}</span>
                              </div>
                            </div>
                            <p className="text-base text-gray-700 mb-4">{doc.feedback}</p>
                            <div className="flex space-x-3">
                              <Button size="sm" variant="outline" className="hover:bg-green-50 hover:border-green-200">
                                <Eye className="h-4 w-4 mr-2" />
                                View Document
                              </Button>
                              <Button size="sm" variant="outline" className="hover:bg-green-50 hover:border-green-200">
                                <MessageSquare className="h-4 w-4 mr-2" />
                                Reply
                              </Button>
                            </div>
                          </div>
                        ))}
                    </div>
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
                      {templates.map((template, index) => (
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
          </main>
        </div>
      </div>
    </SidebarProvider>
  )
}
