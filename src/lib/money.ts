const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatCents(cents: number): string {
  return usd.format(cents / 100);
}

export function lineTotalCents(quantity: number | { toNumber(): number }, unitPriceCents: number): number {
  const q = typeof quantity === "number" ? quantity : quantity.toNumber();
  return Math.round(q * unitPriceCents);
}

export type LineLike = { quantity: number | { toNumber(): number }; unitPriceCents: number; taxable: boolean };

export function sumLines(lines: LineLike[]) {
  let subtotal = 0;
  let taxable = 0;
  for (const l of lines) {
    const t = lineTotalCents(l.quantity, l.unitPriceCents);
    subtotal += t;
    if (l.taxable) taxable += t;
  }
  return { subtotal, taxable };
}

export function invoiceTotals(lines: LineLike[], taxRateBps: number, discountCents: number) {
  const { subtotal, taxable } = sumLines(lines);
  const tax = Math.round((taxable * taxRateBps) / 10_000);
  const total = Math.max(0, subtotal - discountCents + tax);
  return { subtotal, tax, discount: discountCents, total };
}
