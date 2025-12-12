"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  UserPlus,
  Search,
  Loader2,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { DepartmentHeadSidebar } from "@/components/department-head-sidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AuthGuard } from "@/components/auth-guard";
import { useToast } from "@/components/ui/use-toast";
import { authenticatedFetch } from "@/lib/fetch-client";
import { AddSupervisorDialog } from "@/components/department-head/add-supervisor-dialog";

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  student_id?: string;
}

interface Supervisor {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  department?: string;
  assignedCount?: number;
  maxCapacity?: number;
}

export default function AssignSupervisorPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [isAssigning, setIsAssigning] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [students, setStudents] = useState<Student[]>([]);
  const [supervisors, setSupervisors] = useState<Supervisor[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [selectedSupervisor, setSelectedSupervisor] = useState<string>("");
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showAddSupervisorDialog, setShowAddSupervisorDialog] = useState(false);

  const studentIdParam = searchParams.get("studentId");

  const fetchData = async () => {
    setIsLoading(true);
    try {
      // Fetch students directly from the students API
      const studentsRes = await authenticatedFetch(
        "/api/department-head/students"
      );
      let allStudents: Student[] = [];

      if (studentsRes.ok) {
        const studentsData = await studentsRes.json();
        allStudents = studentsData.students || [];
        console.log("Fetched students:", allStudents.length, allStudents);
      } else {
        console.error(
          "Failed to fetch students:",
          studentsRes.status,
          studentsRes.statusText
        );
        // Fallback to dashboard API
        const dashboardRes = await authenticatedFetch(
          "/api/department-head/dashboard"
        );
        if (dashboardRes.ok) {
          const dashboardData = await dashboardRes.json();
          allStudents = dashboardData.unassignedStudents || [];
        }
      }

      // Filter to only unassigned students
      const unassigned = allStudents.filter((student: any) => {
        return (
          !student.hasSupervisor || student.assignmentStatus !== "assigned"
        );
      });

      console.log("Unassigned students:", unassigned.length, unassigned);
      setStudents(unassigned);

      // Fetch supervisors with capacity info
      const supervisorsRes = await authenticatedFetch(
        "/api/department-head/supervisors"
      );
      if (supervisorsRes.ok) {
        const supervisorsData = await supervisorsRes.json();
        setSupervisors(supervisorsData.supervisors || []);
      } else {
        // Fallback to dashboard API
        const dashboardRes = await authenticatedFetch(
          "/api/department-head/dashboard"
        );
        if (dashboardRes.ok) {
          const dashboardData = await dashboardRes.json();
          setSupervisors(dashboardData.supervisors || []);
        }
      }

      // If studentId param exists, pre-select that student
      if (studentIdParam) {
        const student = unassigned.find(
          (s: Student) => s.id === studentIdParam
        );
        if (student) {
          setSelectedStudent(student);
        }
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Failed to fetch data";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [studentIdParam]);

  const filteredStudents = useMemo(() => {
    const searchLower = searchTerm.toLowerCase();
    return students.filter((student) => {
      return (
        !searchTerm ||
        student.first_name?.toLowerCase().includes(searchLower) ||
        student.last_name?.toLowerCase().includes(searchLower) ||
        student.email?.toLowerCase().includes(searchLower) ||
        student.student_id?.toLowerCase().includes(searchLower)
      );
    });
  }, [students, searchTerm]);

  // Debug: Log students when they change
  useEffect(() => {
    console.log("Students state:", {
      total: students.length,
      filtered: filteredStudents.length,
      isLoading,
      sample: students.slice(0, 2),
    });
  }, [students, filteredStudents.length, isLoading]);

  const handleAssign = async () => {
    if (!selectedStudent || !selectedSupervisor) {
      toast({
        title: "Error",
        description: "Please select both a student and a supervisor",
        variant: "destructive",
      });
      return;
    }

    setIsAssigning(true);
    try {
      const response = await authenticatedFetch("/api/department-head/assign", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          studentId: selectedStudent.id,
          supervisorId: selectedSupervisor,
        }),
      });

      if (!response.ok) {
        let errorMessage = "Failed to assign supervisor";
        let errorDetails = "";

        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorData.message || errorMessage;
          errorDetails = errorData.details || errorData.hint || "";

          // Log for debugging
          console.error("Assignment error:", {
            status: response.status,
            error: errorData,
            studentId: selectedStudent.id,
            supervisorId: selectedSupervisor,
          });
        } catch (e) {
          // If response is not JSON, try to get text
          try {
            const text = await response.text();
            errorMessage =
              text || `HTTP ${response.status}: ${response.statusText}`;
          } catch (e2) {
            errorMessage = `HTTP ${response.status}: ${response.statusText}`;
          }
        }

        throw new Error(
          errorDetails ? `${errorMessage}. ${errorDetails}` : errorMessage
        );
      }

      toast({
        title: "Success",
        description: `${selectedStudent.first_name} ${selectedStudent.last_name} has been assigned to a supervisor`,
      });

      setShowConfirmDialog(false);
      setSelectedStudent(null);
      setSelectedSupervisor("");
      await fetchData();
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to assign supervisor";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsAssigning(false);
    }
  };

  const selectedSupervisorData = supervisors.find(
    (s) => s.id === selectedSupervisor
  );

  return (
    <AuthGuard requiredRole="department_head">
      <SidebarProvider>
        <div className="flex h-screen bg-gradient-to-br from-gray-50 to-green-50">
          <DepartmentHeadSidebar />

          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Header */}
            <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 px-6 py-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <SidebarTrigger className="-ml-1" />
                  <div>
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">
                      Assign Supervisor
                    </h1>
                    <p className="text-lg text-gray-600">
                      Assign supervisors to students in your department
                    </p>
                  </div>
                </div>
              </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 overflow-auto p-6 space-y-6">
              {/* Assignment Form */}
              <Card className="bg-white border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="text-2xl font-bold">
                    New Assignment
                  </CardTitle>
                  <CardDescription>
                    Select a student and assign them a supervisor
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Student Selection */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">
                      Select Student
                    </label>
                    <Select
                      value={selectedStudent?.id || ""}
                      onValueChange={(value) => {
                        const student = students.find((s) => s.id === value);
                        setSelectedStudent(student || null);
                      }}
                      disabled={isLoading || filteredStudents.length === 0}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue
                          placeholder={
                            isLoading
                              ? "Loading students..."
                              : filteredStudents.length === 0
                              ? "No unassigned students available"
                              : "Choose a student..."
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {filteredStudents.length === 0 ? (
                          <div className="px-2 py-6 text-center text-sm text-gray-500">
                            {isLoading ? (
                              <Loader2 className="h-4 w-4 mx-auto animate-spin" />
                            ) : (
                              "No unassigned students found"
                            )}
                          </div>
                        ) : (
                          filteredStudents.map((student) => (
                            <SelectItem key={student.id} value={student.id}>
                              {student.first_name} {student.last_name} (
                              {student.student_id || student.email})
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                    {selectedStudent && (
                      <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                        <p className="text-sm font-medium text-green-900">
                          Selected: {selectedStudent.first_name}{" "}
                          {selectedStudent.last_name}
                        </p>
                        <p className="text-xs text-green-700">
                          {selectedStudent.student_id || selectedStudent.email}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Supervisor Selection */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">
                      Select Supervisor
                    </label>
                    <Select
                      value={selectedSupervisor}
                      onValueChange={setSelectedSupervisor}
                      disabled={!selectedStudent}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue
                          placeholder={
                            selectedStudent
                              ? "Choose a supervisor..."
                              : "Select student first"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {supervisors.map((supervisor) => {
                          const assignedCount = supervisor.assignedCount || 0;
                          const maxCapacity = supervisor.maxCapacity || 999;
                          const available = maxCapacity - assignedCount;
                          const isFull = available <= 0;

                          return (
                            <SelectItem
                              key={supervisor.id}
                              value={supervisor.id}
                              disabled={isFull}
                            >
                              <div className="flex items-center justify-between w-full">
                                <span>
                                  {supervisor.first_name} {supervisor.last_name}
                                </span>
                                <span className="text-xs text-gray-500 ml-2">
                                  ({assignedCount}/
                                  {maxCapacity === 999 ? "∞" : maxCapacity})
                                  {isFull && " - Full"}
                                </span>
                              </div>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                    {selectedSupervisorData && (
                      <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <p className="text-sm font-medium text-blue-900">
                          Selected: {selectedSupervisorData.first_name}{" "}
                          {selectedSupervisorData.last_name}
                        </p>
                        <p className="text-xs text-blue-700">
                          {selectedSupervisorData.email}
                        </p>
                        {selectedSupervisorData.assignedCount !== undefined && (
                          <p className="text-xs text-blue-600 mt-1">
                            Currently supervising:{" "}
                            {selectedSupervisorData.assignedCount} student(s)
                            {selectedSupervisorData.maxCapacity &&
                              selectedSupervisorData.maxCapacity !== 999 && (
                                <span>
                                  {" "}
                                  / {selectedSupervisorData.maxCapacity} max
                                </span>
                              )}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Assign Button */}
                  <Button
                    onClick={() => setShowConfirmDialog(true)}
                    disabled={
                      !selectedStudent || !selectedSupervisor || isAssigning
                    }
                    className="w-full bg-green-600 hover:bg-green-700 text-white"
                    size="lg"
                  >
                    {isAssigning ? (
                      <>
                        <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                        Assigning...
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-5 w-5 mr-2" />
                        Assign Supervisor
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>

              {/* Unassigned Students List */}
              <Card className="bg-white border-0 shadow-lg">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-2xl font-bold">
                        Unassigned Students
                      </CardTitle>
                      <CardDescription>
                        Students waiting for supervisor assignment
                      </CardDescription>
                    </div>
                    <Badge
                      variant="secondary"
                      className="bg-orange-100 text-orange-800"
                    >
                      {students.length}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="relative mb-4">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search students..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                    </div>
                  ) : filteredStudents.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                      <CheckCircle className="h-12 w-12 mx-auto mb-2 text-green-300" />
                      <p>All students have been assigned supervisors!</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Student</TableHead>
                          <TableHead>Student ID</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredStudents.map((student) => (
                          <TableRow key={student.id}>
                            <TableCell className="font-medium">
                              {student.first_name} {student.last_name}
                            </TableCell>
                            <TableCell>{student.student_id || "N/A"}</TableCell>
                            <TableCell>{student.email}</TableCell>
                            <TableCell>
                              <Button
                                onClick={() => {
                                  setSelectedStudent(student);
                                  setSelectedSupervisor("");
                                }}
                                size="sm"
                                variant="outline"
                              >
                                Select
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </main>
          </div>
        </div>

        {/* Confirmation Dialog */}
        <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirm Assignment</DialogTitle>
              <DialogDescription>
                Are you sure you want to assign this supervisor to the student?
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm font-medium text-gray-700 mb-2">
                  Student:
                </p>
                <p className="text-base font-semibold">
                  {selectedStudent?.first_name} {selectedStudent?.last_name}
                </p>
                <p className="text-sm text-gray-600">
                  {selectedStudent?.student_id || selectedStudent?.email}
                </p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm font-medium text-gray-700 mb-2">
                  Supervisor:
                </p>
                <p className="text-base font-semibold">
                  {selectedSupervisorData?.first_name}{" "}
                  {selectedSupervisorData?.last_name}
                </p>
                <p className="text-sm text-gray-600">
                  {selectedSupervisorData?.email}
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowConfirmDialog(false)}
                disabled={isAssigning}
              >
                Cancel
              </Button>
              <Button
                onClick={handleAssign}
                disabled={isAssigning}
                className="bg-green-600 hover:bg-green-700"
              >
                {isAssigning ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Assigning...
                  </>
                ) : (
                  "Confirm Assignment"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Supervisor Dialog */}
        <AddSupervisorDialog
          open={showAddSupervisorDialog}
          onOpenChange={setShowAddSupervisorDialog}
          onSuccess={() => {
            fetchData();
          }}
        />
      </SidebarProvider>
    </AuthGuard>
  );
}
