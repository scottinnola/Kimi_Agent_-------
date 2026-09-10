import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { addressLine, customerName, fmtDate } from "@/lib/format";
import { formatCents, invoiceTotals, lineTotalCents } from "@/lib/money";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default async function EstimatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = await db.estimate.findUnique({
    where: { id },
    include: { customer: true, location: true, job: true, createdBy: true, options: { include: { lineItems: { orderBy: { sortOrder: "asc" } } }, orderBy: { sortOrder: "asc" } } },
  });
  if (!e) notFound();

  return (
    <>
      <PageHeader
        title={`Estimate #${e.number}`}
        description={e.title}
        actions={<StatusBadge status={e.status} className="h-6 px-3" />}
      />

      <div className="grid gap-4 text-sm sm:grid-cols-3">
        <div>
          <div className="text-xs text-muted-foreground">Customer</div>
          <Link href={`/customers/${e.customerId}`} className="font-medium hover:underline">{customerName(e.customer)}</Link>
          <div>{addressLine(e.location)}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Dates</div>
          <div>Created {fmtDate(e.createdAt)} by {e.createdBy?.name ?? "—"}</div>
          <div>Sent {fmtDate(e.sentAt)} · Expires {fmtDate(e.expiresAt)}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Linked job</div>
          {e.job ? <Link href={`/jobs/${e.job.id}`} className="hover:underline">#{e.job.number} · {e.job.title}</Link> : "—"}
        </div>
      </div>

      {e.message ? <p className="rounded-md bg-muted p-3 text-sm">{e.message}</p> : null}

      <div className="grid gap-4 lg:grid-cols-3">
        {e.options.map((o) => {
          const t = invoiceTotals(o.lineItems, 0, 0);
          const cost = o.lineItems.reduce((s, l) => s + lineTotalCents(l.quantity, l.unitCostCents), 0);
          const margin = t.total ? Math.round(((t.total - cost) / t.total) * 100) : 0;
          const isApproved = e.approvedOptionId === o.id;
          return (
            <Card key={o.id} className={cn(o.isRecommended && "border-primary", isApproved && "border-emerald-500")}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{o.name}</CardTitle>
                  {isApproved ? <Badge>Approved</Badge> : o.isRecommended ? <Badge>Recommended</Badge> : null}
                </div>
                {o.description ? <CardDescription>{o.description}</CardDescription> : null}
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <ul className="space-y-2">
                  {o.lineItems.map((l) => (
                    <li key={l.id} className="flex justify-between gap-2">
                      <span>{Number(l.quantity) !== 1 ? `${Number(l.quantity)} × ` : ""}{l.name}</span>
                      <span className="tabular-nums">{formatCents(lineTotalCents(l.quantity, l.unitPriceCents))}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex items-baseline justify-between border-t pt-3">
                  <span className="font-medium">Total</span>
                  <span className="text-xl font-semibold tabular-nums">{formatCents(t.total)}</span>
                </div>
                <div className="text-xs text-muted-foreground">Internal: cost {formatCents(cost)} · {margin}% margin</div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}
