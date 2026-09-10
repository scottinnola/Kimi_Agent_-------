"use client";

import { useActionState } from "react";
import Link from "next/link";
import { createCustomer, type FormState } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/native-select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function Field({ label, name, error, children }: { label: string; name: string; error?: string[]; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      {children}
      {error?.length ? <p className="text-xs text-destructive">{error[0]}</p> : null}
    </div>
  );
}

export function CustomerForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createCustomer, {});
  const fe = state.fieldErrors ?? {};

  return (
    <form action={action} className="grid max-w-4xl gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader><CardTitle>Contact</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Customer type" name="type">
            <NativeSelect id="type" name="type" defaultValue="RESIDENTIAL">
              <option value="RESIDENTIAL">Residential</option>
              <option value="COMMERCIAL">Commercial</option>
              <option value="PROPERTY_MANAGER">Property manager</option>
            </NativeSelect>
          </Field>
          <Field label="Lead source" name="leadSource">
            <NativeSelect id="leadSource" name="leadSource" defaultValue="OTHER">
              <option value="REFERRAL">Referral</option>
              <option value="GOOGLE">Google</option>
              <option value="WEBSITE">Website</option>
              <option value="FACEBOOK">Facebook</option>
              <option value="YARD_SIGN">Yard sign</option>
              <option value="REPEAT">Repeat customer</option>
              <option value="OTHER">Other</option>
            </NativeSelect>
          </Field>
          <Field label="First name" name="firstName" error={fe.firstName}><Input id="firstName" name="firstName" required /></Field>
          <Field label="Last name" name="lastName" error={fe.lastName}><Input id="lastName" name="lastName" required /></Field>
          <div className="sm:col-span-2">
            <Field label="Company (optional)" name="companyName"><Input id="companyName" name="companyName" /></Field>
          </div>
          <Field label="Phone" name="phone" error={fe.phone}><Input id="phone" name="phone" type="tel" placeholder="(720) 555-0100" /></Field>
          <Field label="Email" name="email" error={fe.email}><Input id="email" name="email" type="email" /></Field>
          <div className="sm:col-span-2">
            <Field label="Notes" name="notes"><Textarea id="notes" name="notes" rows={3} placeholder="Anything the office or techs should know." /></Field>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Service address</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Street" name="street" error={fe.street}><Input id="street" name="street" required /></Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Apt / Suite" name="street2"><Input id="street2" name="street2" /></Field>
          </div>
          <Field label="City" name="city" error={fe.city}><Input id="city" name="city" required /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="State" name="state" error={fe.state}><Input id="state" name="state" defaultValue="CO" maxLength={2} required /></Field>
            <Field label="ZIP" name="zip" error={fe.zip}><Input id="zip" name="zip" required /></Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Gate code (optional)" name="gateCode"><Input id="gateCode" name="gateCode" /></Field>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center gap-3 lg:col-span-2">
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Create customer"}</Button>
        <Button variant="ghost" render={<Link href="/customers" />}>Cancel</Button>
        {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      </div>
    </form>
  );
}
