import { db } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { JobForm } from "./job-form";

export const metadata = { title: "New job" };

export default async function NewJobPage({ searchParams }: { searchParams: Promise<{ customer?: string }> }) {
  const { customer } = await searchParams;
  const [customers, techs] = await Promise.all([
    db.customer.findMany({
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      select: { id: true, firstName: true, lastName: true, companyName: true, locations: { select: { id: true, label: true, street: true, city: true } } },
    }),
    db.user.findMany({ where: { isActive: true, role: { in: ["TECHNICIAN", "OWNER"] } }, orderBy: { name: "asc" }, select: { id: true, name: true, color: true } }),
  ]);

  return (
    <>
      <PageHeader title="New job" description="Book a visit. Leave the time blank to park it on the unscheduled list." />
      <JobForm customers={customers} techs={techs} defaultCustomerId={customer} />
    </>
  );
}
