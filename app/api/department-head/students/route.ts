import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { serverLogger } from "@/lib/logger";

/**
 * GET /api/department-head/students
 * Fetch all students in the department head's department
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
      return NextResponse.json(
        {
          error:
            "Department head profile not found. Please ensure your profile exists in the system.",
        },
        { status: 404 }
      );
    }

    if (!deptHeadProfile.department_id && !deptHeadProfile.department) {
      return NextResponse.json({
        students: [],
        warning:
          "No department assigned. Please contact an administrator to assign a department.",
      });
    }

    // Get all students in the department
    let studentsQuery = supabase
      .from("users")
      .select(
        "id, first_name, last_name, email, student_id, department, department_id, is_active, created_at"
      )
      .eq("role", "student")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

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

    const { data: students, error: studentsError } = await studentsQuery;

    if (studentsError) {
      serverLogger.error("Error fetching students", studentsError);
      return NextResponse.json(
        { error: "Failed to fetch students" },
        { status: 500 }
      );
    }

    // Get assignments to determine status
    const studentIds = students?.map((s) => s.id) || [];
    const { data: assignments } = await supabase
      .from("supervisor_assignments")
      .select("student_id, status, supervisor_id")
      .in("student_id", studentIds);

    const assignmentMap = new Map(
      assignments?.map((a) => [a.student_id, a]) || []
    );

    // Enrich students with assignment status
    const studentsWithStatus =
      students?.map((student) => {
        const assignment = assignmentMap.get(student.id);
        return {
          ...student,
          hasSupervisor: !!assignment && assignment.status === "assigned",
          assignmentStatus: assignment?.status || "unassigned",
          supervisorId: assignment?.supervisor_id || null,
        };
      }) || [];

    return NextResponse.json({
      students: studentsWithStatus,
      total: studentsWithStatus.length,
    });
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    serverLogger.error("Error in department head students endpoint", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
