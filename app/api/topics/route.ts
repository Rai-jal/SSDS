/**
 * Topic Submissions API
 * Handles topic submission and approval workflow
 */

import { type NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { serverLogger } from "@/lib/logger";
import {
  handleApiError,
  createValidationError,
  createForbiddenError,
} from "@/lib/api-errors";
import { sanitizeText } from "@/lib/sanitize";
import { z } from "zod";

const MAX_ACTIVE_TOPICS = 3;

const topicSubmissionSchema = z.object({
  topic_title: z
    .string()
    .min(5, "Topic title must be at least 5 characters")
    .max(200, "Topic title too long"),
  topic_description: z
    .string()
    .min(20, "Description must be at least 20 characters")
    .max(2000, "Description too long"),
  research_questions: z
    .array(
      z
        .string()
        .min(10, "Each research question must be at least 10 characters")
    )
    .min(1, "At least one research question required")
    .max(10, "Maximum 10 research questions"),
  methodology_summary: z
    .string()
    .min(20, "Methodology summary must be at least 20 characters")
    .max(1000, "Methodology summary too long")
    .optional(),
  supervisor_preferences: z
    .array(z.string().uuid())
    .max(3, "Maximum of 3 preferred supervisors")
    .optional(),
});

// GET - List topics (scoped by role)
export async function GET(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request);
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const studentId = searchParams.get("studentId");

    let query = supabase
      .from("topic_submissions")
      .select(
        `
        id,
        student_id,
        topic_title,
        topic_description,
        research_questions,
        methodology_summary,
        academic_year_id,
        status,
        proposal_status,
        supervisor_id,
        supervisor_approved,
        supervisor_comments,
        hod_approved,
        hod_approved_at,
        hod_comments,
        approved_by,
        created_at,
        updated_at,
        student:users!topic_submissions_student_id_fkey(
          id,
          first_name,
          last_name,
          email,
          student_id,
          department,
          department_id
        ),
        supervisor:users!topic_submissions_supervisor_id_fkey(
          id,
          first_name,
          last_name,
          email
        )
      `
      )
      .order("created_at", { ascending: false });

    // Filter by status if provided
    if (status) {
      query = query.eq("status", status);
    }

    // Filter by student if provided
    if (studentId) {
      query = query.eq("student_id", studentId);
    }

    // Role-based filtering
    const userRole = user.user_metadata?.role || "student";
    
    if (userRole === "student") {
      // Students can only see their own topics
      query = query.eq("student_id", user.id);
    } else if (userRole === "supervisor") {
      // Supervisors can see topics for their assigned students
      const { data: assignments } = await supabase
        .from("supervisor_assignments")
        .select("student_id")
        .eq("supervisor_id", user.id)
        .eq("status", "assigned");

      const studentIds = assignments?.map((a) => a.student_id) || [];
      if (studentIds.length > 0) {
        query = query.in("student_id", studentIds);
      } else {
        // No assigned students, return empty
        return NextResponse.json([]);
      }
    } else if (userRole === "department_head") {
      // Department heads can see topics in their department
      const { data: deptHeadProfile } = await supabase
        .from("users")
        .select("department_id, department")
        .eq("id", user.id)
        .maybeSingle();

      if (deptHeadProfile?.department_id || deptHeadProfile?.department) {
        // Filter by department at application level after fetching
        // RLS will handle the filtering
      }
    }
    // Admin can see all (no additional filter)

    const { data: topics, error } = await query;

    if (error) {
      serverLogger.error("Failed to fetch topics", error, {
        userId: user.id,
        userRole,
      });

      if (error.code === "42P01") {
        return NextResponse.json(
          {
            error: "Topics table does not exist",
            hint: "Please run the create-topic-submissions-schema.sql migration in Supabase SQL Editor",
          },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          error: "Failed to fetch topics",
          details: error.message,
        },
        { status: 500 }
      );
    }

    // Additional filtering for department heads
    if (userRole === "department_head" && topics) {
      const { data: deptHeadProfile } = await supabase
        .from("users")
        .select("department_id, department")
        .eq("id", user.id)
        .maybeSingle();

      if (deptHeadProfile) {
        const filteredTopics = topics.filter((topic: any) => {
          const student = topic.student;
          if (!student) return false;
          
          return (
            (deptHeadProfile.department_id && student.department_id === deptHeadProfile.department_id) ||
            (deptHeadProfile.department && student.department === deptHeadProfile.department)
          );
        });
        return NextResponse.json(filteredTopics);
      }
    }

    return NextResponse.json(topics || []);
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    serverLogger.error("Error in GET topics", error);
    return handleApiError(error, {
      path: "/api/topics",
      operation: "GET",
    });
  }
}

