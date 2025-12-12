"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { AdminSidebar } from "@/components/admin-sidebar";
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
  GraduationCap,
  Users,
  BookOpen,
  TrendingUp,
  ClipboardList,
  CalendarDays,
  ShieldCheck,
} from "lucide-react";

interface AcademicYear {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
}

interface DashboardStats {
  totalStudents: number;
  totalSupervisors: number;
  activeProjects: number;
  completedProjects: number;
  pendingTopics: number;
  pendingAssignments: number;
  vivaScheduled?: number;
}

interface AssignmentRow {
  id: string;
  student_id: string;
  supervisor_id: string | null;
  status: string | null;
  respond_by?: string | null;
  escalation_status?: string | null;
  student?: {
    first_name?: string | null;
    last_name?: string | null;
    email?: string | null;
  } | null;
  supervisor?: {
    first_name?: string | null;
    last_name?: string | null;
    email?: string | null;
  } | null;
}

interface TopicRow {
  id: string;
  student_id: string;
  title: string;
  status: string;
  submitted_at: string;
  updated_at?: string;
  student?: {
    first_name?: string | null;
    last_name?: string | null;
  } | null;
}

interface NotificationRow {
  id: string;
  title: string;
  notification_type: string;
  is_read: boolean;
  created_at: string;
}

interface DashboardPayload {
  academicYear: AcademicYear | null;
  stats: DashboardStats;
  pendingAssignments: AssignmentRow[];
  pendingTopics: TopicRow[];
  notifications: NotificationRow[];
}

interface DepartmentHead {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  department?: string | null;
}

const defaultStats: DashboardStats = {
  totalStudents: 0,
  totalSupervisors: 0,
  activeProjects: 0,
  completedProjects: 0,
  pendingTopics: 0,
  pendingAssignments: 0,
};

