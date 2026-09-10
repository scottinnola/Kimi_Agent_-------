import Link from "next/link";
import { addDays, startOfDay, startOfMonth } from "date-fns";
import { AlertTriangle, CalendarClock, DollarSign, FileText, Users } from "lucide-react";
import { db } from "@/lib/db";
import { formatCents, invoiceTotals } from "@/lib/money";
import { customerName, fmtAgo, fmtTime, titleCase } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";

export default async function DashboardPage() {
  const today = startOfDay(new Date());
  const tomorrow = addDays(today, 1);
  const monthStart = startOfMonth(today);

  const [todayJobs, unscheduled, openEstimates, openInvoices, paidThisMonth, activity, memberVisitsDue] = await Promise.all([
    db.job.findMany({
      where: { scheduledStart: { gte: today, lt: tomorrow }, status: { notIn: ["CANCELED"] } },
      include: { customer: true, location: true, assignments: { include: { user: true } } },
      orderBy: { scheduledStart: "asc" },
    }),
    db.job.count({ where: { status: "UNSCHEDULED" } }),
    db.estimate.findMany({
      where: { status: { in: ["SENT", "VIEWED"] } },
      include: { options: { include: { lineItems: true } } },
    }),
    db.invoice.findMany({
      where: { status: { in: ["SENT", "PARTIALLY_PAID", "OVERDUE"] } },
      include: { lineItems: true, payments: true, customer: true },
    }),
    db.payment.aggregate({ _sum: { amountCents: true }, where: { receivedAt: { gte: monthStart } } }),
    db.activity.findMany({ take: 8, orderBy: { createdAt: "desc" }, include: { user: true, customer: true } }),
    db.serviceAgreement.count({ where: { status: "ACTIVE", nextVisitDue: { lte: addDays(today, 30) } } }),
  ]);

  const pipelineCents = openEstimates.reduce((sum, e) => {
    const best = e.options.reduce((m, o) => Math.max(m, invoiceTotals(o.lineItems, 0, 0).total), 0);
    return sum + best;
  }, 0);

  const outstanding = openInvoices.map((inv) => {
    const { total } = invoiceTotals(inv.lineItems, inv.taxRateBps, inv.discountCents);
    const paid = inv.payments.reduce((s, p) => s + p.amountCents, 0);
    return { inv, balance: total - paid, overdue: inv.dueAt ? inv.dueAt < today : false };
  });
  const arCents = outstanding.reduce((s, o) => s + o.balance, 0);
  const overdueCount = outstanding.filter((o) => o.overdue).length;

  const kpis = [
    { label: "Jobs today", value: String(todayJobs.length), icon: CalendarClock, href: "/schedule", sub: `${unscheduled} unscheduled` },
    { label: "Revenue this month", value: formatCents(paidThisMonth._sum.amountCents ?? 0), icon: DollarSign, href: "/invoices", sub: "payments received" },
    { label: "Outstanding A/R", value: formatCents(arCents), icon: AlertTriangle, href: "/invoices?status=open", sub: `${overdueCount} overdue` },
    { label: "Estimate pipeline", value: formatCents(pipelineCents), icon: FileText, href: "/estimates", sub: `${openEstimates.length} awaiting decision` },
    { label: "Member visits due", value: String(memberVisitsDue), icon: Users, href: "/customers?tag=member", sub: "next 30 days" },
  ];

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="What's happening at Tegridy Air today."
        actions={
          <>
            <Button variant="outline" render={<Link href="/customers/new" />}>New customer</Button>
            <Button render={<Link href="/jobs/new" />}>New job</Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href} className="group">
            <Card className="h-full transition-colors group-hover:border-primary/50">
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-2">
                  <k.icon className="size-4" /> {k.label}
                </CardDescription>
                <CardTitle className="text-2xl tabular-nums">{k.value}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">{k.sub}</CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Today&apos;s schedule</CardTitle>
            <CardDescription>{todayJobs.length} visits · sorted by arrival time</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {todayJobs.length === 0 ? (
              <EmptyState title="Nothing on the board today" hint="Schedule a job to see it here." />
            ) : (
              todayJobs.map((j) => (
                <Link key={j.id} href={`/jobs/${j.id}`} className="flex items-center gap-3 rounded-md border p-3 hover:bg-muted/50">
                  <div className="w-20 shrink-0 text-sm tabular-nums text-muted-foreground">{fmtTime(j.scheduledStart)}</div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{j.title}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {customerName(j.customer)} · {j.location.city} · {titleCase(j.type)}
                    </div>
                  </div>
                  <div className="hidden items-center gap-1 sm:flex">
                    {j.assignments.map((a) => (
                      <span key={a.userId} className="rounded-full px-2 py-0.5 text-xs text-white" style={{ background: a.user.color }}>
                        {a.user.name.split(" ")[0]}
                      </span>
                    ))}
                  </div>
                  <StatusBadge status={j.status} />
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Needs attention</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <Link href="/jobs?status=UNSCHEDULED" className="flex justify-between hover:underline">
                <span>Unscheduled jobs</span>
                <span className="font-medium tabular-nums">{unscheduled}</span>
              </Link>
              <Link href="/invoices?status=open" className="flex justify-between hover:underline">
                <span>Overdue invoices</span>
                <span className="font-medium tabular-nums">{overdueCount}</span>
              </Link>
              <Link href="/estimates" className="flex justify-between hover:underline">
                <span>Estimates awaiting decision</span>
                <span className="font-medium tabular-nums">{openEstimates.length}</span>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent activity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {activity.map((a) => (
                <div key={a.id} className="text-sm">
                  <div className="line-clamp-2">{a.body}</div>
                  <div className="text-xs text-muted-foreground">
                    {a.user?.name ?? "System"}
                    {a.customer ? ` · ${customerName(a.customer)}` : ""} · {fmtAgo(a.createdAt)}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
