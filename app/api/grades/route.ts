/**
 * Grading System API
 * Handles grade creation and listing
 */

import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"
import { db } from "@/lib/database-service"
import { handleApiError, createValidationError } from "@/lib/api-errors"
import { sanitizeText } from "@/lib/sanitize"
import { z } from "zod"

const gradeSchema = z.object({
  project_id: z.string().uuid("Invalid project ID"),
  grading_criteria_id: z.string().uuid("Invalid grading criteria ID"),
  submission_id: z.string().uuid().optional().nullable(),
  committee_id: z.string().uuid().optional().nullable(),
  score: z.number().min(0, "Score cannot be negative"),
  max_score: z.number().positive("Max score must be positive"),
  letter_grade: z.string().optional().nullable(),
  feedback: z.string().optional().nullable(),
  rubric_scores: z.record(z.any()).optional(),
  is_final: z.boolean().optional(),
  is_published: z.boolean().optional(),
})

// GET - List grades
export async function GET(request: NextRequest) {
  try {
    const { user } = await requireAuth(request)
    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get("projectId")
    const submissionId = searchParams.get("submissionId")
    const committeeId = searchParams.get("committeeId")
    const publishedOnly = searchParams.get("publishedOnly") === "true"

    const supabase = await db.getClient()
    const userRole = user.user_metadata?.role || "student"

    // Build query
    let query = supabase
      .from("grades")
      .select(`
        *,
        grading_criteria:grading_criteria(*),
        project:projects(*),
        submission:submissions(*),
        committee:committees(*),
        graded_by:users!grades_graded_by_fkey(id, first_name, last_name, email)
      `)
      .order("created_at", { ascending: false })

    if (projectId) {
      // Verify access
      const { data: project } = await supabase
        .from("projects")
        .select("student_id, supervisor_id")
        .eq("id", projectId)
        .single()

      if (project) {
        const hasAccess =
          project.student_id === user.id ||
          project.supervisor_id === user.id ||
          userRole === "admin"

        if (!hasAccess) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        query = query.eq("project_id", projectId)

        // Students can only see published grades
        if (userRole === "student" && project.student_id === user.id) {
          query = query.eq("is_published", true)
        }
      }
    } else {
      // Show user's relevant grades
      if (userRole === "student") {
        const { data: projects } = await supabase
          .from("projects")
          .select("id")
          .eq("student_id", user.id)

        if (projects && projects.length > 0) {
          query = query
            .in("project_id", projects.map((p) => p.id))
            .eq("is_published", true)
        } else {
          return NextResponse.json([])
        }
      } else if (userRole === "supervisor") {
        const { data: projects } = await supabase
          .from("projects")
          .select("id")
          .eq("supervisor_id", user.id)

        if (projects && projects.length > 0) {
          query = query.in("project_id", projects.map((p) => p.id))
        } else {
          return NextResponse.json([])
        }
      }
    }

    if (submissionId) {
      query = query.eq("submission_id", submissionId)
    }

    if (committeeId) {
      query = query.eq("committee_id", committeeId)
    }

    if (publishedOnly) {
      query = query.eq("is_published", true)
    }

    const { data: grades, error } = await query

    if (error) {
      serverLogger.error("Failed to fetch grades", error, { userId: user.id })
      return NextResponse.json({ error: "Failed to fetch grades" }, { status: 500 })
    }

    return NextResponse.json(grades || [])
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/grades", operation: "GET" })
  }
}

// POST - Create grade
export async function POST(request: NextRequest) {
  try {
    const { user } = await requireAuth(request)
    const userRole = user.user_metadata?.role || "student"

    // Only supervisors and admins can create grades
    if (userRole !== "supervisor" && userRole !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = await request.json()
    const validationResult = gradeSchema.safeParse(body)

    if (!validationResult.success) {
      const firstError = validationResult.error.errors[0]
      return createValidationError(firstError.path.join("."), firstError.message)
    }

    const validatedData = validationResult.data

    // Validate score doesn't exceed max
    if (validatedData.score > validatedData.max_score) {
      return createValidationError("score", "Score cannot exceed max score")
    }

    const supabase = await db.getClient()

    // Verify project access
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("student_id, supervisor_id")
      .eq("id", validatedData.project_id)
      .single()

    if (projectError || !project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }

    // Verify user has access
    if (userRole !== "admin" && project.supervisor_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Verify grading criteria exists
    const { data: criteria, error: criteriaError } = await supabase
      .from("grading_criteria")
      .select("max_score")
      .eq("id", validatedData.grading_criteria_id)
      .single()

    if (criteriaError || !criteria) {
      return NextResponse.json({ error: "Grading criteria not found" }, { status: 404 })
    }

    // Calculate percentage
    const percentage = (validatedData.score / validatedData.max_score) * 100

    // Create grade
    const { data: grade, error } = await supabase
      .from("grades")
      .insert({
        project_id: validatedData.project_id,
        grading_criteria_id: validatedData.grading_criteria_id,
        submission_id: validatedData.submission_id || null,
        committee_id: validatedData.committee_id || null,
        graded_by: user.id,
        score: validatedData.score,
        max_score: validatedData.max_score,
        letter_grade: validatedData.letter_grade || null,
        feedback: validatedData.feedback ? sanitizeText(validatedData.feedback) : null,
        rubric_scores: validatedData.rubric_scores || {},
        is_final: validatedData.is_final || false,
        is_published: validatedData.is_published || false,
      })
      .select(`
        *,
        grading_criteria:grading_criteria(*),
        project:projects(*)
      `)
      .single()

    if (error) {
      serverLogger.error("Failed to create grade", error, { userId: user.id })
      return NextResponse.json({ error: "Failed to create grade" }, { status: 500 })
    }

    // If this is a final grade, recalculate project grade
    if (validatedData.is_final) {
      await recalculateProjectGrade(validatedData.project_id, supabase)
    }

    serverLogger.debug("Created grade", { gradeId: grade.id, userId: user.id })

    return NextResponse.json(grade, { status: 201 })
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/grades", operation: "create" })
  }
}

/**
 * Recalculate project final grade based on all component grades
 */
async function recalculateProjectGrade(projectId: string, supabase: any) {
  try {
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
      return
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

    // Determine letter grade (simplified - customize per university)
    const letterGrade = getLetterGrade(finalPercentage)

    // Get or create project grade record
    const { data: existing } = await supabase
      .from("project_grades")
      .select("id")
      .eq("project_id", projectId)
      .single()

    const gradeBreakdown = grades.map((g: any) => ({
      criteria_id: g.grading_criteria_id,
      score: g.score,
      max_score: g.max_score,
      percentage: g.percentage,
      weight: g.grading_criteria?.weight || 1.0,
    }))

    if (existing) {
      await supabase
        .from("project_grades")
        .update({
          final_percentage: finalPercentage,
          letter_grade: letterGrade,
          grade_breakdown: gradeBreakdown,
          calculated_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id)
    } else {
      await supabase
        .from("project_grades")
        .insert({
          project_id: projectId,
          final_percentage: finalPercentage,
          letter_grade: letterGrade,
          grade_breakdown: gradeBreakdown,
          calculated_at: new Date().toISOString(),
        })
    }
  } catch (error) {
    serverLogger.error("Failed to recalculate project grade", error, { projectId })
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

