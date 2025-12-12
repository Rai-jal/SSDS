import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import {
  handleApiError,
  createValidationError,
  createForbiddenError,
  createNotFoundError,
} from "@/lib/api-errors";
import { z } from "zod";

const DEFAULT_RESPONSE_DAYS = 5;

const createAssignmentSchema = z.object({
  studentId: z.string().uuid(),
  supervisorId: z.string().uuid(),
  researchMatchScore: z.number().min(0).max(1).optional(),
  respondInDays: z.number().min(1).max(14).optional(),
});

export async function GET(request: NextRequest) {
  let currentUserId: string | undefined;

  try {
    const { user, supabase } = await requireAuth(request);
    currentUserId = user.id;
    const role = user.user_metadata?.role || "student";

    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get("status");
    const limit = Number(searchParams.get("limit") || 25);

    if (!["admin", "department_head", "supervisor", "student"].includes(role)) {
      throw createForbiddenError();
    }

    let query = supabase
      .from("supervisor_assignments")
      .select(
        `
        id,
        student_id,
        supervisor_id,
        department_id,
        status,
        respond_by,
        responded_at,
        escalation_status,
        research_match_score,
        academic_year_id,
        student:users!supervisor_assignments_student_id_fkey(
          id,
          first_name,
          last_name,
          email,
          department_id,
          department
        ),
        supervisor:users!supervisor_assignments_supervisor_id_fkey(
          id,
          first_name,
          last_name,
          email,
          department_id,
          department
        )
      `
      )
      .order("assigned_at", { ascending: false })
      .limit(limit);

    if (statusFilter) {
      query = query.eq("status", statusFilter);
    }

    if (role === "supervisor") {
      query = query.eq("supervisor_id", user.id);
    } else if (role === "student") {
      query = query.eq("student_id", user.id);
    } else if (role === "department_head") {
      const { data: hodProfile } = await supabase
        .from("users")
        .select("department_id, department")
        .eq("id", user.id)
        .maybeSingle();

      if (hodProfile?.department_id) {
        query = query.eq("department_id", hodProfile.department_id);
      } else if (hodProfile?.department) {
        const { data: departmentStudents } = await supabase
          .from("users")
          .select("id")
          .eq("department", hodProfile.department)
          .eq("role", "student");
        const studentIds = (departmentStudents || []).map((s) => s.id);
        if (studentIds.length > 0) {
          query = query.in("student_id", studentIds);
        } else {
          query = query.eq("student_id", "00000000-0000-0000-0000-000000000000");
        }
      }
    }

    const { data: assignments, error } = await query;
    if (error) throw error;

    return NextResponse.json(assignments || []);
  } catch (error) {
    return handleApiError(error, {
      path: "/api/assignments",
      userId: currentUserId,
    });
  }
}