export default function AdminDashboard() {
  const router = useRouter();
  const { toast } = useToast();
  const [dashboardData, setDashboardData] = useState<DashboardPayload | null>(
    null
  );
  const [departmentHeads, setDepartmentHeads] = useState<DepartmentHead[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [headsLoading, setHeadsLoading] = useState(true);

  const fetchDashboard = async () => {
    setIsLoading(true);
    try {
      const response = await authenticatedFetch("/api/dashboard/admin");
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(
          payload?.error || payload?.message || "Failed to load admin dashboard"
        );
      }
      const data: DashboardPayload = await response.json();
      setDashboardData(data);
    } catch (error) {
      toast({
        title: "Dashboard Error",
        description:
          error instanceof Error
            ? error.message
            : "Unable to load dashboard data",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchDepartmentHeads = async () => {
    setHeadsLoading(true);
    try {
      const response = await authenticatedFetch(
        "/api/admin/users?role=department_head"
      );
      if (!response.ok) {
        throw new Error("Failed to load department heads");
      }
      const heads = await response.json();
      setDepartmentHeads(heads || []);
    } catch (error) {
      toast({
        title: "Department Heads",
        description:
          error instanceof Error
            ? error.message
            : "Unable to load department heads",
        variant: "destructive",
      });
    } finally {
      setHeadsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
    fetchDepartmentHeads();
  }, []);

  const stats = dashboardData?.stats ?? defaultStats;
  const assignments = dashboardData?.pendingAssignments ?? [];
  const topics = dashboardData?.pendingTopics ?? [];
  const notificationsList: NotificationRow[] = Array.isArray(
    dashboardData?.notifications
  )
    ? (dashboardData?.notifications as NotificationRow[])
    : ((dashboardData?.notifications as any)?.items as NotificationRow[]) ?? [];

  const academicYearLabel = dashboardData?.academicYear
    ? `${dashboardData.academicYear.name} (${dashboardData.academicYear.start_date} → ${dashboardData.academicYear.end_date})`
    : "No active academic year";

  return (
    <DashboardLayout sidebar={AdminSidebar} requiredRole="admin">
      <DashboardHeader
        title="Administration Control Center"
        description={academicYearLabel}
        actions={
          <>
            <Button
              onClick={() => router.push("/dashboard/admin/academic-years")}
              variant="outline"
            >
              <CalendarDays className="mr-2 h-4 w-4" />
              Manage Academic Years
            </Button>
            <Button
              onClick={() => router.push("/dashboard/admin/users")}
              className="bg-black text-white hover:bg-gray-900"
            >
              <ShieldCheck className="mr-2 h-4 w-4" />
              User Management
            </Button>
          </>
        }
      />

      <DashboardMain>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Students"
            value={stats.totalStudents}
            description="Registered this year"
            icon={<GraduationCap className="h-5 w-5" />}
            isLoading={isLoading}
          />
          <StatCard
            title="Supervisors"
            value={stats.totalSupervisors}
            description="Active faculty advisors"
            icon={<Users className="h-5 w-5" />}
            isLoading={isLoading}
          />
          <StatCard
            title="Active Projects"
            value={stats.activeProjects}
            description="Currently in progress"
            icon={<BookOpen className="h-5 w-5" />}
            isLoading={isLoading}
          />
          <StatCard
            title="Completion Trend"
            value={`${Math.round(
              stats.activeProjects + stats.completedProjects === 0
                ? 0
                : (stats.completedProjects /
                    (stats.activeProjects + stats.completedProjects)) *
                    100
            )}%`}
            description="Completed dissertations"
            icon={<TrendingUp className="h-5 w-5" />}
            isLoading={isLoading}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <StandardCard
            className="lg:col-span-2"
            title="Supervisor Assignment Queue"
            description="Awaiting supervisor decisions"
            actions={
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/dashboard/admin/assignments")}
              >
                View all
              </Button>
            }
          >
            {assignments.length === 0 ? (
              <EmptyState message="No pending assignments" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Supervisor</TableHead>
                    <TableHead>Respond By</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assignments.map((assignment) => (
                    <TableRow key={assignment.id}>
                      <TableCell>
                        {assignment.student
                          ? `${assignment.student.first_name ?? ""} ${
                              assignment.student.last_name ?? ""
                            }`.trim()
                          : assignment.student_id}
                      </TableCell>
                      <TableCell>
                        {assignment.supervisor
                          ? `${assignment.supervisor.first_name ?? ""} ${
                              assignment.supervisor.last_name ?? ""
                            }`.trim()
                          : "Awaiting assignment"}
                      </TableCell>
                      <TableCell>
                        {assignment.respond_by
                          ? formatDistanceToNow(
                              new Date(assignment.respond_by),
                              { addSuffix: true }
                            )
                          : "Not set"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {assignment.status ?? "pending"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </StandardCard>

          <StandardCard
            title="Workflow Alerts"
            description="Quick snapshot of pending queues"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-4 py-3">
                <div>
                  <p className="text-sm text-emerald-800">
                    Assignments pending
                  </p>
                  <p className="text-2xl font-semibold text-emerald-900">
                    {stats.pendingAssignments}
                  </p>
                </div>
                <ClipboardList className="h-8 w-8 text-emerald-700" />
              </div>
              <div className="flex items-center justify-between rounded-lg bg-orange-50 px-4 py-3">
                <div>
                  <p className="text-sm text-orange-800">Topics awaiting HOD</p>
                  <p className="text-2xl font-semibold text-orange-900">
                    {stats.pendingTopics}
                  </p>
                </div>
                <CalendarDays className="h-8 w-8 text-orange-700" />
              </div>
              <div className="rounded-lg border border-gray-200 p-3 text-sm text-gray-800 font-medium">
                Keep queues under control by nudging supervisors who have not
                responded within deadline.
              </div>
            </div>
          </StandardCard>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <StandardCard
            title="Pending Topic Approvals"
            description="Awaiting HOD review"
            actions={
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  router.push("/dashboard/department-head?tab=topics")
                }
              >
                Review topics
              </Button>
            }
          >
            {topics.length === 0 ? (
              <EmptyState message="No pending topics" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Topic Title</TableHead>
                    <TableHead>Student</TableHead>
                    <TableHead>Submitted</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topics.map((topic) => (
                    <TableRow key={topic.id}>
                      <TableCell className="font-medium">
                        {topic.title}
                      </TableCell>
                      <TableCell>
                        {topic.student
                          ? `${topic.student.first_name ?? ""} ${
                              topic.student.last_name ?? ""
                            }`
                          : topic.student_id}
                      </TableCell>
                      <TableCell>
                        {formatDistanceToNow(
                          new Date(
                            topic.submitted_at || topic.updated_at || Date.now()
                          ),
                          {
                            addSuffix: true,
                          }
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </StandardCard>

          <StandardCard
            title="Department Heads & Programs"
            description="Active leadership overview"
          >
            {headsLoading ? (
              <EmptyState message="Loading department heads..." />
            ) : departmentHeads.length === 0 ? (
              <EmptyState message="No department heads found" />
            ) : (
              <ul className="space-y-3">
                {departmentHeads.slice(0, 6).map((head) => (
                  <li
                    key={head.id}
                    className="flex items-center justify-between rounded-lg border border-gray-200 px-4 py-3"
                  >
                    <div>
                      <p className="font-semibold text-gray-900">
                        {head.first_name} {head.last_name}
                      </p>
                      <p className="text-sm text-gray-700 font-medium">
                        {head.department || "Department not set"}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      Programme Lead
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </StandardCard>
        </div>

        <StandardCard
          title="Recent Notifications"
          description="System alerts for your account"
        >
          {notificationsList.length === 0 ? (
            <EmptyState message="No notifications" />
          ) : (
            <div className="space-y-3">
              {notificationsList.slice(0, 6).map((notification) => (
                <div
                  key={notification.id}
                  className="rounded-lg border border-gray-100 bg-white px-4 py-3 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{notification.title}</p>
                    <Badge variant="outline">
                      {formatDistanceToNow(new Date(notification.created_at), {
                        addSuffix: true,
                      })}
                    </Badge>
                  </div>
                  <p className="text-xs uppercase text-gray-500">
                    {notification.notification_type}
                  </p>
                </div>
              ))}
            </div>
          )}
        </StandardCard>
      </DashboardMain>
    </DashboardLayout>
  );
}

const EmptyState = ({ message }: { message: string }) => (
  <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-700 font-medium">
    {message}
  </div>
);
