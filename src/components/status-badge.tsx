import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { titleCase } from "@/lib/format";

const tone: Record<string, string> = {
  // jobs
  UNSCHEDULED: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200",
  SCHEDULED: "bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-200",
  EN_ROUTE: "bg-violet-100 text-violet-900 dark:bg-violet-900/40 dark:text-violet-200",
  IN_PROGRESS: "bg-blue-100 text-blue-900 dark:bg-blue-900/40 dark:text-blue-200",
  ON_HOLD: "bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200",
  COMPLETED: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200",
  CANCELED: "bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-200",
  // estimates / invoices
  DRAFT: "bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200",
  SENT: "bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-200",
  VIEWED: "bg-violet-100 text-violet-900 dark:bg-violet-900/40 dark:text-violet-200",
  APPROVED: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200",
  DECLINED: "bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-200",
  EXPIRED: "bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200",
  CONVERTED: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200",
  PARTIALLY_PAID: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200",
  PAID: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200",
  OVERDUE: "bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-200",
  VOID: "bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200",
  // priority
  LOW: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  NORMAL: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  HIGH: "bg-orange-100 text-orange-900 dark:bg-orange-900/40 dark:text-orange-200",
  EMERGENCY: "bg-red-600 text-white dark:bg-red-700",
  ACTIVE: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200",
  PAUSED: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Badge variant="secondary" className={cn(tone[status] ?? "", className)}>
      {titleCase(status)}
    </Badge>
  );
}
