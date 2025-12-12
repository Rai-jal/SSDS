import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";
import { serverLogger } from "@/lib/logger";

const studentRegistrationSchema = z.object({
  bio: z.string().min(10, "Tell us a bit more about yourself").max(2000),
  researchInterest: z
    .string()
    .min(10, "Research interest must be at least 10 characters")
    .max(2000),
  experience: z.string().max(2000).optional(),
  transcriptUrl: z.string().url("Provide a valid transcript URL").optional(),
  programmeId: z.string().uuid().optional(),
  facultyId: z.string().uuid().optional(),
});

const eligibilityDecisionSchema = z.object({
  studentId: z.string().uuid(),
  action: z.enum(["approve", "decline"]),
  notes: z.string().max(2000).optional(),
});

const REGISTRATION_STAGE = "registration";

export async function POST(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request, "student");
    const payload = studentRegistrationSchema.parse(await request.json());

    const now = new Date().toISOString();

    // Upsert profile
    const profileData = {
      student_id: user.id,
      bio: payload.bio,
      research_interest: payload.researchInterest,
      experience: payload.experience ?? null,
      transcript_url: payload.transcriptUrl ?? null,
      updated_at: now,
    };

    const { error: profileError } = await supabase.from("student_profiles").upsert(
      {
        ...profileData,
        created_at: now,
      },
      { onConflict: "student_id" }
    );

    if (profileError) {
      serverLogger.error("Failed to upsert student profile", profileError, {
        studentId: user.id,
      });
      return NextResponse.json(
        { error: "Unable to save your profile at this time" },
        { status: 500 }
      );
    }

    // Update user record with stage + programme assignments
    const { data: updatedUser, error: userUpdateError } = await supabase
      .from("users")
      .update({
        programme_id: payload.programmeId ?? undefined,
        faculty_id: payload.facultyId ?? undefined,
        eligibility_status: "pending",
        dissertation_stage: REGISTRATION_STAGE,
        updated_at: now,
      })
      .eq("id", user.id)
      .select(
        "id, first_name, last_name, email, eligibility_status, dissertation_stage, programme_id, faculty_id"
      )
      .maybeSingle();

    if (userUpdateError) {
      serverLogger.error("Failed to update user registration state", userUpdateError, {
        studentId: user.id,
      });
      return NextResponse.json(
        { error: "Unable to update registration state" },
        { status: 500 }
      );
    }

    await supabase.from("student_stage_progress").upsert(
      {
        student_id: user.id,
        stage: REGISTRATION_STAGE,
        status: "in_progress",
        percentage: 50,
        notes: "Registration form submitted",
        last_updated: now,
        created_at: now,
      },
      { onConflict: "student_id,stage" }
    );

    return NextResponse.json(
      {
        message: "Registration submitted. Awaiting HOD approval.",
        profile: profileData,
        user: updatedUser,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.flatten() },
        { status: 422 }
      );
    }
    serverLogger.error("Unexpected error in student registration POST", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request, "department_head");

    const { data: hodProfile, error: hodError } = await supabase
      .from("users")
      .select("department_id, department")
      .eq("id", user.id)
      .maybeSingle();

    if (hodError || !hodProfile) {
      return NextResponse.json(
        { error: "Department head profile missing" },
        { status: 400 }
      );
    }

    if (!hodProfile.department_id && !hodProfile.department) {
      return NextResponse.json(
        { error: "Department head not assigned to a department" },
        { status: 400 }
      );
    }

    let studentQuery = supabase
      .from("users")
      .select(
        "id, first_name, last_name, email, department, department_id, programme_id, faculty_id, eligibility_status, dissertation_stage, created_at"
      )
      .eq("role", "student")
      .eq("eligibility_status", "pending")
      .order("created_at", { ascending: false });

    if (hodProfile.department_id) {
      studentQuery = studentQuery.eq(
        "department_id",
        hodProfile.department_id
      );
    } else {
      studentQuery = studentQuery.eq("department", hodProfile.department);
    }

    const { data: students, error: studentsError } = await studentQuery;

    if (studentsError) {
      serverLogger.error("Failed to fetch pending registrations", studentsError);
      return NextResponse.json(
        { error: "Could not fetch pending registrations" },
        { status: 500 }
      );
    }

    const studentIds = students?.map((s) => s.id) || [];
    let profilesMap = new Map<string, any>();
    if (studentIds.length) {
      const { data: profiles } = await supabase
        .from("student_profiles")
        .select("*")
        .in("student_id", studentIds);
      profiles?.forEach((profile) => profilesMap.set(profile.student_id, profile));
    }

    const response = (students || []).map((student) => ({
      ...student,
      profile: profilesMap.get(student.id) || null,
    }));

    return NextResponse.json({ pending: response });
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    serverLogger.error("Unexpected error fetching registrations", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request, "department_head");
    const payload = eligibilityDecisionSchema.parse(await request.json());
    const now = new Date().toISOString();

    const { data: hodProfile, error: hodError } = await supabase
      .from("users")
      .select("department_id, department")
      .eq("id", user.id)
      .maybeSingle();

    if (hodError || !hodProfile) {
      return NextResponse.json(
        { error: "Department head profile missing" },
        { status: 400 }
      );
    }

    const { data: studentRecord, error: studentError } = await supabase
      .from("users")
      .select("id, department_id, department, eligibility_status")
      .eq("id", payload.studentId)
      .eq("role", "student")
      .maybeSingle();

    if (studentError || !studentRecord) {
      return NextResponse.json(
        { error: "Student not found" },
        { status: 404 }
      );
    }

    const sameDept =
      (hodProfile.department_id &&
        studentRecord.department_id === hodProfile.department_id) ||
      (!hodProfile.department_id &&
        hodProfile.department === studentRecord.department);

    if (!sameDept) {
      return NextResponse.json(
        { error: "Student does not belong to your department" },
        { status: 403 }
      );
    }

    const eligibilityStatus =
      payload.action === "approve" ? "approved" : "declined";
    const dissertationStage =
      payload.action === "approve" ? "proposal" : REGISTRATION_STAGE;

    const { error: userUpdateError } = await supabase
      .from("users")
      .update({
        eligibility_status: eligibilityStatus,
        dissertation_stage: dissertationStage,
        updated_at: now,
      })
      .eq("id", payload.studentId);

    if (userUpdateError) {
      serverLogger.error("Failed to update student eligibility", userUpdateError);
      return NextResponse.json(
        { error: "Could not update eligibility" },
        { status: 500 }
      );
    }

    await supabase
      .from("student_profiles")
      .update({
        eligibility_notes: payload.notes ?? null,
        approved_by: payload.action === "approve" ? user.id : null,
        approved_at: payload.action === "approve" ? now : null,
        updated_at: now,
      })
      .eq("student_id", payload.studentId);

    await supabase.from("student_stage_progress").upsert(
      {
        student_id: payload.studentId,
        stage: REGISTRATION_STAGE,
        status: payload.action === "approve" ? "completed" : "pending",
        percentage: payload.action === "approve" ? 100 : 0,
        notes:
          payload.action === "approve"
            ? "Registration approved"
            : payload.notes || "Registration declined",
        completed_at: payload.action === "approve" ? now : null,
        last_updated: now,
        created_at: now,
      },
      { onConflict: "student_id,stage" }
    );

    await supabase.from("notifications").insert({
      user_id: payload.studentId,
      title:
        payload.action === "approve"
          ? "Registration Approved"
          : "Registration Decision",
      content:
        payload.action === "approve"
          ? "Your registration has been approved. You may proceed to submit your proposal."
          : `Your registration requires changes: ${payload.notes ?? "Please review your submission."}`,
      notification_type: payload.action === "approve" ? "success" : "warning",
    });

    return NextResponse.json({
      message:
        payload.action === "approve"
          ? "Student registration approved"
          : "Student registration declined",
    });
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.flatten() },
        { status: 422 }
      );
    }
    serverLogger.error("Unexpected error in registration PATCH", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


