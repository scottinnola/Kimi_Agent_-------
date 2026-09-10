# Tegridy Air CRM

The field-service CRM for **Tegridy Air**, built to replace Housecall Pro. One system for the
office and the trucks: customers, service locations, equipment history, scheduling and dispatch,
good/better/best estimates, invoicing, payments, memberships, and the price book.

## Stack

| Layer | Choice |
| --- | --- |
| App | Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript |
| UI | Tailwind CSS 4, shadcn/ui (Base UI), lucide icons |
| Data | PostgreSQL 16, Prisma 7 (`@prisma/adapter-pg`) |
| Validation | zod |

## Getting started

```bash
# 1. Postgres (skip if you already run one locally)
docker compose up -d

# 2. Env
cp .env.example .env          # DATABASE_URL + TZ

# 3. Install, migrate, seed
npm install
npx prisma migrate dev
npx prisma db seed            # demo team, customers, jobs, estimates, invoices

# 4. Run
npm run dev                   # http://localhost:3000
```

Useful commands:

```bash
npm run lint                  # eslint
npx tsc --noEmit              # type check
npm run build                 # production build
npx prisma studio             # browse the database
npx prisma migrate dev --name <change>   # after editing prisma/schema.prisma
```

## What's in the box (v0.1 foundation)

- **Dashboard** — jobs today, revenue this month, outstanding A/R, estimate pipeline, member visits due, today's run sheet, recent activity.
- **Schedule** — day board by technician, unassigned column, unscheduled backlog, prev/next day.
- **Jobs** — list with status filters, create form (customer → location, type, priority, time, crew), detail page with one-click status flow (scheduled → en route → in progress → complete), line items, timeline, activity.
- **Customers** — search, create (contact + primary service address), detail with locations, equipment, memberships, lifetime revenue and balance, tabs for jobs / estimates / invoices / activity, log notes and calls.
- **Estimates** — list with price range and status, detail with Good / Better / Best option cards, internal cost and margin.
- **Invoices** — open/paid/draft filters with overdue highlighting, detail with totals and tax, record payments (card, ACH, cash, check, financing).
- **Price book** — flat-rate items by category with member pricing, cost and margin.
- **Settings** — team roster and the cutover roadmap.

## Data model

`prisma/schema.prisma` is the source of truth. Key entities:

```
User ─┬─ JobAssignment ─ Job ─┬─ JobLineItem ─ PriceBookItem
      └─ Activity            ├─ Estimate ─ EstimateOption ─ EstimateLineItem
                             └─ Invoice ─┬─ InvoiceLineItem
Customer ─┬─ ServiceLocation ─ Equipment └─ Payment
          ├─ ServiceAgreement (memberships)
          └─ Activity (notes, calls, texts, status changes)
```

Money is stored in integer cents. Tax rates are basis points. Every record that came from
Housecall Pro keeps its original id in `externalId` so imports are idempotent.

## Roadmap to the Housecall Pro cutover

1. **Auth + roles** — login, owner/admin/dispatcher/tech/office permissions.
2. **Housecall Pro import** — CSV importers for customers, addresses, jobs, invoices, and price book.
3. **Customer-facing pages** — shareable estimate approval and invoice pay links (Stripe).
4. **Messaging** — appointment confirmations, reminders, on-my-way texts, review requests (Twilio).
5. **Tech mobile view** — today's route, checklists, photos, on-site line items, signature capture.
6. **Online booking** — website widget that drops requests into the unscheduled list.
7. **Reporting** — revenue by tech/type, close rate, membership renewals, A/R aging.
8. **QuickBooks sync**.

## Project layout

```
prisma/            schema, migrations, seed
src/app/           routes (dashboard, schedule, jobs, customers, estimates, invoices, price-book, settings)
src/components/    app shell + shared UI (shadcn in components/ui)
src/lib/           db client, money math, formatting helpers
src/generated/     Prisma client (generated, not committed)
```
