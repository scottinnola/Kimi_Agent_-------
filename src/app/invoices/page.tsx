import Link from "next/link";
import { startOfDay } from "date-fns";
import { db } from "@/lib/db";
import { customerName, fmtDate } from "@/lib/format";
import { formatCents, invoiceTotals } from "@/lib/money";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/empty-state";
import { cn } from "@/lib/utils";
import type { InvoiceStatus } from "@/generated/prisma/client";

export const metadata = { title: "Invoices" };

const filters: { label: string; value: string; statuses?: InvoiceStatus[] }[] = [
  { label: "Open", value: "open", statuses: ["SENT", "PARTIALLY_PAID", "OVERDUE"] },
  { label: "Paid", value: "PAID", statuses: ["PAID"] },
  { label: "Draft", value: "DRAFT", statuses: ["DRAFT"] },
  { label: "All", value: "all" },
];

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = "open" } = await searchParams;
  const filter = filters.find((f) => f.value === status) ?? filters[0];
  const today = startOfDay(new Date());

  const invoices = await db.invoice.findMany({
    where: filter.statuses ? { status: { in: filter.statuses } } : {},
    include: { customer: true, lineItems: true, payments: true },
    orderBy: { issuedAt: "desc" },
    take: 300,
  });

  const rows = invoices.map((i) => {
    const t = invoiceTotals(i.lineItems, i.taxRateBps, i.discountCents);
    const paid = i.payments.reduce((s, p) => s + p.amountCents, 0);
    const overdue = !["PAID", "VOID", "DRAFT"].includes(i.status) && i.dueAt != null && i.dueAt < today;
    return { i, total: t.total, balance: t.total - paid, overdue };
  });
  const totalBalance = rows.reduce((s, r) => s + r.balance, 0);

  return (
    <>
      <PageHeader title="Invoices" description={filter.statuses && filter.value === "open" ? `${formatCents(totalBalance)} outstanding across ${rows.length} invoices` : `${rows.length} ${filter.label.toLowerCase()}`} />

      <div className="flex flex-wrap gap-1">
        {filters.map((f) => (
          <Link key={f.value} href={`/invoices?status=${f.value}`} className={cn("rounded-md px-3 py-1.5 text-sm", f.value === filter.value ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>
            {f.label}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState title="No invoices here" />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">#</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="hidden md:table-cell">Issued</TableHead>
                <TableHead>Due</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ i, total, balance, overdue }) => (
                <TableRow key={i.id}>
                  <TableCell className="tabular-nums"><Link href={`/invoices/${i.id}`} className="font-medium hover:underline">{i.number}</Link></TableCell>
                  <TableCell><Link href={`/customers/${i.customerId}`} className="hover:underline">{customerName(i.customer)}</Link></TableCell>
                  <TableCell className="hidden md:table-cell">{fmtDate(i.issuedAt)}</TableCell>
                  <TableCell className={cn(overdue && "text-destructive")}>{fmtDate(i.dueAt)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatCents(total)}</TableCell>
                  <TableCell className={cn("text-right tabular-nums", balance > 0 && "font-medium")}>{formatCents(balance)}</TableCell>
                  <TableCell><StatusBadge status={overdue ? "OVERDUE" : i.status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
