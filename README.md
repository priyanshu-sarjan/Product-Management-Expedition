# Groww GoalAI — 3D Interactive Goal-Based Investing Prototype

An AI-first, deterministic goal-based investing platform designed for young first-time Indian earners (aged **21–28**) saving for life goals **6–36 months away**, inspired by **Groww's** trust model and wrapped in a futuristic **dark-violet + Groww emerald (`#00D09C`) interactive 3D interface**.

Opens straight into the seeded **Aarav (Indore)** demo dashboard with **zero login wall**.

---

## Key Features Implemented

### 1. Pre-loaded Default Persona: Aarav (Indore)
- **Profile:** Aarav, 23 | Sales Executive, Indore | Income: ₹35,000/month
- **Goal:** Buy a Bike | Current Cost: **₹1,20,000** | Timeline: **24 Months**
- **Expected Inflation:** 5%/year → **Inflation-Adjusted Target: ₹1,32,300**
- **Current Savings:** ₹40,000 | **Monthly SIP Capacity:** ₹3,000/month | Separate Emergency Fund: **Yes**
- **Assumptions:** Savings `3%` p.a., Debt MF `7%` p.a., Equity MF `12%` p.a. (clearly labeled *hypothetical/variable*)

### 2. Modular Backend Separation (`src/lib/`)
- **`src/lib/engine.ts` (Pure Deterministic Math Engine — Zero LLM Logic):**
  - Strict annual compounding converted to effective monthly rate: `r_m = (1 + r_a)^(1/12) − 1`
  - **Can-Reach Check (No-Equity Baseline):** Exact shortfall/surplus for 100% Savings (3%) and 100% Debt (7%) vs. `₹1,32,300`
  - **Initial Asset-Class Split:** Rule-based allocation across Savings / Debt MF / Equity MF (no individual stocks or funds)
  - **Month 0 → T Glide Path:** Automatic de-risking curve (Equity → Debt/Savings, reaching `0%` Equity in the final 2 months)
  - **Binary-Search SIP Solver:** Calculates exact Top-Up SIP needed for any target/shock
  - **Moments That Matter Shock Simulator:** Market Dip (−15% M18), Market Rally (+25% M12), Inflation Shock (10% Yr 1), RBI Rate Cut (−0.5% M6), Salary Raise (+20% M12), and 2-Month Job Gap (M12)
- **`src/lib/ai-explainer.ts` (AI Explanation & NLP Layer):**
  - English / Hinglish natural-language parser (`/api/parse-goal`)
  - Plain-language scenario explanations with honest trade-offs in **English & Hinglish**
  - Grounded **"Ask AI Why"** interactive Q&A (`/api/ask-ai`) — reads live engine numbers only

### 3. Interactive 3D, Cursor, Keyboard & Session Experience
- **Interactive 3D Metallic Orbital Rings Core (`Orbital3DCore.tsx`):** Drag to orbit in 3D, hover for magnetic tilt & dynamic specular reflections, double-click or press `Space` for a resonance pulse, and watch colors react live to market shocks.
- **Cursor-Tracking 3D Glass Cards:** Perspective tilt + radial violet/emerald spotlight tracking (`--mx`, `--my`) across cards.
- **Keyboard Shortcuts HUD (`?`):**
  - `1`–`6`: Trigger the 6 "Moments That Matter" scenarios & Consent Card
  - `←` / `→`: Scrub the Glide-Path Month cursor backward/forward
  - `Space`: Fire a shockwave pulse through the 3D core
  - `L`: Toggle **English ↔ Hinglish**
  - `G`: Jump to the Natural-Language Goal Studio
  - `M`: Toggle **Judge Mode** (Architecture, AI Cost & Session Audit Log)
  - `A` / `R`: Reset & reload Aarav (Indore) sample case
- **Persistent Session Telemetry:** Tracks pointer interactions, key triggers, scenarios tested, and explicit consent decisions in `localStorage` + displays a live Audit Trail in Judge Mode.

### 4. Explicit User Consent & SEBI Guardrails
- Built with the native accessible `<dialog>` modal (`ConsentModal.tsx`), showing **Rules Engine** vs **AI Explanation** badges, Before vs After figures, trade-offs, EN/Hinglish toggle, **Approve & Apply**, **Keep Current Plan (Hold)**, **Ask AI Why**, and a concise **SEBI educational disclaimer**.

---

## Run Locally (One Command)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## API Endpoints

| Route | Method | Purpose |
|---|---|---|
| `/api/calculate` | `POST` | Runs deterministic allocation engine + scenario simulator + AI explanation |
| `/api/parse-goal` | `POST` | Parses English/Hinglish goal prompt into structured JSON parameters |
| `/api/ask-ai` | `POST` | Grounded follow-up Q&A referencing live rule-engine figures |

## Deploy to Vercel

1. Push this directory to a GitHub repository.
2. Import the repository in [Vercel](https://vercel.com/new) (Next.js framework preset is auto-detected).
3. Click **Deploy** — no environment variables or database provisioning required.

---

> **Disclaimer:** Educational asset-class prototype only. Returns assume gross annual compounding and exclude taxes, expense ratios, and exit loads. Not guaranteed returns or SEBI-regulated stock/mutual-fund investment advice.
