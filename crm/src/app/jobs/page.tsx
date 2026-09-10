import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { customerName, fmtDateTime, titleCase } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/empty-state";
import { cn } from "@/lib/utils";
import type { JobStatus } from "@/generated/prisma/client";

export const metadata = { title: "Jobs" };

const filters: { label: string; value: string; statuses?: JobStatus[] }[] = [
  { label: "Open", value: "open", statuses: ["UNSCHEDULED", "SCHEDULED", "EN_ROUTE", "IN_PROGRESS", "ON_HOLD"] },
  { label: "Unscheduled", value: "UNSCHEDULED", statuses: ["UNSCHEDULED"] },
  { label: "Scheduled", value: "SCHEDULED", statuses: ["SCHEDULED", "EN_ROUTE", "IN_PROGRESS"] },
  { label: "Completed", value: "COMPLETED", statuses: ["COMPLETED"] },
  { label: "All", value: "all" },
];

export default async function JobsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = "open" } = await searchParams;
  const filter = filters.find((f) => f.value === status) ?? filters[0];

  const jobs = await db.job.findMany({
    where: filter.statuses ? { status: { in: filter.statuses } } : {},
    include: { customer: true, location: true, assignments: { include: { user: true } } },
    orderBy: [{ scheduledStart: { sort: "asc", nulls: "first" } }, { createdAt: "desc" }],
    take: 300,
  });

  return (
    <>
      <PageHeader
        title="Jobs"
        description={`${jobs.length} ${filter.label.toLowerCase()}`}
        actions={
          <Button render={<Link href="/jobs/new" />}>
            <Plus /> New job
          </Button>
        }
      />

      <div className="flex flex-wrap gap-1">
        {filters.map((f) => (
          <Link
            key={f.value}
            href={`/jobs?status=${f.value}`}
            className={cn("rounded-md px-3 py-1.5 text-sm", f.value === filter.value ? "bg-primary text-primary-foreground" : "hover:bg-muted")}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {jobs.length === 0 ? (
        <EmptyState title="No jobs here" />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">#</TableHead>
                <TableHead>Job</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="hidden md:table-cell">Scheduled</TableHead>
                <TableHead className="hidden lg:table-cell">Tech</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map((j) => (
                <TableRow key={j.id}>
                  <TableCell className="tabular-nums text-muted-foreground">{j.number}</TableCell>
                  <TableCell>
                    <Link href={`/jobs/${j.id}`} className="font-medium hover:underline">{j.title}</Link>
                    <div className="text-xs text-muted-foreground">{titleCase(j.type)} · {j.location.city}</div>
                  </TableCell>
                  <TableCell>
                    <Link href={`/customers/${j.customerId}`} className="hover:underline">{customerName(j.customer)}</Link>
                  </TableCell>
                  <TableCell className="hidden md:table-cell tabular-nums">{j.scheduledStart ? fmtDateTime(j.scheduledStart) : <span className="text-muted-foreground">—</span>}</TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <div className="flex flex-wrap gap-1">
                      {j.assignments.map((a) => (
                        <span key={a.userId} className="rounded-full px-2 py-0.5 text-xs text-white" style={{ background: a.user.color }}>{a.user.name.split(" ")[0]}</span>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell><StatusBadge status={j.priority} /></TableCell>
                  <TableCell><StatusBadge status={j.status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
