"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { DepartmentHeadSidebar } from "@/components/department-head-sidebar";
import {
  DashboardLayout,
  DashboardHeader,
  DashboardMain,
} from "@/components/dashboard/dashboard-layout";
import { StatCard } from "@/components/dashboard/stat-card";
import { StandardCard } from "@/components/dashboard/standard-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { authenticatedFetch } from "@/lib/fetch-client";
import {
  Users,
  UserPlus,
  ClipboardList,
  Clock,
  CheckCircle,
  BookOpen,
  ShieldCheck,
} from "lucide-react";

interface AcademicYear {
  id: string;
  name: string;
}

interface Stats {
  totalStudents: number;
  totalSupervisors: number;
  assignedStudents: number;
  unassignedStudents: number;
  pendingTopics: number;
  pendingChapters: number;
}

interface AssignmentRow {
  id: string;
  student_id: string;
  supervisor_id: string;
  status: string;
  assigned_at?: string;
  respond_by?: string;
  student?: { first_name?: string; last_name?: string };
  supervisor?: { first_name?: string; last_name?: string };
}

interface TopicRow {
  id: string;
  topic_title: string;
  student_id: string;
  created_at: string;
  student?: { first_name?: string; last_name?: string; student_id?: string };
}

interface ChapterRow {
  id: string;
  chapter_number: number;
  status: string;
  project_id: string;
  updated_at?: string;
}

interface StudentRow {
  id: string;
  first_name: string;
  last_name: string;
  student_id?: string;
  email?: string;
}

interface DashboardPayload {
  academicYear: AcademicYear | null;
  stats: Stats;
  supervisors: any[];
  assignments: AssignmentRow[];
  pendingTopics: TopicRow[];
  pendingChapters: ChapterRow[];
  unassignedStudents: StudentRow[];
}

const defaultStats: Stats = {
  totalStudents: 0,
  totalSupervisors: 0,
  assignedStudents: 0,
  unassignedStudents: 0,
  pendingTopics: 0,
  pendingChapters: 0,
};

