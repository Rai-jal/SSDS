import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { handleApiError } from "@/lib/api-errors";

export async function GET(request: NextRequest) {
  let currentUserId: string | undefined;

  try {
    const { user, supabase } = await requireAuth(request, "student");
    currentUserId = user.id;

    const projectRes = await supabase
      .from("projects")
      .select(
        "id, title, status, progress_percentage, workflow_stage, academic_year_id, supervisor:users!projects_supervisor_id_fkey(id, first_name, last_name, email)"
      )
      .eq("student_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (projectRes.error && projectRes.error.code !== "PGRST116") {
      throw projectRes.error;
    }

    const project = projectRes.data ?? null;

    const topicPromise = supabase
      .from("topic_submissions")
      .select(
        "id, topic_title, status, hod_comments, supervisor_comments, created_at, updated_at"
      )
      .eq("student_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const notificationsPromise = supabase
      .from("notifications")
      .select("id, title, notification_type, is_read, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20);

    if (!project) {
      const [topicRes, notificationsRes] = await Promise.all([
        topicPromise,
        notificationsPromise,
      ]);

      if (topicRes.error && topicRes.error.code !== "PGRST116") {
        throw topicRes.error;
      }
      if (notificationsRes.error) throw notificationsRes.error;

      return NextResponse.json({
        project: null,
        topic: topicRes.data ?? null,
        milestones: [],
        chapters: [],
        documents: [],
        notifications: notificationsRes.data || [],
      });
    }

    const [
      milestonesRes,
      chaptersRes,
      qualityRes,
      vivaRes,
      documentsRes,
      topicRes,
      notificationsRes,
    ] =
      await Promise.all([
        supabase
          .from("milestones")
          .select("id, title, status, due_date, completed_date")
          .eq("project_id", project.id)
          .order("due_date", { ascending: true }),
        supabase
      .from("chapter_submissions")
          .select(
            `
            id,
            chapter_number,
            status,
            updated_at,
            approved_at,
        reviews:chapter_reviews (
              id,
          comments,
          decision,
              created_at,
              reviewer:users!chapter_reviews_reviewer_id_fkey(
                first_name,
                last_name
              )
            )
          `
          )
          .eq("project_id", project.id)
          .order("chapter_number", { ascending: true }),
        supabase
          .from("quality_checks")
          .select(
            `
            id,
            status,
            similarity_score,
            ai_score,
            created_at,
            comments,
            performed_by,
            performed:users!quality_checks_performed_by_fkey(
              first_name,
              last_name
            )
          `
          )
          .eq("project_id", project.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("viva_events")
          .select(
            `
            id,
            status,
            scheduled_at,
            location,
            notes,
            created_at
          `
          )
          .eq("project_id", project.id)
          .order("scheduled_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("documents")
          .select("id, title, document_type, chapter_number, created_at, latest_version_id")
          .eq("project_id", project.id)
          .order("created_at", { ascending: false })
          .limit(10),
        topicPromise,
        notificationsPromise,
      ]);

    if (milestonesRes.error) throw milestonesRes.error;
    if (chaptersRes.error) throw chaptersRes.error;
    if (documentsRes.error) throw documentsRes.error;
    if (topicRes.error && topicRes.error.code !== "PGRST116") {
      throw topicRes.error;
    }
    if (notificationsRes.error) throw notificationsRes.error;

    return NextResponse.json({
      project,
      topic: topicRes.data ?? null,
      milestones: milestonesRes.data || [],
      chapters: chaptersRes.data || [],
      qualityCheck: qualityRes.data ?? null,
      vivaEvent: vivaRes.data ?? null,
      documents: documentsRes.data || [],
      notifications: notificationsRes.data || [],
    });
  } catch (error) {
    return handleApiError(error, {
      path: "/api/dashboard/student",
      userId: currentUserId,
    });
  }
}


