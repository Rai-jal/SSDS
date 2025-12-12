import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";
import { serverLogger } from "@/lib/logger";

const createQualityCheckSchema = z.object({
  projectId: z.string().uuid(),
  submissionId: z.string().uuid().optional(),
  notes: z.string().max(2000).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request, "student");
    const payload = createQualityCheckSchema.parse(await request.json());

    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("id, student_id")
      .eq("id", payload.projectId)
      .maybeSingle();

    if (projectError || !project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    if (project.student_id !== user.id) {
      return NextResponse.json(
        { error: "You cannot request a check for this project" },
        { status: 403 }
      );
    }

    const { data: newCheck, error: insertError } = await supabase
      .from("quality_checks")
      .insert({
        project_id: project.id,
        submission_id: payload.submissionId ?? null,
        requested_by: user.id,
        status: "pending",
        comments: payload.notes ?? null,
      })
      .select()
      .maybeSingle();

    if (insertError) {
      serverLogger.error("Failed to create quality check", insertError);
      return NextResponse.json(
        { error: "Unable to create quality check" },
        { status: 500 }
      );
    }

    return NextResponse.json({ qualityCheck: newCheck }, { status: 201 });
  } catch (error) {
    if (error instanceof NextResponse) return error;
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.flatten() },
        { status: 422 }
      );
    }
    serverLogger.error("Unexpected error creating quality check", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request);
    const role = user.user_metadata?.role ?? "student";
    const searchParams = new URL(request.url).searchParams;
    const statusFilter = searchParams.get("status") ?? undefined;

    let query = supabase
      .from("quality_checks")
      .select(
        `
        *,
        project:projects!quality_checks_project_id_fkey(
          id,
          title,
          student:users!projects_student_id_fkey(
            id,
            first_name,
            last_name,
            department
          ),
          supervisor_id
        ),
        requested:users!quality_checks_requested_by_fkey(
          id,
          first_name,
          last_name
        ),
        performed:users!quality_checks_performed_by_fkey(
          id,
          first_name,
          last_name
        )
      `
      )
      .order("created_at", { ascending: false });

    if (statusFilter) {
      query = query.eq("status", statusFilter);
    }

    if (role === "student") {
      query = query.eq("requested_by", user.id);
    } else if (role === "supervisor") {
      query = query.eq("project.supervisor_id", user.id);
    } else if (role === "department_head") {
      const { data: hodProfile } = await supabase
        .from("users")
        .select("department_id, department")
        .eq("id", user.id)
        .maybeSingle();

      // Scope the query at the database level to the HOD's department
      if (hodProfile?.department_id) {
        query = query.eq(
          "project.student.department_id",
          hodProfile.department_id
        );
      } else if (hodProfile?.department) {
        query = query.eq("project.student.department", hodProfile.department);
      } else {
        return NextResponse.json(
          { error: "No department assigned to your account" },
          { status: 400 }
        );
      }
    } else if (role !== "admin") {
      query = query.eq("requested_by", user.id);
    }

    const { data, error } = await query;
    if (error) {
      serverLogger.error("Failed to fetch quality checks", error);
      return NextResponse.json(
        { error: "Failed to fetch quality checks" },
        { status: 500 }
      );
    }

    return NextResponse.json(data ?? []);
  } catch (error) {
    if (error instanceof NextResponse) return error;
    serverLogger.error("Unexpected error fetching quality checks", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
