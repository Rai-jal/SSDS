"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  PauseCircle,
} from "lucide-react";

type StepStatus = "pending" | "in_progress" | "completed" | "blocked";

export interface WorkflowStep {
  label: string;
  status: StepStatus;
  description?: string;
}

const statusStyles: Record<
  StepStatus,
  { label: string; bg: string; color: string; chip: string; icon: any }
> = {
  completed: {
    label: "Complete",
    bg: "bg-emerald-50",
    color: "text-emerald-700",
    chip: "border-emerald-200 text-emerald-700",
    icon: CheckCircle2,
  },
  in_progress: {
    label: "In progress",
    bg: "bg-blue-50",
    color: "text-blue-700",
    chip: "border-blue-200 text-blue-700",
    icon: Clock3,
  },
  pending: {
    label: "Pending",
    bg: "bg-slate-50",
    color: "text-slate-600",
    chip: "border-slate-200 text-slate-600",
    icon: PauseCircle,
  },
  blocked: {
    label: "Needs attention",
    bg: "bg-amber-50",
    color: "text-amber-700",
    chip: "border-amber-200 text-amber-700",
    icon: AlertTriangle,
  },
};

export function WorkflowSteps({
  steps,
  className = "",
}: {
  steps: WorkflowStep[];
  className?: string;
}) {
  if (!steps || steps.length === 0) return null;

  return (
    <div className={cn("rounded-2xl border border-border bg-white/80 p-4 shadow-sm", className)}>
      <div className="grid gap-3 md:grid-cols-5">
        {steps.map((step, index) => {
          const style = statusStyles[step.status] ?? statusStyles.pending;
          const Icon = style.icon;
          return (
            <div key={`${step.label}-${index}`} className="flex items-start gap-3">
              <div
                className={cn(
                  "mt-1 flex h-10 w-10 items-center justify-center rounded-full",
                  style.bg
                )}
              >
                <Icon className={cn("h-5 w-5", style.color)} />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-gray-900">{step.label}</p>
                  <Badge variant="outline" className={cn("text-xs", style.chip)}>
                    {style.label}
                  </Badge>
                </div>
                {step.description && (
                  <p className="text-xs text-gray-600 leading-relaxed">{step.description}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function deriveStepStatus(input?: string | number | null): StepStatus {
  if (typeof input === "number") {
    if (input <= 0) return "pending";
    return "in_progress";
  }

  const value = (input || "").toString().toLowerCase();

  if (["completed", "approved", "archived", "closed", "done"].some((token) => value.includes(token))) {
    return "completed";
  }
  if (["rejected", "blocked", "failed", "denied", "overdue"].some((token) => value.includes(token))) {
    return "blocked";
  }
  if (
    ["assigned", "scheduled", "in_progress", "under_review", "ready", "submitted", "active"].some(
      (token) => value.includes(token)
    )
  ) {
    return "in_progress";
  }

  return "pending";
}

