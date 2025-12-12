import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { serverLogger } from "@/lib/logger";
import { z } from "zod";

const assignSchema = z.object({
  studentId: z.string().uuid(),
  supervisorId: z.string().uuid(),
});

export async function POST(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request, "department_head");

    const body = await request.json();
    const validatedData = assignSchema.parse(body);

    // Get department head's department
    const { data: deptHeadProfile, error: profileError } = await supabase
      .from("users")
      .select("department_id, department, university_id")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      serverLogger.error(
        "Error fetching department head profile",
        profileError,
        {
          userId: user.id,
        }
      );
      return NextResponse.json(
        { error: "Failed to fetch department head profile" },
        { status: 500 }
      );
    }

    if (!deptHeadProfile) {
      serverLogger.warn("Department head profile not found", {
        userId: user.id,
      });
      return NextResponse.json(
        {
          error:
            "Department head profile not found. Please ensure your profile exists in the system.",
          hint: "Your account may need to be properly set up. Contact an administrator.",
        },
        { status: 404 }
      );
    }

    if (!deptHeadProfile.department_id && !deptHeadProfile.department) {
      return NextResponse.json(
        {
          error:
            "No department assigned. Please contact an administrator to assign a department to your account.",
        },
        { status: 400 }
      );
    }

    // Verify student is in the same department
    const { data: student } = await supabase
      .from("users")
      .select("id, department_id, department, role, first_name, last_name")
      .eq("id", validatedData.studentId)
      .single();

    if (!student || student.role !== "student") {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    // Check if student is in same department
    const studentInDept =
      (deptHeadProfile.department_id &&
        student.department_id === deptHeadProfile.department_id) ||
      (deptHeadProfile.department &&
        student.department === deptHeadProfile.department);

    if (!studentInDept) {
      return NextResponse.json(
        { error: "Student is not in your department" },
        { status: 403 }
      );
    }

    // Verify supervisor is in the same department
    const { data: supervisor } = await supabase
      .from("users")
      .select("id, department_id, department, role, first_name, last_name")
      .eq("id", validatedData.supervisorId)
      .single();

    if (!supervisor || supervisor.role !== "supervisor") {
      return NextResponse.json(
        { error: "Supervisor not found" },
        { status: 404 }
      );
    }

    // Check if supervisor is in same department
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

    // Check if student already has an assignment
    const { data: existingAssignment, error: checkError } = await supabase
      .from("supervisor_assignments")
      .select("id, status")
      .eq("student_id", validatedData.studentId)
      .eq("status", "assigned")
      .maybeSingle();

    // If table doesn't exist, provide helpful error
    if (checkError && checkError.code === "42P01") {
      serverLogger.error(
        "supervisor_assignments table does not exist",
        checkError
      );
      return NextResponse.json(
        {
          error: "Database table missing",
          message:
            "The supervisor_assignments table does not exist. Please run the database migration.",
          hint: "Run the SQL script: scripts/create-supervisor-assignments-table.sql in Supabase SQL Editor",
          details: checkError.message,
        },
        { status: 500 }
      );
    }

    if (existingAssignment) {
      // Update existing assignment
      const { data: updatedAssignment, error: updateError } = await supabase
        .from("supervisor_assignments")
        .update({
          supervisor_id: validatedData.supervisorId,
          assigned_by: user.id,
          status: "assigned",
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingAssignment.id)
        .select()
        .single();

      if (updateError) {
        serverLogger.error("Error updating assignment", updateError);
        return NextResponse.json(
          { error: "Failed to update assignment" },
          { status: 500 }
        );
      }

      // Update project supervisor if project exists
      const { data: project, error: projectError } = await supabase
        .from("projects")
        .select("id")
        .eq("student_id", validatedData.studentId)
        .maybeSingle();

      if (projectError && projectError.code !== "PGRST116") {
        serverLogger.warn("Error fetching project", projectError);
      }

      if (project) {
        const { error: projectUpdateError } = await supabase
          .from("projects")
          .update({ supervisor_id: validatedData.supervisorId })
          .eq("id", project.id);

        if (projectUpdateError) {
          serverLogger.warn(
            "Error updating project supervisor",
            projectUpdateError
          );
        }
      }

      // Create notifications (non-blocking)
      try {
        await supabase.from("notifications").insert([
          {
            user_id: validatedData.studentId,
            title: "Supervisor Reassigned",
            content: `Your supervisor has been changed to ${supervisor.first_name} ${supervisor.last_name}.`,
            notification_type: "info",
          },
          {
            user_id: validatedData.supervisorId,
            title: "New Student Assignment",
            content: `You have been assigned to supervise ${student.first_name} ${student.last_name}.`,
            notification_type: "info",
          },
        ]);
      } catch (notifError) {
        serverLogger.warn("Error creating notifications", notifError);
      }

      return NextResponse.json(
        {
          ...updatedAssignment,
          student: {
            id: student.id,
            first_name: student.first_name,
            last_name: student.last_name,
            email: student.email,
          },
          supervisor: {
            id: supervisor.id,
            first_name: supervisor.first_name,
            last_name: supervisor.last_name,
            email: supervisor.email,
          },
        },
        { status: 200 }
      );
    } else {
      // Create new assignment
      // Note: department_id can be null if using department name instead
      const assignmentData: any = {
        student_id: validatedData.studentId,
        supervisor_id: validatedData.supervisorId,
        assigned_by: user.id,
        status: "assigned",
      };

      // Only include department_id if it exists
      if (deptHeadProfile.department_id) {
        assignmentData.department_id = deptHeadProfile.department_id;
      }

      const { data: newAssignment, error: insertError } = await supabase
        .from("supervisor_assignments")
        .insert(assignmentData)
        .select()
        .single();

      if (insertError) {
        serverLogger.error("Error creating assignment", insertError, {
          studentId: validatedData.studentId,
          supervisorId: validatedData.supervisorId,
          departmentId: deptHeadProfile.department_id,
          errorCode: insertError.code,
          errorMessage: insertError.message,
          errorDetails: insertError.details,
          errorHint: insertError.hint,
        });

        // Provide more specific error messages
        let errorMessage = "Failed to create assignment";
        if (insertError.code === "42P01") {
          errorMessage =
            "The supervisor_assignments table does not exist. Please run the database migration.";
        } else if (insertError.code === "23505") {
          errorMessage =
            "This student already has an active assignment. Please update the existing assignment instead.";
        } else if (insertError.code === "42501") {
          errorMessage =
            "Permission denied. RLS policy is blocking the assignment creation.";
        } else if (insertError.message) {
          errorMessage = insertError.message;
        }

        return NextResponse.json(
          {
            error: errorMessage,
            details: insertError.message,
            code: insertError.code,
            hint:
              insertError.hint ||
              "Check if supervisor_assignments table exists and RLS policies are set up correctly.",
          },
          { status: 500 }
        );
      }

      // Update or create project
      const { data: project, error: projectError } = await supabase
        .from("projects")
        .select("id")
        .eq("student_id", validatedData.studentId)
        .maybeSingle();

      if (projectError && projectError.code !== "PGRST116") {
        serverLogger.warn("Error fetching project", projectError);
      }

      if (project) {
        const { error: projectUpdateError } = await supabase
          .from("projects")
          .update({ supervisor_id: validatedData.supervisorId })
          .eq("id", project.id);

        if (projectUpdateError) {
          serverLogger.warn(
            "Error updating project supervisor",
            projectUpdateError
          );
          // Don't fail the request, but log the error
        }
      } else {
        // Create a new project if it doesn't exist
        const { error: projectCreateError } = await supabase
          .from("projects")
          .insert({
            student_id: validatedData.studentId,
            supervisor_id: validatedData.supervisorId,
            university_id: deptHeadProfile.university_id,
            title: "Dissertation Project",
            status: "supervisor_assigned",
            progress_percentage: 0,
          });

        if (projectCreateError) {
          serverLogger.warn("Error creating project", projectCreateError);
          // Don't fail the request, but log the error
        }
      }

      // Create notifications (non-blocking)
      try {
        await supabase.from("notifications").insert([
          {
            user_id: validatedData.studentId,
            title: "Supervisor Assigned",
            content: `You have been assigned to ${supervisor.first_name} ${supervisor.last_name} as your supervisor.`,
            notification_type: "info",
          },
          {
            user_id: validatedData.supervisorId,
            title: "New Student Assignment",
            content: `You have been assigned to supervise ${student.first_name} ${student.last_name}.`,
            notification_type: "info",
          },
        ]);
      } catch (notifError) {
        serverLogger.warn("Error creating notifications", notifError);
        // Don't fail the request
      }

      return NextResponse.json(
        {
          ...newAssignment,
          student: {
            id: student.id,
            first_name: student.first_name,
            last_name: student.last_name,
            email: student.email,
          },
          supervisor: {
            id: supervisor.id,
            first_name: supervisor.first_name,
            last_name: supervisor.last_name,
            email: supervisor.email,
          },
        },
        { status: 201 }
      );
    }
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
    serverLogger.error("Error assigning supervisor", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
