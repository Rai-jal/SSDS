import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { handleApiError } from "@/lib/api-errors";

const parseJson = async (req: NextRequest) => {
  try {
    return await req.json();
  } catch {
    return {};
  }
};

export async function GET(request: NextRequest) {
  try {
    const { supabase } = await requireAuth(request, "admin");
    const { searchParams } = new URL(request.url);
    const departmentId = searchParams.get("departmentId");

    let query = supabase
      .from("programmes")
      .select(
        `
        id,
        name,
        code,
        description,
        department_id,
        created_at
      `
      )
      .order("name", { ascending: true });

    if (departmentId) {
      query = query.eq("department_id", departmentId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json(data ?? []);
  } catch (error) {
    return handleApiError(error, {
      path: "/api/admin/programmes",
      operation: "GET",
    });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase } = await requireAuth(request, "admin");
    const body = await parseJson(request);
    const { id, name, code, description, department_id } = body || {};

    if (!name || !department_id) {
      return NextResponse.json(
        { error: "Name and department_id are required" },
        { status: 400 }
      );
    }

    if (!id || typeof id !== "string") {
      return NextResponse.json(
        { error: "Programme ID is required" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("programmes")
      .insert({
        id,
        name,
        code: code || null,
        description: description || null,
        department_id,
      })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    return handleApiError(error, {
      path: "/api/admin/programmes",
      operation: "POST",
    });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { supabase } = await requireAuth(request, "admin");
    const body = await parseJson(request);
    const { id, name, code, description, department_id } = body || {};

    if (!id) {
      return NextResponse.json(
        { error: "Programme id is required" },
        { status: 400 }
      );
    }

    const updates: Record<string, any> = {};
    if (name !== undefined) updates.name = name;
    if (code !== undefined) updates.code = code || null;
    if (description !== undefined) updates.description = description || null;
    if (department_id !== undefined) updates.department_id = department_id;

    const { data, error } = await supabase
      .from("programmes")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    return handleApiError(error, {
      path: "/api/admin/programmes",
      operation: "PATCH",
    });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { supabase } = await requireAuth(request, "admin");
    const body = await parseJson(request);
    const { id } = body || {};

    if (!id) {
      return NextResponse.json(
        { error: "Programme id is required" },
        { status: 400 }
      );
    }

    const { error } = await supabase.from("programmes").delete().eq("id", id);
    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, {
      path: "/api/admin/programmes",
      operation: "DELETE",
    });
  }
}


