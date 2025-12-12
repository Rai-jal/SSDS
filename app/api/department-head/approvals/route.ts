import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { serverLogger } from "@/lib/logger";
import { z } from "zod";

const approvalSchema = z.object({
  requestType: z.enum(["document", "proposal"]),
  documentId: z.string().uuid().optional(),
  proposalId: z.string().uuid().optional(),
  type: z.enum(["proposal", "chapter", "final"]).optional(),
  action: z.enum(["approve", "reject"]).optional(),
  comments: z.string().optional(),
});

/**
 * POST /api/department-head/approvals
 * Approve or reject student submissions (proposals, chapters, final submissions)
 */
export async function POST(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request, "department_head");

    const body = await request.json();
    const validatedData = approvalSchema.parse(body);

    // Get department head's department
    const { data: deptHeadProfile, error: profileError } = await supabase
      .from("users")
      .select("department_id, department, university_id")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !deptHeadProfile) {
      return NextResponse.json(
        { error: "Failed to fetch department head profile" },
        { status: 500 }
      );
    }

    if (validatedData.requestType === "proposal") {
      if (!validatedData.proposalId || !validatedData.action) {
        return NextResponse.json(
          { error: "proposalId and action are required for proposal decisions" },
          { status: 400 }
        );
      }

      const { data: proposal, error: proposalError } = await supabase
        .from("topic_proposals")
        .select(
          `
          id,
          student_id,
          status,
          assigned_supervisor_id,
          student:users!topic_proposals_student_id_fkey(department_id, department)
        `
        )
        .eq("id", validatedData.proposalId)
        .maybeSingle();

      if (proposalError || !proposal) {
        return NextResponse.json(
          { error: "Proposal not found" },
          { status: 404 }
        );
      }

      const student = proposal.student as any;
      const studentInDept =
        (deptHeadProfile.department_id &&
          student?.department_id === deptHeadProfile.department_id) ||
        (deptHeadProfile.department &&
          student?.department === deptHeadProfile.department);

      if (!studentInDept) {
        return NextResponse.json(
          { error: "Proposal is not from a student in your department" },
          { status: 403 }
        );
      }

      const now = new Date().toISOString();
      const decisionPayload = {
        status: validatedData.action === "approve" ? "hod_approved" : "rejected",
        hod_approved: validatedData.action === "approve",
        hod_approved_at:
          validatedData.action === "approve" ? now : null,
        hod_comments: validatedData.comments || null,
        updated_at: now,
      };

      const { error: proposalUpdateError } = await supabase
        .from("topic_proposals")
        .update(decisionPayload)
        .eq("id", proposal.id);

      if (proposalUpdateError) {
        serverLogger.error("Failed to update proposal decision", proposalUpdateError);
        return NextResponse.json(
          { error: "Failed to update proposal decision" },
          { status: 500 }
        );
      }

      await supabase.from("notifications").insert({
        user_id: proposal.student_id,
        title:
          validatedData.action === "approve"
            ? "Proposal Approved"
            : "Proposal Rejected",
        content:
          validatedData.comments ||
          (validatedData.action === "approve"
            ? "Your proposal has been approved. Continue to chapter submissions."
            : "Your proposal was rejected. Please review the comments and resubmit."),
        notification_type:
          validatedData.action === "approve" ? "success" : "warning",
      });

      return NextResponse.json(
        {
          message:
            validatedData.action === "approve"
              ? "Proposal approved successfully"
              : "Proposal rejected",
          proposalId: proposal.id,
        },
        { status: 200 }
      );
    }

    if (!validatedData.documentId || !validatedData.type || !validatedData.action) {
      return NextResponse.json(
        { error: "Document approvals require documentId, type, and action" },
        { status: 400 }
      );
    }

    const { data: document, error: docError } = await supabase
      .from("documents")
      .select(
        `
        id,
        project_id,
        type,
        status,
        project:projects!documents_project_id_fkey(
          id,
          student_id,
          supervisor_id,
          student:users!projects_student_id_fkey(department_id, department)
        )
      `
      )
      .eq("id", validatedData.documentId)
      .single();

    if (docError || !document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    // Verify document is in same department
    const project = document.project as any;
    const student = project?.student as any;

    if (!student) {
      return NextResponse.json(
        { error: "Student information not found" },
        { status: 404 }
      );
    }

    const studentInDept =
      (deptHeadProfile.department_id &&
        student.department_id === deptHeadProfile.department_id) ||
      (deptHeadProfile.department &&
        student.department === deptHeadProfile.department);

    if (!studentInDept) {
      return NextResponse.json(
        { error: "Document is not from a student in your department" },
        { status: 403 }
      );
    }

    // Update document status
    const newStatus =
      validatedData.action === "approve" ? "approved" : "rejected";
    const { data: updatedDocument, error: updateError } = await supabase
      .from("documents")
      .update({
        status: newStatus,
        hod_approved: validatedData.action === "approve",
        hod_approved_at:
          validatedData.action === "approve" ? new Date().toISOString() : null,
        hod_comments: validatedData.comments || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", validatedData.documentId)
      .select()
      .single();

    if (updateError) {
      serverLogger.error("Error updating document approval", updateError);
      return NextResponse.json(
        { error: "Failed to update document approval" },
        { status: 500 }
      );
    }

    // Update progress stage if approved
    if (validatedData.action === "approve" && project?.id) {
      let stage = "";
      if (validatedData.type === "proposal") {
        stage = "proposal";
      } else if (validatedData.type === "chapter") {
        stage = "chapter_submission";
      } else if (validatedData.type === "final") {
        stage = "final_review";
      }

      if (stage) {
        // Update or create progress stage
        await supabase.from("progress_stages").upsert(
          {
            project_id: project.id,
            student_id: project.student_id,
            stage: stage,
            status: "completed",
            percentage: validatedData.type === "final" ? 100 : undefined,
            completed_at: new Date().toISOString(),
            last_updated: new Date().toISOString(),
          },
          {
            onConflict: "project_id,stage",
          }
        );
      }
    }

    // Create notification
    await supabase.from("notifications").insert({
      user_id: project.student_id,
      title:
        validatedData.action === "approve"
          ? `${
              validatedData.type.charAt(0).toUpperCase() +
              validatedData.type.slice(1)
            } Approved`
          : `${
              validatedData.type.charAt(0).toUpperCase() +
              validatedData.type.slice(1)
            } Rejected`,
      content:
        validatedData.action === "approve"
          ? `Your ${validatedData.type} has been approved by the department head.`
          : `Your ${validatedData.type} has been rejected. ${
              validatedData.comments || ""
            }`,
      notification_type:
        validatedData.action === "approve" ? "success" : "warning",
    });

    return NextResponse.json(
      {
        document: updatedDocument,
        message:
          validatedData.action === "approve"
            ? "Document approved successfully"
            : "Document rejected",
      },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }
    serverLogger.error("Error in approval endpoint", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/department-head/approvals
 * Get pending approvals for department head
 */
export async function GET(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request, "department_head");

    // Get department head's department
    const { data: deptHeadProfile, error: profileError } = await supabase
      .from("users")
      .select("department_id, department, university_id")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !deptHeadProfile) {
      return NextResponse.json(
        { error: "Failed to fetch department head profile" },
        { status: 500 }
      );
    }

    if (!deptHeadProfile.department_id && !deptHeadProfile.department) {
      return NextResponse.json({
        pending: [],
        warning: "No department assigned.",
      });
    }

    // Get all students in department
    let studentsQuery = supabase
      .from("users")
      .select("id")
      .eq("role", "student")
      .eq("is_active", true);

    if (deptHeadProfile.department_id) {
      studentsQuery = studentsQuery.eq(
        "department_id",
        deptHeadProfile.department_id
      );
    } else if (deptHeadProfile.department) {
      studentsQuery = studentsQuery.eq(
        "department",
        deptHeadProfile.department
      );
    }

    const { data: students } = await studentsQuery;
    const studentIds = students?.map((s) => s.id) || [];

    if (studentIds.length === 0) {
      return NextResponse.json({
        pending: [],
      });
    }

    // Get projects for these students
    const { data: projects } = await supabase
      .from("projects")
      .select("id, student_id")
      .in("student_id", studentIds);

    const projectIds = projects?.map((p) => p.id) || [];

    if (projectIds.length === 0) {
      return NextResponse.json({
        pending: [],
      });
    }

    // Get documents pending HOD approval (supervisor approved but not HOD approved)
    const { data: documents, error: docsError } = await supabase
      .from("documents")
      .select(
        `
        id,
        project_id,
        type,
        title,
        status,
        supervisor_approved,
        hod_approved,
        created_at,
        project:projects!documents_project_id_fkey(
          id,
          student_id,
          student:users!projects_student_id_fkey(id, first_name, last_name, email, student_id)
        )
      `
      )
      .in("project_id", projectIds)
      .eq("supervisor_approved", true)
      .is("hod_approved", null)
      .in("type", ["proposal", "chapter", "final"])
      .order("created_at", { ascending: false });

    if (docsError) {
      serverLogger.error("Error fetching pending approvals", docsError);
      return NextResponse.json(
        { error: "Failed to fetch pending approvals" },
        { status: 500 }
      );
    }

    const { data: proposals } = await supabase
      .from("topic_proposals")
      .select(
        `
        id,
        student_id,
        title,
        status,
        hod_approved,
        created_at,
        student:users!topic_proposals_student_id_fkey(
          id,
          first_name,
          last_name,
          email,
          student_id
        )
      `
      )
      .eq("status", "submitted")
      .eq("department_id", deptHeadProfile.department_id ?? null);

    return NextResponse.json({
      pendingDocuments: documents || [],
      pendingProposals: proposals || [],
      totalDocuments: documents?.length || 0,
      totalProposals: proposals?.length || 0,
    });
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    serverLogger.error("Error fetching pending approvals", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
