import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"

export async function GET(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request, "department_head")

    // Get department head's department
    const { data: deptHeadProfile, error: profileError } = await supabase
      .from("users")
      .select("department_id, department, university_id")
      .eq("id", user.id)
      .maybeSingle()

    if (profileError) {
      serverLogger.error("Error fetching department head profile", profileError, {
        userId: user.id,
      })
      return NextResponse.json(
        { error: "Failed to fetch department head profile" },
        { status: 500 }
      )
    }

    if (!deptHeadProfile) {
      return NextResponse.json(
        { 
          error: "Department head profile not found. Please ensure your profile exists in the system.",
          hint: "Your account may need to be properly set up. Contact an administrator."
        },
        { status: 404 }
      )
    }

    if (!deptHeadProfile.department_id && !deptHeadProfile.department) {
      return NextResponse.json({
        progress: [],
        totalStudents: 0,
        totalProjects: 0,
        warning: "No department assigned. Please contact an administrator to assign a department.",
      })
    }

    // Get all students in the department
    let studentsQuery = supabase
      .from("users")
      .select("id, first_name, last_name, email, student_id")
      .eq("role", "student")
      .eq("is_active", true)

    if (deptHeadProfile.department_id) {
      studentsQuery = studentsQuery.eq("department_id", deptHeadProfile.department_id)
    } else if (deptHeadProfile.department) {
      studentsQuery = studentsQuery.eq("department", deptHeadProfile.department)
    }

    const { data: students, error: studentsError } = await studentsQuery

    if (studentsError) {
      serverLogger.error("Error fetching students", studentsError)
      return NextResponse.json(
        { error: "Failed to fetch students" },
        { status: 500 }
      )
    }

    const studentIds = students?.map((s) => s.id) || []

    // Get all projects for these students
    const { data: projects, error: projectsError } = await supabase
      .from("projects")
      .select(`
        id,
        student_id,
        supervisor_id,
        title,
        status,
        progress_percentage,
        student:users!projects_student_id_fkey(id, first_name, last_name, email, student_id),
        supervisor:users!projects_supervisor_id_fkey(id, first_name, last_name, email)
      `)
      .in("student_id", studentIds)

    if (projectsError) {
      serverLogger.error("Error fetching projects", projectsError)
      return NextResponse.json(
        { error: "Failed to fetch projects" },
        { status: 500 }
      )
    }

    // Get progress stages for all projects
    const projectIds = projects?.map((p) => p.id) || []
    const { data: progressStages, error: stagesError } = await supabase
      .from("progress_stages")
      .select("*")
      .in("project_id", projectIds)

    // Map progress data
    const progressData = (projects || []).map((project) => {
      const projectStages = (progressStages || []).filter(
        (ps) => ps.project_id === project.id
      )

      // Calculate overall progress from stages
      const stages = [
        { name: "topic_approval", label: "Topic Approval" },
        { name: "proposal", label: "Proposal" },
        { name: "chapter_submission", label: "Chapter Submission" },
        { name: "final_review", label: "Final Review" },
        { name: "completed", label: "Completed" },
      ]

      const stageProgress = stages.map((stage) => {
        const stageData = projectStages.find((ps) => ps.stage === stage.name)
        return {
          stage: stage.name,
          label: stage.label,
          status: stageData?.status || "pending",
          percentage: stageData?.percentage || 0,
          completed: stageData?.status === "completed",
          completedAt: stageData?.completed_at,
        }
      })

      const completedStages = stageProgress.filter((s) => s.completed).length
      const overallProgress = Math.round((completedStages / stages.length) * 100)

      return {
        projectId: project.id,
        student: project.student,
        supervisor: project.supervisor,
        title: project.title,
        status: project.status,
        progressPercentage: project.progress_percentage || overallProgress,
        stages: stageProgress,
      }
    })

    return NextResponse.json({
      progress: progressData,
      totalStudents: students?.length || 0,
      totalProjects: projects?.length || 0,
    })
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    serverLogger.error("Error fetching progress", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

