import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"

export async function GET(request: NextRequest) {
  try {
    // Check if we're in preview mode
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (!url) {
      // Return mock notifications for preview
      return NextResponse.json([
        {
          id: "1",
          title: "New Feedback Available",
          content: "Dr. Johnson has provided feedback on your Methodology Chapter",
          notification_type: "feedback",
          is_read: false,
          created_at: new Date().toISOString(),
        },
        {
          id: "2",
          title: "Upcoming Meeting",
          content: "You have a supervision meeting tomorrow at 2:00 PM",
          notification_type: "meeting",
          is_read: false,
          created_at: new Date().toISOString(),
        },
      ])
    }

    // Require authentication
    const { user, supabase } = await requireAuth(request)

    // Get notifications for the authenticated user
    const { data: notifications, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(notifications)
  } catch (error) {
    // If it's a NextResponse (from requireAuth), return it directly
    if (error instanceof NextResponse) {
      return error
    }
    serverLogger.apiError("/api/notifications", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    // Check if we're in preview mode
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (!url) {
      const notificationData = await request.json()
      return NextResponse.json(
        {
          id: Math.random().toString(36).substr(2, 9),
          ...notificationData,
          created_at: new Date().toISOString(),
          message: "Notification created successfully (preview mode)",
        },
        { status: 201 },
      )
    }

    // Require authentication
    const { user, supabase } = await requireAuth(request)

    const notificationData = await request.json()

    const { data: notification, error } = await supabase
      .from("notifications")
      .insert({
        user_id: notificationData.user_id,
        title: notificationData.title,
        content: notificationData.content,
        notification_type: notificationData.notification_type || "info",
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(notification, { status: 201 })
  } catch (error) {
    // If it's a NextResponse (from requireAuth), return it directly
    if (error instanceof NextResponse) {
      return error
    }
    serverLogger.apiError("/api/notifications", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
