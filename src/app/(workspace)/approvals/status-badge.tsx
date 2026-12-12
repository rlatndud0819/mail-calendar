import { cn } from "cn";
import type { EventRequest } from "@/db/schema";
import { STATUSES } from "./labels";

const STYLES: Record<EventRequest["status"], string> = {
  pending: "border-amber-800/25 text-amber-800",
  approved: "border-emerald-800/25 text-emerald-800",
  rejected: "border-red-800/25 text-red-800",
};

export function StatusBadge({ status }: { status: EventRequest["status"] }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 rounded border px-2 py-0.5 text-xs font-medium",
        STYLES[status],
      )}
    >
      {STATUSES[status]}
    </span>
  );
}
