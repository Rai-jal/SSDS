import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";
import { serverLogger } from "@/lib/logger";

const reviewSchema = z.object({
  decision: z.enum(["approved", "needs_revision"]),
  comments: z.string().max(4000).optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user, supabase } = await requireAuth(request);
    const role = user.user_metadata?.role ?? "student";

    if (!["supervisor", "department_head", "admin"].includes(role)) {
      return NextResponse.json(
        { error: "Only supervisors or HODs can review chapters" },
        { status: 403 }
      );
    }

    const payload = reviewSchema.parse(await request.json());

    const { data: submission, error: submissionError } = await supabase
      .from("chapter_submissions")
      .select(
        `
        *,
        student:users!chapter_submissions_student_id_fkey(
          id,
          department_id,
          department
        ),
        project:projects!chapter_submissions_project_id_fkey(
          id,
          student_id,
          supervisor_id
        )
      `
      )
      .eq("id", params.id)
      .maybeSingle();

    if (submissionError || !submission) {
      return NextResponse.json(
        { error: "Chapter submission not found" },
        { status: 404 }
      );
    }

    if (role === "supervisor" && submission.project?.supervisor_id !== user.id) {
      return NextResponse.json(
        { error: "You are not assigned to this student" },
        { status: 403 }
      );
    }

    if (role === "department_head") {
      const { data: hodProfile } = await supabase
        .from("users")
        .select("department_id, department")
        .eq("id", user.id)
        .maybeSingle();
      const sameDept =
        (hodProfile?.department_id &&
          submission.student?.department_id === hodProfile.department_id) ||
        (hodProfile?.department &&
          submission.student?.department === hodProfile.department);
      if (!sameDept) {
        return NextResponse.json(
          { error: "Chapter does not belong to your department" },
          { status: 403 }
        );
      }
    }

    const now = new Date().toISOString();

    const { error: reviewInsertError } = await supabase
      .from("chapter_reviews")
      .insert({
        chapter_submission_id: submission.id,
        reviewer_id: user.id,
        decision: payload.decision,
        comments: payload.comments ?? null,
        created_at: now,
      });

    if (reviewInsertError) {
      serverLogger.error("Failed to insert chapter review", reviewInsertError);
      return NextResponse.json(
        { error: "Could not record review" },
        { status: 500 }
      );
    }

    const statusUpdate =
      payload.decision === "approved" ? "approved" : "needs_revision";

    const { data: updatedSubmission, error: submissionUpdateError } =
      await supabase
        .from("chapter_submissions")
        .update({
          status: statusUpdate,
          approved_at: payload.decision === "approved" ? now : null,
          feedback_summary: payload.comments ?? submission.feedback_summary,
          updated_at: now,
        })
        .eq("id", submission.id)
        .select()
        .maybeSingle();

    if (submissionUpdateError) {
      serverLogger.error("Failed to update chapter submission", submissionUpdateError);
      return NextResponse.json(
        { error: "Could not update submission status" },
        { status: 500 }
      );
    }

    await supabase.from("notifications").insert({
      user_id: submission.student_id,
      title:
        payload.decision === "approved"
          ? `Chapter ${submission.chapter_number} Approved`
          : `Chapter ${submission.chapter_number} Needs Revision`,
      content:
        payload.comments ||
        (payload.decision === "approved"
          ? "Your chapter has been approved."
          : "Please revise your chapter and resubmit."),
      notification_type:
        payload.decision === "approved" ? "success" : "warning",
      metadata: {
        chapter_submission_id: submission.id,
        chapter_number: submission.chapter_number,
      },
    });

    if (payload.decision === "approved") {
      await supabase.from("student_stage_progress").upsert(
        {
          student_id: submission.student_id,
          stage: "supervision",
          status: submission.chapter_number >= 6 ? "completed" : "in_progress",
          percentage: Math.min(95, submission.chapter_number * 12),
          notes: `Chapter ${submission.chapter_number} approved`,
          completed_at:
            submission.chapter_number >= 6 ? now : undefined,
          last_updated: now,
        },
        { onConflict: "student_id,stage" }
      );
    }

    return NextResponse.json({ submission: updatedSubmission });
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.flatten() },
        { status: 422 }
      );
    }
    serverLogger.error("Unexpected error in chapter review route", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


