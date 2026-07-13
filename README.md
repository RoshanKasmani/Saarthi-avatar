# Saarthi — AI Avatar Wealth Guide

**IDBI Innovate 2026 · Track 1 (Digital Wealth Management, Avatar-Based)**

> _Saarthi_ (सारथी) — the charioteer-guide who counselled Arjuna. Our AI avatar plays
> the same role for every bank customer: a personal wealth advisor that reads your
> **actual spending & investment behaviour** and guides you by voice, in your language —
> scalable to millions, right inside the IDBI mobile app.

---

## The problem (from the brief)

> Wealth management and advisory services remain fragmented and largely inaccessible to
> a large number of customers. Absence of comprehensive customer investment behaviour and
> spending habits limits the ability to provide timely, personalized, data-driven guidance.

## Our answer

A talking **avatar advisor** that:

1. **Reads behaviour, not questionnaires** — ingests 6 months of transactions and derives
   risk profile, savings rate, idle-cash, concentration risk, and spending leaks automatically.
2. **Speaks** — voice guidance (English + Hindi) with a lip-syncing avatar; users can **ask by voice**.
3. **Acts** — a prioritised, SEBI-suitability-aware action plan with quantified impact.
4. **Scales** — 100% on-device logic, no per-user advisor cost. Embeds in the IDBI app.

---

## What the judges can try in 60 seconds

1. **Meet Saarthi** → the avatar greets you by name and summarises your money out loud.
2. **Overview** → net worth, financial-health score (5 pillars), allocation, cashflow, holdings.
3. **Insights** → "What Saarthi noticed in your behaviour" — hit **🔊 Narrate all**.
4. **Action Plan** → **🔊 Walk me through the plan** — Saarthi speaks each step.
5. **Goals** → live projections; each goal shows the extra SIP needed to stay on track.
6. **Ask Saarthi** → type or **speak** a question ("Where does my money go?").
7. **Switch persona** (Aarav / Priya / Rajesh) → the entire analysis + advice adapts instantly.

Three personas each tell a different advisory story:

| Persona | Story the data reveals |
|---|---|
| **Aarav**, 28 | High earner leaking money to lifestyle + 42% credit-card debt, under-diversified |
| **Priya**, 38 | Disciplined saver, but under-invested in equity & gold-heavy for long goals |
| **Rajesh**, 54 | Wealthy but over-safe — FD-heavy, retirement income not optimised |

---

## Tech

- **React + Vite + TypeScript + Tailwind** — fast, polished, responsive
- **Web Speech API** — text-to-speech (EN/HI) + speech recognition, zero API keys, works offline
- **Pure-SVG avatar** with lip-sync driven by the speech engine
- **Recharts** + **Framer Motion** for visuals
- **On-device behavioural engine** (`src/engine/`) — deterministic, explainable, LLM-pluggable

### Architecture
```
src/
  data/customers.ts     synthetic customers + seeded transaction generator
  engine/analyze.ts     behavioural engine -> WealthSummary (insights, recos, health score)
  engine/assistant.ts   conversational brain (intent -> answer from your data)
  lib/useSpeech.ts      Web Speech (TTS + STT) React hook with lip-sync
  components/Avatar.tsx  animated SVG avatar
  state/store.tsx       app state: customer, analytics, voice
  sections/             Overview - Insights - Actions - Goals - Chat
```

The advisory logic is deterministic and explainable (important for a bank). It is designed
to drop in an LLM for free-form Q&A and a real Account-Aggregator/UPI data feed for production —
`analyze()` simply consumes a `Customer` object.

---

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build
```

> Voice works best in Chrome/Edge (Web Speech API). Use the 🔊 buttons to make the avatar talk.

---

_Prototype for IDBI Innovate 2026. Uses synthetic data. Provides suitability-aware guidance,
not individual security tips. Investments are subject to market risks._
