/**
 * Academic Year Management API
 * Handles CRUD operations for academic years and periods
 */

import { type NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { serverLogger } from "@/lib/logger";
import { handleApiError, createValidationError } from "@/lib/api-errors";
import { sanitizeText } from "@/lib/sanitize";
import { z } from "zod";

// Validation schemas
const academicYearSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name too long"),
  start_date: z.string().date("Invalid start date"),
  end_date: z.string().date("Invalid end date"),
  semester_type: z
    .enum(["annual", "semester", "trimester", "quarter"])
    .optional(),
  is_active: z.boolean().optional(),
  settings: z.record(z.any()).optional(),
});

const academicPeriodSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name too long"),
  period_type: z.enum(["semester", "trimester", "quarter", "term"]).optional(),
  start_date: z.string().date("Invalid start date"),
  end_date: z.string().date("Invalid end date"),
  registration_start: z.string().date().optional().nullable(),
  registration_end: z.string().date().optional().nullable(),
  is_active: z.boolean().optional(),
});

// GET - List academic years
export async function GET(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request);
    const { searchParams } = new URL(request.url);
    const universityId = searchParams.get("universityId");
    const includeInactive = searchParams.get("includeInactive") === "true";

    // Get user's university
    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("university_id")
      .eq("id", user.id)
      .maybeSingle();

    if (userError) {
      serverLogger.error("Error fetching user data", userError, {
        userId: user.id,
      });
      return NextResponse.json(
        { error: "Failed to fetch user data" },
        { status: 500 }
      );
    }

    if (!userData || !userData.university_id) {
      return NextResponse.json(
        { error: "User not found or university not assigned" },
        { status: 404 }
      );
    }

    const targetUniversityId = universityId || userData.university_id;

    // Build query
    let query = supabase
      .from("academic_years")
      .select("*")
      .eq("university_id", targetUniversityId)
      .order("start_date", { ascending: false });

    if (!includeInactive) {
      query = query.eq("is_active", true);
    }

    const { data: academicYears, error } = await query;

    if (error) {
      serverLogger.error("Failed to fetch academic years", error, {
        universityId: targetUniversityId,
        errorCode: error.code,
        errorMessage: error.message,
        errorDetails: error.details,
        errorHint: error.hint,
      });

      // Check if table doesn't exist
      if (error.code === "42P01") {
        return NextResponse.json(
          {
            error: "Academic years table does not exist",
            hint: "Please run the university-features-schema.sql migration in Supabase SQL Editor",
          },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          error: "Failed to fetch academic years",
          details: error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(academicYears || []);
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    
    serverLogger.error("Error in GET academic years", error, {
      path: "/api/academic-years",
      operation: "GET",
      errorType: error instanceof Error ? error.constructor.name : typeof error,
      errorMessage: error instanceof Error ? error.message : String(error),
    });
    
    // Return more specific error message
    if (error instanceof Error) {
      return NextResponse.json(
        {
          error: "Failed to fetch academic years",
          message: error.message || "An error occurred while fetching academic years",
          hint: "Check the server logs for more details",
        },
        { status: 500 }
      );
    }
    
    return handleApiError(error, {
      path: "/api/academic-years",
      operation: "GET",
    });
  }
}

// POST - Create academic year
export async function POST(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request, "admin");

    const body = await request.json();
    const validationResult = academicYearSchema.safeParse(body);

    if (!validationResult.success) {
      const firstError = validationResult.error.errors[0];
      return createValidationError(
        firstError.path.join("."),
        firstError.message
      );
    }

    const validatedData = validationResult.data;

    // Validate date range
    if (
      new Date(validatedData.end_date) <= new Date(validatedData.start_date)
    ) {
      return createValidationError(
        "end_date",
        "End date must be after start date"
      );
    }

    // Get user's university
    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("university_id")
      .eq("id", user.id)
      .maybeSingle();

    if (userError) {
      serverLogger.error("Error fetching user data", userError, {
        userId: user.id,
      });
      return NextResponse.json(
        { error: "Failed to fetch user data" },
        { status: 500 }
      );
    }

    if (!userData || !userData.university_id) {
      return NextResponse.json(
        { error: "User not found or university not assigned" },
        { status: 404 }
      );
    }

    // If creating active year, deactivate others
    if (validatedData.is_active) {
      const { error: updateError } = await supabase
        .from("academic_years")
        .update({ is_active: false })
        .eq("university_id", userData.university_id)
        .eq("is_active", true);

      if (updateError) {
        serverLogger.warn(
          "Failed to deactivate other academic years",
          updateError
        );
        // Continue anyway - not critical
      }
    }

    // Create academic year
    const { data: academicYear, error } = await supabase
      .from("academic_years")
      .insert({
        university_id: userData.university_id,
        name: sanitizeText(validatedData.name),
        start_date: validatedData.start_date,
        end_date: validatedData.end_date,
        semester_type: validatedData.semester_type || "annual",
        is_active: validatedData.is_active || false,
        settings: validatedData.settings || {},
      })
      .select()
      .single();

    if (error) {
      serverLogger.error("Failed to create academic year", error, {
        userId: user.id,
        universityId: userData.university_id,
        errorCode: error.code,
        errorMessage: error.message,
        errorDetails: error.details,
        errorHint: error.hint,
      });

      // Check if table doesn't exist
      if (error.code === "42P01") {
        return NextResponse.json(
          {
            error: "Academic years table does not exist",
            message: "The academic_years table has not been created yet.",
            hint: "Please run the university-features-schema.sql migration in Supabase SQL Editor",
          },
          { status: 500 }
        );
      }

      // Check for RLS policy errors
      if (error.code === "42501") {
        return NextResponse.json(
          {
            error: "Permission denied",
            message:
              "You don't have permission to create academic years. RLS policy is blocking the operation.",
            hint: "Please run the fix-academic-years-rls.sql script in Supabase SQL Editor to add INSERT policies",
          },
          { status: 403 }
        );
      }

      return NextResponse.json(
        {
          error: "Failed to create academic year",
          message:
            error.message ||
            "An error occurred while creating the academic year",
          details: error.details,
          hint:
            error.hint ||
            "Please check that the academic_years table exists and RLS policies are configured",
        },
        { status: 500 }
      );
    }

    serverLogger.debug("Created academic year", {
      academicYearId: academicYear.id,
      userId: user.id,
    });

    return NextResponse.json(academicYear, { status: 201 });
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    
    // Log the full error for debugging
    serverLogger.error("Error in POST academic years", error, {
      path: "/api/academic-years",
      operation: "POST",
      errorType: error instanceof Error ? error.constructor.name : typeof error,
      errorMessage: error instanceof Error ? error.message : String(error),
      errorStack: error instanceof Error ? error.stack : undefined,
    });
    
    // If it's a known error type, return specific message
    if (error instanceof Error) {
      // Check for common database errors
      if (error.message.includes("relation") && error.message.includes("does not exist")) {
        return NextResponse.json(
          {
            error: "Database table missing",
            message: "The academic_years table does not exist.",
            hint: "Please run the university-features-schema.sql migration in Supabase SQL Editor",
          },
          { status: 500 }
        );
      }
      
      if (error.message.includes("permission denied") || error.message.includes("RLS")) {
        return NextResponse.json(
          {
            error: "Permission denied",
            message: "RLS policy is blocking this operation.",
            hint: "Please run the fix-academic-years-rls.sql script in Supabase SQL Editor",
          },
          { status: 403 }
        );
      }
      
      // Return the actual error message
      return NextResponse.json(
        {
          error: "Failed to create academic year",
          message: error.message || "An error occurred while creating the academic year",
          hint: "Check the server logs for more details",
        },
        { status: 500 }
      );
    }
    
    return handleApiError(error, {
      path: "/api/academic-years",
      operation: "POST",
    });
  }
}
