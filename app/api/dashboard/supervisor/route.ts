import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { handleApiError } from "@/lib/api-errors";

export async function GET(request: NextRequest) {
  let currentUserId: string | undefined;

  try {
    const { user, supabase } = await requireAuth(request, "supervisor");
    currentUserId = user.id;

    const projectsRes = await supabase
      .from("projects")
      .select(
        "id, title, status, progress_percentage, workflow_stage, student:users!projects_student_id_fkey(id, first_name, last_name, email)"
      )
      .eq("supervisor_id", user.id)
      .order("updated_at", { ascending: false });

    if (projectsRes.error) throw projectsRes.error;

    const projects = projectsRes.data || [];
    const projectIds = projects.map((project) => project.id);

    const chaptersPromise =
      projectIds.length > 0
        ? supabase
            .from("chapter_submissions")
            .select(
              `
              id,
              chapter_number,
              status,
              project_id,
              submitted_at,
              updated_at,
              student:users!chapter_submissions_student_id_fkey(
                first_name,
                last_name,
                email
              )
            `
            )
            .in("project_id", projectIds)
            .neq("status", "approved")
            .order("submitted_at", { ascending: true })
            .limit(15)
        : Promise.resolve({ data: [], error: null });

    const qualityPromise =
      projectIds.length > 0
        ? supabase
            .from("quality_checks")
            .select(
              `
              id,
              status,
              similarity_score,
              ai_score,
              created_at,
              project_id,
              project:projects!quality_checks_project_id_fkey(
                id,
                title,
                student:users!projects_student_id_fkey(
                  first_name,
                  last_name
                )
              )
            `
            )
            .in("project_id", projectIds)
            .neq("status", "passed")
            .order("created_at", { ascending: false })
            .limit(15)
        : Promise.resolve({ data: [], error: null });

    const meetingsPromise = supabase
      .from("meetings")
      .select("id, title, scheduled_at, status, project_id")
      .eq("supervisor_id", user.id)
      .gte("scheduled_at", new Date().toISOString())
      .order("scheduled_at", { ascending: true })
      .limit(5);

    const notificationsPromise = supabase
      .from("notifications")
      .select("id, title, notification_type, is_read, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(15);

    const [chaptersRes, qualityRes, meetingsRes, notificationsRes] =
      await Promise.all([
        chaptersPromise,
        qualityPromise,
        meetingsPromise,
        notificationsPromise,
      ]);

    if (chaptersRes.error) throw chaptersRes.error;
    if (qualityRes.error) throw qualityRes.error;
    if (meetingsRes.error) throw meetingsRes.error;
    if (notificationsRes.error) throw notificationsRes.error;

    const pendingChapters = chaptersRes.data || [];
    const qualityChecks = qualityRes.data || [];
    const meetings = meetingsRes.data || [];
    const notifications = notificationsRes.data || [];

    const stats = {
      totalStudents: projects.length,
      completedProjects: projects.filter(
        (project) => project.status === "completed"
      ).length,
      pendingReviews: pendingChapters.length,
      upcomingMeetings: meetings.length,
    };

    return NextResponse.json({
      stats,
      projects,
      pendingChapters,
      qualityChecks,
      meetings,
      notifications,
    });
  } catch (error) {
    return handleApiError(error, {
      path: "/api/dashboard/supervisor",
      userId: currentUserId,
    });
  }
}


