import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";
import { serverLogger } from "@/lib/logger";

const chapterSubmissionSchema = z.object({
  chapterNumber: z.number().int().min(1).max(10),
  projectId: z.string().uuid().optional(),
  documentId: z.string().uuid(),
  summary: z.string().max(2000).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request, "student");
    const payload = chapterSubmissionSchema.parse(await request.json());

    const targetProjectId = payload.projectId;
    const projectQuery = supabase
      .from("projects")
      .select("id, student_id, supervisor_id, university_id")
      .eq(targetProjectId ? "id" : "student_id", targetProjectId ?? user.id)
      .maybeSingle();

    const { data: project, error: projectError } = await projectQuery;
    if (projectError || !project) {
      return NextResponse.json(
        { error: "Project not found" },
        { status: 404 }
      );
    }

    if (project.student_id !== user.id) {
      return NextResponse.json(
        { error: "You do not own this project" },
        { status: 403 }
      );
    }

    const { data: document, error: documentError } = await supabase
      .from("documents")
      .select("id, project_id")
      .eq("id", payload.documentId)
      .maybeSingle();

    if (documentError || !document) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    if (document.project_id !== project.id) {
      return NextResponse.json(
        { error: "Document does not belong to this project" },
        { status: 403 }
      );
    }

    if (payload.chapterNumber > 1) {
      const { data: previousChapter } = await supabase
        .from("chapter_submissions")
        .select("status")
        .eq("project_id", project.id)
        .eq("chapter_number", payload.chapterNumber - 1)
        .order("version", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!previousChapter || previousChapter.status !== "approved") {
        return NextResponse.json(
          {
            error: "Previous chapter must be approved before submitting the next one",
          },
          { status: 400 }
        );
      }
    }

    const { data: existingChapter } = await supabase
      .from("chapter_submissions")
      .select("id, version")
      .eq("project_id", project.id)
      .eq("chapter_number", payload.chapterNumber)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextVersion = (existingChapter?.version ?? 0) + 1;
    const now = new Date().toISOString();

    const { data: newSubmission, error: insertError } = await supabase
      .from("chapter_submissions")
      .insert({
        project_id: project.id,
        student_id: user.id,
        chapter_number: payload.chapterNumber,
        document_id: payload.documentId,
        version: nextVersion,
        status: "submitted",
        submitted_at: now,
        feedback_summary: payload.summary ?? null,
      })
      .select()
      .maybeSingle();

    if (insertError) {
      serverLogger.error("Failed to insert chapter submission", insertError);
      return NextResponse.json(
        { error: "Unable to submit chapter" },
        { status: 500 }
      );
    }

    await supabase.from("student_stage_progress").upsert(
      {
        student_id: user.id,
        stage: "supervision",
        status: "in_progress",
        percentage: Math.min(90, payload.chapterNumber * 10),
        notes: `Chapter ${payload.chapterNumber} submitted`,
        last_updated: now,
      },
      { onConflict: "student_id,stage" }
    );

    return NextResponse.json({ submission: newSubmission }, { status: 201 });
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
    serverLogger.error("Unexpected error creating chapter submission", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request);
    const role = user.user_metadata?.role ?? "student";
    const params = new URL(request.url).searchParams;
    const status = params.get("status") ?? undefined;
    const chapterNumber = params.get("chapterNumber");
    const projectId = params.get("projectId");

    let query = supabase
      .from("chapter_submissions")
      .select(
        `
        *,
        student:users!chapter_submissions_student_id_fkey(
          id,
          first_name,
          last_name,
          email,
          department_id,
          department
        ),
        project:projects!chapter_submissions_project_id_fkey(
          id,
          student_id,
          supervisor_id
        )
      `
      )
      .order("submitted_at", { ascending: false });

    if (status) {
      query = query.eq("status", status);
    }
    if (chapterNumber) {
      query = query.eq("chapter_number", Number(chapterNumber));
    }
    if (projectId) {
      query = query.eq("project_id", projectId);
    }

    if (role === "student") {
      query = query.eq("student_id", user.id);
    } else if (role === "supervisor") {
      const { data: assignments } = await supabase
        .from("supervisor_assignments")
        .select("student_id")
        .eq("supervisor_id", user.id)
        .eq("status", "assigned");
      const studentIds = assignments?.map((a) => a.student_id) ?? [];
      if (!studentIds.length) {
        return NextResponse.json([]);
      }
      query = query.in("student_id", studentIds);
    } else if (role === "department_head") {
      const { data: hodProfile } = await supabase
        .from("users")
        .select("department_id, department")
        .eq("id", user.id)
        .maybeSingle();

      const result = await query;
      if (result.error) {
        serverLogger.error("Failed to fetch chapters", result.error);
        return NextResponse.json(
          { error: "Failed to fetch chapters" },
          { status: 500 }
        );
      }

      const filtered =
        result.data?.filter((chapter: any) => {
          const departmentMatch =
            (hodProfile?.department_id &&
              chapter.student?.department_id === hodProfile.department_id) ||
            (hodProfile?.department &&
              chapter.student?.department === hodProfile.department);
          return departmentMatch;
        }) ?? [];

      return NextResponse.json(filtered);
    }

    const { data, error } = await query;

    if (error) {
      serverLogger.error("Failed to fetch chapter submissions", error);
      return NextResponse.json(
        { error: "Failed to fetch chapters" },
        { status: 500 }
      );
    }

    return NextResponse.json(data ?? []);
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    serverLogger.error("Unexpected error fetching chapters", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


