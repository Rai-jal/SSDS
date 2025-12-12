import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"
import { db } from "@/lib/database-service"
import { handleApiError, createValidationError } from "@/lib/api-errors"

export async function POST(request: NextRequest) {
  try {
    // Check if we're in preview mode
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (!url) {
      const formData = await request.formData()
      const file = formData.get("file") as File
      const projectId = formData.get("projectId") as string

      if (!file || !projectId) {
        return NextResponse.json({ error: "File and project ID are required" }, { status: 400 })
      }

      // Return mock upload response
      return NextResponse.json(
        {
          id: Math.random().toString(36).substr(2, 9),
          filename: file.name,
          size: file.size,
          type: file.type,
          project_id: projectId,
          uploaded_at: new Date().toISOString(),
          url: `/placeholder-document.pdf`,
        },
        { status: 201 },
      )
    }

    // Require authentication
    const { user } = await requireAuth(request)

    const formData = await request.formData()
    const file = formData.get("file") as File
    const projectId = formData.get("projectId") as string

    if (!file || !projectId) {
      return createValidationError("file", "File and project ID are required")
    }
    
    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024 // 10MB
    if (file.size > maxSize) {
      return createValidationError("file", "File size exceeds 10MB limit")
    }
    
    // Validate file type (only PDF, DOC, DOCX)
    const allowedTypes = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
    if (!allowedTypes.includes(file.type)) {
      return createValidationError("file", "Only PDF, DOC, and DOCX files are allowed")
    }

    // Upload document using database service
    const document = await db.uploadDocument(file, projectId, user.id)
    
    serverLogger.debug("Document uploaded", { documentId: document.id, projectId, userId: user.id })

    return NextResponse.json(document, { status: 201 })
  } catch (error) {
    // If it's a NextResponse (from requireAuth), return it directly
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/documents/upload", operation: "upload" })
  }
}
