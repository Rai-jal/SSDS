import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import {
  handleApiError,
  createValidationError,
  createForbiddenError,
  createNotFoundError,
} from "@/lib/api-errors";
import { z } from "zod";

const decisionSchema = z.object({
  action: z.enum(["approve", "reject", "request_revision"]),
  comments: z.string().max(1000, "Comments too long").optional(),
  supervisor_id: z
    .string()
    .uuid("Supervisor id must be a valid UUID")
    .optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  let currentUserId: string | undefined;

  try {
    const { user, supabase } = await requireAuth(request);
    currentUserId = user.id;

    const body = decisionSchema.parse(await request.json());
    const role = user.user_metadata?.role;

    if (!role) {
      throw new Error("User role missing");
    }

    const { data: topic, error: topicError } = await supabase
      .from("topic_submissions")
      .select(
        `
        id,
        student_id,
        supervisor_id,
        academic_year_id,
        status,
        proposal_status,
        supervisor_approved,
        student:users!topic_submissions_student_id_fkey(
          id,
          department_id,
          department
        )
      `
      )
      .eq("id", params.id)
      .maybeSingle();

    if (topicError) {
      throw topicError;
    }

    if (!topic) {
      return createNotFoundError("Topic submission");
    }

    if (role === "supervisor") {
      if (topic.supervisor_id !== user.id) {
        throw createForbiddenError(
          "You are not assigned to review this topic"
        );
      }

      const supervisorUpdate: Record<string, unknown> = {
        supervisor_comments: body.comments || null,
        supervisor_approved: body.action === "approve",
        proposal_status:
          body.action === "approve"
            ? "under_review"
            : body.action === "reject"
            ? "rejected"
            : "revision_requested",
        updated_at: new Date().toISOString(),
      };

      const { data: updatedTopic, error: updateError } = await supabase
        .from("topic_submissions")
        .update(supervisorUpdate)
        .eq("id", params.id)
        .select()
        .single();

      if (updateError) {
        throw updateError;
      }

      await supabase.from("notifications").insert({
        user_id: topic.student_id,
        title:
          body.action === "approve"
            ? "Supervisor endorsed your topic"
            : body.action === "reject"
            ? "Supervisor rejected your topic"
            : "Supervisor requested revisions",
        content:
          body.comments ||
          "Please check the supervisor feedback for more details.",
        notification_type:
          body.action === "approve"
            ? "success"
            : body.action === "reject"
            ? "error"
            : "warning",
        metadata: {
          topic_id: topic.id,
        },
      });

      return NextResponse.json(updatedTopic, { status: 200 });
    }

    if (!["department_head", "admin"].includes(role)) {
      throw createForbiddenError("Only HODs can complete topic decisions");
    }

    const { data: hodProfile, error: hodError } = await supabase
      .from("users")
      .select("department_id, department")
      .eq("id", user.id)
      .maybeSingle();

    if (hodError) {
      throw hodError;
    }

    if (!hodProfile) {
      throw new Error("Department head profile not found");
    }

    const student = topic.student;

    const departmentMatch =
      role === "admin" ||
      (student &&
        ((hodProfile.department_id &&
          student.department_id === hodProfile.department_id) ||
          (hodProfile.department &&
            student.department === hodProfile.department)));

    if (!departmentMatch) {
      throw createForbiddenError("Topic is not in your department");
    }

    const updatePayload: Record<string, unknown> = {
      hod_comments: body.comments || null,
      updated_at: new Date().toISOString(),
    };

    if (body.action === "approve") {
      updatePayload.status = "approved";
      updatePayload.hod_approved = true;
      updatePayload.hod_approved_at = new Date().toISOString();
      updatePayload.approved_by = user.id;
    } else if (body.action === "reject") {
      updatePayload.status = "rejected";
      updatePayload.hod_approved = false;
    } else {
      updatePayload.status = "revision_requested";
      updatePayload.hod_approved = false;
    }

    if (body.supervisor_id) {
      const { data: supervisorCheck, error: supervisorError } = await supabase
        .from("users")
        .select("id, role, department_id, department")
        .eq("id", body.supervisor_id)
        .eq("role", "supervisor")
        .maybeSingle();

      if (supervisorError) {
        throw supervisorError;
      }

      if (!supervisorCheck) {
        return createValidationError(
          "supervisor_id",
          "Supervisor not found or inactive"
        );
      }

      updatePayload.supervisor_id = body.supervisor_id;
    }

    const { data: updatedTopic, error: updateError } = await supabase
      .from("topic_submissions")
      .update(updatePayload)
      .eq("id", params.id)
      .select()
      .single();

    if (updateError) {
      throw updateError;
    }

    if (body.action === "approve") {
      const { data: project } = await supabase
        .from("projects")
        .select("id")
        .eq("student_id", topic.student_id)
        .maybeSingle();

      if (project) {
        await supabase
          .from("projects")
          .update({ topic_id: params.id })
          .eq("id", project.id);
      }

      if (body.supervisor_id) {
        await supabase.from("supervisor_assignments").upsert(
          {
            student_id: topic.student_id,
            supervisor_id: body.supervisor_id,
            department_id: hodProfile.department_id,
            assigned_by: user.id,
            status: "assigned",
            academic_year_id: topic.academic_year_id ?? null,
          },
          { onConflict: "student_id" }
        );
      }
    }

    await supabase.from("notifications").insert({
      user_id: topic.student_id,
      title:
        body.action === "approve"
          ? "Topic Approved"
          : body.action === "reject"
          ? "Topic Rejected"
          : "Topic Revision Requested",
      content:
        body.comments ||
        (body.action === "approve"
          ? "Your topic has been approved. Proceed to proposal stage."
          : body.action === "reject"
          ? "Your topic was rejected."
          : "Please revise your topic and resubmit."),
      notification_type:
        body.action === "approve"
          ? "success"
          : body.action === "reject"
          ? "error"
          : "warning",
      metadata: {
        topic_id: topic.id,
      },
    });

    return NextResponse.json(updatedTopic, { status: 200 });
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }

    if (error instanceof z.ZodError) {
      const firstError = error.errors[0];
      return createValidationError(
        firstError.path.join("."),
        firstError.message
      );
    }

    return handleApiError(error, {
      path: `/api/topics/${params.id}/decision`,
      userId: currentUserId,
    });
  }
}


