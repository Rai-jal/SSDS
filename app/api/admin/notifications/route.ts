import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { handleApiError } from "@/lib/api-errors"
import { serverLogger } from "@/lib/logger"

// GET - Fetch all notifications for admin view
export async function GET(request: NextRequest) {
  try {
    // Require admin role
    const { user, supabase } = await requireAuth(request, "admin")

    // Fetch all notifications with user information
    const { data: notifications, error } = await supabase
      .from("notifications")
      .select(`
        *,
        user:user_id (
          id,
          first_name,
          last_name,
          email,
          role
        )
      `)
      .order("created_at", { ascending: false })
      .limit(100)

    if (error) {
      serverLogger.error("Failed to fetch notifications", error, { userId: user.id })
      return NextResponse.json({ error: "Failed to fetch notifications" }, { status: 500 })
    }

    // Group notifications by title/content to show as "sent notifications"
    // This simulates the admin notification history view
    const notificationGroups = new Map<string, any>()

    ;(notifications || []).forEach((notification: any) => {
      const key = `${notification.title}|${notification.content}`
      
      if (!notificationGroups.has(key)) {
        notificationGroups.set(key, {
          id: notification.id,
          title: notification.title,
          message: notification.content,
          type: mapNotificationType(notification.notification_type),
          priority: getPriorityFromType(notification.notification_type),
          recipients: getRecipientType(notification.user?.role),
          sentAt: notification.created_at,
          readCount: 0,
          totalRecipients: 0,
          status: "sent",
          notifications: [],
        })
      }

      const group = notificationGroups.get(key)!
      group.notifications.push(notification)
      if (notification.is_read) {
        group.readCount++
      }
      group.totalRecipients++
    })

    // Convert map to array and calculate read rates
    const notificationHistory = Array.from(notificationGroups.values()).map((group) => ({
      ...group,
      readCount: group.readCount,
      totalRecipients: group.totalRecipients,
    }))

    return NextResponse.json(notificationHistory)
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/admin/notifications", operation: "GET" })
  }
}

// Helper functions
function mapNotificationType(type: string): string {
  switch (type) {
    case "deadline":
      return "deadline"
    case "feedback":
      return "feedback"
    case "meeting":
      return "meeting"
    case "warning":
      return "system"
    case "info":
    default:
      return "general"
  }
}

function getPriorityFromType(type: string): string {
  switch (type) {
    case "deadline":
    case "warning":
      return "high"
    case "feedback":
    case "meeting":
      return "medium"
    default:
      return "low"
  }
}

function getRecipientType(role: string | undefined): string {
  if (!role) return "all"
  
  switch (role) {
    case "student":
      return "students"
    case "supervisor":
      return "supervisors"
    case "admin":
      return "admins"
    default:
      return "all"
  }
}

