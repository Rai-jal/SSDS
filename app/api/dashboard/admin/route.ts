import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { handleApiError } from "@/lib/api-errors";
import { serverLogger } from "@/lib/logger";
import {
  fetchActiveAcademicYear,
  getPaginationParams,
  countRows,
} from "@/lib/dashboard-service";

export async function GET(request: NextRequest) {
  let currentUserId: string | undefined;

  try {
    const { supabase, user } = await requireAuth(request, "admin");
    currentUserId = user.id;

    const url = new URL(request.url);
    const { limit } = getPaginationParams(url, 6, 20);
    const nowIso = new Date().toISOString();

    const { data: adminProfile } = await supabase
      .from("users")
      .select("university_id")
      .eq("id", user.id)
      .maybeSingle();

    const adminUniversityId =
      adminProfile?.university_id ?? user.user_metadata?.university_id ?? null;

    const [
      academicYear,
      totalStudents,
      totalSupervisors,
      activeProjects,
      completedProjects,
      pendingTopicsCount,
      pendingAssignmentsCount,
      vivaScheduledCount,
    ] = await Promise.all([
      fetchActiveAcademicYear(supabase, adminUniversityId),
      countRows(
        supabase
          .from("users")
          .select("id", { count: "exact", head: true })
          .eq("role", "student")
      ),
      countRows(
        supabase
          .from("users")
          .select("id", { count: "exact", head: true })
          .eq("role", "supervisor")
      ),
      countRows(
        supabase
          .from("projects")
          .select("id", { count: "exact", head: true })
          .eq("status", "active")
      ),
      countRows(
        supabase
          .from("projects")
          .select("id", { count: "exact", head: true })
          .eq("status", "completed")
      ),
      countRows(
        supabase
          .from("topic_proposals")
          .select("id", { count: "exact", head: true })
          .in("status", ["submitted", "modification_requested", "under_review"])
      ),
      countRows(
        supabase
          .from("supervisor_assignments")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending")
      ),
      countRows(
        supabase
          .from("viva_events")
          .select("id", { count: "exact", head: true })
          .not("scheduled_at", "is", null)
      ),
    ]);

    const [
      pendingAssignmentsRes,
      pendingProposalsRes,
      pendingChaptersRes,
      registrationQueueRes,
      qualityQueueRes,
      vivaQueueRes,
      archiveRes,
      activitiesRes,
      notificationsRes,
      unreadNotificationsCount,
    ] = await Promise.all([
      supabase
        .from("supervisor_assignments")
        .select(
          `
          id,
          status,
          respond_by,
          assigned_at,
          student:users!supervisor_assignments_student_id_fkey(
            id,
            first_name,
            last_name,
            department
          ),
          supervisor:users!supervisor_assignments_supervisor_id_fkey(
            id,
            first_name,
            last_name
          )
        `
        )
        .eq("status", "pending")
        .order("assigned_at", { ascending: false })
        .limit(limit),
      supabase
        .from("topic_proposals")
        .select(
          `
          id,
          title,
          status,
          submitted_at,
          updated_at,
          student:users!topic_proposals_student_id_fkey(
            id,
            first_name,
            last_name,
            department
          )
        `
        )
        .in("status", ["submitted", "modification_requested", "under_review"])
        .order("submitted_at", { ascending: false })
        .limit(limit),
      supabase
        .from("chapter_submissions")
        .select(
          `
          id,
          chapter_number,
          status,
          submitted_at,
          student:users!chapter_submissions_student_id_fkey(
            id,
            first_name,
            last_name,
            department
          ),
          project:projects!chapter_submissions_project_id_fkey(
            id,
            title
          )
        `
        )
        .neq("status", "approved")
        .order("submitted_at", { ascending: false })
        .limit(limit),
      supabase
        .from("users")
        .select("id, first_name, last_name, email, eligibility_status, dissertation_stage")
        .eq("role", "student")
        .eq("eligibility_status", "pending")
        .order("created_at", { ascending: false })
        .limit(limit),
      supabase
        .from("quality_checks")
        .select(
          `
          id,
          status,
          similarity_score,
          ai_score,
          project_id,
          created_at
        `
        )
        .not("status", "eq", "passed")
        .order("created_at", { ascending: false })
        .limit(limit),
      supabase
        .from("viva_events")
        .select(
          `
          id,
          project_id,
          scheduled_at,
          status,
          notes
        `
        )
        .order("scheduled_at", { ascending: true })
        .limit(limit),
      supabase
        .from("thesis_archive")
        .select(
          `
          id,
          project_id,
          archived_at,
          access_level,
          project:projects!thesis_archive_project_id_fkey(
            id,
            title,
            student:users!projects_student_id_fkey(
              first_name,
              last_name
            )
          )
        `
        )
        .order("archived_at", { ascending: false })
        .limit(limit),
      supabase
        .from("audit_logs")
        .select("id, action, resource_type, resource_id, created_at")
        .order("created_at", { ascending: false })
        .limit(limit),
      supabase
        .from("notifications")
        .select("id, title, content, is_read, created_at, notification_type")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(limit),
      countRows(
        supabase
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id)
          .eq("is_read", false)
      ),
    ]);

    if (
      pendingAssignmentsRes.error ||
      pendingProposalsRes.error ||
      pendingChaptersRes.error ||
      registrationQueueRes.error ||
      qualityQueueRes.error ||
      vivaQueueRes.error ||
      archiveRes.error ||
      activitiesRes.error ||
      notificationsRes.error
    ) {
      throw (
        pendingAssignmentsRes.error ||
        pendingProposalsRes.error ||
        pendingChaptersRes.error ||
        registrationQueueRes.error ||
        qualityQueueRes.error ||
        vivaQueueRes.error ||
        archiveRes.error ||
        activitiesRes.error ||
        notificationsRes.error
      );
    }

    const payload = {
      academicYear,
      stats: {
        totalStudents,
        totalSupervisors,
        activeProjects,
        completedProjects,
        pendingTopics: pendingTopicsCount,
        pendingAssignments: pendingAssignmentsCount,
        vivaScheduled: vivaScheduledCount,
      },
      pendingAssignments: pendingAssignmentsRes.data ?? [],
      pendingTopics: pendingProposalsRes.data ?? [],
      pendingChapters: pendingChaptersRes.data ?? [],
      registrationQueue: registrationQueueRes.data ?? [],
      qualityQueue: qualityQueueRes.data ?? [],
      vivaQueue: vivaQueueRes.data ?? [],
      archiveRecords: archiveRes.data ?? [],
      recentActivities: activitiesRes.data ?? [],
      notifications: {
        unread: unreadNotificationsCount,
        items: notificationsRes.data ?? [],
      },
    };

    return NextResponse.json(payload);
  } catch (error) {
    serverLogger.error("Admin dashboard aggregation failed", error, {
      userId: currentUserId,
    });
    return handleApiError(error, {
      path: "/api/dashboard/admin",
      userId: currentUserId,
    });
  }
}


