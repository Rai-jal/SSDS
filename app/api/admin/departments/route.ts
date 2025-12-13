import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { requireAuth } from "@/lib/api-auth";
import { handleApiError } from "@/lib/api-errors";
import { serverLogger } from "@/lib/logger";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

function getServiceSupabase() {
  if (!supabaseUrl || !serviceRoleKey) {
    serverLogger.error("Supabase service credentials missing", {
      hasUrl: Boolean(supabaseUrl),
      hasServiceKey: Boolean(serviceRoleKey),
    });
    throw new Error("Server configuration error: missing Supabase credentials");
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await requireAuth(request, "admin");

    const { data: adminProfile } = await supabase
      .from("users")
      .select("university_id")
      .eq("id", user.id)
      .maybeSingle();

    const universityId =
      adminProfile?.university_id || user.user_metadata?.university_id || null;

    let query = supabase
      .from("departments")
      .select(
        `
        id,
        name,
        code,
        description,
        created_at,
        university_id,
        head:users!departments_head_id_fkey(
          id,
          first_name,
          last_name,
          email
        )
      `
      )
      .order("name", { ascending: true });

    if (universityId) {
      query = query.eq("university_id", universityId);
    }

    const { data, error } = await query;

    if (error) {
      throw error;
    }

    return NextResponse.json(data ?? []);
  } catch (error) {
    return handleApiError(error, {
      path: "/api/admin/departments",
      operation: "GET",
    });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase, user } = await requireAuth(request, "admin");
    const body = await request.json();
    const { id, name, code, description, head_email } = body || {};
    const supabaseAdmin = getServiceSupabase();

    if (!name || typeof name !== "string") {
      return NextResponse.json(
        { error: "Name is required" },
        { status: 400 }
      );
    }

    if (!id || typeof id !== "string") {
      return NextResponse.json(
        { error: "Department ID is required" },
        { status: 400 }
      );
    }

    let headId: string | null = null;
    if (head_email) {
      const { data: headUser, error: headErr } = await supabaseAdmin
        .from("users")
        .select("id")
        .eq("email", head_email)
        .maybeSingle();
      if (headErr) {
        serverLogger.error("Unable to look up head email", headErr, {
          head_email,
          userId: user.id,
        });
        return NextResponse.json(
          {
            error: "Unable to look up head email. Check permissions and try again.",
            details: headErr.message,
          },
          { status: 400 }
        );
      }
      if (!headUser?.id) {
        return NextResponse.json(
          { error: "Department head email not found. Create the user first." },
          { status: 400 }
        );
      }
      headId = headUser.id;
    }

    const { data: adminProfile } = await supabase
      .from("users")
      .select("university_id")
      .eq("id", user.id)
      .maybeSingle();

    const universityId =
      adminProfile?.university_id || user.user_metadata?.university_id || null;

    if (!universityId) {
      return NextResponse.json(
        {
          error:
            "Admin user has no university assigned. Please set university_id on your profile.",
        },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("departments")
      .insert({
        id,
        name,
        code: code || null,
        description: description || null,
        head_id: headId,
        university_id: universityId,
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    return handleApiError(error, {
      path: "/api/admin/departments",
      operation: "POST",
    });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireAuth(request, "admin");
    const supabaseAdmin = getServiceSupabase();
    const body = await request.json();
    const { id, name, code, description, head_email } = body || {};

    if (!id) {
      return NextResponse.json(
        { error: "Department id is required" },
        { status: 400 }
      );
    }

    let headId: string | null | undefined = undefined;
    if (head_email !== undefined) {
      if (head_email === null || head_email === "") {
        headId = null;
      } else {
        const { data: headUser, error: headErr } = await supabaseAdmin
          .from("users")
          .select("id")
          .eq("email", head_email)
          .maybeSingle();
        if (headErr) throw headErr;
        headId = headUser?.id ?? null;
      }
    }

    const updatePayload: Record<string, any> = {};
    if (name !== undefined) updatePayload.name = name;
    if (code !== undefined) updatePayload.code = code || null;
    if (description !== undefined) updatePayload.description = description || null;
    if (headId !== undefined) updatePayload.head_id = headId;

    const { data, error } = await supabaseAdmin
      .from("departments")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error) {
    return handleApiError(error, {
      path: "/api/admin/departments",
      operation: "PATCH",
    });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await requireAuth(request, "admin");
    const supabaseAdmin = getServiceSupabase();
    const body = await request.json().catch(() => ({}));
    const id = body?.id;

    if (!id) {
      return NextResponse.json(
        { error: "Department id is required" },
        { status: 400 }
      );
    }

    const { error } = await supabaseAdmin.from("departments").delete().eq("id", id);
    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, {
      path: "/api/admin/departments",
      operation: "DELETE",
    });
  }
}


