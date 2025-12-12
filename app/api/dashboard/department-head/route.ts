import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { ApiError, handleApiError } from "@/lib/api-errors";

const emptyArrayResponse = <T>() =>
  Promise.resolve<{ data: T[]; error: null }>({ data: [], error: null });

export async function GET(request: NextRequest) {
  let currentUserId: string | undefined;

  try {
    const { user, supabase } = await requireAuth(request, "department_head");
    currentUserId = user.id;

    const { data: profile, error: profileError } = await supabase
      .from("users")
      .select("department_id, department, university_id")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      throw profileError;
    }

    if (!profile?.department_id && !profile?.department) {
      throw new ApiError(
        "Department Head has no department assigned",
        400
      );
    }

    const departmentFilter = profile.department_id
      ? { column: "department_id", value: profile.department_id }
      : { column: "department", value: profile.department };

    const studentsQuery = supabase
      .from("users")
      .select(
        "id, first_name, last_name, email, student_id, department_id, department"
      )
      .eq("role", "student");

    const supervisorsQuery = supabase
      .from("users")
      .select(
        "id, first_name, last_name, email, department_id, department"
      )
      .eq("role", "supervisor");

    if (departmentFilter.column === "department_id") {
      studentsQuery.eq("department_id", departmentFilter.value);
      supervisorsQuery.eq("department_id", departmentFilter.value);
    } else {
      studentsQuery.eq("department", departmentFilter.value);
      supervisorsQuery.eq("department", departmentFilter.value);
    }

    const [studentsRes, supervisorsRes] = await Promise.all([
      studentsQuery,
      supervisorsQuery,
    ]);

    if (studentsRes.error) throw studentsRes.error;
    if (supervisorsRes.error) throw supervisorsRes.error;

    const students = studentsRes.data || [];
    const supervisors = supervisorsRes.data || [];
    const studentIds = students.map((s) => s.id);

    const projectPromise =
      studentIds.length > 0
        ? supabase
            .from("projects")
            .select("id, student_id, supervisor_id, status")
            .in("student_id", studentIds)
        : emptyArrayResponse();

    const assignmentsPromise =
      studentIds.length > 0
        ? supabase
            .from("supervisor_assignments")
            .select(
              `
              id,
              student_id,
              supervisor_id,
              status,
              assigned_at,
              respond_by,
              escalation_status,
              student:users!supervisor_assignments_student_id_fkey(
                first_name,
                last_name,
                student_id,
                email
              ),
              supervisor:users!supervisor_assignments_supervisor_id_fkey(
                first_name,
                last_name,
                email
              )
            `
            )
            .in("student_id", studentIds)
            .order("assigned_at", { ascending: false })
            .limit(20)
        : emptyArrayResponse();

    const topicsPromise =
      studentIds.length > 0
        ? supabase
            .from("topic_proposals")
            .select(
              `
              id,
              student_id,
              title,
              status,
              hod_comments,
              created_at,
              keywords,
              student:users!topic_proposals_student_id_fkey(
                first_name,
                last_name,
                student_id
              )
            `
            )
            .in("student_id", studentIds)
            .in("status", ["submitted", "modification_requested"])
            .order("created_at", { ascending: true })
            .limit(15)
        : emptyArrayResponse();

    const [projectsRes, assignmentsRes, topicsRes] = await Promise.all([
      projectPromise,
      assignmentsPromise,
      topicsPromise,
    ]);

    if (projectsRes.error) throw projectsRes.error;
    if (assignmentsRes.error) throw assignmentsRes.error;
    if (topicsRes.error) throw topicsRes.error;

    const projects = projectsRes.data || [];
    const assignments = assignmentsRes.data || [];
    const pendingTopics = topicsRes.data || [];
    const projectIds = projects.map((p) => p.id);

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
                student_id
              )
            `
            )
            .in("project_id", projectIds)
            .order("submitted_at", { ascending: true })
            .limit(20)
        : emptyArrayResponse();

    const qualityChecksPromise =
      projectIds.length > 0
        ? supabase
            .from("quality_checks")
            .select(
              `
              id,
              status,
              created_at,
              project_id,
              similarity_score,
              ai_score,
              project:projects!quality_checks_project_id_fkey(
                id,
                title,
                student:users!projects_student_id_fkey(first_name, last_name)
              )
            `
            )
            .in("project_id", projectIds)
            .order("created_at", { ascending: false })
            .limit(15)
        : emptyArrayResponse();

    const vivaEventsPromise =
      projectIds.length > 0
        ? supabase
            .from("viva_events")
            .select(
              `
              id,
              status,
              scheduled_at,
              location,
              panelists,
              project_id,
              project:projects!viva_events_project_id_fkey(
                id,
                title,
                student:users!projects_student_id_fkey(first_name, last_name)
              )
            `
            )
            .in("project_id", projectIds)
            .order("scheduled_at", { ascending: true })
            .limit(15)
        : emptyArrayResponse();

    const academicYearPromise = supabase
      .from("academic_years")
      .select("id, name, start_date, end_date, is_active")
      .eq("university_id", profile.university_id)
      .eq("is_active", true)
      .maybeSingle();

    const [chaptersRes, academicYearRes, qualityChecksRes, vivaEventsRes] =
      await Promise.all([
        chaptersPromise,
        academicYearPromise,
        qualityChecksPromise,
        vivaEventsPromise,
      ]);

    if (chaptersRes.error) throw chaptersRes.error;
    if (academicYearRes.error && academicYearRes.error.code !== "PGRST116") {
      throw academicYearRes.error;
    }

    const pendingChapters = chaptersRes.data || [];
    const qualityChecks = qualityChecksRes.data || [];
    const vivaEvents = vivaEventsRes.data || [];

    const assignedStudentIds = assignments
      .filter((assignment) =>
        ["assigned", "accepted"].includes(assignment.status || "")
      )
      .map((assignment) => assignment.student_id);

    const unassignedStudents = students.filter(
      (student) => !assignedStudentIds.includes(student.id)
    );

    const stats = {
      totalStudents: students.length,
      totalSupervisors: supervisors.length,
      assignedStudents: assignedStudentIds.length,
      unassignedStudents: unassignedStudents.length,
      pendingTopics: pendingTopics.length,
      pendingChapters: pendingChapters.length,
    };

    const keywordCounts = new Map<string, number>();
    pendingTopics.forEach((topic: any) => {
      (topic.keywords || []).forEach((keyword: string) => {
        const normalized = keyword.trim().toLowerCase();
        if (!normalized) return;
        keywordCounts.set(normalized, (keywordCounts.get(normalized) || 0) + 1);
      });
    });

    const topResearchAreas = Array.from(keywordCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, value]) => ({ label, value }));

    const workloadMap = new Map<
      string,
      { supervisorName: string; count: number }
    >();
    assignments.forEach((assignment) => {
      if (!assignment.supervisor_id) return;
      const key = assignment.supervisor_id;
      const supervisorName = assignment.supervisor
        ? `${assignment.supervisor.first_name ?? ""} ${
            assignment.supervisor.last_name ?? ""
          }`.trim()
        : "Unassigned";
      workloadMap.set(key, {
        supervisorName,
        count: (workloadMap.get(key)?.count ?? 0) + 1,
      });
    });
    const supervisorDistribution = Array.from(workloadMap.entries()).map(
      ([id, info]) => ({
        supervisorId: id,
        supervisorName: info.supervisorName,
        count: info.count,
      })
    );

    const progressBuckets = { onTrack: 0, slow: 0, stalled: 0 };
    projects.forEach((project) => {
      const status = (project.status || "").toLowerCase();
      if (["completed", "approved"].includes(status)) {
        progressBuckets.onTrack += 1;
      } else if (["in_review", "submitted", "draft"].includes(status)) {
        progressBuckets.slow += 1;
      } else {
        progressBuckets.stalled += 1;
      }
    });

    const departmentAnalytics = {
      activeTopics: pendingTopics.length,
      topResearchAreas,
      supervisorDistribution,
      progressBuckets,
    };

    return NextResponse.json({
      academicYear: academicYearRes.data ?? null,
      stats,
      supervisors,
      assignments,
      pendingTopics,
      pendingChapters,
      unassignedStudents: unassignedStudents.slice(0, 20),
      qualityChecks,
      vivaEvents,
      departmentAnalytics,
    });
  } catch (error) {
    return handleApiError(error, {
      path: "/api/dashboard/department-head",
      userId: currentUserId,
    });
  }
}


