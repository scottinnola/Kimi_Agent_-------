import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { customerName, fmtDate, titleCase } from "@/lib/format";
import { formatCents, invoiceTotals, lineTotalCents } from "@/lib/money";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { recordPayment } from "../actions";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const inv = await db.invoice.findUnique({
    where: { id },
    include: { customer: true, job: true, lineItems: { orderBy: { sortOrder: "asc" } }, payments: { orderBy: { receivedAt: "desc" } } },
  });
  if (!inv) notFound();

  const t = invoiceTotals(inv.lineItems, inv.taxRateBps, inv.discountCents);
  const paid = inv.payments.reduce((s, p) => s + p.amountCents, 0);
  const balance = t.total - paid;

  return (
    <>
      <PageHeader
        title={`Invoice #${inv.number}`}
        description={`${customerName(inv.customer)} · issued ${fmtDate(inv.issuedAt)} · due ${fmtDate(inv.dueAt)}`}
        actions={<StatusBadge status={inv.status} className="h-6 px-3" />}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Line items</CardTitle>
            {inv.job ? <Link href={`/jobs/${inv.job.id}`} className="text-sm text-muted-foreground hover:underline">From job #{inv.job.number} · {inv.job.title}</Link> : null}
          </CardHeader>
          <CardContent>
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
                {inv.lineItems.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell>
                      <div>{l.name}</div>
                      {l.description ? <div className="text-xs text-muted-foreground">{l.description}</div> : null}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{Number(l.quantity)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatCents(l.unitPriceCents)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatCents(lineTotalCents(l.quantity, l.unitPriceCents))}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="ml-auto mt-4 max-w-xs space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className="tabular-nums">{formatCents(t.subtotal)}</span></div>
              {t.discount ? <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span className="tabular-nums">−{formatCents(t.discount)}</span></div> : null}
              <div className="flex justify-between"><span className="text-muted-foreground">Tax ({(inv.taxRateBps / 100).toFixed(2)}%)</span><span className="tabular-nums">{formatCents(t.tax)}</span></div>
              <div className="flex justify-between border-t pt-1 font-medium"><span>Total</span><span className="tabular-nums">{formatCents(t.total)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Paid</span><span className="tabular-nums">{formatCents(paid)}</span></div>
              <div className="flex justify-between text-base font-semibold"><span>Balance due</span><span className="tabular-nums">{formatCents(balance)}</span></div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Payments</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              {inv.payments.length === 0 ? <p className="text-muted-foreground">No payments yet.</p> : inv.payments.map((p) => (
                <div key={p.id} className="flex justify-between rounded-md border p-2">
                  <div>
                    <div className="font-medium">{titleCase(p.method)}{p.reference ? ` · ${p.reference}` : ""}</div>
                    <div className="text-xs text-muted-foreground">{fmtDate(p.receivedAt)}</div>
                  </div>
                  <div className="tabular-nums">{formatCents(p.amountCents)}</div>
                </div>
              ))}
            </CardContent>
          </Card>

          {balance > 0 && inv.status !== "VOID" ? (
            <Card>
              <CardHeader><CardTitle>Record payment</CardTitle></CardHeader>
              <CardContent>
                <form action={recordPayment} className="space-y-3">
                  <input type="hidden" name="invoiceId" value={inv.id} />
                  <div className="space-y-1.5">
                    <Label htmlFor="amount">Amount</Label>
                    <Input id="amount" name="amount" type="number" step="0.01" min="0.01" defaultValue={(balance / 100).toFixed(2)} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="method">Method</Label>
                    <NativeSelect id="method" name="method" defaultValue="CARD">
                      <option value="CARD">Card</option>
                      <option value="ACH">ACH</option>
                      <option value="CASH">Cash</option>
                      <option value="CHECK">Check</option>
                      <option value="FINANCING">Financing</option>
                      <option value="OTHER">Other</option>
                    </NativeSelect>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reference">Reference</Label>
                    <Input id="reference" name="reference" placeholder="Check # or processor id" />
                  </div>
                  <Button type="submit" className="w-full">Record payment</Button>
                </form>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
