/**
 * Committee Detail API
 * Handles individual committee operations
 */

import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"
import { db } from "@/lib/database-service"
import { handleApiError, createNotFoundError, createValidationError } from "@/lib/api-errors"
import { sanitizeText } from "@/lib/sanitize"
import { z } from "zod"

const updateCommitteeSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  status: z.enum(["forming", "formed", "scheduled", "in-progress", "completed", "cancelled"]).optional(),
  scheduled_date: z.string().datetime().optional().nullable(),
  location: z.string().optional().nullable(),
  meeting_link: z.string().url().optional().nullable(),
  duration_minutes: z.number().int().positive().optional(),
  chair_id: z.string().uuid().optional().nullable(),
  secretary_id: z.string().uuid().optional().nullable(),
})

const addMemberSchema = z.object({
  user_id: z.string().uuid("Invalid user ID"),
  role: z.enum(["chair", "secretary", "member", "external-examiner", "internal-examiner", "supervisor", "observer"]).optional(),
  is_required: z.boolean().optional(),
})

// GET - Get single committee with members and decisions
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user } = await requireAuth(request)
    const committeeId = params.id

    const supabase = await db.getClient()

    // Fetch committee
    const { data: committee, error: committeeError } = await supabase
      .from("committees")
      .select(`
        *,
        project:projects(*),
        chair:users!committees_chair_id_fkey(id, first_name, last_name, email),
        secretary:users!committees_secretary_id_fkey(id, first_name, last_name, email)
      `)
      .eq("id", committeeId)
      .single()

    if (committeeError || !committee) {
      return createNotFoundError("Committee")
    }

    // Verify access
    const project = committee.project as any
    const userRole = user.user_metadata?.role || "student"
    const hasAccess =
      project.student_id === user.id ||
      project.supervisor_id === user.id ||
      userRole === "admin"

    if (!hasAccess) {
      // Check if user is a member
      const { data: member } = await supabase
        .from("committee_members")
        .select("id")
        .eq("committee_id", committeeId)
        .eq("user_id", user.id)
        .single()

      if (!member) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 })
      }
    }

    // Fetch members
    const { data: members } = await supabase
      .from("committee_members")
      .select(`
        *,
        user:users(id, first_name, last_name, email, role)
      `)
      .eq("committee_id", committeeId)

    // Fetch decisions
    const { data: decisions } = await supabase
      .from("committee_decisions")
      .select(`
        *,
        voted_by_user:users!committee_decisions_voted_by_fkey(id, first_name, last_name)
      `)
      .eq("committee_id", committeeId)
      .order("created_at", { ascending: false })

    return NextResponse.json({
      ...committee,
      members: members || [],
      decisions: decisions || [],
    })
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: `/api/committees/${params.id}`, operation: "GET" })
  }
}

// PUT - Update committee
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user } = await requireAuth(request)
    const userRole = user.user_metadata?.role || "student"
    const committeeId = params.id

    // Only supervisors and admins can update committees
    if (userRole !== "supervisor" && userRole !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = await request.json()
    const validationResult = updateCommitteeSchema.safeParse(body)

    if (!validationResult.success) {
      const firstError = validationResult.error.errors[0]
      return createValidationError(firstError.path.join("."), firstError.message)
    }

    const validatedData = validationResult.data
    const supabase = await db.getClient()

    // Fetch current committee
    const { data: current, error: fetchError } = await supabase
      .from("committees")
      .select(`
        *,
        project:projects(*)
      `)
      .eq("id", committeeId)
      .single()

    if (fetchError || !current) {
      return createNotFoundError("Committee")
    }

    const project = current.project as any

    // Verify access
    if (userRole !== "admin" && project.supervisor_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Update committee
    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (validatedData.name) updateData.name = sanitizeText(validatedData.name)
    if (validatedData.status) updateData.status = validatedData.status
    if (validatedData.scheduled_date !== undefined) updateData.scheduled_date = validatedData.scheduled_date
    if (validatedData.location !== undefined) updateData.location = validatedData.location ? sanitizeText(validatedData.location) : null
    if (validatedData.meeting_link !== undefined) updateData.meeting_link = validatedData.meeting_link
    if (validatedData.duration_minutes) updateData.duration_minutes = validatedData.duration_minutes
    if (validatedData.chair_id !== undefined) updateData.chair_id = validatedData.chair_id
    if (validatedData.secretary_id !== undefined) updateData.secretary_id = validatedData.secretary_id

    const { data: updated, error } = await supabase
      .from("committees")
      .update(updateData)
      .eq("id", committeeId)
      .select(`
        *,
        project:projects(*),
        members:committee_members(
          *,
          user:users(id, first_name, last_name, email)
        )
      `)
      .single()

    if (error) {
      serverLogger.error("Failed to update committee", error, { committeeId })
      return NextResponse.json({ error: "Failed to update committee" }, { status: 500 })
    }

    return NextResponse.json(updated)
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: `/api/committees/${params.id}`, operation: "update" })
  }
}

// POST - Add member to committee
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user } = await requireAuth(request)
    const userRole = user.user_metadata?.role || "student"
    const committeeId = params.id

    // Only supervisors and admins can add members
    if (userRole !== "supervisor" && userRole !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = await request.json()
    const validationResult = addMemberSchema.safeParse(body)

    if (!validationResult.success) {
      const firstError = validationResult.error.errors[0]
      return createValidationError(firstError.path.join("."), firstError.message)
    }

    const validatedData = validationResult.data
    const supabase = await db.getClient()

    // Verify committee exists and user has access
    const { data: committee, error: fetchError } = await supabase
      .from("committees")
      .select(`
        *,
        project:projects(*)
      `)
      .eq("id", committeeId)
      .single()

    if (fetchError || !committee) {
      return createNotFoundError("Committee")
    }

    const project = committee.project as any

    if (userRole !== "admin" && project.supervisor_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Check if member already exists
    const { data: existing } = await supabase
      .from("committee_members")
      .select("id")
      .eq("committee_id", committeeId)
      .eq("user_id", validatedData.user_id)
      .single()

    if (existing) {
      return NextResponse.json(
        { error: "User is already a member of this committee" },
        { status: 409 }
      )
    }

    // Add member
    const { data: member, error } = await supabase
      .from("committee_members")
      .insert({
        committee_id: committeeId,
        user_id: validatedData.user_id,
        role: validatedData.role || "member",
        is_required: validatedData.is_required !== undefined ? validatedData.is_required : true,
        attendance_status: "pending",
      })
      .select(`
        *,
        user:users(id, first_name, last_name, email, role)
      `)
      .single()

    if (error) {
      serverLogger.error("Failed to add committee member", error, { committeeId })
      return NextResponse.json({ error: "Failed to add member" }, { status: 500 })
    }

    return NextResponse.json(member, { status: 201 })
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: `/api/committees/${params.id}`, operation: "add-member" })
  }
}

