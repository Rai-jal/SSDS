import { type NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import { requirePermission } from "@/lib/rbac";
import { serverLogger } from "@/lib/logger";
import { db } from "@/lib/database-service";
import {
  handleApiError,
  createValidationError,
  createForbiddenError,
} from "@/lib/api-errors";
import { z } from "zod";

const jsonUploadSchema = z.object({
  title: z.string().min(1).max(255),
  storagePath: z.string(),
  documentType: z
    .enum(["topic", "proposal", "chapter", "final", "other"])
    .default("other"),
  chapterNumber: z.number().int().min(1).max(10).optional(),
  versionComment: z.string().max(300).optional(),
  replaceDocumentId: z.string().uuid().optional(),
});

const DOCUMENT_BUCKET = "documents";

async function verifyProjectAccess(
  supabase: any,
  projectId: string,
  userId: string,
  userRole: string
) {
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select(
      `
      id,
      student_id,
      supervisor_id,
      student:users!projects_student_id_fkey(department_id, department)
    `
    )
    .eq("id", projectId)
    .maybeSingle();

  if (projectError) {
    throw projectError;
  }

  if (!project) {
    return { project: null, accessible: false };
  }

  if (userRole === "admin") {
    return { project, accessible: true };
  }

  if (userRole === "department_head") {
    const { data: profile } = await supabase
      .from("users")
      .select("department_id, department")
      .eq("id", userId)
      .maybeSingle();

    if (
      profile &&
      ((profile.department_id &&
        project.student?.department_id === profile.department_id) ||
        (profile.department &&
          project.student?.department === profile.department))
    ) {
      return { project, accessible: true };
    }
  }

  const accessible =
    project.student_id === userId || project.supervisor_id === userId;

  return { project, accessible };
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const projectId = params.id;
    const { supabase } = await requireAuth(request);
    const { user } = await requirePermission(request, "documents", "read");

    const { project, accessible } = await verifyProjectAccess(
      supabase,
      projectId,
      user.id,
      user.user_metadata?.role || "student"
    );

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    if (!accessible) {
      throw createForbiddenError("You cannot view documents for this project");
    }

    const { data: documents, error: documentsError } = await supabase
      .from("documents")
      .select(`
        id,
        title,
        document_type,
        chapter_number,
        file_name,
        file_path,
        metadata,
        version_count,
        latest_version_id,
        created_at,
        updated_at,
        uploaded_by:users!documents_uploaded_by_fkey(id, first_name, last_name, email)
      `)
      .eq("project_id", projectId)
      .order("created_at", { ascending: false });

    if (documentsError) {
      throw documentsError;
    }

    const documentIds = (documents || []).map((doc: any) => doc.id);
    let versionsMap: Record<string, any[]> = {};

    if (documentIds.length > 0) {
      const { data: versions, error: versionsError } = await supabase
        .from("document_versions")
        .select(
          `
          id,
          document_id,
          version_number,
          uploaded_by,
          version_comment,
          created_at,
          storage_path,
          uploader:users!document_versions_uploaded_by_fkey(id, first_name, last_name)
        `
        )
        .in("document_id", documentIds)
        .order("version_number", { ascending: false });

      if (versionsError) {
        throw versionsError;
      }

      versionsMap = (versions || []).reduce(
        (acc: Record<string, any[]>, version: any) => {
          if (!acc[version.document_id]) {
            acc[version.document_id] = [];
          }
          acc[version.document_id].push(version);
          return acc;
        },
        {}
      );
    }

    const documentsWithVersions = (documents || []).map((doc: any) => ({
      ...doc,
      versions: versionsMap[doc.id] || [],
    }));

    return NextResponse.json(documentsWithVersions);
  } catch (error) {
    if (error instanceof NextResponse) {
      return error;
    }
    return handleApiError(error, {
      path: `/api/projects/${params.id}/documents`,
      operation: "GET",
    });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const projectId = params.id;
    const { user, supabase } = await requireAuth(request);
    await requirePermission(request, "documents", "create");

    const { project, accessible } = await verifyProjectAccess(
      supabase,
      projectId,
      user.id,
      user.user_metadata?.role || "student"
    );

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    if (!accessible) {
      throw createForbiddenError("You cannot upload to this project");
    }

    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      return handleMultipartUpload(request, supabase, projectId, user.id);
    }

    const payload = jsonUploadSchema.parse(await request.json());
    return handleJsonUpload(payload, supabase, projectId, user.id);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const firstError = error.errors[0];
      return createValidationError(
        firstError.path.join("."),
        firstError.message
      );
    }

    if (error instanceof NextResponse) {
      return error;
    }

    return handleApiError(error, {
      path: `/api/projects/${params.id}/documents`,
      operation: "upload",
    });
  }
}

