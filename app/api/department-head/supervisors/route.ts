import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { serverLogger } from "@/lib/logger";

/**
 * GET /api/department-head/supervisors
 * Fetch all supervisors in the department head's department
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
        supervisors: [],
        warning:
          "No department assigned. Please contact an administrator to assign a department.",
      });
    }

    // Get all supervisors in the department
    let supervisorsQuery = supabase
      .from("users")
      .select(
        "id, first_name, last_name, email, department, department_id, is_active, created_at"
      )
      .eq("role", "supervisor")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (deptHeadProfile.department_id) {
      supervisorsQuery = supervisorsQuery.eq(
        "department_id",
        deptHeadProfile.department_id
      );
    } else if (deptHeadProfile.department) {
      supervisorsQuery = supervisorsQuery.eq(
        "department",
        deptHeadProfile.department
      );
    }

    const { data: supervisors, error: supervisorsError } =
      await supervisorsQuery;

    if (supervisorsError) {
      serverLogger.error("Error fetching supervisors", supervisorsError);
      return NextResponse.json(
        { error: "Failed to fetch supervisors" },
        { status: 500 }
      );
    }

    // Get assignment counts for each supervisor
    const supervisorIds = supervisors?.map((s) => s.id) || [];
    const { data: assignments } = await supabase
      .from("supervisor_assignments")
      .select("supervisor_id, status")
      .in("supervisor_id", supervisorIds)
      .eq("status", "assigned");

    const assignmentCounts = new Map<string, number>();
    assignments?.forEach((assignment) => {
      const count = assignmentCounts.get(assignment.supervisor_id) || 0;
      assignmentCounts.set(assignment.supervisor_id, count + 1);
    });

    // Enrich supervisors with assignment counts
    const supervisorsWithCounts =
      supervisors?.map((supervisor) => ({
        ...supervisor,
        assignedCount: assignmentCounts.get(supervisor.id) || 0,
      })) || [];

    return NextResponse.json({
      supervisors: supervisorsWithCounts,
      total: supervisorsWithCounts.length,
    });
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    serverLogger.error("Error in department head supervisors endpoint", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
