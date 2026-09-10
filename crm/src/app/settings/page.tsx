import { db } from "@/lib/db";
import { titleCase } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const users = await db.user.findMany({ orderBy: [{ role: "asc" }, { name: "asc" }] });
  return (
    <>
      <PageHeader title="Settings" description="Team, company profile, and integrations." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Team</CardTitle>
            <CardDescription>Who can log in and what they can do.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {users.map((u) => (
              <div key={u.id} className="flex items-center gap-3 rounded-md border p-2">
                <span className="size-3 rounded-full" style={{ background: u.color }} />
                <div className="flex-1">
                  <div className="font-medium">{u.name}</div>
                  <div className="text-xs text-muted-foreground">{u.email}</div>
                </div>
                <Badge variant="outline">{titleCase(u.role)}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Coming up</CardTitle>
            <CardDescription>Planned for the Housecall Pro cutover.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              <li>Login and role-based permissions</li>
              <li>Housecall Pro CSV import (customers, jobs, invoices)</li>
              <li>Card payments and customer-facing estimate/invoice pages</li>
              <li>Automated appointment reminders and on-my-way texts</li>
              <li>Technician mobile view with photos and checklists</li>
              <li>Online booking widget for the website</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
