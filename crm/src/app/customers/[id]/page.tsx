import Link from "next/link";
import { notFound } from "next/navigation";
import { Mail, MapPin, Phone, Plus } from "lucide-react";
import { db } from "@/lib/db";
import { addressLine, customerName, fmtAgo, fmtDate, fmtDateTime, titleCase } from "@/lib/format";
import { formatCents, invoiceTotals } from "@/lib/money";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/native-select";
import { EmptyState } from "@/components/empty-state";
import { addCustomerNote } from "../actions";

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await db.customer.findUnique({
    where: { id },
    include: {
      locations: { include: { equipment: true }, orderBy: { isPrimary: "desc" } },
      jobs: { include: { assignments: { include: { user: true } } }, orderBy: { createdAt: "desc" } },
      estimates: { include: { options: { include: { lineItems: true } } }, orderBy: { createdAt: "desc" } },
      invoices: { include: { lineItems: true, payments: true }, orderBy: { issuedAt: "desc" } },
      serviceAgreements: { orderBy: { endsOn: "desc" } },
      activities: { include: { user: true }, orderBy: { createdAt: "desc" }, take: 50 },
    },
  });
  if (!c) notFound();

  const lifetime = c.invoices.flatMap((i) => i.payments).reduce((s, p) => s + p.amountCents, 0);
  const balance = c.invoices
    .filter((i) => !["PAID", "VOID", "DRAFT"].includes(i.status))
    .reduce((s, i) => s + invoiceTotals(i.lineItems, i.taxRateBps, i.discountCents).total - i.payments.reduce((a, p) => a + p.amountCents, 0), 0);
  const activeMembership = c.serviceAgreements.find((a) => a.status === "ACTIVE");

  return (
    <>
      <PageHeader
        title={customerName(c)}
        description={`${titleCase(c.type)} · ${titleCase(c.leadSource)} · customer since ${fmtDate(c.createdAt)}`}
        actions={
          <>
            <Button variant="outline" render={<Link href={`/estimates?customer=${c.id}`} />}>Estimates</Button>
            <Button render={<Link href={`/jobs/new?customer=${c.id}`} />}>
              <Plus /> New job
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Contact</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-center gap-2"><Phone className="size-4 text-muted-foreground" /> {c.phone ?? "—"}{c.altPhone ? ` · ${c.altPhone}` : ""}</div>
              <div className="flex items-center gap-2"><Mail className="size-4 text-muted-foreground" /> {c.email ?? "—"}</div>
              <div className="flex flex-wrap gap-1 pt-1">
                {activeMembership ? <Badge>{activeMembership.planName}</Badge> : null}
                {c.doNotService ? <Badge variant="destructive">Do not service</Badge> : null}
                {c.tags.map((t) => <Badge key={t} variant="outline">{t}</Badge>)}
              </div>
              {c.notes ? <p className="rounded-md bg-muted p-2 text-muted-foreground">{c.notes}</p> : null}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div className="rounded-md border p-2">
                  <div className="text-xs text-muted-foreground">Lifetime revenue</div>
                  <div className="font-medium tabular-nums">{formatCents(lifetime)}</div>
                </div>
                <div className="rounded-md border p-2">
                  <div className="text-xs text-muted-foreground">Balance due</div>
                  <div className={`font-medium tabular-nums ${balance > 0 ? "text-destructive" : ""}`}>{formatCents(balance)}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Service locations</CardTitle></CardHeader>
            <CardContent className="space-y-4 text-sm">
              {c.locations.map((l) => (
                <div key={l.id} className="space-y-1">
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    <div>
                      <div className="font-medium">{l.label}{l.isPrimary ? " · primary" : ""}</div>
                      <div>{addressLine(l)}</div>
                      {l.gateCode ? <div className="text-xs text-muted-foreground">Gate: {l.gateCode}</div> : null}
                      {l.accessNotes ? <div className="text-xs text-muted-foreground">{l.accessNotes}</div> : null}
                    </div>
                  </div>
                  {l.equipment.length ? (
                    <ul className="ml-6 space-y-1">
                      {l.equipment.map((e) => (
                        <li key={e.id} className="rounded-md border p-2">
                          <div className="font-medium">{titleCase(e.type)} {e.tonnage ? `· ${e.tonnage} ton` : ""}{e.seer ? ` · ${e.seer} SEER` : ""}</div>
                          <div className="text-xs text-muted-foreground">
                            {[e.brand, e.model, e.serial ? `S/N ${e.serial}` : null].filter(Boolean).join(" · ")}
                            {e.installedOn ? ` · installed ${fmtDate(e.installedOn)}` : ""}
                            {e.installedByUs ? " · by Tegridy" : ""}
                          </div>
                          {e.warrantyParts ? <div className="text-xs text-muted-foreground">Parts warranty to {fmtDate(e.warrantyParts)}</div> : null}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="ml-6 text-xs text-muted-foreground">No equipment on file.</div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {c.serviceAgreements.length ? (
            <Card>
              <CardHeader><CardTitle>Memberships</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm">
                {c.serviceAgreements.map((a) => (
                  <div key={a.id} className="rounded-md border p-2">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{a.planName}</span>
                      <StatusBadge status={a.status} />
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatCents(a.priceCents)} / {a.billingPeriod.toLowerCase()} · {a.visitsPerYear} visits/yr · {a.discountPct}% off repairs
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {fmtDate(a.startsOn)} → {fmtDate(a.endsOn)} · next visit due {fmtDate(a.nextVisitDue)}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="lg:col-span-2">
          <Tabs defaultValue="jobs">
            <TabsList>
              <TabsTrigger value="jobs">Jobs ({c.jobs.length})</TabsTrigger>
              <TabsTrigger value="estimates">Estimates ({c.estimates.length})</TabsTrigger>
              <TabsTrigger value="invoices">Invoices ({c.invoices.length})</TabsTrigger>
              <TabsTrigger value="activity">Activity</TabsTrigger>
            </TabsList>

            <TabsContent value="jobs" className="space-y-2 pt-3">
              {c.jobs.length === 0 ? <EmptyState title="No jobs yet" /> : c.jobs.map((j) => (
                <Link key={j.id} href={`/jobs/${j.id}`} className="flex items-center gap-3 rounded-md border p-3 hover:bg-muted/50">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">#{j.number} · {j.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {titleCase(j.type)} · {j.scheduledStart ? fmtDateTime(j.scheduledStart) : "Unscheduled"}
                      {j.assignments.length ? ` · ${j.assignments.map((a) => a.user.name).join(", ")}` : ""}
                    </div>
                  </div>
                  <StatusBadge status={j.status} />
                </Link>
              ))}
            </TabsContent>

            <TabsContent value="estimates" className="space-y-2 pt-3">
              {c.estimates.length === 0 ? <EmptyState title="No estimates yet" /> : c.estimates.map((e) => {
                const high = e.options.reduce((m, o) => Math.max(m, invoiceTotals(o.lineItems, 0, 0).total), 0);
                return (
                  <Link key={e.id} href={`/estimates/${e.id}`} className="flex items-center gap-3 rounded-md border p-3 hover:bg-muted/50">
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">#{e.number} · {e.title}</div>
                      <div className="text-xs text-muted-foreground">{e.options.length} options · up to {formatCents(high)} · {fmtDate(e.createdAt)}</div>
                    </div>
                    <StatusBadge status={e.status} />
                  </Link>
                );
              })}
            </TabsContent>

            <TabsContent value="invoices" className="space-y-2 pt-3">
              {c.invoices.length === 0 ? <EmptyState title="No invoices yet" /> : c.invoices.map((i) => {
                const t = invoiceTotals(i.lineItems, i.taxRateBps, i.discountCents);
                const paid = i.payments.reduce((s, p) => s + p.amountCents, 0);
                return (
                  <Link key={i.id} href={`/invoices/${i.id}`} className="flex items-center gap-3 rounded-md border p-3 hover:bg-muted/50">
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">Invoice #{i.number}</div>
                      <div className="text-xs text-muted-foreground">Issued {fmtDate(i.issuedAt)} · due {fmtDate(i.dueAt)}</div>
                    </div>
                    <div className="text-right text-sm tabular-nums">
                      <div>{formatCents(t.total)}</div>
                      {t.total - paid > 0 ? <div className="text-xs text-destructive">{formatCents(t.total - paid)} due</div> : null}
                    </div>
                    <StatusBadge status={i.status} />
                  </Link>
                );
              })}
            </TabsContent>

            <TabsContent value="activity" className="space-y-4 pt-3">
              <form action={addCustomerNote} className="space-y-2 rounded-md border p-3">
                <input type="hidden" name="customerId" value={c.id} />
                <div className="flex gap-2">
                  <NativeSelect name="type" defaultValue="NOTE" className="w-32">
                    <option value="NOTE">Note</option>
                    <option value="CALL">Call</option>
                    <option value="SMS">Text</option>
                    <option value="EMAIL">Email</option>
                  </NativeSelect>
                  <Textarea name="body" rows={2} placeholder="Log a note, call, or text…" required className="flex-1" />
                </div>
                <div className="flex justify-end"><Button type="submit" size="sm">Add</Button></div>
              </form>
              {c.activities.map((a) => (
                <div key={a.id} className="flex gap-3 text-sm">
                  <Badge variant="outline" className="h-fit shrink-0">{titleCase(a.type)}</Badge>
                  <div>
                    <div>{a.body}</div>
                    <div className="text-xs text-muted-foreground">{a.user?.name ?? "System"} · {fmtAgo(a.createdAt)}</div>
                  </div>
                </div>
              ))}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </>
  );
}