export default function DepartmentHeadDashboard() {
  const { toast } = useToast();
  const router = useRouter();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboard = async () => {
    setIsLoading(true);
    try {
      const response = await authenticatedFetch(
        "/api/dashboard/department-head"
      );
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(
          payload?.error ||
            payload?.message ||
            "Unable to load department dashboard"
        );
      }
      const payload: DashboardPayload = await response.json();
      setData(payload);
    } catch (error) {
      toast({
        title: "Dashboard Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to fetch department data",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const stats = data?.stats ?? defaultStats;
  const assignments = data?.assignments ?? [];
  const topics = data?.pendingTopics ?? [];
  const chapters = data?.pendingChapters ?? [];
  const unassigned = data?.unassignedStudents ?? [];

  return (
    <DashboardLayout
      sidebar={DepartmentHeadSidebar}
      requiredRole="department_head"
    >
      <DashboardHeader
        title="Department Operations"
        description={
          data?.academicYear
            ? `Academic Year: ${data.academicYear.name}`
            : "No academic year configured"
        }
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => router.push("/dashboard/department-head/assign")}
            >
              <UserPlus className="mr-2 h-4 w-4" />
              Assign Supervisor
            </Button>
            <Button
              className="bg-emerald-600 text-white hover:bg-emerald-700"
              onClick={fetchDashboard}
            >
              Refresh
            </Button>
          </>
        }
      />

      <DashboardMain>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Students"
            value={stats.totalStudents}
            description={`${stats.assignedStudents} assigned`}
            icon={<Users className="h-5 w-5" />}
            isLoading={isLoading}
          />
          <StatCard
            title="Supervisors"
            value={stats.totalSupervisors}
            description="Active in department"
            icon={<ShieldCheck className="h-5 w-5" />}
            isLoading={isLoading}
          />
          <StatCard
            title="Pending Topics"
            value={stats.pendingTopics}
            description="Waiting for your review"
            icon={<ClipboardList className="h-5 w-5" />}
            isLoading={isLoading}
          />
          <StatCard
            title="Chapters Under Review"
            value={stats.pendingChapters}
            description="Require department oversight"
            icon={<BookOpen className="h-5 w-5" />}
            isLoading={isLoading}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <StandardCard
            className="lg:col-span-2"
            title="Pending Topic Approvals"
            description="Supervisor-approved topics waiting for HOD decision"
            actions={
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  router.push("/dashboard/department-head?tab=topics")
                }
              >
                Open topic queue
              </Button>
            }
          >
            {topics.length === 0 ? (
              <EmptyState message="No topics waiting on you 🎉" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Topic</TableHead>
                    <TableHead>Student</TableHead>
                    <TableHead>Submitted</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topics.slice(0, 8).map((topic) => (
                    <TableRow key={topic.id}>
                      <TableCell className="font-medium">
                        {topic.topic_title}
                      </TableCell>
                      <TableCell>
                        {topic.student
                          ? `${topic.student.first_name ?? ""} ${
                              topic.student.last_name ?? ""
                            }`
                          : topic.student_id}
                      </TableCell>
                      <TableCell>
                        {formatDistanceToNow(new Date(topic.created_at), {
                          addSuffix: true,
                        })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </StandardCard>

          <StandardCard
            title="Chapters Requiring Attention"
            description="Supervisor escalations or pending approvals"
          >
            {chapters.length === 0 ? (
              <EmptyState message="No escalated chapters" />
            ) : (
              <div className="space-y-3">
                {chapters.slice(0, 5).map((chapter) => (
                  <div
                    key={chapter.id}
                    className="rounded-lg border border-gray-100 bg-white px-4 py-3 shadow-sm"
                  >
                    <p className="font-medium text-gray-900">
                      Chapter {chapter.chapter_number}
                    </p>
                    <div className="flex items-center justify-between text-sm text-gray-700 font-medium">
                      <Badge variant="outline">{chapter.status}</Badge>
                      <span>
                        {chapter.updated_at
                          ? formatDistanceToNow(new Date(chapter.updated_at), {
                              addSuffix: true,
                            })
                          : "No updates"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </StandardCard>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <StandardCard
            title="Supervisor Assignment Activity"
            description="Latest assignment actions across your department"
            actions={
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  router.push("/dashboard/department-head/assignments")
                }
              >
                Manage all assignments
              </Button>
            }
          >
            {assignments.length === 0 ? (
              <EmptyState message="No assignment history" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Supervisor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Respond By</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assignments.slice(0, 6).map((assignment) => (
                    <TableRow key={assignment.id}>
                      <TableCell>
                        {assignment.student
                          ? `${assignment.student.first_name ?? ""} ${
                              assignment.student.last_name ?? ""
                            }`
                          : assignment.student_id}
                      </TableCell>
                      <TableCell>
                        {assignment.supervisor
                          ? `${assignment.supervisor.first_name ?? ""} ${
                              assignment.supervisor.last_name ?? ""
                            }`
                          : "Awaiting"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {assignment.status || "pending"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {assignment.respond_by
                          ? formatDistanceToNow(
                              new Date(assignment.respond_by),
                              { addSuffix: true }
                            )
                          : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </StandardCard>

          <StandardCard
            title="Students Awaiting Supervisors"
            description="Assign supervisors to keep projects moving"
          >
            {unassigned.length === 0 ? (
              <EmptyState message="All students assigned" />
            ) : (
              <ul className="space-y-3">
                {unassigned.slice(0, 6).map((student) => (
                  <li
                    key={student.id}
                    className="flex items-center justify-between rounded-lg border border-gray-200 px-4 py-3"
                  >
                    <div>
                      <p className="font-medium text-gray-900">
                        {student.first_name} {student.last_name}
                      </p>
                      <p className="text-sm text-gray-700 font-medium">
                        {student.student_id || student.email}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        router.push(
                          `/dashboard/department-head/assign?studentId=${student.id}`
                        )
                      }
                    >
                      Assign
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </StandardCard>
        </div>
      </DashboardMain>
    </DashboardLayout>
  );
}

const EmptyState = ({ message }: { message: string }) => (
  <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-700 font-medium">
    {message}
  </div>
);
