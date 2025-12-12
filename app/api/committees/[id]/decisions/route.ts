/**
 * Committee Decisions API
 * Handles committee decision/resolution creation
 */

import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"
import { db } from "@/lib/database-service"
import { handleApiError, createValidationError, createNotFoundError } from "@/lib/api-errors"
import { sanitizeText } from "@/lib/sanitize"
import { z } from "zod"

const decisionSchema = z.object({
  decision_type: z.enum(["approval", "conditional-approval", "revision-required", "rejection", "deferral", "other"]),
  decision_text: z.string().min(1, "Decision text is required"),
  conditions: z.string().optional().nullable(),
  voting_result: z.record(z.any()).optional(),
  is_final: z.boolean().optional(),
})

// GET - List decisions for a committee
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user } = await requireAuth(request)
    const committeeId = params.id

    const supabase = await db.getClient()

    // Verify committee exists and user has access
    const { data: committee, error: committeeError } = await supabase
      .from("committees")
      .select(`
        *,
        project:projects(*)
      `)
      .eq("id", committeeId)
      .single()

    if (committeeError || !committee) {
      return createNotFoundError("Committee")
    }

    const project = committee.project as any
    const userRole = user.user_metadata?.role || "student"
    const hasAccess =
      project.student_id === user.id ||
      project.supervisor_id === user.id ||
      userRole === "admin"

    if (!hasAccess) {
      // Check if user is a committee member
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

    // Fetch decisions
    const { data: decisions, error } = await supabase
      .from("committee_decisions")
      .select(`
        *,
        voted_by_user:users!committee_decisions_voted_by_fkey(id, first_name, last_name)
      `)
      .eq("committee_id", committeeId)
      .order("created_at", { ascending: false })

    if (error) {
      serverLogger.error("Failed to fetch decisions", error, { committeeId })
      return NextResponse.json({ error: "Failed to fetch decisions" }, { status: 500 })
    }

    return NextResponse.json(decisions || [])
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: `/api/committees/${params.id}/decisions`, operation: "GET" })
  }
}

// POST - Create committee decision
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user } = await requireAuth(request)
    const userRole = user.user_metadata?.role || "student"
    const committeeId = params.id

    // Only committee members, supervisors, and admins can create decisions
    if (userRole !== "supervisor" && userRole !== "admin") {
      // Check if user is a committee member
      const supabase = await db.getClient()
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

    const body = await request.json()
    const validationResult = decisionSchema.safeParse(body)

    if (!validationResult.success) {
      const firstError = validationResult.error.errors[0]
      return createValidationError(firstError.path.join("."), firstError.message)
    }

    const validatedData = validationResult.data
    const supabase = await db.getClient()

    // Verify committee exists
    const { data: committee, error: committeeError } = await supabase
      .from("committees")
      .select("id")
      .eq("id", committeeId)
      .single()

    if (committeeError || !committee) {
      return createNotFoundError("Committee")
    }

    // Create decision
    const { data: decision, error } = await supabase
      .from("committee_decisions")
      .insert({
        committee_id: committeeId,
        decision_type: validatedData.decision_type,
        decision_text: sanitizeText(validatedData.decision_text),
        conditions: validatedData.conditions ? sanitizeText(validatedData.conditions) : null,
        voting_result: validatedData.voting_result || {},
        is_final: validatedData.is_final || false,
        voted_by: user.id,
      })
      .select(`
        *,
        voted_by_user:users!committee_decisions_voted_by_fkey(id, first_name, last_name)
      `)
      .single()

    if (error) {
      serverLogger.error("Failed to create decision", error, { committeeId })
      return NextResponse.json({ error: "Failed to create decision" }, { status: 500 })
    }

    // If this is a final decision, update committee status
    if (validatedData.is_final) {
      await supabase
        .from("committees")
        .update({ status: "completed", updated_at: new Date().toISOString() })
        .eq("id", committeeId)
    }

    serverLogger.debug("Created committee decision", { decisionId: decision.id, committeeId })

    return NextResponse.json(decision, { status: 201 })
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: `/api/committees/${params.id}/decisions`, operation: "create" })
  }
}

