/**
 * Project Grades API
 * Handles final project grade calculations and retrieval
 */

import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"
import { db } from "@/lib/database-service"
import { handleApiError, createNotFoundError } from "@/lib/api-errors"

// GET - Get project final grade
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user } = await requireAuth(request)
    const projectId = params.id

    const supabase = await db.getClient()

    // Verify project access
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("student_id, supervisor_id")
      .eq("id", projectId)
      .single()

    if (projectError || !project) {
      return createNotFoundError("Project")
    }

    const userRole = user.user_metadata?.role || "student"
    const hasAccess =
      project.student_id === user.id ||
      project.supervisor_id === user.id ||
      userRole === "admin"

    if (!hasAccess) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Fetch project grade
    const { data: projectGrade, error: gradeError } = await supabase
      .from("project_grades")
      .select(`
        *,
        academic_year:academic_years(*)
      `)
      .eq("project_id", projectId)
      .single()

    if (gradeError && gradeError.code !== "PGRST116") {
      // PGRST116 is "not found" - that's okay
      serverLogger.error("Failed to fetch project grade", gradeError, { projectId })
      return NextResponse.json({ error: "Failed to fetch project grade" }, { status: 500 })
    }

    // Students can only see published grades
    if (userRole === "student" && project.student_id === user.id) {
      if (!projectGrade || !projectGrade.is_published) {
        return NextResponse.json({ error: "Grade not published" }, { status: 403 })
      }
    }

    // If no project grade exists, calculate it from component grades
    if (!projectGrade) {
      // Get all final grades for the project
      const { data: grades } = await supabase
        .from("grades")
        .select(`
          *,
          grading_criteria:grading_criteria(weight)
        `)
        .eq("project_id", projectId)
        .eq("is_final", true)

      if (!grades || grades.length === 0) {
        return NextResponse.json({
          project_id: projectId,
          final_percentage: null,
          letter_grade: null,
          grade_breakdown: [],
          is_published: false,
        })
      }

      // Calculate weighted average
      let totalWeightedScore = 0
      let totalWeight = 0

      grades.forEach((grade: any) => {
        const criteria = grade.grading_criteria
        const weight = criteria?.weight || 1.0
        const percentage = grade.percentage || 0

        totalWeightedScore += percentage * weight
        totalWeight += weight
      })

      const finalPercentage = totalWeight > 0 ? totalWeightedScore / totalWeight : 0

      // Determine letter grade
      const letterGrade = getLetterGrade(finalPercentage)

      const gradeBreakdown = grades.map((g: any) => ({
        criteria_id: g.grading_criteria_id,
        score: g.score,
        max_score: g.max_score,
        percentage: g.percentage,
        weight: g.grading_criteria?.weight || 1.0,
      }))

      return NextResponse.json({
        project_id: projectId,
        final_percentage: finalPercentage,
        letter_grade: letterGrade,
        grade_breakdown: gradeBreakdown,
        is_published: false,
        calculated_at: new Date().toISOString(),
      })
    }

    return NextResponse.json(projectGrade)
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: `/api/projects/${params.id}/grades`, operation: "GET" })
  }
}

/**
 * Convert percentage to letter grade
 */
function getLetterGrade(percentage: number): string {
  if (percentage >= 90) return "A+"
  if (percentage >= 85) return "A"
  if (percentage >= 80) return "A-"
  if (percentage >= 75) return "B+"
  if (percentage >= 70) return "B"
  if (percentage >= 65) return "B-"
  if (percentage >= 60) return "C+"
  if (percentage >= 55) return "C"
  if (percentage >= 50) return "C-"
  if (percentage >= 45) return "D+"
  if (percentage >= 40) return "D"
  return "F"
}

