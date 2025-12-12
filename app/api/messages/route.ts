import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"
import { db } from "@/lib/database-service"
import { handleApiError, createValidationError } from "@/lib/api-errors"
import { z } from "zod"

const createMessageSchema = z.object({
  project_id: z.string().uuid("Invalid project ID"),
  content: z.string().min(1, "Message content is required"),
  recipient_id: z.string().uuid("Invalid recipient ID").optional(),
})

const updateMessageSchema = z.object({
  content: z.string().min(1, "Message content is required").optional(),
  is_read: z.boolean().optional(),
})

// GET - Fetch messages for a project
export async function GET(request: NextRequest) {
  try {
    const { user } = await requireAuth(request)
    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get("projectId")

    if (!projectId) {
      return createValidationError("projectId", "Project ID is required")
    }

    // Verify user has access to this project
    const supabase = await db.getClient()
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("student_id, supervisor_id")
      .eq("id", projectId)
      .maybeSingle()

    if (projectError) {
      serverLogger.error("Error checking project access", projectError, { projectId, userId: user.id })
      return NextResponse.json({ error: "Failed to verify project access" }, { status: 500 })
    }

    if (!project) {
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

    // Fetch messages
    const { data: messages, error: messagesError } = await supabase
      .from("messages")
      .select(`
        *,
        sender:users!messages_sender_id_fkey(id, first_name, last_name, email),
        recipient:users!messages_recipient_id_fkey(id, first_name, last_name, email)
      `)
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })

    if (messagesError) {
      serverLogger.error("Failed to fetch messages", messagesError, { projectId, userId: user.id })
      return NextResponse.json({ error: "Failed to fetch messages" }, { status: 500 })
    }

    return NextResponse.json(messages || [])
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/messages", operation: "GET" })
  }
}

// POST - Create new message
export async function POST(request: NextRequest) {
  try {
    const { user } = await requireAuth(request)
    const body = await request.json()
    const validatedData = createMessageSchema.parse(body)

    // Verify user has access to this project
    const supabase = await db.getClient()
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("student_id, supervisor_id")
      .eq("id", validatedData.project_id)
      .maybeSingle()

    if (projectError) {
      serverLogger.error("Error checking project access", projectError, { projectId: validatedData.project_id, userId: user.id })
      return NextResponse.json({ error: "Failed to verify project access" }, { status: 500 })
    }

    if (!project) {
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

    // Determine recipient (opposite of sender)
    const recipientId = validatedData.recipient_id || (project.student_id === user.id ? project.supervisor_id : project.student_id)

    if (!recipientId) {
      return createValidationError("recipient_id", "Recipient is required")
    }

    // Create message
    const { data: message, error: messageError } = await supabase
      .from("messages")
      .insert({
        project_id: validatedData.project_id,
        sender_id: user.id,
        recipient_id: recipientId,
        content: validatedData.content,
        is_read: false,
      })
      .select(`
        *,
        sender:users!messages_sender_id_fkey(id, first_name, last_name, email),
        recipient:users!messages_recipient_id_fkey(id, first_name, last_name, email)
      `)
      .single()

    if (messageError) {
      serverLogger.error("Failed to create message", messageError, {
        projectId: validatedData.project_id,
        userId: user.id,
      })
      return NextResponse.json({ error: "Failed to create message" }, { status: 500 })
    }

    serverLogger.debug("Message created", { messageId: message.id, projectId: validatedData.project_id })

    return NextResponse.json(message, { status: 201 })
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Validation error", details: error.errors }, { status: 400 })
    }
    return handleApiError(error, { path: "/api/messages", operation: "POST" })
  }
}

// PUT - Update message (mark as read, edit content)
export async function PUT(request: NextRequest) {
  try {
    const { user } = await requireAuth(request)
    const body = await request.json()
    const { messageId, ...updates } = body

    if (!messageId) {
      return createValidationError("messageId", "Message ID is required")
    }

    const validatedUpdates = updateMessageSchema.parse(updates)

    const supabase = await db.getClient()

    // Verify user owns the message or is recipient
    const { data: message, error: messageError } = await supabase
      .from("messages")
      .select("sender_id, recipient_id")
      .eq("id", messageId)
      .single()

    if (messageError || !message) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 })
    }

    const canEdit = message.sender_id === user.id || message.recipient_id === user.id

    if (!canEdit) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Update message
    const { data: updatedMessage, error: updateError } = await supabase
      .from("messages")
      .update({
        ...validatedUpdates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", messageId)
      .select(`
        *,
        sender:users!messages_sender_id_fkey(id, first_name, last_name, email),
        recipient:users!messages_recipient_id_fkey(id, first_name, last_name, email)
      `)
      .single()

    if (updateError) {
      serverLogger.error("Failed to update message", updateError, { messageId, userId: user.id })
      return NextResponse.json({ error: "Failed to update message" }, { status: 500 })
    }

    return NextResponse.json(updatedMessage)
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Validation error", details: error.errors }, { status: 400 })
    }
    return handleApiError(error, { path: "/api/messages", operation: "PUT" })
  }
}

// DELETE - Delete message
export async function DELETE(request: NextRequest) {
  try {
    const { user } = await requireAuth(request)
    const { searchParams } = new URL(request.url)
    const messageId = searchParams.get("messageId")

    if (!messageId) {
      return createValidationError("messageId", "Message ID is required")
    }

    const supabase = await db.getClient()

    // Verify user owns the message
    const { data: message, error: messageError } = await supabase
      .from("messages")
      .select("sender_id")
      .eq("id", messageId)
      .single()

    if (messageError || !message) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 })
    }

    if (message.sender_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Delete message
    const { error: deleteError } = await supabase.from("messages").delete().eq("id", messageId)

    if (deleteError) {
      serverLogger.error("Failed to delete message", deleteError, { messageId, userId: user.id })
      return NextResponse.json({ error: "Failed to delete message" }, { status: 500 })
    }

    return NextResponse.json({ message: "Message deleted successfully" })
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/messages", operation: "DELETE" })
  }
}

