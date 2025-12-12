"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import {
  TrendingUp,
  Search,
  Loader2,
  CheckCircle,
  Clock,
  AlertCircle,
  FileText,
} from "lucide-react";
import { DepartmentHeadSidebar } from "@/components/department-head-sidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AuthGuard } from "@/components/auth-guard";
import { useToast } from "@/components/ui/use-toast";
import { authenticatedFetch } from "@/lib/fetch-client";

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
}

interface ProgressStage {
  stage: string;
  label: string;
  status: string;
  percentage: number;
  completed: boolean;
  completedAt?: string;
}

interface ProgressData {
  projectId: string;
  student: Student;
  supervisor: Supervisor | null;
  title: string;
  status: string;
  progressPercentage: number;
  stages: ProgressStage[];
}

export default function ProgressTrackingPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [progressData, setProgressData] = useState<ProgressData[]>([]);
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalProjects: 0,
  });

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const response = await authenticatedFetch(
        "/api/department-head/progress"
      );
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to fetch progress data");
      }

      const data = await response.json();
      setProgressData(data.progress || []);
      setStats({
        totalStudents: data.totalStudents || 0,
        totalProjects: data.totalProjects || 0,
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Failed to fetch progress data";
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
  }, []);

  const filteredProgress = progressData.filter((item) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      !searchTerm ||
      item.student.first_name?.toLowerCase().includes(searchLower) ||
      item.student.last_name?.toLowerCase().includes(searchLower) ||
      item.student.email?.toLowerCase().includes(searchLower) ||
      item.student.student_id?.toLowerCase().includes(searchLower) ||
      item.title?.toLowerCase().includes(searchLower)
    );
  });

  const getStageIcon = (completed: boolean, status: string) => {
    if (completed) {
      return <CheckCircle className="h-5 w-5 text-green-600" />;
    }
    if (status === "in_progress") {
      return <Clock className="h-5 w-5 text-blue-600" />;
    }
    if (status === "rejected") {
      return <AlertCircle className="h-5 w-5 text-red-600" />;
    }
    return <Clock className="h-5 w-5 text-gray-400" />;
  };

  const getStageBadgeVariant = (status: string) => {
    switch (status) {
      case "completed":
        return "default";
      case "in_progress":
        return "secondary";
      case "rejected":
        return "destructive";
      default:
        return "outline";
    }
  };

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
                      Progress Tracking
                    </h1>
                    <p className="text-lg text-gray-600">
                      Monitor student progress across all stages
                    </p>
                  </div>
                </div>
              </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 overflow-auto p-6 space-y-6">
              {/* Stats Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <Card className="bg-white border-0 shadow-lg">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-semibold text-gray-700">
                      Total Students
                    </CardTitle>
                    <TrendingUp className="h-5 w-5 text-green-600" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-gray-900">
                      {isLoading ? (
                        <Loader2 className="h-6 w-6 animate-spin" />
                      ) : (
                        stats.totalStudents
                      )}
                    </div>
                    <p className="text-xs text-gray-600 mt-1">In department</p>
                  </CardContent>
                </Card>

                <Card className="bg-white border-0 shadow-lg">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-semibold text-gray-700">
                      Active Projects
                    </CardTitle>
                    <FileText className="h-5 w-5 text-blue-600" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-gray-900">
                      {isLoading ? (
                        <Loader2 className="h-6 w-6 animate-spin" />
                      ) : (
                        stats.totalProjects
                      )}
                    </div>
                    <p className="text-xs text-gray-600 mt-1">
                      Ongoing projects
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Search */}
              <Card className="bg-white border-0 shadow-lg">
                <CardContent className="p-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search students or projects..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Progress List */}
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                </div>
              ) : filteredProgress.length === 0 ? (
                <Card className="bg-white border-0 shadow-lg">
                  <CardContent className="p-12 text-center">
                    <TrendingUp className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      No progress data
                    </h3>
                    <p className="text-gray-600">
                      No students with active projects found.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-6">
                  {filteredProgress.map((item) => (
                    <Card
                      key={item.projectId}
                      className="bg-white border-0 shadow-lg"
                    >
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <CardTitle className="text-xl font-bold mb-2">
                              {item.student.first_name} {item.student.last_name}
                            </CardTitle>
                            <CardDescription className="space-y-1">
                              <p>
                                <span className="font-medium">Student ID:</span>{" "}
                                {item.student.student_id || item.student.email}
                              </p>
                              <p>
                                <span className="font-medium">Project:</span>{" "}
                                {item.title}
                              </p>
                              {item.supervisor && (
                                <p>
                                  <span className="font-medium">
                                    Supervisor:
                                  </span>{" "}
                                  {item.supervisor.first_name}{" "}
                                  {item.supervisor.last_name}
                                </p>
                              )}
                            </CardDescription>
                          </div>
                          <Badge
                            variant={
                              item.status === "active"
                                ? "default"
                                : item.status === "completed"
                                ? "secondary"
                                : "outline"
                            }
                            className={
                              item.status === "active"
                                ? "bg-green-600 text-white"
                                : item.status === "completed"
                                ? "bg-blue-600 text-white"
                                : "bg-gray-200 text-gray-700"
                            }
                          >
                            {item.status}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-6">
                        {/* Overall Progress */}
                        <div>
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium text-gray-700">
                              Overall Progress
                            </span>
                            <span className="text-sm font-bold text-gray-900">
                              {item.progressPercentage}%
                            </span>
                          </div>
                          <Progress
                            value={item.progressPercentage}
                            className="h-3"
                          />
                        </div>

                        {/* Progress Stages */}
                        <div>
                          <h4 className="text-sm font-semibold text-gray-700 mb-4">
                            Progress Stages
                          </h4>
                          <div className="space-y-3">
                            {item.stages.map((stage, index) => (
                              <div
                                key={stage.stage}
                                className="flex items-center space-x-4"
                              >
                                <div className="flex-shrink-0">
                                  {getStageIcon(stage.completed, stage.status)}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-sm font-medium text-gray-900">
                                      {stage.label}
                                    </span>
                                    <Badge
                                      variant={getStageBadgeVariant(
                                        stage.status
                                      )}
                                      className="text-xs"
                                    >
                                      {stage.status.replace("_", " ")}
                                    </Badge>
                                  </div>
                                  <Progress
                                    value={stage.percentage}
                                    className="h-2"
                                  />
                                  {stage.completedAt && (
                                    <p className="text-xs text-gray-500 mt-1">
                                      Completed:{" "}
                                      {new Date(
                                        stage.completedAt
                                      ).toLocaleDateString()}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </main>
          </div>
        </div>
      </SidebarProvider>
    </AuthGuard>
  );
}
