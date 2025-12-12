import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"

// PATCH - Update notification (mark as read/unread)
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user, supabase } = await requireAuth(request)
    const notificationId = params.id
    const body = await request.json()

    // Verify the notification belongs to the user
    const { data: existingNotification, error: fetchError } = await supabase
      .from("notifications")
      .select("user_id")
      .eq("id", notificationId)
      .single()

    if (fetchError || !existingNotification) {
      return NextResponse.json({ error: "Notification not found" }, { status: 404 })
    }

    if (existingNotification.user_id !== user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    // Update notification
    const { data: notification, error } = await supabase
      .from("notifications")
      .update({
        is_read: body.is_read !== undefined ? body.is_read : undefined,
        ...(body.title && { title: body.title }),
        ...(body.content && { content: body.content }),
      })
      .eq("id", notificationId)
      .select()
      .single()

    if (error) {
      serverLogger.error("Failed to update notification", error, { userId: user.id, notificationId })
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(notification)
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    serverLogger.apiError("/api/notifications/[id]", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// DELETE - Delete notification
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user, supabase } = await requireAuth(request)
    const notificationId = params.id

    // Verify the notification belongs to the user
    const { data: existingNotification, error: fetchError } = await supabase
      .from("notifications")
      .select("user_id")
      .eq("id", notificationId)
      .single()

    if (fetchError || !existingNotification) {
      return NextResponse.json({ error: "Notification not found" }, { status: 404 })
    }

    if (existingNotification.user_id !== user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    // Delete notification
    const { error } = await supabase
      .from("notifications")
      .delete()
      .eq("id", notificationId)

    if (error) {
      serverLogger.error("Failed to delete notification", error, { userId: user.id, notificationId })
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ message: "Notification deleted successfully" })
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    serverLogger.apiError("/api/notifications/[id]", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

