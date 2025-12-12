import { useEffect, useState } from "react";
import { authenticatedFetch } from "@/lib/fetch-client";

interface AcademicYear {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
}

export function useAcademicYear() {
  const [currentYear, setCurrentYear] = useState<AcademicYear | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const fetchYear = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await authenticatedFetch("/api/academic-years");
        if (!response.ok) {
          const payload = await response.json().catch(() => null);
          throw new Error(
            payload?.error || payload?.message || "Failed to load academic year"
          );
        }

        const data: AcademicYear[] = await response.json();
        if (isMounted) {
          setCurrentYear(data[0] ?? null);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : "Unknown error");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchYear();

    return () => {
      isMounted = false;
    };
  }, []);

  return { currentYear, loading, error };
}


