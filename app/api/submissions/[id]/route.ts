/**
 * Submission Detail API
 * Handles individual submission operations
 */

import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"
import { db } from "@/lib/database-service"
import { handleApiError, createNotFoundError, createValidationError } from "@/lib/api-errors"
import { sanitizeText } from "@/lib/sanitize"
import { z } from "zod"

const updateSubmissionSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  status: z.enum(["draft", "submitted", "under-review", "revision-required", "approved", "rejected", "resubmitted"]).optional(),
  review_notes: z.string().optional(),
  feedback: z.string().optional(),
  reviewer_id: z.string().uuid().optional().nullable(),
  metadata: z.record(z.any()).optional(),
})

// GET - Get single submission with documents and history
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user } = await requireAuth(request)
    const submissionId = params.id

    const supabase = await db.getClient()

    // Fetch submission with related data
    const { data: submission, error: submissionError } = await supabase
      .from("submissions")
      .select(`
        *,
        submission_type:submission_types(*),
        project:projects(*),
        submitted_by:users!submissions_submitted_by_fkey(id, first_name, last_name, email),
        reviewer:users!submissions_reviewer_id_fkey(id, first_name, last_name, email)
      `)
      .eq("id", submissionId)
      .single()

    if (submissionError || !submission) {
      return createNotFoundError("Submission")
    }

    // Verify access
    const project = submission.project as any
    const userRole = user.user_metadata?.role || "student"
    const hasAccess =
      project.student_id === user.id ||
      project.supervisor_id === user.id ||
      userRole === "admin" ||
      submission.reviewer_id === user.id

    if (!hasAccess) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Fetch submission documents
    const { data: submissionDocs } = await supabase
      .from("submission_documents")
      .select(`
        *,
        document:documents(*)
      `)
      .eq("submission_id", submissionId)

    // Fetch submission history
    const { data: history } = await supabase
      .from("submission_history")
      .select(`
        *,
        performed_by_user:users!submission_history_performed_by_fkey(id, first_name, last_name)
      `)
      .eq("submission_id", submissionId)
      .order("created_at", { ascending: false })

    return NextResponse.json({
      ...submission,
      documents: submissionDocs || [],
      history: history || [],
    })
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: `/api/submissions/${params.id}`, operation: "GET" })
  }
}

// PUT - Update submission
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user } = await requireAuth(request)
    const submissionId = params.id
    const body = await request.json()
    const validationResult = updateSubmissionSchema.safeParse(body)

    if (!validationResult.success) {
      const firstError = validationResult.error.errors[0]
      return createValidationError(firstError.path.join("."), firstError.message)
    }

    const validatedData = validationResult.data
    const supabase = await db.getClient()

    // Fetch current submission
    const { data: current, error: fetchError } = await supabase
      .from("submissions")
      .select(`
        *,
        project:projects(*)
      `)
      .eq("id", submissionId)
      .single()

    if (fetchError || !current) {
      return createNotFoundError("Submission")
    }

    const project = current.project as any
    const userRole = user.user_metadata?.role || "student"

    // Check permissions based on status change
    if (validatedData.status) {
      const newStatus = validatedData.status
      const oldStatus = current.status

      // Students can only submit or update draft
      if (userRole === "student" && project.student_id === user.id) {
        if (!["draft", "submitted"].includes(newStatus) && oldStatus !== "draft") {
          return NextResponse.json(
            { error: "Students can only create drafts and submit" },
            { status: 403 }
          )
        }
      }

      // Supervisors/admins can review
      if (["under-review", "revision-required", "approved", "rejected"].includes(newStatus)) {
        if (userRole !== "supervisor" && userRole !== "admin") {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }
      }
    }

    // Update submission
    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (validatedData.title) updateData.title = sanitizeText(validatedData.title)
    if (validatedData.status) {
      updateData.status = validatedData.status
      if (validatedData.status === "submitted") {
        updateData.submission_date = new Date().toISOString()
      }
    }
    if (validatedData.review_notes) updateData.review_notes = sanitizeText(validatedData.review_notes)
    if (validatedData.feedback) updateData.feedback = sanitizeText(validatedData.feedback)
    if (validatedData.reviewer_id !== undefined) updateData.reviewer_id = validatedData.reviewer_id
    if (validatedData.metadata) updateData.metadata = validatedData.metadata

    const { data: updated, error } = await supabase
      .from("submissions")
      .update(updateData)
      .eq("id", submissionId)
      .select(`
        *,
        submission_type:submission_types(*),
        project:projects(*)
      `)
      .single()

    if (error) {
      serverLogger.error("Failed to update submission", error, { submissionId })
      return NextResponse.json({ error: "Failed to update submission" }, { status: 500 })
    }

    // Create history entry if status changed
    if (validatedData.status && validatedData.status !== current.status) {
      await supabase.from("submission_history").insert({
        submission_id: submissionId,
        action: validatedData.status,
        performed_by: user.id,
        previous_status: current.status,
        new_status: validatedData.status,
        notes: validatedData.review_notes || validatedData.feedback || null,
      })
    }

    return NextResponse.json(updated)
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: `/api/submissions/${params.id}`, operation: "update" })
  }
}

// POST - Submit (change status to submitted)
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user } = await requireAuth(request)
    const submissionId = params.id

    const supabase = await db.getClient()

    // Fetch submission
    const { data: submission, error: fetchError } = await supabase
      .from("submissions")
      .select(`
        *,
        project:projects(*)
      `)
      .eq("id", submissionId)
      .single()

    if (fetchError || !submission) {
      return createNotFoundError("Submission")
    }

    const project = submission.project as any

    // Only student who owns the project can submit
    if (project.student_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Can only submit from draft
    if (submission.status !== "draft") {
      return NextResponse.json(
        { error: "Only draft submissions can be submitted" },
        { status: 400 }
      )
    }

    // Check if submission has required documents
    const { data: documents } = await supabase
      .from("submission_documents")
      .select("is_required")
      .eq("submission_id", submissionId)
      .eq("is_required", true)

    // Update to submitted
    const { data: updated, error } = await supabase
      .from("submissions")
      .update({
        status: "submitted",
        submission_date: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", submissionId)
      .select()
      .single()

    if (error) {
      serverLogger.error("Failed to submit", error, { submissionId })
      return NextResponse.json({ error: "Failed to submit" }, { status: 500 })
    }

    // Create history entry
    await supabase.from("submission_history").insert({
      submission_id: submissionId,
      action: "submitted",
      performed_by: user.id,
      previous_status: "draft",
      new_status: "submitted",
      notes: "Submission submitted for review",
    })

    return NextResponse.json(updated)
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: `/api/submissions/${params.id}`, operation: "submit" })
  }
}

