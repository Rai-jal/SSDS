"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  BookOpen,
  Calendar,
  Clock,
  Edit,
  FileText,
  Save,
  Target,
  Users,
  CheckCircle,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { StudentSidebar } from "@/components/student-sidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AuthGuard } from "@/components/auth-guard";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/components/ui/use-toast";
import { authenticatedFetch } from "@/lib/fetch-client";

export default function StudentProject() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [project, setProject] = useState<any>(null);
  const [milestones, setMilestones] = useState<any[]>([]);
  const [supervisor, setSupervisor] = useState<any>(null);

  // Calculate progress from milestones
  const calculateProgress = () => {
    if (!milestones || milestones.length === 0) {
      return 0;
    }
    const completedCount = milestones.filter(
      (m: any) => m.completed === true || m.status === "completed"
    ).length;
    if (completedCount === 0) {
      return 0;
    }
    return Math.round((completedCount / milestones.length) * 100);
  };

  // Calculate months remaining (if project has end date)
  const calculateMonthsRemaining = () => {
    if (!project?.end_date) return null;
    const endDate = new Date(project.end_date);
    const now = new Date();
    const diffTime = endDate.getTime() - now.getTime();
    const diffMonths = Math.ceil(diffTime / (1000 * 60 * 60 * 24 * 30));
    return diffMonths > 0 ? diffMonths : 0;
  };

  // Fetch project data
  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;

      setIsLoading(true);
      try {
        // Fetch project
        const projectResponse = await authenticatedFetch("/api/projects");
        if (projectResponse.ok) {
          const projects = await projectResponse.json();
          const studentProject = Array.isArray(projects)
            ? projects.find((p: any) => p.student_id === user.id) || projects[0]
            : projects;

          if (!studentProject) {
            setIsLoading(false);
            return;
          }

          setProject(studentProject);

          // Fetch milestones
          const milestonesResponse = await authenticatedFetch(
            `/api/milestones?projectId=${studentProject.id}`
          );
          if (milestonesResponse.ok) {
            const milestonesData = await milestonesResponse.json();
            setMilestones(Array.isArray(milestonesData) ? milestonesData : []);
          }

          // Fetch supervisor info
          if (studentProject.supervisor_id) {
            const supervisorResponse = await authenticatedFetch(
              `/api/admin/users/${studentProject.supervisor_id}`
            );
            if (supervisorResponse.ok) {
              const supervisorData = await supervisorResponse.json();
              setSupervisor(supervisorData);
            }
          }
        }
      } catch (error) {
        console.error("Error fetching project data:", error);
        toast({
          title: "Error",
          description: "Failed to fetch project data",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [user, toast]);

  const handleSave = async () => {
    if (!project) return;

    try {
      const response = await authenticatedFetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: project.title,
          description: project.description,
        }),
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "Project updated successfully",
        });
        setIsEditing(false);
      } else {
        throw new Error("Failed to update project");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update project",
        variant: "destructive",
      });
    }
  };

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
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">
                    My Project
                  </h1>
                  <p className="text-lg text-gray-600">
                    Manage your dissertation project details
                  </p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
                {isEditing ? (
                  <>
                    <Button
                      onClick={handleSave}
                      className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-200"
                    >
                      <Save className="h-5 w-5 mr-2" />
                      Save Changes
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setIsEditing(false)}
                      className="px-6 py-3 text-lg border-green-200 hover:bg-green-50"
                    >
                      Cancel
                    </Button>
                  </>
                ) : (
                  <Button
                    onClick={() => setIsEditing(true)}
                    className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-200"
                  >
                    <Edit className="h-5 w-5 mr-2" />
                    Edit Project
                  </Button>
                )}
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-auto p-6">
            <Tabs defaultValue="overview" className="space-y-8">
              <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                <TabsTrigger
                  value="overview"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger
                  value="milestones"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                >
                  Milestones
                </TabsTrigger>
                <TabsTrigger
                  value="supervisors"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                >
                  Supervisors
                </TabsTrigger>
                <TabsTrigger
                  value="resources"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                >
                  Resources
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-8">
                {/* Project Status Card */}
                <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                  <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <CardTitle className="text-2xl font-bold text-gray-900">
                          Project Status
                        </CardTitle>
                        <CardDescription className="text-lg text-gray-600">
                          Current progress and timeline
                        </CardDescription>
                      </div>
                      <Badge
                        variant="secondary"
                        className="w-fit bg-green-100 text-green-800 px-4 py-2 text-base font-semibold"
                      >
                        <Clock className="h-5 w-5 mr-2" />
                        {project?.status || "active"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                      <div className="text-center">
                        <div className="text-4xl font-bold text-green-600 mb-2">
                          {calculateProgress()}%
                        </div>
                        <div className="text-lg text-gray-600 mb-3">
                          Overall Progress
                        </div>
                        <Progress value={calculateProgress()} className="h-3" />
                      </div>
                      <div className="text-center">
                        <div className="text-4xl font-bold text-green-600 mb-2">
                          {
                            milestones.filter(
                              (m: any) =>
                                m.completed === true || m.status === "completed"
                            ).length
                          }
                        </div>
                        <div className="text-lg text-gray-600">
                          Completed Milestones
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-4xl font-bold text-green-600 mb-2">
                          {calculateMonthsRemaining() ?? "N/A"}
                        </div>
                        <div className="text-lg text-gray-600">
                          Months Remaining
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Project Details */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                    <CardHeader>
                      <CardTitle className="text-2xl font-bold text-gray-900">
                        Project Information
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div>
                        <Label
                          htmlFor="title"
                          className="text-lg font-semibold text-gray-700"
                        >
                          Project Title
                        </Label>
                        {isEditing ? (
                          <Textarea
                            id="title"
                            value={project?.title || ""}
                            onChange={(e) =>
                              setProject({ ...project, title: e.target.value })
                            }
                            className="mt-2 text-base min-h-[80px]"
                            rows={2}
                          />
                        ) : (
                          <p className="mt-2 text-base text-gray-700 leading-relaxed">
                            {project?.title || "No title"}
                          </p>
                        )}
                      </div>

                      <div>
                        <Label
                          htmlFor="abstract"
                          className="text-lg font-semibold text-gray-700"
                        >
                          Abstract
                        </Label>
                        {isEditing ? (
                          <Textarea
                            id="abstract"
                            value={project?.description || ""}
                            onChange={(e) =>
                              setProject({
                                ...project,
                                description: e.target.value,
                              })
                            }
                            className="mt-2 text-base min-h-[120px]"
                            rows={4}
                          />
                        ) : (
                          <p className="mt-2 text-base text-gray-700 leading-relaxed">
                            {project?.description || "No description"}
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                    <CardHeader>
                      <CardTitle className="text-2xl font-bold text-gray-900">
                        Research Details
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div>
                        <Label className="text-lg font-semibold text-gray-700">
                          Project Status
                        </Label>
                        <p className="mt-2 text-base text-gray-700">
                          {project?.status || "active"}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                        <div>
                          <Label className="text-lg font-semibold text-gray-700">
                            Start Date
                          </Label>
                          <p className="mt-2 text-base font-semibold text-green-600">
                            {project?.start_date
                              ? new Date(
                                  project.start_date
                                ).toLocaleDateString()
                              : "Not set"}
                          </p>
                        </div>
                        <div>
                          <Label className="text-lg font-semibold text-gray-700">
                            Expected Completion
                          </Label>
                          <p className="mt-2 text-base font-semibold text-green-600">
                            {project?.end_date
                              ? new Date(project.end_date).toLocaleDateString()
                              : "Not set"}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="milestones" className="space-y-8">
                <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-2xl font-bold text-gray-900">
                      Project Milestones
                    </CardTitle>
                    <CardDescription className="text-lg text-gray-600">
                      Track your progress through key project phases
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-6">
                      {milestones.map((milestone) => (
                        <div
                          key={milestone.id}
                          className="flex items-center justify-between p-6 border border-green-100 rounded-lg hover:bg-green-50/50 transition-colors"
                        >
                          <div className="flex items-center space-x-6">
                            <div className="flex-shrink-0">
                              {milestone.status === "completed" ? (
                                <CheckCircle className="h-8 w-8 text-green-600" />
                              ) : milestone.status === "in-progress" ? (
                                <Clock className="h-8 w-8 text-blue-600" />
                              ) : (
                                <AlertCircle className="h-8 w-8 text-gray-400" />
                              )}
                            </div>
                            <div>
                              <h4 className="font-semibold text-lg text-gray-900">
                                {milestone.name || milestone.title}
                              </h4>
                              <p className="text-base text-gray-600">
                                {milestone.due_date
                                  ? `Due: ${new Date(
                                      milestone.due_date
                                    ).toLocaleDateString()}`
                                  : "No due date"}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-6">
                            <Badge
                              variant={
                                milestone.completed === true ||
                                milestone.status === "completed"
                                  ? "default"
                                  : "outline"
                              }
                              className={`px-4 py-2 text-base font-semibold ${
                                milestone.completed === true ||
                                milestone.status === "completed"
                                  ? "bg-green-600 hover:bg-green-700"
                                  : ""
                              }`}
                            >
                              {milestone.completed === true ||
                              milestone.status === "completed"
                                ? "Completed"
                                : "Pending"}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="supervisors" className="space-y-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                    <CardHeader>
                      <CardTitle className="text-2xl font-bold text-gray-900">
                        Primary Supervisor
                      </CardTitle>
                      <CardDescription className="text-lg text-gray-600">
                        Main academic supervisor
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {supervisor ? (
                        <>
                          <div className="flex items-start space-x-6">
                            <Avatar className="h-20 w-20">
                              <AvatarImage
                                src="/placeholder.svg"
                                alt={`${supervisor.first_name} ${supervisor.last_name}`}
                              />
                              <AvatarFallback className="text-lg">
                                {supervisor.first_name?.[0]}
                                {supervisor.last_name?.[0]}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <h4 className="font-bold text-xl text-gray-900">
                                {supervisor.first_name} {supervisor.last_name}
                              </h4>
                              <p className="text-base text-gray-500 mt-1">
                                {supervisor.email}
                              </p>
                            </div>
                          </div>
                          <div className="mt-6 space-y-3">
                            <Button className="w-full bg-green-600 hover:bg-green-700 text-white py-3 text-base font-semibold">
                              <Calendar className="h-5 w-5 mr-2" />
                              Schedule Meeting
                            </Button>
                            <Button
                              variant="outline"
                              className="w-full py-3 text-base border-green-200 hover:bg-green-50"
                            >
                              Send Message
                            </Button>
                          </div>
                        </>
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <Users className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                          <p>No supervisor assigned</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="resources" className="space-y-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                    <CardHeader>
                      <CardTitle className="text-2xl font-bold text-gray-900">
                        Research Resources
                      </CardTitle>
                      <CardDescription className="text-lg text-gray-600">
                        Key resources for your project
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="flex items-center space-x-4 p-4 border border-green-100 rounded-lg hover:bg-green-50/50 transition-colors">
                          <div className="p-3 bg-green-100 rounded-full">
                            <BookOpen className="h-6 w-6 text-green-600" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-lg text-gray-900">
                              University Library Access
                            </h4>
                            <p className="text-base text-gray-600">
                              Digital and physical resources
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-4 p-4 border border-green-100 rounded-lg hover:bg-green-50/50 transition-colors">
                          <div className="p-3 bg-green-100 rounded-full">
                            <FileText className="h-6 w-6 text-green-600" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-lg text-gray-900">
                              Research Databases
                            </h4>
                            <p className="text-base text-gray-600">
                              IEEE, ACM, PubMed access
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-4 p-4 border border-green-100 rounded-lg hover:bg-green-50/50 transition-colors">
                          <div className="p-3 bg-green-100 rounded-full">
                            <Users className="h-6 w-6 text-green-600" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-lg text-gray-900">
                              Research Group
                            </h4>
                            <p className="text-base text-gray-600">
                              ML in Healthcare Lab
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                    <CardHeader>
                      <CardTitle className="text-2xl font-bold text-gray-900">
                        Technical Resources
                      </CardTitle>
                      <CardDescription className="text-lg text-gray-600">
                        Tools and software access
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between p-4 border border-green-100 rounded-lg hover:bg-green-50/50 transition-colors">
                          <div>
                            <h4 className="font-semibold text-lg text-gray-900">
                              Computing Cluster
                            </h4>
                            <p className="text-base text-gray-600">
                              High-performance computing access
                            </p>
                          </div>
                          <Badge className="bg-green-600 hover:bg-green-700 px-3 py-1 text-base">
                            Active
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between p-4 border border-green-100 rounded-lg hover:bg-green-50/50 transition-colors">
                          <div>
                            <h4 className="font-semibold text-lg text-gray-900">
                              Software Licenses
                            </h4>
                            <p className="text-base text-gray-600">
                              MATLAB, SPSS, Python libraries
                            </p>
                          </div>
                          <Badge className="bg-green-600 hover:bg-green-700 px-3 py-1 text-base">
                            Active
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between p-4 border border-green-100 rounded-lg hover:bg-green-50/50 transition-colors">
                          <div>
                            <h4 className="font-semibold text-lg text-gray-900">
                              Cloud Storage
                            </h4>
                            <p className="text-base text-gray-600">
                              Secure data storage - 1TB
                            </p>
                          </div>
                          <Badge
                            variant="secondary"
                            className="px-3 py-1 text-base"
                          >
                            Storage Available
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
