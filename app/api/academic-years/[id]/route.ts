/**
 * Academic Year Detail API
 * Handles individual academic year operations
 */

import { type NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { serverLogger } from "@/lib/logger";
import {
  handleApiError,
  createValidationError,
  createNotFoundError,
} from "@/lib/api-errors";
import { sanitizeText } from "@/lib/sanitize";
import { z } from "zod";

const updateAcademicYearSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  start_date: z.string().date().optional(),
  end_date: z.string().date().optional(),
  semester_type: z
    .enum(["annual", "semester", "trimester", "quarter"])
    .optional(),
  is_active: z.boolean().optional(),
  settings: z.record(z.any()).optional(),
});

// GET - Get single academic year with periods
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user, supabase } = await requireAuth(request);
    const academicYearId = params.id;

    // Fetch academic year
    const { data: academicYear, error: yearError } = await supabase
      .from("academic_years")
      .select("*")
      .eq("id", academicYearId)
      .single();

    if (yearError || !academicYear) {
      return createNotFoundError("Academic year");
    }

    // Fetch periods
    const { data: periods, error: periodsError } = await supabase
      .from("academic_periods")
      .select("*")
      .eq("academic_year_id", academicYearId)
      .order("start_date", { ascending: true });

    if (periodsError) {
      serverLogger.warn("Failed to fetch periods", {
        academicYearId,
        error: periodsError,
      });
    }

    return NextResponse.json({
      ...academicYear,
      periods: periods || [],
    });
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    return handleApiError(error, {
      path: `/api/academic-years/${params.id}`,
      operation: "GET",
    });
  }
}

// PUT - Update academic year
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user, supabase } = await requireAuth(request, "admin");

    const academicYearId = params.id;
    const body = await request.json();
    const validationResult = updateAcademicYearSchema.safeParse(body);

    if (!validationResult.success) {
      const firstError = validationResult.error.errors[0];
      return createValidationError(
        firstError.path.join("."),
        firstError.message
      );
    }

    const validatedData = validationResult.data;

    // Check if academic year exists
    const { data: existing, error: checkError } = await supabase
      .from("academic_years")
      .select("university_id")
      .eq("id", academicYearId)
      .single();

    if (checkError || !existing) {
      return createNotFoundError("Academic year");
    }

    // Validate date range if dates are being updated
    if (validatedData.start_date || validatedData.end_date) {
      const { data: current } = await supabase
        .from("academic_years")
        .select("start_date, end_date")
        .eq("id", academicYearId)
        .single();

      const startDate = validatedData.start_date || current?.start_date;
      const endDate = validatedData.end_date || current?.end_date;

      if (new Date(endDate) <= new Date(startDate)) {
        return createValidationError(
          "end_date",
          "End date must be after start date"
        );
      }
    }

    // If activating, deactivate others
    if (validatedData.is_active) {
      await supabase
        .from("academic_years")
        .update({ is_active: false })
        .eq("university_id", existing.university_id)
        .eq("is_active", true)
        .neq("id", academicYearId);
    }

    // Update academic year
    const updateData: any = {
      updated_at: new Date().toISOString(),
    };

    if (validatedData.name) updateData.name = sanitizeText(validatedData.name);
    if (validatedData.start_date)
      updateData.start_date = validatedData.start_date;
    if (validatedData.end_date) updateData.end_date = validatedData.end_date;
    if (validatedData.semester_type)
      updateData.semester_type = validatedData.semester_type;
    if (validatedData.is_active !== undefined)
      updateData.is_active = validatedData.is_active;
    if (validatedData.settings) updateData.settings = validatedData.settings;

    const { data: updated, error } = await supabase
      .from("academic_years")
      .update(updateData)
      .eq("id", academicYearId)
      .select()
      .single();

    if (error) {
      serverLogger.error("Failed to update academic year", error, {
        academicYearId,
      });
      return NextResponse.json(
        { error: "Failed to update academic year" },
        { status: 500 }
      );
    }

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    return handleApiError(error, {
      path: `/api/academic-years/${params.id}`,
      operation: "update",
    });
  }
}

// DELETE - Delete academic year (only if no periods/submissions)
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user, supabase } = await requireAuth(request, "admin");

    const academicYearId = params.id;

    // Check if academic year exists
    const { data: existing, error: checkError } = await supabase
      .from("academic_years")
      .select("id")
      .eq("id", academicYearId)
      .single();

    if (checkError || !existing) {
      return createNotFoundError("Academic year");
    }

    // Check for dependencies
    const { data: periods } = await supabase
      .from("academic_periods")
      .select("id")
      .eq("academic_year_id", academicYearId)
      .limit(1);

    if (periods && periods.length > 0) {
      return NextResponse.json(
        { error: "Cannot delete academic year with existing periods" },
        { status: 409 }
      );
    }

    // Delete academic year
    const { error } = await supabase
      .from("academic_years")
      .delete()
      .eq("id", academicYearId);

    if (error) {
      serverLogger.error("Failed to delete academic year", error, {
        academicYearId,
      });
      return NextResponse.json(
        { error: "Failed to delete academic year" },
        { status: 500 }
      );
    }

    return NextResponse.json({ message: "Academic year deleted successfully" });
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    return handleApiError(error, {
      path: `/api/academic-years/${params.id}`,
      operation: "delete",
    });
  }
}
