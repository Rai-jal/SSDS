"use client";

import { RealtimeStatus } from "@/hooks/use-realtime-status";
import { cn } from "@/lib/utils";

interface RealtimeChipProps {
  status: RealtimeStatus;
}

const statusCopy: Record<RealtimeStatus, { label: string; color: string }> = {
  connecting: { label: "Connecting", color: "bg-secondary" },
  connected: { label: "Realtime On", color: "bg-primary" },
  offline: { label: "Offline", color: "bg-destructive" },
};

export function RealtimeChip({ status }: RealtimeChipProps) {
  const state = statusCopy[status];

  return (
    <div className="inline-flex items-center rounded-full border border-gray-200 bg-white/70 px-3 py-1 text-xs font-medium text-gray-700 shadow-sm">
      <span className={cn("mr-2 h-2 w-2 rounded-full", state.color)} />
      {state.label}
    </div>
  );
}


