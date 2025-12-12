/**
 * Submission Types API
 * Manages submission type definitions
 */

import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"
import { db } from "@/lib/database-service"
import { handleApiError, createValidationError } from "@/lib/api-errors"
import { sanitizeText } from "@/lib/sanitize"
import { z } from "zod"

const submissionTypeSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name too long"),
  description: z.string().optional().nullable(),
  required_documents: z.array(z.string()).optional(),
  max_file_size: z.number().int().positive().optional(),
  allowed_file_types: z.array(z.string()).optional(),
  deadline_days: z.number().int().optional().nullable(),
  is_mandatory: z.boolean().optional(),
  workflow_stage: z.string().optional().nullable(),
})

// GET - List submission types
export async function GET(request: NextRequest) {
  try {
    const { user } = await requireAuth(request)
    const { searchParams } = new URL(request.url)
    const universityId = searchParams.get("universityId")
    const workflowStage = searchParams.get("workflowStage")

    const supabase = await db.getClient()

    // Get user's university
    const { data: userData } = await supabase
      .from("users")
      .select("university_id")
      .eq("id", user.id)
      .single()

    if (!userData) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const targetUniversityId = universityId || userData.university_id

    // Build query
    let query = supabase
      .from("submission_types")
      .select("*")
      .eq("university_id", targetUniversityId)
      .order("name", { ascending: true })

    if (workflowStage) {
      query = query.eq("workflow_stage", workflowStage)
    }

    const { data: submissionTypes, error } = await query

    if (error) {
      serverLogger.error("Failed to fetch submission types", error, { universityId: targetUniversityId })
      return NextResponse.json({ error: "Failed to fetch submission types" }, { status: 500 })
    }

    return NextResponse.json(submissionTypes || [])
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/submission-types", operation: "GET" })
  }
}

// POST - Create submission type
export async function POST(request: NextRequest) {
  try {
    const { user } = await requireAuth(request)
    const userRole = user.user_metadata?.role || "student"

    // Only admins can create submission types
    if (userRole !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = await request.json()
    const validationResult = submissionTypeSchema.safeParse(body)

    if (!validationResult.success) {
      const firstError = validationResult.error.errors[0]
      return createValidationError(firstError.path.join("."), firstError.message)
    }

    const validatedData = validationResult.data
    const supabase = await db.getClient()

    // Get user's university
    const { data: userData } = await supabase
      .from("users")
      .select("university_id")
      .eq("id", user.id)
      .single()

    if (!userData) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Create submission type
    const { data: submissionType, error } = await supabase
      .from("submission_types")
      .insert({
        university_id: userData.university_id,
        name: sanitizeText(validatedData.name),
        description: validatedData.description ? sanitizeText(validatedData.description) : null,
        required_documents: validatedData.required_documents || [],
        max_file_size: validatedData.max_file_size || 10485760, // 10MB default
        allowed_file_types: validatedData.allowed_file_types || [
          "application/pdf",
          "application/msword",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ],
        deadline_days: validatedData.deadline_days || null,
        is_mandatory: validatedData.is_mandatory !== undefined ? validatedData.is_mandatory : true,
        workflow_stage: validatedData.workflow_stage || null,
      })
      .select()
      .single()

    if (error) {
      serverLogger.error("Failed to create submission type", error, { userId: user.id })
      return NextResponse.json({ error: "Failed to create submission type" }, { status: 500 })
    }

    return NextResponse.json(submissionType, { status: 201 })
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/submission-types", operation: "create" })
  }
}

