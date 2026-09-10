import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { addressLine, customerName, fmtAgo, fmtDateTime, titleCase } from "@/lib/format";
import { formatCents, lineTotalCents, sumLines } from "@/lib/money";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { setJobStatus } from "../actions";
import type { JobStatus } from "@/generated/prisma/client";

const next: Record<JobStatus, { label: string; to: JobStatus; variant?: "default" | "outline" | "destructive" }[]> = {
  UNSCHEDULED: [{ label: "Mark scheduled", to: "SCHEDULED" }, { label: "Cancel", to: "CANCELED", variant: "destructive" }],
  SCHEDULED: [{ label: "En route", to: "EN_ROUTE" }, { label: "Start job", to: "IN_PROGRESS", variant: "outline" }, { label: "Cancel", to: "CANCELED", variant: "destructive" }],
  EN_ROUTE: [{ label: "Start job", to: "IN_PROGRESS" }, { label: "On hold", to: "ON_HOLD", variant: "outline" }],
  IN_PROGRESS: [{ label: "Complete job", to: "COMPLETED" }, { label: "On hold", to: "ON_HOLD", variant: "outline" }],
  ON_HOLD: [{ label: "Resume", to: "IN_PROGRESS" }, { label: "Reschedule", to: "UNSCHEDULED", variant: "outline" }, { label: "Cancel", to: "CANCELED", variant: "destructive" }],
  COMPLETED: [{ label: "Reopen", to: "IN_PROGRESS", variant: "outline" }],
  CANCELED: [{ label: "Reopen", to: "UNSCHEDULED", variant: "outline" }],
};

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = await db.job.findUnique({
    where: { id },
    include: {
      customer: true,
      location: true,
      equipment: true,
      createdBy: true,
      assignments: { include: { user: true } },
      lineItems: { orderBy: { sortOrder: "asc" } },
      estimates: true,
      invoices: true,
      activities: { include: { user: true }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!job) notFound();

  const { subtotal } = sumLines(job.lineItems);

  return (
    <>
      <PageHeader
        title={`Job #${job.number} · ${job.title}`}
        description={`${titleCase(job.type)} for ${customerName(job.customer)}`}
        actions={
          <form action={setJobStatus} className="flex flex-wrap gap-2">
            <input type="hidden" name="jobId" value={job.id} />
            {next[job.status].map((n) => (
              <Button key={n.to} type="submit" name="status" value={n.to} variant={n.variant ?? "default"}>{n.label}</Button>
            ))}
          </form>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={job.status} />
        <StatusBadge status={job.priority} />
        {job.scheduledStart ? <Badge variant="outline">{fmtDateTime(job.scheduledStart)} → {fmtDateTime(job.scheduledEnd)}</Badge> : <Badge variant="outline">Unscheduled</Badge>}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader><CardTitle>Details</CardTitle></CardHeader>
            <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <div className="text-xs text-muted-foreground">Customer</div>
                <Link href={`/customers/${job.customerId}`} className="font-medium hover:underline">{customerName(job.customer)}</Link>
                <div>{job.customer.phone}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Location</div>
                <div>{addressLine(job.location)}</div>
                {job.location.gateCode ? <div className="text-xs text-muted-foreground">Gate {job.location.gateCode}</div> : null}
              </div>
              {job.equipment ? (
                <div className="sm:col-span-2">
                  <div className="text-xs text-muted-foreground">Equipment</div>
                  <div>{titleCase(job.equipment.type)} · {[job.equipment.brand, job.equipment.model, job.equipment.serial].filter(Boolean).join(" · ")}</div>
                </div>
              ) : null}
              <div className="sm:col-span-2">
                <div className="text-xs text-muted-foreground">Description</div>
                <div>{job.description ?? <span className="text-muted-foreground">—</span>}</div>
              </div>
              {job.techNotes ? (
                <div className="sm:col-span-2">
                  <div className="text-xs text-muted-foreground">Tech notes</div>
                  <div className="whitespace-pre-wrap">{job.techNotes}</div>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Line items</CardTitle></CardHeader>
            <CardContent>
              {job.lineItems.length === 0 ? (
                <p className="text-sm text-muted-foreground">No line items yet. Items added on site show up here and flow to the invoice.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {job.lineItems.map((l) => (
                      <TableRow key={l.id}>
                        <TableCell>{l.name}</TableCell>
                        <TableCell className="text-right tabular-nums">{Number(l.quantity)}</TableCell>
                        <TableCell className="text-right tabular-nums">{formatCents(l.unitPriceCents)}</TableCell>
                        <TableCell className="text-right tabular-nums">{formatCents(lineTotalCents(l.quantity, l.unitPriceCents))}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow>
                      <TableCell colSpan={3} className="text-right font-medium">Subtotal</TableCell>
                      <TableCell className="text-right font-medium tabular-nums">{formatCents(subtotal)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Crew</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              {job.assignments.length === 0 ? <p className="text-muted-foreground">Nobody assigned.</p> : job.assignments.map((a) => (
                <div key={a.userId} className="flex items-center gap-2">
                  <span className="size-3 rounded-full" style={{ background: a.user.color }} />
                  <span>{a.user.name}</span>
                  {a.isLead ? <Badge variant="outline">lead</Badge> : null}
                </div>
              ))}
              <div className="pt-2 text-xs text-muted-foreground">
                Booked by {job.createdBy?.name ?? "—"} · {fmtAgo(job.createdAt)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Timeline</CardTitle></CardHeader>
            <CardContent className="space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">En route</span><span>{fmtDateTime(job.enRouteAt)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Started</span><span>{fmtDateTime(job.startedAt)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Completed</span><span>{fmtDateTime(job.completedAt)}</span></div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Linked</CardTitle></CardHeader>
            <CardContent className="space-y-1 text-sm">
              {job.estimates.map((e) => <Link key={e.id} href={`/estimates/${e.id}`} className="block hover:underline">Estimate #{e.number}</Link>)}
              {job.invoices.map((i) => <Link key={i.id} href={`/invoices/${i.id}`} className="block hover:underline">Invoice #{i.number}</Link>)}
              {job.estimates.length + job.invoices.length === 0 ? <p className="text-muted-foreground">No estimates or invoices yet.</p> : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Activity</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              {job.activities.map((a) => (
                <div key={a.id}>
                  <div>{a.body}</div>
                  <div className="text-xs text-muted-foreground">{a.user?.name ?? "System"} · {fmtAgo(a.createdAt)}</div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
