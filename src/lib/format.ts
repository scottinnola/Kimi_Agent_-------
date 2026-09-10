import { format, formatDistanceToNow } from "date-fns";

export function fmtDate(d: Date | string | null | undefined) {
  if (!d) return "—";
  return format(new Date(d), "MMM d, yyyy");
}

export function fmtDateTime(d: Date | string | null | undefined) {
  if (!d) return "—";
  return format(new Date(d), "MMM d, yyyy h:mm a");
}

export function fmtTime(d: Date | string | null | undefined) {
  if (!d) return "—";
  return format(new Date(d), "h:mm a");
}

export function fmtAgo(d: Date | string) {
  return formatDistanceToNow(new Date(d), { addSuffix: true });
}

export function customerName(c: { firstName: string; lastName: string; companyName?: string | null }) {
  const person = `${c.firstName} ${c.lastName}`.trim();
  return c.companyName ? `${c.companyName} (${person})` : person;
}

export function addressLine(l: { street: string; street2?: string | null; city: string; state: string; zip: string }) {
  return [l.street, l.street2, `${l.city}, ${l.state} ${l.zip}`].filter(Boolean).join(", ");
}

export function titleCase(s: string) {
  return s
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
