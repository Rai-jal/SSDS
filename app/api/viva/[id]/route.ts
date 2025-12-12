import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/api-auth";
import { serverLogger } from "@/lib/logger";

const updateVivaSchema = z.object({
  status: z
    .enum(["scheduled", "in_progress", "completed", "cancelled"])
    .optional(),
  scheduledAt: z.string().datetime().optional(),
  location: z.string().max(255).optional(),
  notes: z.string().max(2000).optional(),
});

const scoreSchema = z.object({
  projectId: z.string().uuid(),
  score: z.number().min(0).max(100),
  remarks: z.string().max(2000).optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user, supabase } = await requireAuth(request, "department_head");
    const payload = updateVivaSchema.parse(await request.json());

    const { data: viva, error: fetchError } = await supabase
      .from("viva_events")
      .select("id, project_id")
      .eq("id", params.id)
      .maybeSingle();

    if (fetchError || !viva) {
      return NextResponse.json({ error: "Viva not found" }, { status: 404 });
    }

    const { error: updateError } = await supabase
      .from("viva_events")
      .update({
        status: payload.status ?? undefined,
        scheduled_at: payload.scheduledAt ?? undefined,
        location: payload.location ?? undefined,
        notes: payload.notes ?? undefined,
        updated_at: new Date().toISOString(),
      })
      .eq("id", params.id);

    if (updateError) {
      serverLogger.error("Failed to update viva", updateError);
      return NextResponse.json(
        { error: "Unable to update viva event" },
        { status: 500 }
      );
    }

    return NextResponse.json({ message: "Viva updated" });
  } catch (error) {
    if (error instanceof NextResponse) return error;
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.flatten() },
        { status: 422 }
      );
    }
    serverLogger.error("Unexpected error updating viva", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user, supabase } = await requireAuth(request);
    const role = user.user_metadata?.role ?? "student";

    if (!["supervisor", "department_head", "admin"].includes(role)) {
      return NextResponse.json(
        { error: "Only supervisors, HODs, or admins can record viva scores" },
        { status: 403 }
      );
    }

    const payload = scoreSchema.parse(await request.json());

    const { data: viva, error: vivaError } = await supabase
      .from("viva_events")
      .select("id, project_id, project:projects!viva_events_project_id_fkey(supervisor_id)")
      .eq("id", params.id)
      .maybeSingle();

    if (vivaError || !viva) {
      return NextResponse.json({ error: "Viva event not found" }, { status: 404 });
    }

    if (role === "supervisor" && viva.project?.supervisor_id !== user.id) {
      return NextResponse.json(
        { error: "You are not assigned to this project" },
        { status: 403 }
      );
    }

    const { data: scoreRow, error: insertError } = await supabase
      .from("viva_scores")
      .insert({
        viva_event_id: viva.id,
        evaluator_id: user.id,
        score: payload.score,
        remarks: payload.remarks ?? null,
      })
      .select()
      .maybeSingle();

    if (insertError) {
      serverLogger.error("Failed to record viva score", insertError);
      return NextResponse.json(
        { error: "Unable to record viva score" },
        { status: 500 }
      );
    }

    return NextResponse.json({ score: scoreRow }, { status: 201 });
  } catch (error) {
    if (error instanceof NextResponse) return error;
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.flatten() },
        { status: 422 }
      );
    }
    serverLogger.error("Unexpected error recording viva score", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}


