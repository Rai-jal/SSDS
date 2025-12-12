"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StandardCard } from "@/components/dashboard/standard-card";
import { StatCard } from "@/components/dashboard/stat-card";
import {
  DashboardLayout,
  DashboardHeader,
  DashboardMain,
} from "@/components/dashboard/dashboard-layout";
import { StudentSidebar } from "@/components/student-sidebar";
import { useToast } from "@/components/ui/use-toast";
import { authenticatedFetch } from "@/lib/fetch-client";
import { ChapterTimeline } from "@/components/student/chapter-timeline";
import {
  TrendingUp,
  FileText,
  Inbox,
  Upload,
  BookOpen,
  Calendar,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import Link from "next/link";

interface Project {
  id: string;
  title: string;
  description?: string;
  status: string;
  progress_percentage?: number;
  supervisor?: {
    first_name?: string;
    last_name?: string;
    email?: string;
  } | null;
}

interface Milestone {
  id: string;
  title: string;
  status: string;
  due_date?: string;
  completed_date?: string;
}

interface DocumentRow {
  id: string;
  title: string;
  document_type: string;
  chapter_number?: number | null;
  created_at: string;
}

interface NotificationRow {
  id: string;
  title: string;
  notification_type: string;
  is_read: boolean;
  created_at: string;
}

interface DashboardPayload {
  project: Project | null;
  topic: any;
  milestones: Milestone[];
  chapters: any[];
  documents: DocumentRow[];
  notifications: NotificationRow[];
}

export default function StudentDashboard() {
  const router = useRouter();
  const { toast } = useToast();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboard = async () => {
    setIsLoading(true);
    try {
      const response = await authenticatedFetch("/api/dashboard/student");
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(
          payload?.error ||
            payload?.message ||
            "Unable to load student dashboard"
        );
      }
      const payload: DashboardPayload = await response.json();
      setData(payload);
    } catch (error) {
      toast({
        title: "Dashboard error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to fetch dashboard data",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const milestones = data?.milestones ?? [];
  const documents = data?.documents ?? [];
  const notifications = data?.notifications ?? [];

  const completedMilestones = useMemo(
    () => milestones.filter((m) => m.status === "completed").length,
    [milestones]
  );
  const overallProgress = milestones.length
    ? Math.round((completedMilestones / milestones.length) * 100)
    : data?.project?.progress_percentage ?? 0;

  const unreadNotifications = notifications.filter((n) => !n.is_read).length;

  const project = data?.project;

  const handleUpload = () => router.push("/dashboard/student/upload");
  const handleViewProject = () => router.push("/dashboard/student/project");
  const handleChapterUpload = (chapterId: string) =>
    router.push(`/dashboard/student/upload?chapterId=${chapterId}`);

  return (
    <DashboardLayout sidebar={StudentSidebar} requiredRole="student">
      <DashboardHeader
        title="Your Dissertation Journey"
        description="Track progress, submissions, and feedback"
        actions={
          <Button
            onClick={handleUpload}
            className="bg-emerald-600 text-white hover:bg-emerald-700"
            disabled={isLoading}
          >
            <Upload className="mr-2 h-4 w-4" />
            Upload Document
          </Button>
        }
      />

      <DashboardMain>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Overall Progress"
            value={`${overallProgress}%`}
            description="Milestone completion"
            icon={<TrendingUp className="h-5 w-5" />}
            isLoading={isLoading}
          />
          <StatCard
            title="Milestones"
            value={`${completedMilestones}/${milestones.length || 0}`}
            description="Completed / total"
            icon={<BookOpen className="h-5 w-5" />}
            isLoading={isLoading}
          />
          <StatCard
            title="Documents Submitted"
            value={documents.length}
            description="Latest uploads"
            icon={<FileText className="h-5 w-5" />}
            isLoading={isLoading}
          />
          <StatCard
            title="Unread Alerts"
            value={unreadNotifications}
            description="Notifications"
            icon={<Inbox className="h-5 w-5" />}
            isLoading={isLoading}
          />
        </div>

        {!project ? (
          <StandardCard title="No project assigned yet">
            <p className="text-sm text-gray-800 font-medium">
              Your account does not have an active dissertation project. Please
              contact your department for assistance.
            </p>
          </StandardCard>
        ) : (
          <StandardCard
            title="Project Overview"
            actions={
              <Button variant="outline" size="sm" onClick={handleViewProject}>
                View full workspace
              </Button>
            }
          >
            <div className="space-y-3">
              <div>
                <p className="text-xs uppercase text-gray-600 font-semibold">
                  Title
                </p>
                <p className="text-lg font-semibold text-gray-900">
                  {project.title || "Untitled project"}
                </p>
              </div>
              {project.description && (
                <p className="text-sm text-gray-700">{project.description}</p>
              )}
              {project.supervisor && (
                <p className="text-sm text-gray-700 font-medium">
                  Supervisor: {project.supervisor.first_name}{" "}
                  {project.supervisor.last_name}
                </p>
              )}
              <div>
                <div className="flex items-center justify-between text-sm">
                  <span>Status: </span>
                  <Badge variant="outline">{project.status}</Badge>
                </div>
                <div className="mt-3">
                  <Progress value={overallProgress} />
                </div>
              </div>
            </div>
          </StandardCard>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <StandardCard title="Chapter Progress">
            <ChapterTimeline
              chapters={data?.chapters ?? []}
              onUpload={handleChapterUpload}
            />
          </StandardCard>

          <StandardCard
            title="Upcoming milestones"
            description="Stay on top of due dates"
          >
            {milestones.length === 0 ? (
              <EmptyState message="No milestones assigned yet" />
            ) : (
              <ul className="space-y-3">
                {milestones.slice(0, 4).map((milestone) => (
                  <li
                    key={milestone.id}
                    className="flex items-center justify-between rounded-lg border border-gray-200 px-4 py-3"
                  >
                    <div>
                      <p className="font-medium text-gray-900">
                        {milestone.title}
                      </p>
                      <p className="text-sm text-gray-700 font-medium">
                        {milestone.status}
                      </p>
                    </div>
                    {milestone.due_date && (
                      <div className="text-sm text-gray-700 font-medium">
                        <Calendar className="mr-1 inline h-4 w-4" />
                        {new Date(milestone.due_date).toLocaleDateString()}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </StandardCard>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <StandardCard
            title="Recent documents"
            description="Latest submissions and uploads"
            actions={
              <Link
                className="text-sm text-emerald-600 hover:underline"
                href="/dashboard/student/documents"
              >
                View all
              </Link>
            }
          >
            {documents.length === 0 ? (
              <EmptyState message="No documents uploaded yet" />
            ) : (
              <ul className="space-y-3">
                {documents.slice(0, 5).map((doc) => (
                  <li
                    key={doc.id}
                    className="rounded-lg border border-gray-200 px-4 py-3"
                  >
                    <p className="font-medium text-gray-900">{doc.title}</p>
                    <div className="flex items-center justify-between text-sm text-gray-700 font-medium">
                      <span>{doc.document_type}</span>
                      <span>
                        {new Date(doc.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </StandardCard>

          <StandardCard
            title="Notifications"
            description="System alerts, supervisor feedback, and reminders"
          >
            {notifications.length === 0 ? (
              <EmptyState message="You're all caught up" />
            ) : (
              <ul className="space-y-3">
                {notifications.slice(0, 6).map((notification) => (
                  <li
                    key={notification.id}
                    className="rounded-lg border border-gray-200 px-4 py-3"
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-gray-900">
                        {notification.title}
                      </p>
                      {!notification.is_read && (
                        <Badge variant="secondary">New</Badge>
                      )}
                    </div>
                    <p className="text-xs uppercase text-gray-700 font-semibold">
                      {notification.notification_type}
                    </p>
                    <p className="text-xs text-gray-600 font-medium">
                      {new Date(notification.created_at).toLocaleString()}
                    </p>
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