// POST - Submit topic (students only)
export async function POST(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request, "student");

    const body = await request.json();
    const validationResult = topicSubmissionSchema.safeParse(body);

    if (!validationResult.success) {
      const firstError = validationResult.error.errors[0];
      return createValidationError(
        firstError.path.join("."),
        firstError.message
      );
    }

    const validatedData = validationResult.data;

    // Check if student already has a topic submission
    const { data: existingTopic, error: checkError } = await supabase
      .from("topic_submissions")
      .select("id, status")
      .eq("student_id", user.id)
      .maybeSingle();

    if (checkError && checkError.code !== "PGRST116") {
      serverLogger.error("Error checking existing topic", checkError);
      return NextResponse.json(
        { error: "Failed to check existing topic" },
        { status: 500 }
      );
    }

    if (
      existingTopic &&
      ["pending", "revision_requested"].includes(existingTopic.status ?? "")
    ) {
      const { data: updatedTopic, error: updateError } = await supabase
        .from("topic_submissions")
        .update({
          topic_title: sanitizeText(validatedData.topic_title),
          topic_description: sanitizeText(validatedData.topic_description),
          research_questions: validatedData.research_questions.map((q) =>
            sanitizeText(q)
          ),
          methodology_summary: validatedData.methodology_summary
            ? sanitizeText(validatedData.methodology_summary)
            : null,
          status: "pending",
          hod_approved: false,
          hod_comments: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingTopic.id)
        .select()
        .single();

      if (updateError) {
        serverLogger.error("Error updating topic", updateError);
        return NextResponse.json(
          { error: "Failed to update topic submission" },
          { status: 500 }
        );
      }

      return NextResponse.json(updatedTopic, { status: 200 });
    }

    const { data: studentProfile, error: studentProfileError } = await supabase
      .from("users")
      .select("department_id, department, university_id")
      .eq("id", user.id)
      .maybeSingle();

    if (studentProfileError) {
      throw studentProfileError;
    }

    if (!studentProfile?.university_id) {
      throw new Error("Student profile missing university assignment");
    }

    const { data: activeYear, error: yearError } = await supabase
      .from("academic_years")
      .select("id, name, is_active")
      .eq("university_id", studentProfile.university_id)
      .eq("is_active", true)
      .maybeSingle();

    if (yearError) {
      throw yearError;
    }

    if (!activeYear) {
      return NextResponse.json(
        {
          error: "Academic year not configured",
          hint: "Please ensure an academic year is active before submitting topics.",
        },
        { status: 400 }
      );
    }

    const { count: activeTopicCount, error: countError } = await supabase
      .from("topic_submissions")
      .select("id", { count: "exact", head: true })
      .eq("student_id", user.id)
      .eq("academic_year_id", activeYear.id)
      .in("status", ["pending", "revision_requested", "approved"]);

    if (countError) {
      throw countError;
    }

    if ((activeTopicCount ?? 0) >= MAX_ACTIVE_TOPICS) {
      return NextResponse.json(
        {
          error: `You already have ${MAX_ACTIVE_TOPICS} active topic submissions for this academic year`,
        },
        { status: 400 }
      );
    }

    // Create new topic submission
    const { data: newTopic, error: insertError } = await supabase
      .from("topic_submissions")
      .insert({
        student_id: user.id,
        academic_year_id: activeYear.id,
        topic_title: sanitizeText(validatedData.topic_title),
        topic_description: sanitizeText(validatedData.topic_description),
        research_questions: validatedData.research_questions.map((q) =>
          sanitizeText(q)
        ),
        methodology_summary: validatedData.methodology_summary
          ? sanitizeText(validatedData.methodology_summary)
          : null,
        status: "pending",
        proposal_status: "pending",
        supervisor_approved: false,
        hod_approved: false,
      })
      .select()
      .single();

    if (insertError) {
      serverLogger.error("Error creating topic", insertError, {
        userId: user.id,
        errorCode: insertError.code,
        errorMessage: insertError.message,
      });

      if (insertError.code === "42P01") {
        return NextResponse.json(
          {
            error: "Topics table does not exist",
            hint: "Please run the create-topic-submissions-schema.sql migration in Supabase SQL Editor",
          },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          error: "Failed to create topic submission",
          details: insertError.message,
        },
        { status: 500 }
      );
    }

    if (studentProfile) {
      let hodQuery = supabase
        .from("users")
        .select("id")
        .eq("role", "department_head")
        .limit(1);

      if (studentProfile.department_id) {
        hodQuery = hodQuery.eq("department_id", studentProfile.department_id);
      } else if (studentProfile.department) {
        hodQuery = hodQuery.eq("department", studentProfile.department);
      }

      const { data: hod } = await hodQuery.maybeSingle();

      if (hod) {
        await supabase.from("notifications").insert({
          user_id: hod.id,
          title: "New Topic Submission",
          content: `${user.user_metadata?.first_name || "A student"} submitted a topic for review.`,
          notification_type: "info",
          metadata: {
            topic_id: newTopic.id,
            student_id: user.id,
          },
        });
      }
    }

    serverLogger.debug("Topic submission created", {
      topicId: newTopic.id,
      studentId: user.id,
    });

    return NextResponse.json(newTopic, { status: 201 });
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    serverLogger.error("Error in POST topics", error);
    return handleApiError(error, {
      path: "/api/topics",
      operation: "POST",
    });
  }
}

