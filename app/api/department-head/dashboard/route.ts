import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"

export async function GET(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request, "department_head")

    // Get department head's department
    const { data: deptHeadProfile, error: profileError } = await supabase
      .from("users")
      .select("department_id, department, university_id, first_name, last_name, email")
      .eq("id", user.id)
      .maybeSingle()

    if (profileError) {
      serverLogger.error("Error fetching department head profile", profileError, {
        userId: user.id,
        userEmail: user.email,
      })
      return NextResponse.json(
        { 
          error: "Failed to fetch department head profile",
          details: profileError.message 
        },
        { status: 500 }
      )
    }

    if (!deptHeadProfile) {
      serverLogger.warn("Department head profile not found in users table", {
        userId: user.id,
        userEmail: user.email,
      })
      return NextResponse.json(
        { 
          error: "Department head profile not found. Please ensure your profile exists in the system.",
          hint: "Your account may need to be properly set up. Contact an administrator."
        },
        { status: 404 }
      )
    }

    const departmentId = deptHeadProfile.department_id
    const departmentName = deptHeadProfile.department

    // If no department assigned, return empty data but don't error
    if (!departmentId && !departmentName) {
      serverLogger.warn("Department head has no department assigned", {
        userId: user.id,
        userEmail: user.email,
      })
      return NextResponse.json({
        stats: {
          totalStudents: 0,
          totalSupervisors: 0,
          assignedStudents: 0,
          ongoingProjects: 0,
          completedProjects: 0,
          unassignedStudents: 0,
        },
        supervisors: [],
        unassignedStudents: [],
        assignments: [],
        projects: [],
        warning: "No department assigned. Please contact an administrator to assign a department.",
      })
    }

    // Get all students in the department
    let studentsQuery = supabase
      .from("users")
      .select("id, first_name, last_name, email, student_id")
      .eq("role", "student")
      .eq("is_active", true)

    if (departmentId) {
      studentsQuery = studentsQuery.eq("department_id", departmentId)
    } else if (departmentName) {
      studentsQuery = studentsQuery.eq("department", departmentName)
    }

    const { data: students, error: studentsError } = await studentsQuery

    if (studentsError) {
      serverLogger.error("Error fetching students", studentsError)
      return NextResponse.json(
        { error: "Failed to fetch students" },
        { status: 500 }
      )
    }

    // Get all supervisors in the department
    let supervisorsQuery = supabase
      .from("users")
      .select("id, first_name, last_name, email, department")
      .eq("role", "supervisor")
      .eq("is_active", true)

    if (departmentId) {
      supervisorsQuery = supervisorsQuery.eq("department_id", departmentId)
    } else if (departmentName) {
      supervisorsQuery = supervisorsQuery.eq("department", departmentName)
    }

    const { data: supervisors, error: supervisorsError } = await supervisorsQuery

    if (supervisorsError) {
      serverLogger.error("Error fetching supervisors", supervisorsError)
      return NextResponse.json(
        { error: "Failed to fetch supervisors" },
        { status: 500 }
      )
    }

    // Get assignments - handle both department_id and department name matching
    let assignmentsQuery = supabase
      .from("supervisor_assignments")
      .select(`
        id,
        student_id,
        supervisor_id,
        status,
        assigned_at,
        student:users!supervisor_assignments_student_id_fkey(id, first_name, last_name, email, student_id),
        supervisor:users!supervisor_assignments_supervisor_id_fkey(id, first_name, last_name, email)
      `)

    // If we have department_id, filter by it, otherwise get all and filter by department name
    if (departmentId) {
      assignmentsQuery = assignmentsQuery.eq("department_id", departmentId)
    }

    const { data: assignments, error: assignmentsError } = await assignmentsQuery

    // If no department_id, filter assignments by matching student departments
    let filteredAssignments = assignments || []
    if (!departmentId && departmentName) {
      filteredAssignments = (assignments || []).filter((assignment: any) => {
        const student = assignment.student
        return student && (
          (student.department_id && student.department_id === deptHeadProfile.department_id) ||
          (student.department && student.department === departmentName)
        )
      })
    }

    // Get projects for students in department
    const studentIds = students?.map((s) => s.id) || []
    let projectsQuery = supabase
      .from("projects")
      .select("id, student_id, supervisor_id, status, progress_percentage, title")
      .in("student_id", studentIds)

    const { data: projects, error: projectsError } = await projectsQuery

    if (projectsError) {
      serverLogger.error("Error fetching projects", projectsError)
    }

    // Calculate stats
    const totalStudents = students?.length || 0
    const totalSupervisors = supervisors?.length || 0
    const assignedStudents = filteredAssignments?.filter((a) => a.status === "assigned").length || 0
    const ongoingProjects = projects?.filter((p) => p.status === "active").length || 0
    const completedProjects = projects?.filter((p) => p.status === "completed").length || 0

    // Get students without supervisor
    const assignedStudentIds = filteredAssignments
      ?.filter((a) => a.status === "assigned")
      .map((a) => a.student_id) || []
    const unassignedStudents = students?.filter(
      (s) => !assignedStudentIds.includes(s.id)
    ) || []

    return NextResponse.json({
      stats: {
        totalStudents,
        totalSupervisors,
        assignedStudents,
        ongoingProjects,
        completedProjects,
        unassignedStudents: unassignedStudents.length,
      },
      supervisors: supervisors || [],
      unassignedStudents,
      assignments: filteredAssignments || [],
      projects: projects || [],
    })
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    serverLogger.error("Error in department head dashboard", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

