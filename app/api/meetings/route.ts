import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { handleApiError } from "@/lib/api-errors"
import { serverLogger } from "@/lib/logger"
import { z } from "zod"

const meetingSchema = z.object({
  project_id: z.string().uuid(),
  student_id: z.string().uuid(),
  supervisor_id: z.string().uuid(),
  scheduled_at: z.string().datetime(),
  location: z.string().optional(),
  meeting_url: z.string().url().optional().or(z.literal("")),
  agenda: z.string().optional(),
  status: z.enum(["scheduled", "completed", "cancelled"]).optional(),
  notes: z.string().optional(),
})

// GET - List meetings
export async function GET(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request)
    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get("projectId")
    const status = searchParams.get("status")
    const upcoming = searchParams.get("upcoming") === "true"

    const userRole = user.user_metadata?.role || "student"

    // Build query
    let query = supabase
      .from("meetings")
      .select(`
        *,
        student:student_id (
          id,
          first_name,
          last_name,
          email
        ),
        supervisor:supervisor_id (
          id,
          first_name,
          last_name,
          email
        ),
        project:project_id (
          id,
          title
        )
      `)
      .order("scheduled_at", { ascending: true })

    // Filter by role
    if (userRole === "student") {
      query = query.eq("student_id", user.id)
    } else if (userRole === "supervisor") {
      query = query.eq("supervisor_id", user.id)
    }
    // Admin can see all meetings

    if (projectId) {
      query = query.eq("project_id", projectId)
    }

    if (status) {
      query = query.eq("status", status)
    }

    if (upcoming) {
      const now = new Date().toISOString()
      query = query.gte("scheduled_at", now).eq("status", "scheduled")
    }

    const { data: meetings, error } = await query

    if (error) {
      serverLogger.error("Failed to fetch meetings", error, { userId: user.id })
      return NextResponse.json({ error: "Failed to fetch meetings" }, { status: 500 })
    }

    return NextResponse.json(meetings || [])
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/meetings", operation: "GET" })
  }
}

// POST - Create meeting
export async function POST(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request)
    const body = await request.json()

    // Validate input
    const validatedData = meetingSchema.parse(body)

    // Verify user has access to the project
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("student_id, supervisor_id")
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

    // Verify student_id and supervisor_id match the project
    if (validatedData.student_id !== project.student_id) {
      return NextResponse.json({ error: "Student ID does not match project" }, { status: 400 })
    }

    if (validatedData.supervisor_id !== project.supervisor_id) {
      return NextResponse.json({ error: "Supervisor ID does not match project" }, { status: 400 })
    }

    // Create meeting
    const { data: meeting, error } = await supabase
      .from("meetings")
      .insert({
        ...validatedData,
        status: validatedData.status || "scheduled",
      })
      .select(`
        *,
        student:student_id (
          id,
          first_name,
          last_name,
          email
        ),
        supervisor:supervisor_id (
          id,
          first_name,
          last_name,
          email
        ),
        project:project_id (
          id,
          title
        )
      `)
      .single()

    if (error) {
      serverLogger.error("Failed to create meeting", error, { userId: user.id })
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(meeting, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input", details: error.errors }, { status: 400 })
    }
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/meetings", operation: "POST" })
  }
}

