"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Search, Download, Eye, FileText, Clock, CheckCircle, AlertTriangle, Filter, Calendar } from "lucide-react"
import { AdminSidebar } from "@/components/admin-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"

export default function AdminDocumentsPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterType, setFilterType] = useState("all")

  // Mock data
  const documents = [
    {
      id: 1,
      title: "Machine Learning in Healthcare - Chapter 3",
      type: "chapter",
      student: "Alice Smith",
      studentId: "CS2024001",
      supervisor: "Dr. Sarah Johnson",
      submittedAt: "2024-03-15T10:30:00Z",
      status: "pending-review",
      fileSize: "2.4 MB",
      version: "v3.2",
      avatar: "/placeholder.svg?height=32&width=32",
    },
    {
      id: 2,
      title: "Blockchain Security Analysis - Literature Review",
      type: "literature-review",
      student: "Bob Wilson",
      studentId: "ENG2024002",
      supervisor: "Prof. Michael Chen",
      submittedAt: "2024-03-14T14:20:00Z",
      status: "reviewed",
      fileSize: "1.8 MB",
      version: "v2.1",
      avatar: "/placeholder.svg?height=32&width=32",
    },
    {
      id: 3,
      title: "AI Ethics Framework - Final Draft",
      type: "final-draft",
      student: "Carol Davis",
      studentId: "BIO2024003",
      supervisor: "Dr. Emily Rodriguez",
      submittedAt: "2024-03-13T09:15:00Z",
      status: "approved",
      fileSize: "5.2 MB",
      version: "v4.0",
      avatar: "/placeholder.svg?height=32&width=32",
    },
    {
      id: 4,
      title: "Quantum Computing Applications - Methodology",
      type: "methodology",
      student: "David Brown",
      studentId: "PHY2024004",
      supervisor: "Dr. James Wilson",
      submittedAt: "2024-03-12T16:45:00Z",
      status: "needs-revision",
      fileSize: "3.1 MB",
      version: "v1.3",
      avatar: "/placeholder.svg?height=32&width=32",
    },
    {
      id: 5,
      title: "Green Chemistry Solutions - Research Proposal",
      type: "proposal",
      student: "Emma Johnson",
      studentId: "CHEM2024005",
      supervisor: "Dr. Lisa Anderson",
      submittedAt: "2024-03-11T11:30:00Z",
      status: "pending-review",
      fileSize: "1.2 MB",
      version: "v2.0",
      avatar: "/placeholder.svg?height=32&width=32",
    },
  ]

  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch =
      doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.student.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.studentId.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = filterStatus === "all" || doc.status === filterStatus
    const matchesType = filterType === "all" || doc.type === filterType

    return matchesSearch && matchesStatus && matchesType
  })

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle className="h-5 w-5 text-green-600" />
      case "reviewed":
        return <CheckCircle className="h-5 w-5 text-blue-600" />
      case "pending-review":
        return <Clock className="h-5 w-5 text-yellow-600" />
      case "needs-revision":
        return <AlertTriangle className="h-5 w-5 text-red-600" />
      default:
        return <FileText className="h-5 w-5 text-gray-400" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "bg-green-600 text-white"
      case "reviewed":
        return "bg-blue-600 text-white"
      case "pending-review":
        return "bg-yellow-600 text-white"
      case "needs-revision":
        return "bg-red-600 text-white"
      default:
        return "bg-gray-200 text-gray-700"
    }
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

  const getTypeLabel = (type: string) => {
    return type
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ")
  }

  return (
    <SidebarProvider>
      <div className="flex h-screen bg-gradient-to-br from-gray-50 to-green-50">
        <AdminSidebar />

        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <header className="bg-white border-b border-gray-200 px-6 py-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <h1 className="text-3xl font-bold text-black mb-2">Document Management</h1>
                <p className="text-lg text-gray-600">Monitor all student document submissions and reviews</p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
                <Button className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-base font-medium">
                  <Download className="h-5 w-5 mr-2" />
                  Export Reports
                </Button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-auto p-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base font-semibold text-gray-700">Total Documents</CardTitle>
                  <div className="p-3 bg-green-100 rounded-full">
                    <FileText className="h-6 w-6 text-green-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black mb-1">{documents.length}</div>
                  <p className="text-sm text-green-600 font-medium">All submissions</p>
                </CardContent>
              </Card>

              <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base font-semibold text-gray-700">Pending Review</CardTitle>
                  <div className="p-3 bg-yellow-100 rounded-full">
                    <Clock className="h-6 w-6 text-yellow-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black mb-1">
                    {documents.filter((d) => d.status === "pending-review").length}
                  </div>
                  <p className="text-sm text-yellow-600 font-medium">Awaiting review</p>
                </CardContent>
              </Card>

              <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base font-semibold text-gray-700">Approved</CardTitle>
                  <div className="p-3 bg-green-100 rounded-full">
                    <CheckCircle className="h-6 w-6 text-green-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black mb-1">
                    {documents.filter((d) => d.status === "approved").length}
                  </div>
                  <p className="text-sm text-green-600 font-medium">Completed reviews</p>
                </CardContent>
              </Card>

              <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base font-semibold text-gray-700">Need Revision</CardTitle>
                  <div className="p-3 bg-red-100 rounded-full">
                    <AlertTriangle className="h-6 w-6 text-red-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-black mb-1">
                    {documents.filter((d) => d.status === "needs-revision").length}
                  </div>
                  <p className="text-sm text-red-600 font-medium">Require changes</p>
                </CardContent>
              </Card>
            </div>

            {/* Filters and Search */}
            <Card className="bg-white border-0 shadow-lg mb-8">
              <CardHeader className="pb-6">
                <CardTitle className="text-2xl font-bold text-black">Filter Documents</CardTitle>
                <CardDescription className="text-lg text-gray-600">
                  Search and filter documents by various criteria
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <Input
                      placeholder="Search documents..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-12 py-3 text-base border-gray-300 focus:border-green-500 focus:ring-green-500"
                    />
                  </div>

                  <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger className="py-3 border-gray-300 focus:border-green-500 focus:ring-green-500">
                      <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="pending-review">Pending Review</SelectItem>
                      <SelectItem value="reviewed">Reviewed</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="needs-revision">Needs Revision</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={filterType} onValueChange={setFilterType}>
                    <SelectTrigger className="py-3 border-gray-300 focus:border-green-500 focus:ring-green-500">
                      <SelectValue placeholder="Filter by type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="proposal">Proposal</SelectItem>
                      <SelectItem value="literature-review">Literature Review</SelectItem>
                      <SelectItem value="methodology">Methodology</SelectItem>
                      <SelectItem value="chapter">Chapter</SelectItem>
                      <SelectItem value="final-draft">Final Draft</SelectItem>
                    </SelectContent>
                  </Select>

                  <Button className="bg-green-600 hover:bg-green-700 text-white py-3 text-base font-medium">
                    <Filter className="h-5 w-5 mr-2" />
                    Apply Filters
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Documents Table */}
            <Card className="bg-white border-0 shadow-lg">
              <CardHeader className="pb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl font-bold text-black">
                      Documents ({filteredDocuments.length})
                    </CardTitle>
                    <CardDescription className="text-lg text-gray-600">
                      All document submissions and their review status
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-gray-200">
                        <TableHead className="text-black font-semibold text-base py-4">Document</TableHead>
                        <TableHead className="text-black font-semibold text-base py-4">Student</TableHead>
                        <TableHead className="text-black font-semibold text-base py-4">Supervisor</TableHead>
                        <TableHead className="text-black font-semibold text-base py-4">Type</TableHead>
                        <TableHead className="text-black font-semibold text-base py-4">Submitted</TableHead>
                        <TableHead className="text-black font-semibold text-base py-4">Status</TableHead>
                        <TableHead className="text-black font-semibold text-base py-4">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredDocuments.map((document) => (
                        <TableRow key={document.id} className="border-gray-100 hover:bg-green-50 transition-colors">
                          <TableCell className="py-4">
                            <div className="flex items-center space-x-4">
                              <div className="p-3 bg-blue-100 rounded-full">
                                <FileText className="h-6 w-6 text-blue-600" />
                              </div>
                              <div>
                                <div className="font-semibold text-black text-base max-w-xs truncate">
                                  {document.title}
                                </div>
                                <div className="text-gray-600 text-sm">
                                  {document.version} • {document.fileSize}
                                </div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="flex items-center space-x-3">
                              <Avatar className="h-10 w-10">
                                <AvatarImage src={document.avatar || "/placeholder.svg"} alt={document.student} />
                                <AvatarFallback className="bg-green-100 text-green-700 font-semibold text-sm">
                                  {document.student
                                    .split(" ")
                                    .map((n) => n[0])
                                    .join("")}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <div className="font-medium text-black text-base">{document.student}</div>
                                <div className="text-gray-600 text-sm">{document.studentId}</div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-gray-700 py-4 text-base">{document.supervisor}</TableCell>
                          <TableCell className="py-4">
                            <Badge variant="outline" className="border-gray-300 text-gray-700 px-3 py-1">
                              {getTypeLabel(document.type)}
                            </Badge>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="flex items-center space-x-2 text-gray-700">
                              <Calendar className="h-4 w-4" />
                              <span className="text-sm">{formatDate(document.submittedAt)}</span>
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="flex items-center space-x-2">
                              {getStatusIcon(document.status)}
                              <Badge className={`${getStatusColor(document.status)} px-3 py-1`}>
                                {document.status.replace("-", " ")}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="flex items-center space-x-2">
                              <Button variant="ghost" size="sm" className="hover:bg-green-100 hover:text-green-700">
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="sm" className="hover:bg-green-100 hover:text-green-700">
                                <Download className="h-4 w-4" />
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
          </main>
        </div>
      </div>
    </SidebarProvider>
  )
}
