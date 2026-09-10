"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { invoiceTotals } from "@/lib/money";

const paymentSchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.coerce.number().positive("Amount must be greater than zero"),
  method: z.enum(["CARD", "ACH", "CASH", "CHECK", "FINANCING", "OTHER"]),
  reference: z.string().trim().optional().transform((v) => v || null),
});

export async function recordPayment(formData: FormData) {
  const parsed = paymentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const { invoiceId, amount, method, reference } = parsed.data;

  const invoice = await db.invoice.findUnique({ where: { id: invoiceId }, include: { lineItems: true, payments: true } });
  if (!invoice || invoice.status === "VOID") return;

  const amountCents = Math.round(amount * 100);
  const { total } = invoiceTotals(invoice.lineItems, invoice.taxRateBps, invoice.discountCents);
  const paid = invoice.payments.reduce((s, p) => s + p.amountCents, 0) + amountCents;

  await db.$transaction([
    db.payment.create({ data: { invoiceId, amountCents, method, reference } }),
    db.invoice.update({ where: { id: invoiceId }, data: { status: paid >= total ? "PAID" : "PARTIALLY_PAID" } }),
    db.activity.create({
      data: { type: "SYSTEM", customerId: invoice.customerId, jobId: invoice.jobId, body: `Payment of $${amount.toFixed(2)} (${method.toLowerCase()}) recorded on invoice #${invoice.number}.` },
    }),
  ]);

  revalidatePath(`/invoices/${invoiceId}`);
  revalidatePath("/invoices");
  revalidatePath("/");
}
