/**
 * Academic Periods API
 * Handles CRUD operations for academic periods (semesters/terms)
 */

import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"
import { db } from "@/lib/database-service"
import { handleApiError, createValidationError, createNotFoundError } from "@/lib/api-errors"
import { sanitizeText } from "@/lib/sanitize"
import { z } from "zod"

const academicPeriodSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name too long"),
  period_type: z.enum(["semester", "trimester", "quarter", "term"]).optional(),
  start_date: z.string().date("Invalid start date"),
  end_date: z.string().date("Invalid end date"),
  registration_start: z.string().date().optional().nullable(),
  registration_end: z.string().date().optional().nullable(),
  is_active: z.boolean().optional(),
})

// GET - List periods for an academic year
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user } = await requireAuth(request)
    const academicYearId = params.id

    const supabase = await db.getClient()

    // Verify academic year exists
    const { data: academicYear, error: yearError } = await supabase
      .from("academic_years")
      .select("id")
      .eq("id", academicYearId)
      .single()

    if (yearError || !academicYear) {
      return createNotFoundError("Academic year")
    }

    // Fetch periods
    const { data: periods, error } = await supabase
      .from("academic_periods")
      .select("*")
      .eq("academic_year_id", academicYearId)
      .order("start_date", { ascending: true })

    if (error) {
      serverLogger.error("Failed to fetch periods", error, { academicYearId })
      return NextResponse.json({ error: "Failed to fetch periods" }, { status: 500 })
    }

    return NextResponse.json(periods || [])
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: `/api/academic-years/${params.id}/periods`, operation: "GET" })
  }
}

// POST - Create academic period
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user } = await requireAuth(request)
    const userRole = user.user_metadata?.role || "student"

    // Only admins can create periods
    if (userRole !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const academicYearId = params.id
    const body = await request.json()
    const validationResult = academicPeriodSchema.safeParse(body)

    if (!validationResult.success) {
      const firstError = validationResult.error.errors[0]
      return createValidationError(firstError.path.join("."), firstError.message)
    }

    const validatedData = validationResult.data

    // Validate date range
    if (new Date(validatedData.end_date) <= new Date(validatedData.start_date)) {
      return createValidationError("end_date", "End date must be after start date")
    }

    const supabase = await db.getClient()

    // Verify academic year exists
    const { data: academicYear, error: yearError } = await supabase
      .from("academic_years")
      .select("id, start_date, end_date")
      .eq("id", academicYearId)
      .single()

    if (yearError || !academicYear) {
      return createNotFoundError("Academic year")
    }

    // Validate period dates are within academic year
    if (
      new Date(validatedData.start_date) < new Date(academicYear.start_date) ||
      new Date(validatedData.end_date) > new Date(academicYear.end_date)
    ) {
      return createValidationError(
        "dates",
        "Period dates must be within academic year dates"
      )
    }

    // If creating active period, deactivate others in the same year
    if (validatedData.is_active) {
      await supabase
        .from("academic_periods")
        .update({ is_active: false })
        .eq("academic_year_id", academicYearId)
        .eq("is_active", true)
    }

    // Create period
    const { data: period, error } = await supabase
      .from("academic_periods")
      .insert({
        academic_year_id: academicYearId,
        name: sanitizeText(validatedData.name),
        period_type: validatedData.period_type || "semester",
        start_date: validatedData.start_date,
        end_date: validatedData.end_date,
        registration_start: validatedData.registration_start || null,
        registration_end: validatedData.registration_end || null,
        is_active: validatedData.is_active || false,
      })
      .select()
      .single()

    if (error) {
      serverLogger.error("Failed to create period", error, { academicYearId })
      return NextResponse.json({ error: "Failed to create period" }, { status: 500 })
    }

    return NextResponse.json(period, { status: 201 })
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: `/api/academic-years/${params.id}/periods`, operation: "create" })
  }
}

