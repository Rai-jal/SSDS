import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";
import { serverLogger } from "@/lib/logger";

const archiveSchema = z.object({
  projectId: z.string().uuid(),
  documentId: z.string().uuid().optional(),
  keywords: z.array(z.string()).max(10).optional(),
  accessLevel: z.enum(["private", "internal", "public"]).optional(),
  notes: z.string().max(2000).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth(request, "admin");
    const payload = archiveSchema.parse(await request.json());

    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("id, academic_year_id")
      .eq("id", payload.projectId)
      .maybeSingle();

    if (projectError || !project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const { data: archiveRecord, error: insertError } = await supabase
      .from("thesis_archive")
      .insert({
        project_id: project.id,
        academic_year_id: project.academic_year_id ?? null,
        document_id: payload.documentId ?? null,
        archived_by: user.id,
        keywords: payload.keywords ?? [],
        access_level: payload.accessLevel ?? "internal",
        notes: payload.notes ?? null,
      })
      .select()
      .maybeSingle();

    if (insertError) {
      serverLogger.error("Failed to archive thesis", insertError);
      return NextResponse.json(
        { error: "Unable to archive thesis" },
        { status: 500 }
      );
    }

    return NextResponse.json({ archive: archiveRecord }, { status: 201 });
  } catch (error) {
    if (error instanceof NextResponse) return error;
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.flatten() },
        { status: 422 }
      );
    }
    serverLogger.error("Unexpected error archiving thesis", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { supabase } = await requireAuth(request, "admin");
    const searchParams = new URL(request.url).searchParams;
    const limit = Number(searchParams.get("limit") ?? 20);

    const { data, error } = await supabase
      .from("thesis_archive")
      .select(
        `
        *,
        project:projects!thesis_archive_project_id_fkey(
          id,
          title,
          student:users!projects_student_id_fkey(
            first_name,
            last_name,
            email
          )
        )
      `
      )
      .order("archived_at", { ascending: false })
      .limit(limit);

    if (error) {
      serverLogger.error("Failed to fetch archive", error);
      return NextResponse.json(
        { error: "Failed to load archive records" },
        { status: 500 }
      );
    }

    return NextResponse.json(data ?? []);
  } catch (error) {
    if (error instanceof NextResponse) return error;
    serverLogger.error("Unexpected error fetching archive", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}


