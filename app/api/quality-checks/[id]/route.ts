import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";
import { serverLogger } from "@/lib/logger";

const updateSchema = z.object({
  decision: z.enum(["in_progress", "passed", "failed"]),
  similarityScore: z.number().min(0).max(100).optional(),
  aiScore: z.number().min(0).max(100).optional(),
  comments: z.string().max(4000).optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user, supabase } = await requireAuth(request);
    const role = user.user_metadata?.role ?? "student";

    if (!["supervisor", "department_head", "admin"].includes(role)) {
      return NextResponse.json(
        { error: "Only supervisors or HODs can update quality checks" },
        { status: 403 }
      );
    }

    const payload = updateSchema.parse(await request.json());

    const { data: qualityCheck, error: fetchError } = await supabase
      .from("quality_checks")
      .select(
        `
        *,
        project:projects!quality_checks_project_id_fkey(
          id,
          supervisor_id,
          student:users!projects_student_id_fkey(department_id, department)
        )
      `
      )
      .eq("id", params.id)
      .maybeSingle();

    if (fetchError || !qualityCheck) {
      return NextResponse.json(
        { error: "Quality check not found" },
        { status: 404 }
      );
    }

    if (role === "supervisor" && qualityCheck.project?.supervisor_id !== user.id) {
      return NextResponse.json(
        { error: "You are not assigned to this project" },
        { status: 403 }
      );
    }

    if (role === "department_head") {
      const { data: hodProfile } = await supabase
        .from("users")
        .select("department_id, department")
        .eq("id", user.id)
        .maybeSingle();

      const studentDept = qualityCheck.project?.student?.department_id;
      const studentDeptName = qualityCheck.project?.student?.department;

      const departmentMatch =
        (hodProfile?.department_id &&
          studentDept === hodProfile.department_id) ||
        (hodProfile?.department && studentDeptName === hodProfile.department);

      if (!departmentMatch) {
        return NextResponse.json(
          { error: "Quality check is not in your department" },
          { status: 403 }
        );
      }
    }

    const now = new Date().toISOString();
    const { error: updateError } = await supabase
      .from("quality_checks")
      .update({
        status: payload.decision,
        similarity_score: payload.similarityScore ?? qualityCheck.similarity_score,
        ai_score: payload.aiScore ?? qualityCheck.ai_score,
        comments: payload.comments ?? qualityCheck.comments,
        performed_by: user.id,
        completed_at: payload.decision === "in_progress" ? null : now,
        updated_at: now,
      })
      .eq("id", qualityCheck.id);

    if (updateError) {
      serverLogger.error("Failed to update quality check", updateError);
      return NextResponse.json(
        { error: "Failed to update quality check" },
        { status: 500 }
      );
    }

    return NextResponse.json({ message: "Quality check updated" });
  } catch (error) {
    if (error instanceof NextResponse) return error;
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.flatten() },
        { status: 422 }
      );
    }
    serverLogger.error("Unexpected error updating quality check", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}


