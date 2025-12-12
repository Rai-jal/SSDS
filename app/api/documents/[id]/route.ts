import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"
import { db } from "@/lib/database-service"
import { handleApiError, createValidationError } from "@/lib/api-errors"
import { z } from "zod"

const updateDocumentSchema = z.object({
  title: z.string().min(1, "Title is required").optional(),
  status: z.enum(["pending", "under-review", "reviewed", "approved", "needs-revision"]).optional(),
  feedback: z.string().optional(),
})

// GET - Get single document
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { user } = await requireAuth(request)
    const documentId = params.id

    const supabase = await db.getClient()

    // Fetch document with project info
    const { data: document, error: documentError } = await supabase
      .from("documents")
      .select(`
        *,
        project:projects!inner(id, student_id, supervisor_id)
      `)
      .eq("id", documentId)
      .single()

    if (documentError || !document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 })
    }

    const project = document.project as any
    const userRole = user.user_metadata?.role || "student"
    const hasAccess =
      project.student_id === user.id ||
      project.supervisor_id === user.id ||
      userRole === "admin"

    if (!hasAccess) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    return NextResponse.json(document)
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: `/api/documents/${params.id}`, operation: "GET" })
  }
}

// PUT - Update document (for feedback, status changes)
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { user } = await requireAuth(request)
    const documentId = params.id
    const body = await request.json()
    const validatedUpdates = updateDocumentSchema.parse(body)

    const supabase = await db.getClient()

    // Get document and verify access
    const { data: document, error: documentError } = await supabase
      .from("documents")
      .select(`
        *,
        project:projects!inner(id, student_id, supervisor_id)
      `)
      .eq("id", documentId)
      .single()

    if (documentError || !document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 })
    }

    const project = document.project as any
    const userRole = user.user_metadata?.role || "student"

    // Students can only update title, supervisors can update status and feedback
    if (userRole === "student" && project.student_id === user.id) {
      // Students can only update title
      if (validatedUpdates.status || validatedUpdates.feedback) {
        return NextResponse.json({ error: "Students cannot update status or feedback" }, { status: 403 })
      }
    } else if (userRole === "supervisor" && project.supervisor_id === user.id) {
      // Supervisors can update status and feedback
      // This is allowed
    } else if (userRole !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Update document
    const { data: updatedDocument, error: updateError } = await supabase
      .from("documents")
      .update({
        ...validatedUpdates,
        updated_at: new Date().toISOString(),
        reviewed_by: userRole === "supervisor" ? user.id : undefined,
        reviewed_at: validatedUpdates.status || validatedUpdates.feedback ? new Date().toISOString() : undefined,
      })
      .eq("id", documentId)
      .select()
      .single()

    if (updateError) {
      serverLogger.error("Failed to update document", updateError, { documentId, userId: user.id })
      return NextResponse.json({ error: "Failed to update document" }, { status: 500 })
    }

    serverLogger.debug("Document updated", { documentId, userId: user.id, updates: Object.keys(validatedUpdates) })

    return NextResponse.json(updatedDocument)
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Validation error", details: error.errors }, { status: 400 })
    }
    return handleApiError(error, { path: `/api/documents/${params.id}`, operation: "PUT" })
  }
}

// DELETE - Delete document
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { user } = await requireAuth(request)
    const documentId = params.id

    const supabase = await db.getClient()

    // Get document and verify access
    const { data: document, error: documentError } = await supabase
      .from("documents")
      .select(`
        *,
        project:projects!inner(id, student_id, supervisor_id),
        uploaded_by
      `)
      .eq("id", documentId)
      .single()

    if (documentError || !document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 })
    }

    const project = document.project as any
    const userRole = user.user_metadata?.role || "student"

    // Only the uploader, supervisor, or admin can delete
    const canDelete =
      document.uploaded_by === user.id ||
      project.supervisor_id === user.id ||
      userRole === "admin"

    if (!canDelete) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Delete document (and file from storage if needed)
    const { error: deleteError } = await supabase.from("documents").delete().eq("id", documentId)

    if (deleteError) {
      serverLogger.error("Failed to delete document", deleteError, { documentId, userId: user.id })
      return NextResponse.json({ error: "Failed to delete document" }, { status: 500 })
    }

    serverLogger.debug("Document deleted", { documentId, userId: user.id })

    return NextResponse.json({ message: "Document deleted successfully" })
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: `/api/documents/${params.id}`, operation: "DELETE" })
  }
}

