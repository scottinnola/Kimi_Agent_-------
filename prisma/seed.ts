import "dotenv/config";
import { PrismaClient, type CustomerType, type LeadSource, type Prisma } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { addDays, addHours, setHours, setMinutes, startOfDay, subDays } from "date-fns";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

function at(day: Date, hour: number, minute = 0) {
  return setMinutes(setHours(startOfDay(day), hour), minute);
}

async function main() {
  // Wipe in dependency order so the seed is re-runnable.
  await db.activity.deleteMany();
  await db.payment.deleteMany();
  await db.invoiceLineItem.deleteMany();
  await db.invoice.deleteMany();
  await db.estimateLineItem.deleteMany();
  await db.estimateOption.deleteMany();
  await db.estimate.deleteMany();
  await db.jobLineItem.deleteMany();
  await db.jobAssignment.deleteMany();
  await db.job.deleteMany();
  await db.serviceAgreement.deleteMany();
  await db.equipment.deleteMany();
  await db.serviceLocation.deleteMany();
  await db.customer.deleteMany();
  await db.priceBookItem.deleteMany();
  await db.user.deleteMany();

  // ----- Team -----
  const [scott, dispatcher, tech1, tech2] = await Promise.all([
    db.user.create({ data: { email: "scott@tegridyair.com", name: "Scott Innola", role: "OWNER", color: "#0f766e" } }),
    db.user.create({ data: { email: "office@tegridyair.com", name: "Front Office", role: "DISPATCHER", color: "#7c3aed" } }),
    db.user.create({ data: { email: "tech1@tegridyair.com", name: "Randy M.", role: "TECHNICIAN", color: "#2563eb" } }),
    db.user.create({ data: { email: "tech2@tegridyair.com", name: "Towelie T.", role: "TECHNICIAN", color: "#ea580c" } }),
  ]);

  // ----- Price book -----
  const priceBook: Prisma.PriceBookItemCreateInput[] = [
      { sku: "DIAG-STD", name: "Diagnostic Fee", category: "DIAGNOSTIC", unitPriceCents: 8900, unitCostCents: 0, memberPriceCents: 0 },
      { sku: "MAINT-AC", name: "AC Tune-Up (1 system)", category: "MAINTENANCE", unitPriceCents: 14900, unitCostCents: 2500, memberPriceCents: 0 },
      { sku: "MAINT-FURN", name: "Furnace Tune-Up (1 system)", category: "MAINTENANCE", unitPriceCents: 14900, unitCostCents: 2500, memberPriceCents: 0 },
      { sku: "CAP-RUN", name: "Run Capacitor Replacement", category: "REPAIR", unitPriceCents: 28500, unitCostCents: 3500, memberPriceCents: 24225 },
      { sku: "CONT-40A", name: "Contactor Replacement", category: "REPAIR", unitPriceCents: 32500, unitCostCents: 4500, memberPriceCents: 27625 },
      { sku: "REF-R410", name: "R-410A Refrigerant (per lb)", category: "MATERIAL", unitPriceCents: 9500, unitCostCents: 2200, memberPriceCents: 8075 },
      { sku: "MOTOR-CF", name: "Condenser Fan Motor", category: "REPAIR", unitPriceCents: 68500, unitCostCents: 21000, memberPriceCents: 58225 },
      { sku: "BLOWER-ECM", name: "ECM Blower Motor", category: "REPAIR", unitPriceCents: 129500, unitCostCents: 52000, memberPriceCents: 110075 },
      { sku: "TSTAT-SMART", name: "Smart Thermostat Install", category: "IAQ", unitPriceCents: 34900, unitCostCents: 18000, memberPriceCents: 29665 },
      { sku: "UV-LIGHT", name: "UV Air Purifier", category: "IAQ", unitPriceCents: 89500, unitCostCents: 32000, memberPriceCents: 76075 },
      { sku: "INST-AC-3T-14", name: "3-Ton 14.3 SEER2 AC Replacement", category: "INSTALL", unitPriceCents: 695000, unitCostCents: 340000, memberPriceCents: null },
      { sku: "INST-AC-3T-16", name: "3-Ton 16 SEER2 AC Replacement", category: "INSTALL", unitPriceCents: 845000, unitCostCents: 420000, memberPriceCents: null },
      { sku: "INST-HP-3T-18", name: "3-Ton 18 SEER2 Heat Pump System", category: "INSTALL", unitPriceCents: 1195000, unitCostCents: 610000, memberPriceCents: null },
      { sku: "CLUB-ANNUAL", name: "Tegridy Comfort Club (Annual)", category: "MEMBERSHIP", unitPriceCents: 19900, unitCostCents: 0, memberPriceCents: null, taxable: false },
      { sku: "FEE-AFTERHRS", name: "After-Hours Fee", category: "FEE", unitPriceCents: 9900, unitCostCents: 0, memberPriceCents: 0, taxable: false },
  ];
  const pb = await Promise.all(priceBook.map((data) => db.priceBookItem.create({ data })));
  const item = (sku: string) => pb.find((p) => p.sku === sku)!;

  // ----- Customers -----
  type SeedCustomer = {
    firstName: string; lastName: string; companyName?: string; type?: CustomerType; phone: string; email: string | null;
    leadSource: LeadSource; street: string; city: string; state: string; zip: string; tags: string[];
  };
  const customers: SeedCustomer[] = [
    { firstName: "Randy", lastName: "Marsh", phone: "(720) 555-0101", email: "randy@example.com", leadSource: "REFERRAL", street: "1234 Main St", city: "South Park", state: "CO", zip: "80440", tags: ["member"] },
    { firstName: "Sharon", lastName: "Marsh", phone: "(720) 555-0102", email: "sharon@example.com", leadSource: "GOOGLE", street: "1234 Main St", city: "South Park", state: "CO", zip: "80440", tags: [] },
    { firstName: "Gerald", lastName: "Broflovski", phone: "(720) 555-0103", email: "gerald@example.com", leadSource: "WEBSITE", street: "260 Avenue de los Mexicanos", city: "South Park", state: "CO", zip: "80440", tags: ["vip"] },
    { firstName: "Liane", lastName: "Cartman", phone: "(720) 555-0104", email: "liane@example.com", leadSource: "FACEBOOK", street: "28201 E. Bonanza St", city: "South Park", state: "CO", zip: "80440", tags: [] },
    { firstName: "Stuart", lastName: "McCormick", phone: "(720) 555-0105", email: null, leadSource: "YARD_SIGN", street: "1 Railroad Ave", city: "South Park", state: "CO", zip: "80440", tags: ["collections"] },
    { firstName: "Jimbo", lastName: "Kern", companyName: "Jimbo's Guns", type: "COMMERCIAL", phone: "(720) 555-0106", email: "jimbo@example.com", leadSource: "REPEAT", street: "500 Commerce Way", city: "South Park", state: "CO", zip: "80440", tags: ["commercial"] },
    { firstName: "Tweek", lastName: "Tweak", companyName: "Tweek Bros. Coffee", type: "COMMERCIAL", phone: "(720) 555-0107", email: "tweek@example.com", leadSource: "REFERRAL", street: "12 Coffee Ln", city: "South Park", state: "CO", zip: "80440", tags: ["commercial", "member"] },
    { firstName: "Herbert", lastName: "Garrison", phone: "(720) 555-0108", email: "herb@example.com", leadSource: "HOUSECALL_PRO_IMPORT", street: "77 School St", city: "South Park", state: "CO", zip: "80440", tags: [] },
  ];

  const created: { customer: { id: string }; location: { id: string } }[] = [];
  for (const c of customers) {
    const { street, city, state, zip, ...rest } = c;
    const customer = await db.customer.create({
      data: {
        ...rest,
        locations: { create: { label: c.type === "COMMERCIAL" ? "Shop" : "Home", street, city, state, zip, isPrimary: true } },
      },
      include: { locations: true },
    });
    created.push({ customer, location: customer.locations[0] });
  }

  // Equipment for a few homes
  await db.equipment.createMany({
    data: [
      { locationId: created[0].location.id, type: "AIR_CONDITIONER", brand: "Carrier", model: "24ACC636", serial: "4517X12345", tonnage: 3, seer: 13, refrigerant: "R-410A", installedOn: new Date("2012-06-01"), filterSize: "16x25x1" },
      { locationId: created[0].location.id, type: "FURNACE", brand: "Carrier", model: "59SC2B", serial: "2911A67890", btu: 80000, fuelType: "GAS", installedOn: new Date("2012-06-01") },
      { locationId: created[2].location.id, type: "HEAT_PUMP", brand: "Trane", model: "XV18", serial: "19345ABC", tonnage: 4, seer: 18, refrigerant: "R-410A", installedOn: new Date("2021-08-15"), installedByUs: true, warrantyParts: new Date("2031-08-15"), warrantyLabor: new Date("2023-08-15") },
      { locationId: created[6].location.id, type: "PACKAGE_UNIT", brand: "Lennox", model: "LRP14AC", serial: "5820K1122", tonnage: 5, seer: 14, refrigerant: "R-410A", installedOn: new Date("2018-04-10") },
    ],
  });

  // Memberships
  const today = startOfDay(new Date());
  await db.serviceAgreement.createMany({
    data: [
      { customerId: created[0].customer.id, planName: "Tegridy Comfort Club", priceCents: 19900, startsOn: subDays(today, 200), endsOn: addDays(today, 165), nextVisitDue: addDays(today, 20) },
      { customerId: created[6].customer.id, planName: "Tegridy Comfort Club — Commercial", priceCents: 49900, visitsPerYear: 4, startsOn: subDays(today, 60), endsOn: addDays(today, 305), nextVisitDue: addDays(today, 30) },
    ],
  });

  // ----- Jobs across today / this week -----
  const jobsSpec = [
    { c: 0, type: "SERVICE_CALL", status: "SCHEDULED", priority: "HIGH", title: "AC not cooling — warm air from vents", day: 0, hour: 8, techs: [tech1] },
    { c: 3, type: "MAINTENANCE", status: "SCHEDULED", priority: "NORMAL", title: "Fall furnace tune-up", day: 0, hour: 10, techs: [tech2] },
    { c: 6, type: "MAINTENANCE", status: "IN_PROGRESS", priority: "NORMAL", title: "Quarterly RTU maintenance (Comfort Club)", day: 0, hour: 13, techs: [tech1] },
    { c: 4, type: "EMERGENCY", status: "UNSCHEDULED", priority: "EMERGENCY", title: "No heat, kids in the house", day: 0, hour: 15, techs: [] },
    { c: 2, type: "ESTIMATE_VISIT", status: "SCHEDULED", priority: "NORMAL", title: "Quote: replace aging AC + furnace", day: 1, hour: 9, techs: [scott] },
    { c: 1, type: "SERVICE_CALL", status: "SCHEDULED", priority: "NORMAL", title: "Thermostat blank / no display", day: 1, hour: 11, techs: [tech2] },
    { c: 5, type: "INSTALL", status: "SCHEDULED", priority: "NORMAL", title: "Install 3-ton 16 SEER2 system", day: 2, hour: 8, techs: [tech1, tech2] },
    { c: 7, type: "CALLBACK", status: "COMPLETED", priority: "HIGH", title: "Callback: unit short-cycling after cap replacement", day: -2, hour: 14, techs: [tech1] },
    { c: 0, type: "SERVICE_CALL", status: "COMPLETED", priority: "NORMAL", title: "Capacitor replacement", day: -12, hour: 9, techs: [tech1] },
    { c: 6, type: "SERVICE_CALL", status: "COMPLETED", priority: "NORMAL", title: "Condenser fan motor replacement", day: -20, hour: 8, techs: [tech2] },
  ] as const;

  const jobs = [];
  for (const j of jobsSpec) {
    const day = addDays(today, j.day);
    const start = at(day, j.hour);
    const isScheduled = j.status !== "UNSCHEDULED";
    const job = await db.job.create({
      data: {
        customerId: created[j.c].customer.id,
        locationId: created[j.c].location.id,
        type: j.type,
        status: j.status,
        priority: j.priority,
        title: j.title,
        scheduledStart: isScheduled ? start : null,
        scheduledEnd: isScheduled ? addHours(start, j.type === "INSTALL" ? 8 : 2) : null,
        startedAt: j.status === "IN_PROGRESS" || j.status === "COMPLETED" ? start : null,
        completedAt: j.status === "COMPLETED" ? addHours(start, 2) : null,
        createdById: dispatcher.id,
        assignments: { create: j.techs.map((t, i) => ({ userId: t.id, isLead: i === 0 })) },
      },
    });
    jobs.push(job);
  }

  // Line items + invoices for completed jobs
  const completed = jobs.filter((j) => j.status === "COMPLETED");
  const invoiceSpecs: Record<number, { sku: string; qty?: number }[]> = {
    0: [{ sku: "DIAG-STD" }],
    1: [{ sku: "DIAG-STD" }, { sku: "CAP-RUN" }],
    2: [{ sku: "DIAG-STD" }, { sku: "MOTOR-CF" }, { sku: "REF-R410", qty: 2 }],
  };
  let idx = 0;
  for (const job of completed) {
    const lines = invoiceSpecs[idx] ?? [{ sku: "DIAG-STD" }];
    const paidInFull = idx !== 1;
    const inv = await db.invoice.create({
      data: {
        customerId: job.customerId,
        jobId: job.id,
        status: paidInFull ? "PAID" : "SENT",
        issuedAt: job.completedAt ?? new Date(),
        dueAt: addDays(job.completedAt ?? new Date(), 15),
        taxRateBps: 825,
        lineItems: {
          create: lines.map((l, i) => {
            const p = item(l.sku);
            return { priceBookItemId: p.id, name: p.name, quantity: l.qty ?? 1, unitPriceCents: p.unitPriceCents, unitCostCents: p.unitCostCents, taxable: p.taxable, sortOrder: i };
          }),
        },
      },
      include: { lineItems: true },
    });
    if (paidInFull) {
      const subtotal = inv.lineItems.reduce((s, l) => s + Number(l.quantity) * l.unitPriceCents, 0);
      const taxable = inv.lineItems.filter((l) => l.taxable).reduce((s, l) => s + Number(l.quantity) * l.unitPriceCents, 0);
      const total = subtotal + Math.round((taxable * 825) / 10000);
      await db.payment.create({ data: { invoiceId: inv.id, amountCents: total, method: idx === 0 ? "CARD" : "CHECK", reference: idx === 0 ? "ch_3Kx9" : "#4471" } });
    }
    idx++;
  }

  // An estimate with Good / Better / Best
  await db.estimate.create({
    data: {
      customerId: created[2].customer.id,
      locationId: created[2].location.id,
      jobId: jobs[4].id,
      status: "SENT",
      title: "System Replacement — 260 Avenue de los Mexicanos",
      message: "Thanks for having us out. Here are three options for replacing your 2012 system.",
      sentAt: subDays(new Date(), 1),
      expiresAt: addDays(today, 30),
      createdById: scott.id,
      options: {
        create: [
          { name: "Good", sortOrder: 0, description: "Reliable 14.3 SEER2 replacement, 10-yr parts warranty.", lineItems: { create: [{ priceBookItemId: item("INST-AC-3T-14").id, name: item("INST-AC-3T-14").name, unitPriceCents: 695000, unitCostCents: 340000 }] } },
          { name: "Better", sortOrder: 1, isRecommended: true, description: "16 SEER2 two-stage system with smart thermostat.", lineItems: { create: [{ priceBookItemId: item("INST-AC-3T-16").id, name: item("INST-AC-3T-16").name, unitPriceCents: 845000, unitCostCents: 420000 }, { priceBookItemId: item("TSTAT-SMART").id, name: item("TSTAT-SMART").name, unitPriceCents: 34900, unitCostCents: 18000 }] } },
          { name: "Best", sortOrder: 2, description: "18 SEER2 variable-speed heat pump, UV purifier, smart thermostat.", lineItems: { create: [{ priceBookItemId: item("INST-HP-3T-18").id, name: item("INST-HP-3T-18").name, unitPriceCents: 1195000, unitCostCents: 610000 }, { priceBookItemId: item("UV-LIGHT").id, name: item("UV-LIGHT").name, unitPriceCents: 89500, unitCostCents: 32000 }, { priceBookItemId: item("TSTAT-SMART").id, name: item("TSTAT-SMART").name, unitPriceCents: 34900, unitCostCents: 18000 }] } },
        ],
      },
    },
  });

  // Activity
  await db.activity.createMany({
    data: [
      { type: "CALL", body: "Customer called: AC blowing warm since last night. Booked for 8am.", customerId: created[0].customer.id, jobId: jobs[0].id, userId: dispatcher.id },
      { type: "NOTE", body: "Gate code is 4471. Dog in backyard (friendly).", customerId: created[0].customer.id, userId: dispatcher.id },
      { type: "SMS", body: "Sent on-my-way text.", customerId: created[6].customer.id, jobId: jobs[2].id, userId: tech1.id },
      { type: "STATUS_CHANGE", body: "Estimate #1 sent to customer.", customerId: created[2].customer.id, jobId: jobs[4].id, userId: scott.id },
    ],
  });

  console.log(`Seeded ${customers.length} customers, ${jobs.length} jobs, ${pb.length} price book items.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
