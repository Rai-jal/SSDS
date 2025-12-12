import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { serverLogger } from "@/lib/logger";
import { z } from "zod";

const updateAssignmentSchema = z.object({
  assignmentId: z.string().uuid(),
  supervisorId: z.string().uuid().optional(),
  status: z.enum(["assigned", "pending", "rejected", "revoked"]).optional(),
});

/**
 * GET /api/department-head/assignments
 * Fetch all assignments in the department
 */
export async function GET(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request, "department_head");

    // Get department head's department
    const { data: deptHeadProfile, error: profileError } = await supabase
      .from("users")
      .select("department_id, department, university_id")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !deptHeadProfile) {
      return NextResponse.json(
        { error: "Failed to fetch department head profile" },
        { status: 500 }
      );
    }

    if (!deptHeadProfile.department_id && !deptHeadProfile.department) {
      return NextResponse.json({
        assignments: [],
        warning: "No department assigned.",
      });
    }

    // Get assignments
    let assignmentsQuery = supabase
      .from("supervisor_assignments")
      .select(
        `
        id,
        student_id,
        supervisor_id,
        status,
        assigned_at,
        updated_at,
        student:users!supervisor_assignments_student_id_fkey(id, first_name, last_name, email, student_id),
        supervisor:users!supervisor_assignments_supervisor_id_fkey(id, first_name, last_name, email)
      `
      )
      .order("assigned_at", { ascending: false });

    if (deptHeadProfile.department_id) {
      assignmentsQuery = assignmentsQuery.eq(
        "department_id",
        deptHeadProfile.department_id
      );
    }

    const { data: assignments, error: assignmentsError } =
      await assignmentsQuery;

    if (assignmentsError) {
      serverLogger.error("Error fetching assignments", assignmentsError);
      return NextResponse.json(
        { error: "Failed to fetch assignments" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      assignments: assignments || [],
      total: assignments?.length || 0,
    });
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    serverLogger.error("Error in department head assignments endpoint", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/department-head/assignments
 * Update an existing assignment (change supervisor or status)
 */
export async function PUT(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request, "department_head");

    const body = await request.json();
    const validatedData = updateAssignmentSchema.parse(body);

    // Get department head's department
    const { data: deptHeadProfile, error: profileError } = await supabase
      .from("users")
      .select("department_id, department, university_id")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !deptHeadProfile) {
      return NextResponse.json(
        { error: "Failed to fetch department head profile" },
        { status: 500 }
      );
    }

    // Get existing assignment
    const { data: existingAssignment, error: fetchError } = await supabase
      .from("supervisor_assignments")
      .select("id, student_id, supervisor_id, status")
      .eq("id", validatedData.assignmentId)
      .single();

    if (fetchError || !existingAssignment) {
      return NextResponse.json(
        { error: "Assignment not found" },
        { status: 404 }
      );
    }

    // Verify assignment is in same department
    const { data: student } = await supabase
      .from("users")
      .select("department_id, department")
      .eq("id", existingAssignment.student_id)
      .single();

    const studentInDept =
      (deptHeadProfile.department_id &&
        student?.department_id === deptHeadProfile.department_id) ||
      (deptHeadProfile.department &&
        student?.department === deptHeadProfile.department);

    if (!studentInDept) {
      return NextResponse.json(
        { error: "Assignment is not in your department" },
        { status: 403 }
      );
    }

    // If changing supervisor, verify new supervisor is in same department
    if (validatedData.supervisorId) {
      const { data: supervisor } = await supabase
        .from("users")
        .select("department_id, department, role")
        .eq("id", validatedData.supervisorId)
        .single();

      if (!supervisor || supervisor.role !== "supervisor") {
        return NextResponse.json(
          { error: "Supervisor not found" },
          { status: 404 }
        );
      }

      const supervisorInDept =
        (deptHeadProfile.department_id &&
          supervisor.department_id === deptHeadProfile.department_id) ||
        (deptHeadProfile.department &&
          supervisor.department === deptHeadProfile.department);

      if (!supervisorInDept) {
        return NextResponse.json(
          { error: "Supervisor is not in your department" },
          { status: 403 }
        );
      }
    }

    // Update assignment
    const updateData: any = {
      updated_at: new Date().toISOString(),
    };

    if (validatedData.supervisorId) {
      updateData.supervisor_id = validatedData.supervisorId;
    }

    if (validatedData.status) {
      updateData.status = validatedData.status;
    }

    const { data: updatedAssignment, error: updateError } = await supabase
      .from("supervisor_assignments")
      .update(updateData)
      .eq("id", validatedData.assignmentId)
      .select()
      .single();

    if (updateError) {
      serverLogger.error("Error updating assignment", updateError);
      return NextResponse.json(
        { error: "Failed to update assignment" },
        { status: 500 }
      );
    }

    // Update project if exists
    if (validatedData.supervisorId) {
      await supabase
        .from("projects")
        .update({ supervisor_id: validatedData.supervisorId })
        .eq("student_id", existingAssignment.student_id);
    }

    // Create notifications
    const notifications = [];
    if (
      validatedData.supervisorId &&
      validatedData.supervisorId !== existingAssignment.supervisor_id
    ) {
      // Notify old supervisor if supervisor changed
      if (existingAssignment.supervisor_id) {
        notifications.push({
          user_id: existingAssignment.supervisor_id,
          title: "Assignment Changed",
          content: `You are no longer supervising this student.`,
          notification_type: "info",
        });
      }
      // Notify new supervisor
      notifications.push({
        user_id: validatedData.supervisorId,
        title: "New Student Assignment",
        content: `You have been assigned to supervise a student.`,
        notification_type: "info",
      });
      // Notify student
      notifications.push({
        user_id: existingAssignment.student_id,
        title: "Supervisor Changed",
        content: `Your supervisor assignment has been updated.`,
        notification_type: "info",
      });
    }

    if (notifications.length > 0) {
      await supabase.from("notifications").insert(notifications);
    }

    return NextResponse.json(updatedAssignment, { status: 200 });
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }
    serverLogger.error("Error updating assignment", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
