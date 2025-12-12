import type { SupabaseClient, PostgrestError } from "@supabase/supabase-js";

export interface AcademicYearSummary {
  id: string;
  name: string;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
}

export interface DepartmentProfile {
  department_id?: string | null;
  department?: string | null;
  university_id?: string | null;
}

export async function fetchActiveAcademicYear(
  supabase: SupabaseClient,
  universityId?: string | null
): Promise<AcademicYearSummary | null> {
  let query = supabase
    .from("academic_years")
    .select("id, name, start_date, end_date, is_active")
    .eq("is_active", true)
    .order("start_date", { ascending: false })
    .limit(1);

  if (universityId) {
    query = query.eq("university_id", universityId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    throw error;
  }

  // Fallback: if filtered by universityId and no row returned, try without filter
  if (!data && universityId) {
    const { data: fallbackData, error: fallbackError } = await supabase
      .from("academic_years")
      .select("id, name, start_date, end_date, is_active")
      .eq("is_active", true)
      .order("start_date", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (fallbackError) {
      throw fallbackError;
    }

    if (fallbackData) return fallbackData;
  }

  // Final fallback: return most recent year regardless of active flag (helps UX if none activated)
  if (!data) {
    const { data: latestData, error: latestError } = await supabase
      .from("academic_years")
      .select("id, name, start_date, end_date, is_active")
      .order("start_date", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (latestError) {
      throw latestError;
    }

    return latestData ?? null;
  }

  return data ?? null;
}

export async function fetchDepartmentProfile(
  supabase: SupabaseClient,
  userId: string
): Promise<DepartmentProfile | null> {
  const { data, error } = await supabase
    .from("users")
    .select("department_id, department, university_id")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ?? null;
}

export function applyDepartmentFilter(query: any, profile?: DepartmentProfile | null) {
  if (!profile) {
    return query;
  }

  if (profile.department_id) {
    return query.eq("department_id", profile.department_id);
  }

  if (profile.department) {
    return query.eq("department", profile.department);
  }

  return query;
}

export function getPaginationParams(
  url: URL,
  defaultLimit = 10,
  maxLimit = 50
): { limit: number; offset: number } {
  const limitParam = Number(url.searchParams.get("limit"));
  const offsetParam = Number(url.searchParams.get("offset"));

  const limit = Number.isFinite(limitParam)
    ? Math.min(Math.max(limitParam, 1), maxLimit)
    : defaultLimit;

  const offset = Number.isFinite(offsetParam) && offsetParam >= 0 ? offsetParam : 0;

  return { limit, offset };
}

type CountQueryResult = {
  count: number | null;
  error: PostgrestError | null;
};

export async function countRows(
  queryPromise: Promise<CountQueryResult>
): Promise<number> {
  const { count, error } = await queryPromise;

  if (error) {
    throw error;
  }

  return count ?? 0;
}



