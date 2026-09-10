"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";

const customerSchema = z.object({
  type: z.enum(["RESIDENTIAL", "COMMERCIAL", "PROPERTY_MANAGER"]),
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  companyName: z.string().trim().optional().transform((v) => v || null),
  email: z.string().trim().email().optional().or(z.literal("")).transform((v) => v || null),
  phone: z.string().trim().optional().transform((v) => v || null),
  leadSource: z.enum(["REFERRAL", "GOOGLE", "WEBSITE", "FACEBOOK", "YARD_SIGN", "REPEAT", "HOUSECALL_PRO_IMPORT", "OTHER"]),
  notes: z.string().trim().optional().transform((v) => v || null),
  street: z.string().trim().min(1, "Street is required"),
  street2: z.string().trim().optional().transform((v) => v || null),
  city: z.string().trim().min(1, "City is required"),
  state: z.string().trim().length(2, "Use the 2-letter state code").toUpperCase(),
  zip: z.string().trim().min(5, "ZIP is required"),
  gateCode: z.string().trim().optional().transform((v) => v || null),
});

export type FormState = { error?: string; fieldErrors?: Record<string, string[]> };

export async function createCustomer(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = customerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: "Please fix the highlighted fields.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const { street, street2, city, state, zip, gateCode, ...customer } = parsed.data;

  const created = await db.customer.create({
    data: {
      ...customer,
      locations: { create: { label: customer.type === "RESIDENTIAL" ? "Home" : "Site", street, street2, city, state, zip, gateCode, isPrimary: true } },
      activities: { create: { type: "SYSTEM", body: "Customer created." } },
    },
  });

  revalidatePath("/customers");
  redirect(`/customers/${created.id}`);
}

export async function addCustomerNote(formData: FormData) {
  const customerId = String(formData.get("customerId") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  const type = String(formData.get("type") ?? "NOTE");
  if (!customerId || !body) return;
  if (!["NOTE", "CALL", "SMS", "EMAIL"].includes(type)) return;

  await db.activity.create({ data: { customerId, body, type: type as "NOTE" | "CALL" | "SMS" | "EMAIL" } });
  revalidatePath(`/customers/${customerId}`);
}
