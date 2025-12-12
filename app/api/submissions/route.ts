/**
 * Submission Workflow API
 * Handles submission creation and listing
 */

import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"
import { db } from "@/lib/database-service"
import { handleApiError, createValidationError } from "@/lib/api-errors"
import { sanitizeText } from "@/lib/sanitize"
import { z } from "zod"

const submissionSchema = z.object({
  project_id: z.string().uuid("Invalid project ID"),
  submission_type_id: z.string().uuid("Invalid submission type ID"),
  academic_year_id: z.string().uuid().optional().nullable(),
  academic_period_id: z.string().uuid().optional().nullable(),
  title: z.string().min(1, "Title is required").max(500, "Title too long"),
  version: z.string().optional(),
  deadline_date: z.string().date().optional().nullable(),
  metadata: z.record(z.any()).optional(),
})

// GET - List submissions
export async function GET(request: NextRequest) {
  try {
    const { user } = await requireAuth(request)
    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get("projectId")
    const status = searchParams.get("status")
    const submissionTypeId = searchParams.get("submissionTypeId")

    const supabase = await db.getClient()
    const userRole = user.user_metadata?.role || "student"

    // Build query
    let query = supabase
      .from("submissions")
      .select(`
        *,
        submission_type:submission_types(*),
        project:projects(*),
        submitted_by:users!submissions_submitted_by_fkey(id, first_name, last_name, email)
      `)
      .order("created_at", { ascending: false })

    // Filter by project if provided
    if (projectId) {
      // Verify user has access to this project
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
      }
    } else {
      // If no project filter, show user's relevant submissions
      if (userRole === "student") {
        query = query.eq("submitted_by", user.id)
      } else if (userRole === "supervisor") {
        // Supervisors see submissions for their projects
        const { data: projects } = await supabase
          .from("projects")
          .select("id")
          .eq("supervisor_id", user.id)

        if (projects && projects.length > 0) {
          query = query.in(
            "project_id",
            projects.map((p) => p.id)
          )
        } else {
          return NextResponse.json([])
        }
      }
    }

    if (status) {
      query = query.eq("status", status)
    }

    if (submissionTypeId) {
      query = query.eq("submission_type_id", submissionTypeId)
    }

    const { data: submissions, error } = await query

    if (error) {
      serverLogger.error("Failed to fetch submissions", error, { userId: user.id })
      return NextResponse.json({ error: "Failed to fetch submissions" }, { status: 500 })
    }

    return NextResponse.json(submissions || [])
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/submissions", operation: "GET" })
  }
}

// POST - Create submission
export async function POST(request: NextRequest) {
  try {
    const { user } = await requireAuth(request)
    const body = await request.json()
    const validationResult = submissionSchema.safeParse(body)

    if (!validationResult.success) {
      const firstError = validationResult.error.errors[0]
      return createValidationError(firstError.path.join("."), firstError.message)
    }

    const validatedData = validationResult.data
    const supabase = await db.getClient()

    // Verify project access
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("student_id, supervisor_id, university_id")
      .eq("id", validatedData.project_id)
      .single()

    if (projectError || !project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }

    const userRole = user.user_metadata?.role || "student"
    const hasAccess =
      project.student_id === user.id ||
      project.supervisor_id === user.id ||
      userRole === "admin"

    if (!hasAccess) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Verify submission type exists
    const { data: submissionType, error: typeError } = await supabase
      .from("submission_types")
      .select("*")
      .eq("id", validatedData.submission_type_id)
      .single()

    if (typeError || !submissionType) {
      return NextResponse.json({ error: "Submission type not found" }, { status: 404 })
    }

    // Check if deadline has passed
    let isLate = false
    if (validatedData.deadline_date) {
      isLate = new Date(validatedData.deadline_date) < new Date()
    }

    // Create submission
    const { data: submission, error } = await supabase
      .from("submissions")
      .insert({
        project_id: validatedData.project_id,
        submission_type_id: validatedData.submission_type_id,
        academic_year_id: validatedData.academic_year_id || null,
        academic_period_id: validatedData.academic_period_id || null,
        submitted_by: user.id,
        title: sanitizeText(validatedData.title),
        version: validatedData.version || "1.0",
        status: "draft",
        deadline_date: validatedData.deadline_date || null,
        is_late: isLate,
        metadata: validatedData.metadata || {},
      })
      .select(`
        *,
        submission_type:submission_types(*),
        project:projects(*)
      `)
      .single()

    if (error) {
      serverLogger.error("Failed to create submission", error, { userId: user.id })
      return NextResponse.json({ error: "Failed to create submission" }, { status: 500 })
    }

    // Create history entry
    await supabase.from("submission_history").insert({
      submission_id: submission.id,
      action: "created",
      performed_by: user.id,
      previous_status: null,
      new_status: "draft",
      notes: "Submission created",
    })

    serverLogger.debug("Created submission", { submissionId: submission.id, userId: user.id })

    return NextResponse.json(submission, { status: 201 })
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/submissions", operation: "create" })
  }
}