async function handleMultipartUpload(
  request: NextRequest,
  supabase: any,
  projectId: string,
  userId: string
) {
  const formData = await request.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const title = (formData.get("title") as string) || file.name;
  const documentType =
    (formData.get("documentType") as string) || "other";
  const chapterNumberRaw = formData.get("chapterNumber");
  const chapterNumber = chapterNumberRaw
    ? Number(chapterNumberRaw)
    : undefined;
  const versionComment = (formData.get("versionComment") as string) || null;
  const replaceDocumentId = formData.get("replaceDocumentId") as
    | string
    | null;

  const maxSize = 20 * 1024 * 1024;
  if (file.size > maxSize) {
    return NextResponse.json(
      { error: "File size exceeds 20MB limit" },
      { status: 400 }
    );
  }

  const document = await db.uploadDocument(file, projectId, userId);

  await supabase
    .from("documents")
    .update({
      title,
      document_type: documentType,
      chapter_number: chapterNumber ?? null,
      version_count: 1,
    })
    .eq("id", document.id);

  const { data: version } = await supabase
    .from("document_versions")
    .insert({
      document_id: document.id,
      version_number: 1,
      uploaded_by: userId,
      storage_path: document.file_path,
      version_comment: versionComment,
    })
    .select()
    .single();

  await supabase
    .from("documents")
    .update({ latest_version_id: version.id })
    .eq("id", document.id);

  return NextResponse.json(
    { ...document, latest_version_id: version.id, version_count: 1 },
    { status: 201 }
  );
}

async function handleJsonUpload(
  payload: z.infer<typeof jsonUploadSchema>,
  supabase: any,
  projectId: string,
  userId: string
) {
  const fileName = payload.storagePath.split("/").pop() || payload.title;

  if (payload.replaceDocumentId) {
    const { data: existingDoc, error: docError } = await supabase
      .from("documents")
      .select("id, version_count")
      .eq("id", payload.replaceDocumentId)
      .maybeSingle();

    if (docError) throw docError;
    if (!existingDoc) {
      return NextResponse.json(
        { error: "Document to replace not found" },
        { status: 404 }
      );
    }

    const nextVersion = (existingDoc.version_count || 1) + 1;
    const { data: version, error: versionError } = await supabase
      .from("document_versions")
      .insert({
        document_id: existingDoc.id,
        version_number: nextVersion,
        uploaded_by: userId,
        storage_path: payload.storagePath,
        version_comment: payload.versionComment ?? null,
      })
      .select()
      .single();

    if (versionError) throw versionError;

    await supabase
      .from("documents")
      .update({
        file_path: payload.storagePath,
        file_name: fileName,
        version_count: nextVersion,
        latest_version_id: version.id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existingDoc.id);

    return NextResponse.json({ document_id: existingDoc.id, version }, { status: 201 });
  }

  const { data: document, error: insertError } = await supabase
    .from("documents")
    .insert({
      project_id: projectId,
      uploaded_by: userId,
      title: payload.title,
      file_name: fileName,
      file_path: payload.storagePath,
      document_type: payload.documentType,
      chapter_number: payload.chapterNumber ?? null,
      metadata: {},
      version_count: 1,
    })
    .select()
    .single();

  if (insertError) throw insertError;

  const { data: version, error: versionError } = await supabase
    .from("document_versions")
    .insert({
      document_id: document.id,
      version_number: 1,
      uploaded_by: userId,
      storage_path: payload.storagePath,
      version_comment: payload.versionComment ?? null,
    })
    .select()
    .single();

  if (versionError) throw versionError;

  await supabase
    .from("documents")
    .update({ latest_version_id: version.id })
    .eq("id", document.id);

  return NextResponse.json(
    { ...document, latest_version_id: version.id },
    { status: 201 }
  );
}