export async function POST(request: NextRequest) {
  let currentUserId: string | undefined;

  try {
    const { user, supabase } = await requireAuth(request);
    currentUserId = user.id;

    const role = user.user_metadata?.role;
    if (!["admin", "department_head"].includes(role || "")) {
      throw createForbiddenError("Only admins or department heads can assign supervisors");
    }

    const body = createAssignmentSchema.parse(await request.json());

    const { data: hodProfile, error: hodError } = await supabase
      .from("users")
      .select("department_id, department, university_id")
      .eq("id", user.id)
      .maybeSingle();

    if (hodError) throw hodError;
    if (!hodProfile) throw new Error("Department head profile not found");

    const studentRes = await supabase
      .from("users")
      .select("id, role, department_id, department, current_academic_year_id, university_id, first_name, last_name")
      .eq("id", body.studentId)
      .maybeSingle();

    const supervisorRes = await supabase
      .from("users")
      .select("id, role, department_id, department, first_name, last_name")
      .eq("id", body.supervisorId)
      .maybeSingle();

    if (studentRes.error) throw studentRes.error;
    if (supervisorRes.error) throw supervisorRes.error;

    const student = studentRes.data;
    const supervisor = supervisorRes.data;

    if (!student || student.role !== "student") {
      return createNotFoundError("Student");
    }
    if (!supervisor || supervisor.role !== "supervisor") {
      return createNotFoundError("Supervisor");
    }

    const sameDepartment =
      (hodProfile.department_id &&
        student.department_id === hodProfile.department_id &&
        supervisor.department_id === hodProfile.department_id) ||
      (hodProfile.department &&
        student.department === hodProfile.department &&
        supervisor.department === hodProfile.department);

    if (!sameDepartment) {
      throw createForbiddenError("Student or supervisor is not in your department");
    }

    const { data: activeYear, error: yearError } = await supabase
      .from("academic_years")
      .select("id, name, is_active")
      .eq("university_id", student.university_id)
      .eq("is_active", true)
      .maybeSingle();

    if (yearError) throw yearError;
    if (!activeYear) {
      return NextResponse.json(
        {
          error: "Academic year not configured",
          hint: "Please activate an academic year before assigning supervisors.",
        },
        { status: 400 }
      );
    }

    const { data: capacity, error: capacityError } = await supabase
      .from("supervisor_capacities")
      .select("max_capacity, current_load")
      .eq("supervisor_id", supervisor.id)
      .maybeSingle();

    if (capacityError) throw capacityError;
    const maxCapacity = capacity?.max_capacity ?? 5;
    const currentLoad = capacity?.current_load ?? 0;

    if (currentLoad >= maxCapacity) {
      return NextResponse.json(
        {
          error: "Supervisor capacity reached",
          hint: "Please choose another supervisor or adjust capacity.",
        },
        { status: 400 }
      );
    }

    const respondBy = new Date();
    respondBy.setDate(
      respondBy.getDate() + (body.respondInDays || DEFAULT_RESPONSE_DAYS)
    );

    const { data: existingAssignment } = await supabase
      .from("supervisor_assignments")
      .select("id, status")
      .eq("student_id", student.id)
      .maybeSingle();

    const assignmentPayload = {
      student_id: student.id,
      supervisor_id: supervisor.id,
      department_id: hodProfile.department_id,
      assigned_by: user.id,
      status: "pending",
      respond_by: respondBy.toISOString(),
      research_match_score: body.researchMatchScore ?? null,
      academic_year_id: activeYear.id,
      escalation_status: "none",
    };

    let assignmentId = existingAssignment?.id;
    if (existingAssignment) {
      const { error: updateError } = await supabase
        .from("supervisor_assignments")
        .update({
          ...assignmentPayload,
          assigned_at: new Date().toISOString(),
        })
        .eq("id", existingAssignment.id);

      if (updateError) throw updateError;
    } else {
      const { data: newAssignment, error: insertError } = await supabase
        .from("supervisor_assignments")
        .insert(assignmentPayload)
        .select("id")
        .single();

      if (insertError) throw insertError;
      assignmentId = newAssignment.id;
    }

    await supabase.from("notifications").insert([
      {
        user_id: supervisor.id,
        title: "Supervisor Assignment Pending",
        content: `Please accept or decline supervision for ${student.first_name} ${student.last_name}.`,
        notification_type: "info",
        metadata: { student_id: student.id, assignment_id: assignmentId },
      },
      {
        user_id: student.id,
        title: "Supervisor assignment in progress",
        content: `Your department has requested ${supervisor.first_name} ${supervisor.last_name} to supervise you. Awaiting confirmation.`,
        notification_type: "info",
        metadata: { supervisor_id: supervisor.id, assignment_id: assignmentId },
      },
    ]);

    return NextResponse.json(
      {
        id: assignmentId,
        ...assignmentPayload,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      const firstError = error.errors[0];
      return createValidationError(
        firstError.path.join("."),
        firstError.message
      );
    }

    return handleApiError(error, {
      path: "/api/assignments",
      userId: currentUserId,
    });
  }
}


