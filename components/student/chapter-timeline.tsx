"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow } from "date-fns";

export interface ChapterReview {
  id: string;
  comments?: string | null;
  decision?: string | null;
  created_at: string;
  reviewer?: {
    first_name?: string | null;
    last_name?: string | null;
  } | null;
}

export interface ChapterNode {
  id: string;
  chapter_number: number;
  status: string;
  updated_at?: string | null;
  approved_at?: string | null;
  reviews?: ChapterReview[];
}

const statusMap: Record<
  string,
  { label: string; variant: "default" | "secondary" | "destructive" }
> = {
  draft: { label: "Draft", variant: "secondary" },
  submitted: { label: "Submitted", variant: "default" },
  under_review: { label: "Under Review", variant: "default" },
  revision_requested: { label: "Revision Requested", variant: "destructive" },
  needs_revision: { label: "Needs Revision", variant: "destructive" },
  approved: { label: "Approved", variant: "default" },
};

interface ChapterTimelineProps {
  chapters: ChapterNode[];
  onUpload?: (chapterNumber: number, submissionId?: string) => void;
}

export function ChapterTimeline({
  chapters,
  onUpload,
}: ChapterTimelineProps) {
  if (!chapters || chapters.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500">
        No chapters submitted yet.
      </div>
    );
  }

  return (
    <ol className="space-y-4">
      {chapters.map((chapter) => {
        const status =
          statusMap[chapter.status] ||
          ({ label: chapter.status, variant: "default" } as const);

        return (
          <li
            key={chapter.id}
            className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-base font-semibold text-gray-900">
                  Chapter {chapter.chapter_number}
                </p>
                <p className="text-sm text-gray-500">
                  {chapter.updated_at
                    ? `Updated ${formatDistanceToNow(
                        new Date(chapter.updated_at),
                        { addSuffix: true }
                      )}`
                    : "No activity yet"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Badge variant={status.variant}>{status.label}</Badge>
                {onUpload && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={chapter.status === "approved"}
                    onClick={() => onUpload(chapter.chapter_number, chapter.id)}
                  >
                    {chapter.status === "approved"
                      ? "Approved"
                      : "Upload Revision"}
                  </Button>
                )}
              </div>
            </div>

            {(chapter.reviews?.length ?? 0) > 0 && (
              <div className="mt-4 space-y-3">
                {chapter.reviews?.map((review) => (
                  <blockquote
                    key={review.id}
                    className="rounded-lg border border-gray-100 bg-gray-50 p-3 text-sm text-gray-700"
                  >
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                      <span className="font-medium text-gray-800">
                        {review.reviewer
                          ? `${review.reviewer.first_name ?? ""} ${
                              review.reviewer.last_name ?? ""
                            }`.trim()
                          : "Reviewer"}
                      </span>
                      <span>
                        {formatDistanceToNow(new Date(review.created_at), {
                          addSuffix: true,
                        })}
                      </span>
                    </div>
                    {review.comments && <p>{review.comments}</p>}
                    {review.decision && (
                      <p className="mt-1 text-xs uppercase text-gray-500">
                        Decision: {review.decision}
                      </p>
                    )}
                  </blockquote>
                ))}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}


