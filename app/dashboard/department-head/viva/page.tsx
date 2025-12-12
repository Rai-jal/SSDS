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

interface VivaEvent {
  id: string;
  project?: {
    id: string;
    title?: string | null;
    student?: {
      id: string;
      first_name?: string | null;
      last_name?: string | null;
    } | null;
  } | null;
  status: string;
  scheduled_at?: string | null;
  location?: string | null;
  notes?: string | null;
}

export default function DepartmentHeadVivaPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [vivas, setVivas] = useState<VivaEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchVivas = async () => {
    setIsLoading(true);
    try {
      const response = await authenticatedFetch("/api/viva");
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload?.error || "Failed to load viva schedule");
      }
      const data = await response.json();
      setVivas(data || []);
    } catch (error) {
      toast({
        title: "Viva Schedule",
        description:
          error instanceof Error ? error.message : "Unable to load viva events",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVivas();
  }, []);

  return (
    <DashboardLayout
      sidebar={DepartmentHeadSidebar}
      requiredRole="department_head"
    >
      <DashboardHeader
        title="Viva Schedule"
        description="Manage upcoming defenses and panel actions"
        actions={
          <Button variant="outline" onClick={fetchVivas}>
            Refresh
          </Button>
        }
      />

      <DashboardMain>
        <StandardCard
          title="Upcoming Viva Events"
          description="Schedule, monitor, and finalize dissertation defenses"
          actions={
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/dashboard/department-head")}
            >
              Back to dashboard
            </Button>
          }
        >
          {isLoading ? (
            <div className="py-8 text-center text-sm text-gray-500">
              Loading events...
            </div>
          ) : vivas.length === 0 ? (
            <EmptyState message="No viva events scheduled for your department." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Scheduled</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vivas.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell>
                      {event.project?.student
                        ? `${event.project.student.first_name ?? ""} ${
                            event.project.student.last_name ?? ""
                          }`
                        : "Unknown"}
                    </TableCell>
                    <TableCell>{event.project?.title || "Untitled project"}</TableCell>
                    <TableCell>
                      {event.scheduled_at
                        ? formatDistanceToNow(new Date(event.scheduled_at), {
                            addSuffix: true,
                          })
                        : "Not scheduled"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{event.status}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </StandardCard>
      </DashboardMain>
    </DashboardLayout>
  );
}

const EmptyState = ({ message }: { message: string }) => (
  <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">
    {message}
  </div>
);


