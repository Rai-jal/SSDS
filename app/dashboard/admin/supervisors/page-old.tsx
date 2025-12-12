"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Plus, Search, Eye, Edit, Trash2, Mail, Phone, MapPin, Users, BookOpen, Calendar } from "lucide-react"
import { AdminSidebar } from "@/components/admin-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"

export default function SupervisorsPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedDepartment, setSelectedDepartment] = useState("all")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)

  const supervisors = [
    {
      id: 1,
      name: "Dr. Sarah Johnson",
      email: "s.johnson@harvard.edu",
      phone: "+1 (617) 495-1234",
      department: "Computer Science",
      office: "Maxwell Dworkin 123",
      students: 8,
      maxStudents: 12,
      specializations: ["Machine Learning", "AI Ethics", "Data Science"],
      status: "active",
      joinDate: "2019-09-01",
      lastActive: "2024-04-03",
    },
    {
      id: 2,
      name: "Prof. Michael Chen",
      email: "m.chen@harvard.edu",
      phone: "+1 (617) 495-5678",
      department: "Engineering",
      office: "Pierce Hall 205",
      students: 12,
      maxStudents: 15,
      specializations: ["Robotics", "Control Systems", "Automation"],
      status: "active",
      joinDate: "2017-01-15",
      lastActive: "2024-04-02",
    },
    {
      id: 3,
      name: "Dr. Emily Rodriguez",
      email: "e.rodriguez@harvard.edu",
      phone: "+1 (617) 495-9012",
      department: "Biology",
      office: "Biological Labs 456",
      students: 6,
      maxStudents: 10,
      specializations: ["Genetics", "Molecular Biology", "Bioinformatics"],
      status: "on-leave",
      joinDate: "2020-08-20",
      lastActive: "2024-03-15",
    },
    {
      id: 4,
      name: "Dr. James Wilson",
      email: "j.wilson@harvard.edu",
      phone: "+1 (617) 495-3456",
      department: "Physics",
      office: "Jefferson Lab 789",
      students: 4,
      maxStudents: 8,
      specializations: ["Quantum Physics", "Theoretical Physics", "Cosmology"],
      status: "active",
      joinDate: "2021-02-10",
      lastActive: "2024-04-03",
    },
  ]

  const filteredSupervisors = supervisors.filter((supervisor) => {
    const matchesSearch =
      supervisor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      supervisor.email.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesDepartment =
      selectedDepartment === "all" || supervisor.department.toLowerCase().includes(selectedDepartment)
    return matchesSearch && matchesDepartment
  })

  return (
    <SidebarProvider>
      <div className="flex h-screen bg-gradient-to-br from-gray-50 to-green-50">
        <AdminSidebar />

        <div className="flex-1 flex flex-col overflow-hidden">
          <header className="bg-white/80 backdrop-blur-sm border-b border-green-100 px-6 py-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Supervisor Management</h1>
                <p className="text-lg text-gray-600">Manage faculty supervisors and their assignments</p>
              </div>
              <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-200">
                    <Plus className="h-5 w-5 mr-2" />
                    Add Supervisor
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle className="text-2xl font-bold text-gray-900">Add New Supervisor</DialogTitle>
                    <DialogDescription className="text-lg text-gray-600">
                      Enter the details for the new supervisor
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid grid-cols-2 gap-6 py-6">
                    <div className="space-y-3">
                      <Label htmlFor="name" className="text-base font-semibold text-gray-700">
                        Full Name
                      </Label>
                      <Input id="name" placeholder="Dr. John Smith" className="h-12 text-base" />
                    </div>
                    <div className="space-y-3">
                      <Label htmlFor="email" className="text-base font-semibold text-gray-700">
                        Email
                      </Label>
                      <Input id="email" type="email" placeholder="j.smith@harvard.edu" className="h-12 text-base" />
                    </div>
                    <div className="space-y-3">
                      <Label htmlFor="phone" className="text-base font-semibold text-gray-700">
                        Phone
                      </Label>
                      <Input id="phone" placeholder="+1 (617) 495-0000" className="h-12 text-base" />
                    </div>
                    <div className="space-y-3">
                      <Label htmlFor="department" className="text-base font-semibold text-gray-700">
                        Department
                      </Label>
                      <Select>
                        <SelectTrigger className="h-12 text-base">
                          <SelectValue placeholder="Select department" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="cs">Computer Science</SelectItem>
                          <SelectItem value="eng">Engineering</SelectItem>
                          <SelectItem value="bio">Biology</SelectItem>
                          <SelectItem value="physics">Physics</SelectItem>
                          <SelectItem value="math">Mathematics</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-3">
                      <Label htmlFor="office" className="text-base font-semibold text-gray-700">
                        Office Location
                      </Label>
                      <Input id="office" placeholder="Building Room" className="h-12 text-base" />
                    </div>
                    <div className="space-y-3">
                      <Label htmlFor="maxStudents" className="text-base font-semibold text-gray-700">
                        Max Students
                      </Label>
                      <Input id="maxStudents" type="number" placeholder="10" className="h-12 text-base" />
                    </div>
                    <div className="space-y-3 col-span-2">
                      <Label htmlFor="specializations" className="text-base font-semibold text-gray-700">
                        Specializations
                      </Label>
                      <Textarea
                        id="specializations"
                        placeholder="Enter specializations separated by commas"
                        className="min-h-[100px] text-base"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end space-x-4">
                    <Button variant="outline" onClick={() => setIsAddDialogOpen(false)} className="px-6 py-3 text-base">
                      Cancel
                    </Button>
                    <Button
                      onClick={() => setIsAddDialogOpen(false)}
                      className="bg-green-600 hover:bg-green-700 px-6 py-3 text-base"
                    >
                      Add Supervisor
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </header>

          <main className="flex-1 overflow-auto p-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-lg font-semibold text-gray-700">Total Supervisors</CardTitle>
                  <div className="p-3 bg-green-100 rounded-full">
                    <Users className="h-6 w-6 text-green-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gray-900">{supervisors.length}</div>
                  <p className="text-base text-green-600 font-medium">+2 this month</p>
                </CardContent>
              </Card>

              <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-lg font-semibold text-gray-700">Active Supervisors</CardTitle>
                  <div className="p-3 bg-green-100 rounded-full">
                    <Users className="h-6 w-6 text-green-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gray-900">
                    {supervisors.filter((s) => s.status === "active").length}
                  </div>
                  <p className="text-base text-green-600 font-medium">Currently supervising</p>
                </CardContent>
              </Card>

              <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-lg font-semibold text-gray-700">Total Students</CardTitle>
                  <div className="p-3 bg-green-100 rounded-full">
                    <BookOpen className="h-6 w-6 text-green-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gray-900">
                    {supervisors.reduce((sum, s) => sum + s.students, 0)}
                  </div>
                  <p className="text-base text-green-600 font-medium">Being supervised</p>
                </CardContent>
              </Card>

              <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-lg font-semibold text-gray-700">Capacity</CardTitle>
                  <div className="p-3 bg-green-100 rounded-full">
                    <Calendar className="h-6 w-6 text-green-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gray-900">
                    {Math.round(
                      (supervisors.reduce((sum, s) => sum + s.students, 0) /
                        supervisors.reduce((sum, s) => sum + s.maxStudents, 0)) *
                        100,
                    )}
                    %
                  </div>
                  <p className="text-base text-green-600 font-medium">Overall utilization</p>
                </CardContent>
              </Card>
            </div>

            {/* Filters */}
            <Card className="mb-8 bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
              <CardHeader>
                <CardTitle className="text-2xl font-bold text-gray-900">Filters</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-4 sm:space-y-0 sm:space-x-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <Input
                      placeholder="Search supervisors..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-12 h-12 text-base"
                    />
                  </div>
                  <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                    <SelectTrigger className="w-full sm:w-64 h-12 text-base">
                      <SelectValue placeholder="Filter by department" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Departments</SelectItem>
                      <SelectItem value="computer">Computer Science</SelectItem>
                      <SelectItem value="engineering">Engineering</SelectItem>
                      <SelectItem value="biology">Biology</SelectItem>
                      <SelectItem value="physics">Physics</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Supervisors Table */}
            <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
              <CardHeader>
                <CardTitle className="text-2xl font-bold text-gray-900">
                  Supervisors ({filteredSupervisors.length})
                </CardTitle>
                <CardDescription className="text-lg text-gray-600">
                  Manage faculty supervisors and their information
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-green-100">
                        <TableHead className="min-w-[200px] text-base font-semibold text-gray-700">
                          Supervisor
                        </TableHead>
                        <TableHead className="min-w-[120px] text-base font-semibold text-gray-700">
                          Department
                        </TableHead>
                        <TableHead className="min-w-[200px] text-base font-semibold text-gray-700">Contact</TableHead>
                        <TableHead className="min-w-[100px] text-base font-semibold text-gray-700">Students</TableHead>
                        <TableHead className="min-w-[150px] text-base font-semibold text-gray-700">
                          Specializations
                        </TableHead>
                        <TableHead className="min-w-[80px] text-base font-semibold text-gray-700">Status</TableHead>
                        <TableHead className="min-w-[120px] text-base font-semibold text-gray-700">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredSupervisors.map((supervisor) => (
                        <TableRow
                          key={supervisor.id}
                          className="border-green-50 hover:bg-green-50/50 transition-colors"
                        >
                          <TableCell>
                            <div>
                              <div className="font-semibold text-gray-900 text-base">{supervisor.name}</div>
                              <div className="text-sm text-gray-500 flex items-center mt-1">
                                <MapPin className="h-4 w-4 mr-1" />
                                {supervisor.office}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-base text-gray-700">{supervisor.department}</TableCell>
                          <TableCell>
                            <div className="space-y-2">
                              <div className="flex items-center text-sm">
                                <Mail className="h-4 w-4 mr-2 text-green-600" />
                                {supervisor.email}
                              </div>
                              <div className="flex items-center text-sm">
                                <Phone className="h-4 w-4 mr-2 text-green-600" />
                                {supervisor.phone}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-3">
                              <span className="font-semibold text-base text-gray-900">
                                {supervisor.students}/{supervisor.maxStudents}
                              </span>
                              <div className="w-20 bg-gray-200 rounded-full h-3">
                                <div
                                  className="bg-green-600 h-3 rounded-full transition-all duration-300"
                                  style={{ width: `${(supervisor.students / supervisor.maxStudents) * 100}%` }}
                                ></div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-2">
                              {supervisor.specializations.slice(0, 2).map((spec, index) => (
                                <Badge
                                  key={index}
                                  variant="outline"
                                  className="text-xs border-green-200 text-green-700"
                                >
                                  {spec}
                                </Badge>
                              ))}
                              {supervisor.specializations.length > 2 && (
                                <Badge variant="outline" className="text-xs border-green-200 text-green-700">
                                  +{supervisor.specializations.length - 2}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                supervisor.status === "active"
                                  ? "default"
                                  : supervisor.status === "on-leave"
                                    ? "secondary"
                                    : "destructive"
                              }
                              className={supervisor.status === "active" ? "bg-green-600 hover:bg-green-700" : ""}
                            >
                              {supervisor.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <Button variant="ghost" size="sm" className="hover:bg-green-100 hover:text-green-700">
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="sm" className="hover:bg-green-100 hover:text-green-700">
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="sm" className="hover:bg-red-100 hover:text-red-700">
                                <Trash2 className="h-4 w-4" />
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
