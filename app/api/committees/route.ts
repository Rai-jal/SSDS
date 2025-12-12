/**
 * Committee Management API
 * Handles CRUD operations for committees
 */

import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"
import { db } from "@/lib/database-service"
import { handleApiError, createValidationError } from "@/lib/api-errors"
import { sanitizeText } from "@/lib/sanitize"
import { z } from "zod"

const committeeSchema = z.object({
  project_id: z.string().uuid("Invalid project ID"),
  name: z.string().min(1, "Name is required").max(255, "Name too long"),
  committee_type: z.enum(["proposal", "progress", "defense", "examination", "advisory"]).optional(),
  purpose: z.string().optional().nullable(),
  scheduled_date: z.string().datetime().optional().nullable(),
  location: z.string().optional().nullable(),
  meeting_link: z.string().url().optional().nullable(),
  duration_minutes: z.number().int().positive().optional(),
  chair_id: z.string().uuid().optional().nullable(),
  secretary_id: z.string().uuid().optional().nullable(),
  members: z.array(z.object({
    user_id: z.string().uuid(),
    role: z.enum(["chair", "secretary", "member", "external-examiner", "internal-examiner", "supervisor", "observer"]).optional(),
    is_required: z.boolean().optional(),
  })).optional(),
})

// GET - List committees
export async function GET(request: NextRequest) {
  try {
    const { user } = await requireAuth(request)
    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get("projectId")
    const status = searchParams.get("status")
    const committeeType = searchParams.get("committeeType")

    const supabase = await db.getClient()
    const userRole = user.user_metadata?.role || "student"

    // Build query
    let query = supabase
      .from("committees")
      .select(`
        *,
        project:projects(*),
        chair:users!committees_chair_id_fkey(id, first_name, last_name, email),
        secretary:users!committees_secretary_id_fkey(id, first_name, last_name, email)
      `)
      .order("scheduled_date", { ascending: false })

    if (projectId) {
      // Verify access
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
      // Show user's relevant committees
      if (userRole === "student") {
        const { data: projects } = await supabase
          .from("projects")
          .select("id")
          .eq("student_id", user.id)

        if (projects && projects.length > 0) {
          query = query.in("project_id", projects.map((p) => p.id))
        } else {
          return NextResponse.json([])
        }
      } else if (userRole === "supervisor") {
        const { data: projects } = await supabase
          .from("projects")
          .select("id")
          .eq("supervisor_id", user.id)

        if (projects && projects.length > 0) {
          query = query.in("project_id", projects.map((p) => p.id))
        } else {
          return NextResponse.json([])
        }
      }

      // Also include committees where user is a member
      const { data: memberCommittees } = await supabase
        .from("committee_members")
        .select("committee_id")
        .eq("user_id", user.id)

      if (memberCommittees && memberCommittees.length > 0) {
        const committeeIds = memberCommittees.map((m) => m.committee_id)
        // This is a simplified approach - in production, use OR condition
        query = query.in("id", committeeIds)
      }
    }

    if (status) {
      query = query.eq("status", status)
    }

    if (committeeType) {
      query = query.eq("committee_type", committeeType)
    }

    const { data: committees, error } = await query

    if (error) {
      serverLogger.error("Failed to fetch committees", error, { userId: user.id })
      return NextResponse.json({ error: "Failed to fetch committees" }, { status: 500 })
    }

    // Fetch members for each committee
    if (committees && committees.length > 0) {
      const committeeIds = committees.map((c: any) => c.id)
      const { data: allMembers } = await supabase
        .from("committee_members")
        .select(`
          *,
          user:users(id, first_name, last_name, email, role)
        `)
        .in("committee_id", committeeIds)

      // Attach members to committees
      const committeesWithMembers = committees.map((committee: any) => ({
        ...committee,
        members: allMembers?.filter((m: any) => m.committee_id === committee.id) || [],
      }))

      return NextResponse.json(committeesWithMembers)
    }

    return NextResponse.json(committees || [])
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/committees", operation: "GET" })
  }
}

// POST - Create committee
export async function POST(request: NextRequest) {
  try {
    const { user } = await requireAuth(request)
    const userRole = user.user_metadata?.role || "student"

    // Only supervisors and admins can create committees
    if (userRole !== "supervisor" && userRole !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = await request.json()
    const validationResult = committeeSchema.safeParse(body)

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

    // Verify user has access
    if (userRole !== "admin" && project.supervisor_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Create committee
    const { data: committee, error: committeeError } = await supabase
      .from("committees")
      .insert({
        university_id: project.university_id,
        project_id: validatedData.project_id,
        name: sanitizeText(validatedData.name),
        committee_type: validatedData.committee_type || "defense",
        purpose: validatedData.purpose ? sanitizeText(validatedData.purpose) : null,
        scheduled_date: validatedData.scheduled_date || null,
        location: validatedData.location ? sanitizeText(validatedData.location) : null,
        meeting_link: validatedData.meeting_link || null,
        duration_minutes: validatedData.duration_minutes || 120,
        chair_id: validatedData.chair_id || null,
        secretary_id: validatedData.secretary_id || null,
        status: "forming",
      })
      .select()
      .single()

    if (committeeError) {
      serverLogger.error("Failed to create committee", committeeError, { userId: user.id })
      return NextResponse.json({ error: "Failed to create committee" }, { status: 500 })
    }

    // Add members if provided
    if (validatedData.members && validatedData.members.length > 0) {
      const membersData = validatedData.members.map((member) => ({
        committee_id: committee.id,
        user_id: member.user_id,
        role: member.role || "member",
        is_required: member.is_required !== undefined ? member.is_required : true,
        attendance_status: "pending",
      }))

      const { error: membersError } = await supabase
        .from("committee_members")
        .insert(membersData)

      if (membersError) {
        serverLogger.error("Failed to add committee members", membersError, { committeeId: committee.id })
        // Continue anyway - members can be added later
      }
    }

    // Fetch committee with members
    const { data: committeeWithMembers } = await supabase
      .from("committees")
      .select(`
        *,
        members:committee_members(
          *,
          user:users(id, first_name, last_name, email)
        )
      `)
      .eq("id", committee.id)
      .single()

    serverLogger.debug("Created committee", { committeeId: committee.id, userId: user.id })

    return NextResponse.json(committeeWithMembers, { status: 201 })
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/committees", operation: "create" })
  }
}

