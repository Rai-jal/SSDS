/**
 * Grading Criteria API
 * Manages grading criteria and rubrics
 */

import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"
import { db } from "@/lib/database-service"
import { handleApiError, createValidationError } from "@/lib/api-errors"
import { sanitizeText } from "@/lib/sanitize"
import { z } from "zod"

const gradingCriteriaSchema = z.object({
  name: z.string().min(1, "Name is required").max(255, "Name too long"),
  description: z.string().optional().nullable(),
  criteria_type: z.enum(["rubric", "points", "percentage", "pass-fail"]).optional(),
  max_score: z.number().positive("Max score must be positive").optional(),
  passing_score: z.number().min(0).optional(),
  weight: z.number().min(0).max(10).optional(),
  is_active: z.boolean().optional(),
  rubric_items: z.array(z.object({
    category: z.string().min(1),
    description: z.string().optional(),
    max_points: z.number().positive(),
    weight: z.number().min(0).max(10).optional(),
  })).optional(),
})

// GET - List grading criteria
export async function GET(request: NextRequest) {
  try {
    const { user } = await requireAuth(request)
    const { searchParams } = new URL(request.url)
    const universityId = searchParams.get("universityId")
    const includeInactive = searchParams.get("includeInactive") === "true"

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
      .from("grading_criteria")
      .select("*")
      .eq("university_id", targetUniversityId)
      .order("name", { ascending: true })

    if (!includeInactive) {
      query = query.eq("is_active", true)
    }

    const { data: criteria, error } = await query

    if (error) {
      serverLogger.error("Failed to fetch grading criteria", error, { universityId: targetUniversityId })
      return NextResponse.json({ error: "Failed to fetch grading criteria" }, { status: 500 })
    }

    // Fetch rubric items for each criteria
    if (criteria && criteria.length > 0) {
      const criteriaIds = criteria.map((c: any) => c.id)
      const { data: rubricItems } = await supabase
        .from("grading_rubric_items")
        .select("*")
        .in("grading_criteria_id", criteriaIds)
        .order("order_index", { ascending: true })

      // Attach rubric items to criteria
      const criteriaWithRubrics = criteria.map((criterion: any) => ({
        ...criterion,
        rubric_items: rubricItems?.filter((item: any) => item.grading_criteria_id === criterion.id) || [],
      }))

      return NextResponse.json(criteriaWithRubrics)
    }

    return NextResponse.json(criteria || [])
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/grading-criteria", operation: "GET" })
  }
}

// POST - Create grading criteria
export async function POST(request: NextRequest) {
  try {
    const { user } = await requireAuth(request)
    const userRole = user.user_metadata?.role || "student"

    // Only admins can create grading criteria
    if (userRole !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = await request.json()
    const validationResult = gradingCriteriaSchema.safeParse(body)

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

    // Create grading criteria
    const { data: criteria, error: criteriaError } = await supabase
      .from("grading_criteria")
      .insert({
        university_id: userData.university_id,
        name: sanitizeText(validatedData.name),
        description: validatedData.description ? sanitizeText(validatedData.description) : null,
        criteria_type: validatedData.criteria_type || "rubric",
        max_score: validatedData.max_score || 100,
        passing_score: validatedData.passing_score || 50,
        weight: validatedData.weight || 1.0,
        is_active: validatedData.is_active !== undefined ? validatedData.is_active : true,
      })
      .select()
      .single()

    if (criteriaError) {
      serverLogger.error("Failed to create grading criteria", criteriaError, { userId: user.id })
      return NextResponse.json({ error: "Failed to create grading criteria" }, { status: 500 })
    }

    // Create rubric items if provided
    if (validatedData.rubric_items && validatedData.rubric_items.length > 0) {
      const rubricItemsData = validatedData.rubric_items.map((item, index) => ({
        grading_criteria_id: criteria.id,
        category: sanitizeText(item.category),
        description: item.description ? sanitizeText(item.description) : null,
        max_points: item.max_points,
        weight: item.weight || 1.0,
        order_index: index,
      }))

      const { error: rubricError } = await supabase
        .from("grading_rubric_items")
        .insert(rubricItemsData)

      if (rubricError) {
        serverLogger.error("Failed to create rubric items", rubricError, { criteriaId: criteria.id })
        // Continue anyway - rubric items can be added later
      }
    }

    // Fetch criteria with rubric items
    const { data: criteriaWithRubrics } = await supabase
      .from("grading_criteria")
      .select(`
        *,
        rubric_items:grading_rubric_items(*)
      `)
      .eq("id", criteria.id)
      .single()

    return NextResponse.json(criteriaWithRubrics, { status: 201 })
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/grading-criteria", operation: "create" })
  }
}

