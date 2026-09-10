import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { titleCase } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Price book" };

export default async function PriceBookPage() {
  const items = await db.priceBookItem.findMany({ where: { isActive: true }, orderBy: [{ category: "asc" }, { name: "asc" }] });
  const groups = Object.entries(
    items.reduce<Record<string, typeof items>>((acc, i) => {
      (acc[i.category] ??= []).push(i);
      return acc;
    }, {}),
  );

  return (
    <>
      <PageHeader title="Price book" description={`${items.length} active items. Flat-rate pricing with member discounts.`} />
      {groups.map(([category, rows]) => (
        <section key={category} className="space-y-2">
          <h2 className="font-medium">{titleCase(category)}</h2>
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-32">SKU</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">Member</TableHead>
                  <TableHead className="hidden text-right md:table-cell">Cost</TableHead>
                  <TableHead className="hidden text-right md:table-cell">Margin</TableHead>
                  <TableHead className="w-20">Tax</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((i) => {
                  const margin = i.unitPriceCents ? Math.round(((i.unitPriceCents - i.unitCostCents) / i.unitPriceCents) * 100) : 0;
                  return (
                    <TableRow key={i.id}>
                      <TableCell className="font-mono text-xs text-muted-foreground">{i.sku ?? "—"}</TableCell>
                      <TableCell>
                        <div className="font-medium">{i.name}</div>
                        {i.description ? <div className="text-xs text-muted-foreground">{i.description}</div> : null}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{formatCents(i.unitPriceCents)}</TableCell>
                      <TableCell className="text-right tabular-nums">{i.memberPriceCents != null ? formatCents(i.memberPriceCents) : "—"}</TableCell>
                      <TableCell className="hidden text-right tabular-nums md:table-cell">{formatCents(i.unitCostCents)}</TableCell>
                      <TableCell className="hidden text-right tabular-nums md:table-cell">{margin}%</TableCell>
                      <TableCell>{i.taxable ? <Badge variant="outline">taxable</Badge> : null}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </section>
      ))}
    </>
  );
}
