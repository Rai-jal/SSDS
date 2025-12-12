"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { SupervisorSidebar } from "@/components/supervisor-sidebar";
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
  Calendar,
  ClipboardCheck,
  BookCheck,
  MessageCircle,
} from "lucide-react";

interface Stats {
  totalStudents: number;
  upcomingMeetings: number;
  pendingReviews: number;
  completedProjects: number;
}

interface ProjectRow {
  id: string;
  title: string;
  status: string;
  progress_percentage: number;
  workflow_stage: string;
  student?: {
    first_name?: string;
    last_name?: string;
    email?: string;
  } | null;
}

interface ChapterRow {
  id: string;
  chapter_number: number;
  status: string;
  project_id: string;
  updated_at?: string;
}

interface MeetingRow {
  id: string;
  title: string;
  scheduled_at: string;
  status: string;
  project_id: string;
}

interface NotificationRow {
  id: string;
  title: string;
  notification_type: string;
  created_at: string;
}

interface DashboardPayload {
  stats: Stats;
  projects: ProjectRow[];
  pendingChapters: ChapterRow[];
  meetings: MeetingRow[];
  notifications: NotificationRow[];
}

const defaultStats = {
  totalStudents: 0,
  upcomingMeetings: 0,
  pendingReviews: 0,
  completedProjects: 0,
};

export default function SupervisorDashboard() {
  const { toast } = useToast();
  const router = useRouter();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboard = async () => {
    setIsLoading(true);
    try {
      const response = await authenticatedFetch("/api/dashboard/supervisor");
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(
          payload?.error ||
            payload?.message ||
            "Unable to load supervisor dashboard"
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
            : "Failed to fetch supervisor data",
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
  const projects = data?.projects ?? [];
  const chapters = data?.pendingChapters ?? [];
  const meetings = data?.meetings ?? [];
  const notifications = data?.notifications ?? [];

  return (
    <DashboardLayout sidebar={SupervisorSidebar} requiredRole="supervisor">
      <DashboardHeader
        title="Supervisor Workspace"
        description="Monitor students, submissions, and meetings in one place"
        actions={
          <Button variant="outline" onClick={fetchDashboard}>
            Refresh
          </Button>
        }
      />

      <DashboardMain>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="My Students"
            value={stats.totalStudents}
            description="Active assignments"
            icon={<Users className="h-5 w-5" />}
            isLoading={isLoading}
          />
          <StatCard
            title="Pending Reviews"
            value={stats.pendingReviews}
            description="Chapters awaiting action"
            icon={<ClipboardCheck className="h-5 w-5" />}
            isLoading={isLoading}
          />
          <StatCard
            title="Upcoming Meetings"
            value={stats.upcomingMeetings}
            description="Next 7 days"
            icon={<Calendar className="h-5 w-5" />}
            isLoading={isLoading}
          />
          <StatCard
            title="Completed Projects"
            value={stats.completedProjects}
            description="All time"
            icon={<BookCheck className="h-5 w-5" />}
            isLoading={isLoading}
          />
        </div>

        <StandardCard
          title="My Students & Projects"
          description="Track progress and jump into project spaces"
        >
          {projects.length === 0 ? (
            <EmptyState message="No active projects assigned" />
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {projects.map((project) => (
                <div
                  key={project.id}
                  className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-700 font-semibold">
                        Student
                      </p>
                      <p className="text-lg font-semibold text-gray-900">
                        {project.student
                          ? `${project.student.first_name ?? ""} ${
                              project.student.last_name ?? ""
                            }`
                          : "Unassigned"}
                      </p>
                    </div>
                    <Badge variant="outline">{project.status}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-gray-800 font-medium">
                    {project.title || "Untitled project"}
                  </p>
                  <div className="mt-4 flex items-center justify-between">
                    <div className="w-full rounded-full bg-gray-100">
                      <div
                        className="rounded-full bg-emerald-500 py-1 text-xs text-white"
                        style={{
                          width: `${project.progress_percentage || 0}%`,
                        }}
                      />
                    </div>
                    <span className="ml-3 text-sm font-bold text-gray-900">
                      {project.progress_percentage || 0}%
                    </span>
                  </div>
                  <div className="mt-4 flex justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        router.push(
                          `/dashboard/supervisor/students/${project.id}`
                        )
                      }
                    >
                      Open workspace
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </StandardCard>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <StandardCard
            title="Chapters awaiting feedback"
            description="Review submissions in order of urgency"
            actions={
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/dashboard/supervisor/submissions")}
              >
                Open submissions
              </Button>
            }
          >
            {chapters.length === 0 ? (
              <EmptyState message="No pending chapters" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Chapter</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Updated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {chapters.map((chapter) => (
                    <TableRow key={chapter.id}>
                      <TableCell>Chapter {chapter.chapter_number}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{chapter.status}</Badge>
                      </TableCell>
                      <TableCell>
                        {chapter.updated_at
                          ? formatDistanceToNow(new Date(chapter.updated_at), {
                              addSuffix: true,
                            })
                          : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </StandardCard>

          <StandardCard
            title="Upcoming meetings"
            description="Stay ahead of your schedule"
            actions={
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/dashboard/supervisor/calendar")}
              >
                Open calendar
              </Button>
            }
          >
            {meetings.length === 0 ? (
              <EmptyState message="No meetings scheduled" />
            ) : (
              <div className="space-y-3">
                {meetings.map((meeting) => (
                  <div
                    key={meeting.id}
                    className="rounded-lg border border-gray-100 bg-white px-4 py-3 shadow-sm"
                  >
                    <p className="font-semibold text-gray-900">
                      {meeting.title}
                    </p>
                    <p className="text-sm text-gray-700 font-medium">
                      {formatDistanceToNow(new Date(meeting.scheduled_at), {
                        addSuffix: true,
                      })}
                    </p>
                    <Badge variant="outline" className="mt-2 text-xs uppercase">
                      {meeting.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </StandardCard>
        </div>

        <StandardCard
          title="Recent notifications"
          description="System alerts and student activity"
        >
          {notifications.length === 0 ? (
            <EmptyState message="No notifications" />
          ) : (
            <div className="space-y-3">
              {notifications.slice(0, 6).map((notification) => (
                <div
                  key={notification.id}
                  className="rounded-lg border border-gray-100 bg-white px-4 py-3 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-gray-900">
                      {notification.title}
                    </p>
                    <Badge variant="outline">
                      {formatDistanceToNow(new Date(notification.created_at), {
                        addSuffix: true,
                      })}
                    </Badge>
                  </div>
                  <p className="text-xs uppercase text-gray-700 font-semibold">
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
