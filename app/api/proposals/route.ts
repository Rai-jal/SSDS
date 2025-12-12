import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";
import { serverLogger } from "@/lib/logger";
import { sanitizeText } from "@/lib/sanitize";

const proposalSchema = z.object({
  title: z.string().min(10).max(500),
  abstract: z.string().min(50).max(4000),
  problemStatement: z.string().min(50).max(4000),
  objectives: z.array(z.string().min(10)).min(1).max(10),
  methodology: z.string().min(50).max(4000),
  keywords: z.array(z.string().min(3).max(50)).max(8),
});

const reviewSchema = z.object({
  action: z.enum(["approve", "reject", "modifications"]),
  comments: z.string().max(4000).optional(),
  assignedSupervisorId: z.string().uuid().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request, "student");
    const payload = proposalSchema.parse(await request.json());

    const { data: studentRecord, error: studentError } = await supabase
      .from("users")
      .select("id, eligibility_status, dissertation_stage, department_id, department, university_id")
      .eq("id", user.id)
      .maybeSingle();

    if (studentError || !studentRecord) {
      return NextResponse.json(
        { error: "Student profile missing" },
        { status: 400 }
      );
    }

    if (studentRecord.eligibility_status !== "approved") {
      return NextResponse.json(
        { error: "Registration pending approval. Complete registration first." },
        { status: 403 }
      );
    }

    const sanitizedProposal = {
      student_id: user.id,
      department_id: studentRecord.department_id,
      abstract: sanitizeText(payload.abstract),
      title: sanitizeText(payload.title),
      problem_statement: sanitizeText(payload.problemStatement),
      objectives: payload.objectives.map((o) => sanitizeText(o)),
      methodology: sanitizeText(payload.methodology),
      keywords: payload.keywords.map((k) => sanitizeText(k)),
      status: "submitted",
      version: 1,
    };

    const { data: existingProposal } = await supabase
      .from("topic_proposals")
      .select("id, status, version")
      .eq("student_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    let proposalResult;
    if (existingProposal && ["submitted", "under_review", "modification_requested"].includes(existingProposal.status ?? "")) {
      const { data, error } = await supabase
        .from("topic_proposals")
        .update({
          ...sanitizedProposal,
          version: (existingProposal.version ?? 1) + 1,
          status: "submitted",
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingProposal.id)
        .select()
        .maybeSingle();

      if (error) {
        serverLogger.error("Failed to update proposal", error);
        return NextResponse.json(
          { error: "Unable to resubmit proposal" },
          { status: 500 }
        );
      }
      proposalResult = data;
    } else {
      const { data, error } = await supabase
        .from("topic_proposals")
        .insert({
          ...sanitizedProposal,
          university_id: studentRecord.university_id,
        })
        .select()
        .maybeSingle();

      if (error) {
        serverLogger.error("Failed to create proposal", error);
        return NextResponse.json(
          { error: "Unable to submit proposal" },
          { status: 500 }
        );
      }
      proposalResult = data;
    }

    await supabase.from("student_stage_progress").upsert(
      {
        student_id: user.id,
        stage: "proposal",
        status: "in_progress",
        percentage: 50,
        notes: "Proposal submitted",
        last_updated: new Date().toISOString(),
      },
      { onConflict: "student_id,stage" }
    );

    return NextResponse.json({ proposal: proposalResult }, { status: 201 });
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
    serverLogger.error("Unexpected error creating proposal", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request);
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const studentId = searchParams.get("studentId");

    const role = user.user_metadata?.role ?? "student";

    let query = supabase
      .from("topic_proposals")
      .select(
        `
        *,
        student:users!topic_proposals_student_id_fkey(
          id,
          first_name,
          last_name,
          email,
          department_id,
          department
        ),
        assigned_supervisor:users!topic_proposals_assigned_supervisor_id_fkey(
          id,
          first_name,
          last_name,
          email
        )
      `
      )
      .order("created_at", { ascending: false });

    if (status) {
      query = query.eq("status", status);
    }
    if (studentId) {
      query = query.eq("student_id", studentId);
    }

    if (role === "student") {
      query = query.eq("student_id", user.id);
    } else if (role === "supervisor") {
      query = query.eq("assigned_supervisor_id", user.id);
    } else if (role === "department_head") {
      const { data: hodProfile } = await supabase
        .from("users")
        .select("department_id, department")
        .eq("id", user.id)
        .maybeSingle();
      if (hodProfile?.department_id) {
        query = query.eq("department_id", hodProfile.department_id);
      } else if (hodProfile?.department) {
        query = query.eq("department", hodProfile.department);
      }
    }

    const { data, error } = await query;
    if (error) {
      serverLogger.error("Failed to fetch proposals", error);
      return NextResponse.json(
        { error: "Failed to fetch proposals" },
        { status: 500 }
      );
    }

    return NextResponse.json(data ?? []);
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    serverLogger.error("Unexpected error fetching proposals", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request, "department_head");
    const payload = reviewSchema.parse(await request.json());
    const proposalId = new URL(request.url).searchParams.get("proposalId");

    if (!proposalId) {
      return NextResponse.json(
        { error: "proposalId is required" },
        { status: 400 }
      );
    }

    const { data: proposal, error: proposalError } = await supabase
      .from("topic_proposals")
      .select("*, student:users!topic_proposals_student_id_fkey(id, department_id, department)")
      .eq("id", proposalId)
      .maybeSingle();

    if (proposalError || !proposal) {
      return NextResponse.json(
        { error: "Proposal not found" },
        { status: 404 }
      );
    }

    const { data: hodProfile } = await supabase
      .from("users")
      .select("department_id, department")
      .eq("id", user.id)
      .maybeSingle();

    if (!hodProfile) {
      return NextResponse.json(
        { error: "HOD profile missing" },
        { status: 400 }
      );
    }

    const student = proposal.student;
    const sameDept =
      (hodProfile.department_id && student?.department_id === hodProfile.department_id) ||
      (!hodProfile.department_id && student?.department === hodProfile.department);

    if (!sameDept) {
      return NextResponse.json(
        { error: "Proposal not in your department" },
        { status: 403 }
      );
    }

    const now = new Date().toISOString();
    const updatePayload: Record<string, unknown> = {
      hod_comments: payload.comments ?? null,
      updated_at: now,
    };

    if (payload.action === "approve") {
      updatePayload.status = "hod_approved";
      updatePayload.hod_approved_at = now;
      updatePayload.hod_approved = true;
    } else if (payload.action === "reject") {
      updatePayload.status = "rejected";
      updatePayload.hod_approved = false;
    } else {
      updatePayload.status = "modification_requested";
      updatePayload.hod_approved = false;
    }

    if (payload.assignedSupervisorId) {
      const { data: supervisorCheck, error: supervisorError } = await supabase
        .from("users")
        .select("id, role, department_id, department")
        .eq("id", payload.assignedSupervisorId)
        .maybeSingle();
      if (supervisorError || !supervisorCheck || supervisorCheck.role !== "supervisor") {
        return NextResponse.json(
          { error: "Supervisor not found" },
          { status: 404 }
        );
      }
      updatePayload.assigned_supervisor_id = payload.assignedSupervisorId;
    }

    const { data: updatedProposal, error: updateError } = await supabase
      .from("topic_proposals")
      .update(updatePayload)
      .eq("id", proposalId)
      .select()
      .maybeSingle();

    if (updateError) {
      serverLogger.error("Failed to update proposal decision", updateError);
      return NextResponse.json(
        { error: "Failed to apply decision" },
        { status: 500 }
      );
    }

    await supabase.from("notifications").insert({
      user_id: proposal.student_id,
      title:
        payload.action === "approve"
          ? "Proposal Approved"
          : payload.action === "reject"
          ? "Proposal Rejected"
          : "Proposal Needs Modifications",
      content:
        payload.comments ||
        (payload.action === "approve"
          ? "Proceed to chapter submissions."
          : payload.action === "reject"
          ? "Your proposal was rejected."
          : "Please revise your proposal and resubmit."),
      notification_type:
        payload.action === "approve"
          ? "success"
          : payload.action === "reject"
          ? "error"
          : "warning",
      metadata: { proposal_id: proposal.id },
    });

    if (payload.action === "approve") {
      await supabase.from("student_stage_progress").upsert(
        {
          student_id: proposal.student_id,
          stage: "proposal",
          status: "completed",
          percentage: 100,
          completed_at: now,
          last_updated: now,
          notes: "Proposal approved by HOD",
        },
        { onConflict: "student_id,stage" }
      );
    }

    return NextResponse.json({ proposal: updatedProposal });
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
    serverLogger.error("Unexpected error in proposal review PATCH", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


