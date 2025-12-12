import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { serverLogger } from "@/lib/logger";
import { z } from "zod";

const scheduleDefenceSchema = z.object({
  projectId: z.string().uuid(),
  scheduledDate: z.string().datetime(),
  venue: z.string().optional(),
  panelMembers: z.array(z.string().uuid()).optional(),
  notes: z.string().optional(),
});

/**
 * POST /api/department-head/defence
 * Schedule a defence for a student's dissertation
 */
export async function POST(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request, "department_head");

    const body = await request.json();
    const validatedData = scheduleDefenceSchema.parse(body);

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

    // Get project
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select(
        `
        id,
        student_id,
        supervisor_id,
        status,
        student:users!projects_student_id_fkey(department_id, department, first_name, last_name)
      `
      )
      .eq("id", validatedData.projectId)
      .single();

    if (projectError || !project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // Verify project is in same department
    const student = project.student as any;
    const studentInDept =
      (deptHeadProfile.department_id &&
        student.department_id === deptHeadProfile.department_id) ||
      (deptHeadProfile.department &&
        student.department === deptHeadProfile.department);

    if (!studentInDept) {
      return NextResponse.json(
        { error: "Project is not from a student in your department" },
        { status: 403 }
      );
    }

    // Check if defence already scheduled
    const { data: existingDefence } = await supabase
      .from("defences")
      .select("id")
      .eq("project_id", validatedData.projectId)
      .maybeSingle();

    let defence;
    if (existingDefence) {
      // Update existing defence
      const { data: updatedDefence, error: updateError } = await supabase
        .from("defences")
        .update({
          scheduled_date: validatedData.scheduledDate,
          venue: validatedData.venue || null,
          notes: validatedData.notes || null,
          scheduled_by: user.id,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingDefence.id)
        .select()
        .single();

      if (updateError) {
        serverLogger.error("Error updating defence", updateError);
        return NextResponse.json(
          { error: "Failed to update defence schedule" },
          { status: 500 }
        );
      }
      defence = updatedDefence;
    } else {
      // Create new defence
      const { data: newDefence, error: createError } = await supabase
        .from("defences")
        .insert({
          project_id: validatedData.projectId,
          scheduled_date: validatedData.scheduledDate,
          venue: validatedData.venue || null,
          notes: validatedData.notes || null,
          scheduled_by: user.id,
          status: "scheduled",
        })
        .select()
        .single();

      if (createError) {
        serverLogger.error("Error creating defence", createError);
        return NextResponse.json(
          { error: "Failed to schedule defence" },
          { status: 500 }
        );
      }
      defence = newDefence;

      // Update project status
      await supabase
        .from("projects")
        .update({ status: "defence_scheduled" })
        .eq("id", validatedData.projectId);
    }

    // Add panel members if provided
    if (validatedData.panelMembers && validatedData.panelMembers.length > 0) {
      // Delete existing panel members
      await supabase
        .from("defence_panel_members")
        .delete()
        .eq("defence_id", defence.id);

      // Insert new panel members
      await supabase.from("defence_panel_members").insert(
        validatedData.panelMembers.map((memberId) => ({
          defence_id: defence.id,
          panel_member_id: memberId,
        }))
      );
    }

    // Create notifications
    const notifications = [
      {
        user_id: project.student_id,
        title: "Defence Scheduled",
        content: `Your dissertation defence has been scheduled for ${new Date(
          validatedData.scheduledDate
        ).toLocaleDateString()}.`,
        notification_type: "info",
      },
    ];

    if (project.supervisor_id) {
      notifications.push({
        user_id: project.supervisor_id,
        title: "Defence Scheduled",
        content: `A defence has been scheduled for your student's dissertation.`,
        notification_type: "info",
      });
    }

    await supabase.from("notifications").insert(notifications);

    return NextResponse.json(
      {
        defence,
        message: "Defence scheduled successfully",
      },
      { status: 200 }
    );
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
    serverLogger.error("Error scheduling defence", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/department-head/defence
 * Get all scheduled defences in the department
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
        defences: [],
        warning: "No department assigned.",
      });
    }

    // Get all students in department
    let studentsQuery = supabase
      .from("users")
      .select("id")
      .eq("role", "student")
      .eq("is_active", true);

    if (deptHeadProfile.department_id) {
      studentsQuery = studentsQuery.eq(
        "department_id",
        deptHeadProfile.department_id
      );
    } else if (deptHeadProfile.department) {
      studentsQuery = studentsQuery.eq(
        "department",
        deptHeadProfile.department
      );
    }

    const { data: students } = await studentsQuery;
    const studentIds = students?.map((s) => s.id) || [];

    if (studentIds.length === 0) {
      return NextResponse.json({
        defences: [],
      });
    }

    // Get projects for these students
    const { data: projects } = await supabase
      .from("projects")
      .select("id, student_id")
      .in("student_id", studentIds);

    const projectIds = projects?.map((p) => p.id) || [];

    if (projectIds.length === 0) {
      return NextResponse.json({
        defences: [],
      });
    }

    // Get defences
    const { data: defences, error: defencesError } = await supabase
      .from("defences")
      .select(
        `
        id,
        project_id,
        scheduled_date,
        venue,
        status,
        notes,
        project:projects!defences_project_id_fkey(
          id,
          student_id,
          title,
          student:users!projects_student_id_fkey(id, first_name, last_name, email, student_id)
        )
      `
      )
      .in("project_id", projectIds)
      .order("scheduled_date", { ascending: true });

    if (defencesError) {
      serverLogger.error("Error fetching defences", defencesError);
      return NextResponse.json(
        { error: "Failed to fetch defences" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      defences: defences || [],
      total: defences?.length || 0,
    });
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    serverLogger.error("Error fetching defences", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
