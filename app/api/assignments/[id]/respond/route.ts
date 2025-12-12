import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import {
  handleApiError,
  createValidationError,
  createForbiddenError,
  createNotFoundError,
} from "@/lib/api-errors";
import { z } from "zod";

const respondSchema = z.object({
  decision: z.enum(["accept", "decline"]),
  comment: z.string().max(500).optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  let currentUserId: string | undefined;

  try {
    const { user, supabase } = await requireAuth(request, "supervisor");
    currentUserId = user.id;

    const { decision, comment } = respondSchema.parse(
      await request.json()
    );

    const { data: assignment, error: assignmentError } = await supabase
      .from("supervisor_assignments")
      .select(
        `
        id,
        student_id,
        supervisor_id,
        status,
        department_id,
        academic_year_id,
        research_match_score,
        respond_by,
        escalation_status,
        student:users!supervisor_assignments_student_id_fkey(
          first_name,
          last_name,
          email
        )
      `
      )
      .eq("id", params.id)
      .maybeSingle();

    if (assignmentError) throw assignmentError;
    if (!assignment) return createNotFoundError("Assignment");

    if (assignment.supervisor_id !== user.id) {
      throw createForbiddenError("Assignment not addressed to you");
    }

    if (assignment.status !== "pending") {
      return NextResponse.json(
        { error: "Assignment already processed" },
        { status: 400 }
      );
    }

    const updatePayload: Record<string, unknown> = {
      status: decision === "accept" ? "accepted" : "declined",
      responded_at: new Date().toISOString(),
      decision_comment: comment || null,
    };

    const { error: updateError } = await supabase
      .from("supervisor_assignments")
      .update(updatePayload)
      .eq("id", assignment.id);

    if (updateError) throw updateError;

    if (decision === "accept") {
      const { data: capacity, error: capacityError } = await supabase
        .from("supervisor_capacities")
        .select("id, current_load")
        .eq("supervisor_id", user.id)
        .maybeSingle();

      if (capacityError) throw capacityError;

      if (capacity) {
        await supabase
          .from("supervisor_capacities")
          .update({
            current_load: (capacity.current_load ?? 0) + 1,
            updated_at: new Date().toISOString(),
          })
          .eq("supervisor_id", user.id);
      } else {
        await supabase.from("supervisor_capacities").insert({
          supervisor_id: user.id,
          current_load: 1,
          max_capacity: 5,
        });
      }

      const { data: project } = await supabase
        .from("projects")
        .select("id")
        .eq("student_id", assignment.student_id)
        .maybeSingle();

      if (project) {
        await supabase
          .from("projects")
          .update({
            supervisor_id: user.id,
            supervisor_accepted_at: new Date().toISOString(),
          })
          .eq("id", project.id);
      } else {
        await supabase.from("projects").insert({
          student_id: assignment.student_id,
          supervisor_id: user.id,
          academic_year_id: assignment.academic_year_id,
          status: "active",
          title: "Dissertation Project",
        });
      }

      await supabase.from("notifications").insert([
        {
          user_id: assignment.student_id,
          title: "Supervisor confirmed",
          content: `Supervisor accepted your assignment.`,
          notification_type: "success",
          metadata: { assignment_id: assignment.id },
        },
      ]);
    } else {
      await supabase
        .from("supervisor_assignments")
        .update({ escalation_status: "escalated" })
        .eq("id", assignment.id);

      const { data: hods } = await supabase
        .from("users")
        .select("id")
        .eq("role", "department_head")
        .eq("department_id", assignment.department_id);

      const notifications = [
        {
          user_id: assignment.student_id,
          title: "Supervisor declined",
          content:
            comment ||
            "Your assigned supervisor declined the assignment. The department will assign a new supervisor.",
          notification_type: "warning",
        },
      ];

      (hods || []).forEach((hod) => {
        notifications.push({
          user_id: hod.id,
          title: "Supervisor declined assignment",
          content: `Supervisor ${user.user_metadata?.first_name || ""} declined supervising ${assignment.student?.first_name ?? ""}. Please reassign.`,
          notification_type: "warning",
          metadata: { assignment_id: assignment.id },
        });
      });

      await supabase.from("notifications").insert(notifications);
    }

    return NextResponse.json({ status: "ok" });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const firstError = error.errors[0];
      return createValidationError(
        firstError.path.join("."),
        firstError.message
      );
    }

    return handleApiError(error, {
      path: `/api/assignments/${params.id}/respond`,
      userId: currentUserId,
    });
  }
}


