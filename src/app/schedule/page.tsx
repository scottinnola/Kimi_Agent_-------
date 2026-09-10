import Link from "next/link";
import { addDays, format, isValid, parseISO, startOfDay } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { db } from "@/lib/db";
import { customerName, fmtTime, titleCase } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata = { title: "Schedule" };

export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { date } = await searchParams;
  const parsed = date ? parseISO(date) : new Date();
  const day = startOfDay(isValid(parsed) ? parsed : new Date());
  const nextDay = addDays(day, 1);
  const iso = (d: Date) => format(d, "yyyy-MM-dd");

  const [techs, jobs, unscheduled] = await Promise.all([
    db.user.findMany({ where: { isActive: true, role: { in: ["TECHNICIAN", "OWNER"] } }, orderBy: { name: "asc" } }),
    db.job.findMany({
      where: { scheduledStart: { gte: day, lt: nextDay }, status: { not: "CANCELED" } },
      include: { customer: true, location: true, assignments: true },
      orderBy: { scheduledStart: "asc" },
    }),
    db.job.findMany({ where: { status: "UNSCHEDULED" }, include: { customer: true, location: true }, orderBy: [{ priority: "desc" }, { createdAt: "asc" }], take: 20 }),
  ]);

  const unassigned = jobs.filter((j) => j.assignments.length === 0);
  const byTech = techs.map((t) => ({ tech: t, jobs: jobs.filter((j) => j.assignments.some((a) => a.userId === t.id)) }));

  const JobCard = ({ job }: { job: (typeof jobs)[number] }) => (
    <Link href={`/jobs/${job.id}`} className={cn("block rounded-md border bg-card p-2 text-sm hover:border-primary/60", job.priority === "EMERGENCY" && "border-red-500")}>
      <div className="flex items-center justify-between gap-2">
        <span className="tabular-nums text-muted-foreground">{fmtTime(job.scheduledStart)}–{fmtTime(job.scheduledEnd)}</span>
        <StatusBadge status={job.status} />
      </div>
      <div className="mt-1 truncate font-medium">{job.title}</div>
      <div className="truncate text-xs text-muted-foreground">{customerName(job.customer)} · {job.location.city} · {titleCase(job.type)}</div>
    </Link>
  );

  return (
    <>
      <PageHeader
        title="Schedule"
        description={format(day, "EEEE, MMMM d, yyyy")}
        actions={
          <>
            <Button variant="outline" size="icon" render={<Link href={`/schedule?date=${iso(addDays(day, -1))}`} />}><ChevronLeft /></Button>
            <Button variant="outline" render={<Link href="/schedule" />}>Today</Button>
            <Button variant="outline" size="icon" render={<Link href={`/schedule?date=${iso(nextDay)}`} />}><ChevronRight /></Button>
            <Button render={<Link href="/jobs/new" />}>Book job</Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {byTech.map(({ tech, jobs }) => (
            <div key={tech.id} className="rounded-lg border">
              <div className="flex items-center gap-2 border-b px-3 py-2">
                <span className="size-3 rounded-full" style={{ background: tech.color }} />
                <span className="font-medium">{tech.name}</span>
                <span className="ml-auto text-xs text-muted-foreground">{jobs.length} visit{jobs.length === 1 ? "" : "s"}</span>
              </div>
              <div className="space-y-2 p-2">
                {jobs.length === 0 ? <p className="p-2 text-center text-xs text-muted-foreground">Open all day</p> : jobs.map((j) => <JobCard key={j.id} job={j} />)}
              </div>
            </div>
          ))}
          {unassigned.length ? (
            <div className="rounded-lg border border-dashed">
              <div className="border-b px-3 py-2 font-medium">Needs a tech</div>
              <div className="space-y-2 p-2">{unassigned.map((j) => <JobCard key={j.id} job={j} />)}</div>
            </div>
          ) : null}
        </div>

        <aside className="rounded-lg border">
          <div className="border-b px-3 py-2 font-medium">Unscheduled ({unscheduled.length})</div>
          <div className="space-y-2 p-2">
            {unscheduled.length === 0 ? <p className="p-2 text-center text-xs text-muted-foreground">Backlog is clear</p> : unscheduled.map((j) => (
              <Link key={j.id} href={`/jobs/${j.id}`} className={cn("block rounded-md border p-2 text-sm hover:border-primary/60", j.priority === "EMERGENCY" && "border-red-500")}>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{j.title}</span>
                  <StatusBadge status={j.priority} />
                </div>
                <div className="truncate text-xs text-muted-foreground">{customerName(j.customer)} · {j.location.city}</div>
              </Link>
            ))}
          </div>
        </aside>
      </div>
    </>
  );
}
