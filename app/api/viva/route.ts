import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";
import { serverLogger } from "@/lib/logger";

const scheduleSchema = z.object({
  projectId: z.string().uuid(),
  scheduledAt: z.string().datetime(),
  location: z.string().max(255).optional(),
  notes: z.string().max(2000).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request, "department_head");
    const payload = scheduleSchema.parse(await request.json());

    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select(
        "id, student:users!projects_student_id_fkey(department_id, department)"
      )
      .eq("id", payload.projectId)
      .maybeSingle();

    if (projectError || !project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const { data: hodProfile } = await supabase
      .from("users")
      .select("department_id, department")
      .eq("id", user.id)
      .maybeSingle();

    const departmentMatch =
      (hodProfile?.department_id &&
        project.student?.department_id === hodProfile.department_id) ||
      (hodProfile?.department &&
        project.student?.department === hodProfile.department);

    if (!departmentMatch) {
      return NextResponse.json(
        { error: "Project is not in your department" },
        { status: 403 }
      );
    }

    const { data: vivaEvent, error: insertError } = await supabase
      .from("viva_events")
      .insert({
        project_id: payload.projectId,
        scheduled_by: user.id,
        scheduled_at: payload.scheduledAt,
        location: payload.location ?? null,
        notes: payload.notes ?? null,
        status: "scheduled",
      })
      .select()
      .maybeSingle();

    if (insertError) {
      serverLogger.error("Failed to schedule viva", insertError);
      return NextResponse.json(
        { error: "Unable to schedule viva" },
        { status: 500 }
      );
    }

    return NextResponse.json({ viva: vivaEvent }, { status: 201 });
  } catch (error) {
    if (error instanceof NextResponse) return error;
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.flatten() },
        { status: 422 }
      );
    }
    serverLogger.error("Unexpected error scheduling viva", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request);
    const role = user.user_metadata?.role ?? "student";

    let query = supabase
      .from("viva_events")
      .select(
        `
        *,
        project:projects!viva_events_project_id_fkey(
          id,
          title,
          supervisor_id,
          student:users!projects_student_id_fkey(
            id,
            first_name,
            last_name,
            department_id,
            department
          )
        ),
        scores:viva_scores(
          id,
          evaluator_id,
          score,
          remarks
        )
      `
      )
      .order("scheduled_at", { ascending: true });

    if (role === "student") {
      query = query.eq("project.student.id", user.id);
    } else if (role === "supervisor") {
      query = query.eq("project.supervisor_id", user.id);
    } else if (role === "department_head") {
      const { data: hodProfile } = await supabase
        .from("users")
        .select("department_id, department")
        .eq("id", user.id)
        .maybeSingle();

      if (hodProfile?.department_id || hodProfile?.department) {
        const result = await query;
        if (result.error) {
          serverLogger.error("Failed to fetch vivas", result.error);
          return NextResponse.json(
            { error: "Failed to fetch viva events" },
            { status: 500 }
          );
        }

        const filtered =
          result.data?.filter((event: any) => {
            const student = event.project?.student;
            return (
              (hodProfile.department_id &&
                student?.department_id === hodProfile.department_id) ||
              (hodProfile.department &&
                student?.department === hodProfile.department)
            );
          }) ?? [];

        return NextResponse.json(filtered);
      }
    } else if (role !== "admin") {
      query = query.eq("scheduled_by", user.id);
    }

    const { data, error } = await query;

    if (error) {
      serverLogger.error("Failed to fetch viva events", error);
      return NextResponse.json(
        { error: "Failed to fetch viva events" },
        { status: 500 }
      );
    }

    return NextResponse.json(data ?? []);
  } catch (error) {
    if (error instanceof NextResponse) return error;
    serverLogger.error("Unexpected error fetching vivas", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}


