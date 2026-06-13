# GNRG Dialer — AI Solar Qualification Desk

A beautiful, fully functional web app for **Riley**, GNRG Inc's honest AI energy
consultant. Riley qualifies homeowners on the utility bill, surfaces the credit
incentive as upside, books free solar consultations — and **never forces an
appointment**. Trust first, booking second.

Built from the **GNRG Master System Prompt v1.0**, with a UI styled to match
GNRG's clean-energy brand (gnrg.co).

> Run `npm run dev` and open http://localhost:3000 — the app loads with a
> realistic seeded dataset, so every page is populated immediately.

## What's inside

| Page | What it does |
| --- | --- |
| **Dashboard** | Live KPIs, 14-day call volume, outcome donut, the "honest funnel," upcoming consults, recent calls. |
| **Dialer** | The centerpiece. Watch Riley qualify in real time with the **Fit Check** gates lighting up, the live transcript, and the CRM capture record. Three modes (below). |
| **Leads** | Searchable/filterable pipeline, CSV import + template, add-lead form, per-lead drawer with full call history. |
| **Appointments** | Booked consultations grouped by day, confirm / complete / cancel / reschedule, incentive flags. |
| **Call Log** | Every conversation with full transcript and the Section 11 capture JSON. |
| **Playbook** | The entire master prompt rendered as a gorgeous, scannable reference — Prime Directive, Fit Check, call flow, no-forcing rules, compliance, objection library, example call. |
| **Settings** | All Section 0 configurable variables, qualification thresholds, TCPA call window, voice toggle, and data controls. |

## The qualification engine

The Fit Check is enforced in code (`src/lib/agent/engine.ts`), exactly per the prompt:

- **Gate 1 — Homeowner & decision-maker** (required)
- **Gate 2 — In service area** (TX / CA, required)
- **Gate 3 — Monthly bill ≥ $100** (required, the core qualifier)
- **Bonus flag — Credit 650+** unlocks special incentives, but is *never* a disqualifier

The "no-forcing" rules are built in: one gentle re-ask max, honest non-fit exits
for low bills / renters / out-of-area, instant DNC handling, no $0-bill
guarantees, no credit pulls, and AI disclosure on request. Every call writes the
full **Section 11 Data Capture Schema** to the (local) CRM.

## Dialer modes

1. **Demo** — Riley talks to a simulated homeowner (12 weighted personas: warm &
   qualified, cautious, spouse-checker, low-bill, renter, busy, not-interested,
   info-first, DNC, wrong-number, existing-customer, voicemail). Fully automated.
2. **Practice** — scripted Riley follows the playbook; *you* type as the homeowner.
3. **Live AI** — Riley runs on Claude using the full master prompt
   (`src/lib/agent/systemPrompt.ts`). Enabled automatically when `ANTHROPIC_API_KEY`
   is set; otherwise the app falls back to the scripted engine with no setup.

Optional browser text-to-speech reads Riley's lines aloud.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
```

Production build:

```bash
npm run build && npm start
```

### Enable Live AI (optional)

```bash
export ANTHROPIC_API_KEY=sk-ant-...
export ANTHROPIC_MODEL=claude-sonnet-4-6   # optional, this is the default
npm run dev
```

The `/api/agent` route proxies turns to the Claude Messages API server-side, so
the key never reaches the browser.

## Tech

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS v4** with a hand-built GNRG design system (`globals.css`)
- **Zustand** with `localStorage` persistence — seeded with a realistic GNRG
  dataset on first load (29 leads, 20 calls, 5 appointments)
- Hand-rolled SVG icons, charts (bar / donut / funnel), and logo — zero UI deps

## Project layout

```
src/
  app/                  # routes: dashboard, dialer, leads, appointments, calls, playbook, settings
    api/agent/route.ts  # server-side Claude proxy for Live AI mode
  components/           # Shell, UI primitives, icons, logo
  lib/
    agent/
      engine.ts         # the Fit Check state machine + capture builder
      personas.ts       # simulated homeowners for Demo mode
      parse.ts          # intent + entity extraction (bill, time, email, state…)
      systemPrompt.ts   # the master prompt, bound to live settings
    store.ts            # Zustand store (persisted)
    seed.ts             # realistic GNRG demo dataset
    types.ts            # shared types incl. Section 11 capture schema
```

## Data & privacy

Everything lives in your browser's local storage. Nothing leaves the device
except Live-AI turns (only when you've configured a key). Reset the demo data or
clear everything from **Settings → Data**.

---

GNRG Inc · TDLR Lic #36752 · BBB Accredited · Serves Texas & California · gnrg.co
# leland-dialer
