import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { db } from "@/lib/db";
import { customerName, fmtDate, titleCase } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/empty-state";

export const metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; tag?: string }> }) {
  const { q = "", tag } = await searchParams;
  const term = q.trim();

  const customers = await db.customer.findMany({
    where: {
      AND: [
        tag ? { tags: { has: tag } } : {},
        term
          ? {
              OR: [
                { firstName: { contains: term, mode: "insensitive" } },
                { lastName: { contains: term, mode: "insensitive" } },
                { companyName: { contains: term, mode: "insensitive" } },
                { email: { contains: term, mode: "insensitive" } },
                { phone: { contains: term } },
                { locations: { some: { street: { contains: term, mode: "insensitive" } } } },
              ],
            }
          : {},
      ],
    },
    include: {
      locations: { where: { isPrimary: true }, take: 1 },
      jobs: { orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true, title: true } },
      _count: { select: { jobs: true } },
    },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    take: 200,
  });

  return (
    <>
      <PageHeader
        title="Customers"
        description={`${customers.length} ${tag ? `tagged "${tag}"` : "on file"}`}
        actions={
          <Button render={<Link href="/customers/new" />}>
            <Plus /> New customer
          </Button>
        }
      />

      <form className="flex max-w-md items-center gap-2" action="/customers">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder="Search name, phone, email, address…" className="pl-8" />
        </div>
        {tag ? <input type="hidden" name="tag" value={tag} /> : null}
        <Button type="submit" variant="outline">Search</Button>
      </form>

      {customers.length === 0 ? (
        <EmptyState title="No customers match" hint="Try a different search, or add a new customer." />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead className="hidden md:table-cell">Email</TableHead>
                <TableHead className="hidden lg:table-cell">Address</TableHead>
                <TableHead>Tags</TableHead>
                <TableHead className="text-right">Jobs</TableHead>
                <TableHead className="hidden md:table-cell">Last job</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <Link href={`/customers/${c.id}`} className="font-medium hover:underline">
                      {customerName(c)}
                    </Link>
                    <div className="text-xs text-muted-foreground">{titleCase(c.type)}</div>
                  </TableCell>
                  <TableCell className="tabular-nums">{c.phone ?? "—"}</TableCell>
                  <TableCell className="hidden md:table-cell">{c.email ?? "—"}</TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {c.locations[0] ? `${c.locations[0].street}, ${c.locations[0].city}` : "—"}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {c.tags.map((t) => (
                        <Badge key={t} variant="outline">{t}</Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{c._count.jobs}</TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground">{fmtDate(c.jobs[0]?.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
