"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { createJob, type JobFormState } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/native-select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { customerName } from "@/lib/format";

type CustomerOpt = { id: string; firstName: string; lastName: string; companyName: string | null; locations: { id: string; label: string; street: string; city: string }[] };
type TechOpt = { id: string; name: string; color: string };

export function JobForm({ customers, techs, defaultCustomerId }: { customers: CustomerOpt[]; techs: TechOpt[]; defaultCustomerId?: string }) {
  const [state, action, pending] = useActionState<JobFormState, FormData>(createJob, {});
  const [customerId, setCustomerId] = useState(defaultCustomerId ?? customers[0]?.id ?? "");
  const locations = customers.find((c) => c.id === customerId)?.locations ?? [];
  const fe = state.fieldErrors ?? {};

  return (
    <form action={action} className="grid max-w-4xl gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader><CardTitle>Who &amp; where</CardTitle></CardHeader>
        <CardContent className="grid gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="customerId">Customer</Label>
            <NativeSelect id="customerId" name="customerId" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              {customers.map((c) => <option key={c.id} value={c.id}>{customerName(c)}</option>)}
            </NativeSelect>
            {fe.customerId ? <p className="text-xs text-destructive">{fe.customerId[0]}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="locationId">Service location</Label>
            <NativeSelect id="locationId" name="locationId" key={customerId} defaultValue={locations[0]?.id}>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.label} — {l.street}, {l.city}</option>)}
            </NativeSelect>
            {fe.locationId ? <p className="text-xs text-destructive">{fe.locationId[0]}</p> : null}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="type">Job type</Label>
              <NativeSelect id="type" name="type" defaultValue="SERVICE_CALL">
                <option value="SERVICE_CALL">Service call</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="ESTIMATE_VISIT">Estimate visit</option>
                <option value="INSTALL">Install</option>
                <option value="WARRANTY">Warranty</option>
                <option value="CALLBACK">Callback</option>
                <option value="EMERGENCY">Emergency</option>
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="priority">Priority</Label>
              <NativeSelect id="priority" name="priority" defaultValue="NORMAL">
                <option value="LOW">Low</option>
                <option value="NORMAL">Normal</option>
                <option value="HIGH">High</option>
                <option value="EMERGENCY">Emergency</option>
              </NativeSelect>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" placeholder="AC not cooling" required />
            {fe.title ? <p className="text-xs text-destructive">{fe.title[0]}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" rows={4} placeholder="What the customer reported, what to bring, etc." />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>When &amp; who</CardTitle></CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="scheduledStart">Start</Label>
              <Input id="scheduledStart" name="scheduledStart" type="datetime-local" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="durationHours">Duration (hours)</Label>
              <Input id="durationHours" name="durationHours" type="number" step="0.5" min="0.5" max="12" defaultValue="2" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Assign techs</Label>
            <div className="grid gap-2">
              {techs.map((t) => (
                <label key={t.id} className="flex cursor-pointer items-center gap-2 rounded-md border p-2 text-sm has-checked:border-primary">
                  <input type="checkbox" name="techIds" value={t.id} className="accent-primary" />
                  <span className="size-3 rounded-full" style={{ background: t.color }} />
                  {t.name}
                </label>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center gap-3 lg:col-span-2">
        <Button type="submit" disabled={pending}>{pending ? "Booking…" : "Book job"}</Button>
        <Button variant="ghost" render={<Link href="/jobs" />}>Cancel</Button>
        {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      </div>
    </form>
  );
}
