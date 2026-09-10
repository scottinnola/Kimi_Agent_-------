import Link from "next/link";
import { db } from "@/lib/db";
import { customerName, fmtDate } from "@/lib/format";
import { formatCents, invoiceTotals } from "@/lib/money";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/empty-state";

export const metadata = { title: "Estimates" };

export default async function EstimatesPage({ searchParams }: { searchParams: Promise<{ customer?: string }> }) {
  const { customer } = await searchParams;
  const estimates = await db.estimate.findMany({
    where: customer ? { customerId: customer } : {},
    include: { customer: true, options: { include: { lineItems: true }, orderBy: { sortOrder: "asc" } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <>
      <PageHeader title="Estimates" description="Good / better / best proposals and where they stand." />
      {estimates.length === 0 ? (
        <EmptyState title="No estimates yet" hint="Estimates are created from a job or a customer record." />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">#</TableHead>
                <TableHead>Estimate</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="hidden md:table-cell">Options</TableHead>
                <TableHead className="text-right">Range</TableHead>
                <TableHead className="hidden md:table-cell">Sent</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {estimates.map((e) => {
                const totals = e.options.map((o) => invoiceTotals(o.lineItems, 0, 0).total);
                const lo = Math.min(...totals), hi = Math.max(...totals);
                return (
                  <TableRow key={e.id}>
                    <TableCell className="tabular-nums text-muted-foreground">{e.number}</TableCell>
                    <TableCell><Link href={`/estimates/${e.id}`} className="font-medium hover:underline">{e.title}</Link></TableCell>
                    <TableCell><Link href={`/customers/${e.customerId}`} className="hover:underline">{customerName(e.customer)}</Link></TableCell>
                    <TableCell className="hidden md:table-cell">{e.options.map((o) => o.name).join(" / ")}</TableCell>
                    <TableCell className="text-right tabular-nums">{totals.length ? (lo === hi ? formatCents(hi) : `${formatCents(lo)} – ${formatCents(hi)}`) : "—"}</TableCell>
                    <TableCell className="hidden md:table-cell">{fmtDate(e.sentAt)}</TableCell>
                    <TableCell><StatusBadge status={e.status} /></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
