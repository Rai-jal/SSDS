/**
 * Grade Detail API
 * Handles individual grade operations
 */

import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"
import { db } from "@/lib/database-service"
import { handleApiError, createNotFoundError, createValidationError } from "@/lib/api-errors"
import { sanitizeText } from "@/lib/sanitize"
import { z } from "zod"

const updateGradeSchema = z.object({
  score: z.number().min(0).optional(),
  max_score: z.number().positive().optional(),
  letter_grade: z.string().optional().nullable(),
  feedback: z.string().optional().nullable(),
  rubric_scores: z.record(z.any()).optional(),
  is_final: z.boolean().optional(),
  is_published: z.boolean().optional(),
})

// GET - Get single grade
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user } = await requireAuth(request)
    const gradeId = params.id

    const supabase = await db.getClient()

    // Fetch grade
    const { data: grade, error: gradeError } = await supabase
      .from("grades")
      .select(`
        *,
        grading_criteria:grading_criteria(*),
        project:projects(*),
        submission:submissions(*),
        committee:committees(*),
        graded_by:users!grades_graded_by_fkey(id, first_name, last_name, email)
      `)
      .eq("id", gradeId)
      .single()

    if (gradeError || !grade) {
      return createNotFoundError("Grade")
    }

    // Verify access
    const project = grade.project as any
    const userRole = user.user_metadata?.role || "student"

    const hasAccess =
      project.student_id === user.id ||
      project.supervisor_id === user.id ||
      userRole === "admin" ||
      grade.graded_by === user.id

    if (!hasAccess) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Students can only see published grades
    if (userRole === "student" && project.student_id === user.id && !grade.is_published) {
      return NextResponse.json({ error: "Grade not published" }, { status: 403 })
    }

    return NextResponse.json(grade)
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: `/api/grades/${params.id}`, operation: "GET" })
  }
}

// PUT - Update grade
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user } = await requireAuth(request)
    const userRole = user.user_metadata?.role || "student"
    const gradeId = params.id

    // Only supervisors and admins can update grades
    if (userRole !== "supervisor" && userRole !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = await request.json()
    const validationResult = updateGradeSchema.safeParse(body)

    if (!validationResult.success) {
      const firstError = validationResult.error.errors[0]
      return createValidationError(firstError.path.join("."), firstError.message)
    }

    const validatedData = validationResult.data
    const supabase = await db.getClient()

    // Fetch current grade
    const { data: current, error: fetchError } = await supabase
      .from("grades")
      .select(`
        *,
        project:projects(*)
      `)
      .eq("id", gradeId)
      .single()

    if (fetchError || !current) {
      return createNotFoundError("Grade")
    }

    const project = current.project as any

    // Verify access
    if (userRole !== "admin" && project.supervisor_id !== user.id && current.graded_by !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Validate score if updating
    const score = validatedData.score ?? current.score
    const maxScore = validatedData.max_score ?? current.max_score

    if (score > maxScore) {
      return createValidationError("score", "Score cannot exceed max score")
    }

    // Update grade
    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (validatedData.score !== undefined) updateData.score = validatedData.score
    if (validatedData.max_score !== undefined) updateData.max_score = validatedData.max_score
    if (validatedData.letter_grade !== undefined) updateData.letter_grade = validatedData.letter_grade
    if (validatedData.feedback !== undefined) updateData.feedback = validatedData.feedback ? sanitizeText(validatedData.feedback) : null
    if (validatedData.rubric_scores !== undefined) updateData.rubric_scores = validatedData.rubric_scores
    if (validatedData.is_final !== undefined) updateData.is_final = validatedData.is_final
    if (validatedData.is_published !== undefined) updateData.is_published = validatedData.is_published

    // Recalculate percentage
    updateData.percentage = (score / maxScore) * 100

    const { data: updated, error } = await supabase
      .from("grades")
      .update(updateData)
      .eq("id", gradeId)
      .select(`
        *,
        grading_criteria:grading_criteria(*),
        project:projects(*)
      `)
      .single()

    if (error) {
      serverLogger.error("Failed to update grade", error, { gradeId })
      return NextResponse.json({ error: "Failed to update grade" }, { status: 500 })
    }

    // If this is a final grade, recalculate project grade
    if (validatedData.is_final || current.is_final) {
      const { recalculateProjectGrade } = require("@/app/api/grades/route")
      await recalculateProjectGrade(current.project_id, supabase)
    }

    return NextResponse.json(updated)
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: `/api/grades/${params.id}`, operation: "update" })
  }
}

