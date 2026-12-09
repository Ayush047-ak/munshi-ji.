<div align="center">
  <img src="public/images/munshi-ji-logo.jpg" alt="Munshi Ji Official Logo" width="140" />
  <h1>Munshi Ji</h1>
  <p>
    <strong>मुहिम आपकी <span style="color:#1E7A46;">credit life</span> आसान बनाने के लिए।</strong>
  </p>
  <p>
    A transparent, responsible credit-life management prototype helping students, first-time credit users, and everyday borrowers understand, build, access, and document credit safely.
  </p>
</div>

---

## Why Munshi Ji?

Millions of students, young professionals, and first-time earners face four recurring credit hurdles:
1. **No Credit History:** Confusion around how credit scores work and temptation to take unnecessary loans just to build a file.
2. **Low CIBIL Scores:** Lack of plain-language diagnosis and clear guidance toward official bureau dispute channels.
3. **Purchase Access Without a Credit Card:** Needing essential purchases (e.g., a ₹50,000 laptop) through a trusted sponsor without transparent reimbursement tracking.
4. **Informal Borrowing Disputes:** Lending or borrowing with friends/family without documented interest terms, schedules, receipts, or voice-understood consent.

**Munshi Ji** brings all of these together in one structured, compliance-first platform—powered by **ElevenLabs Voice Understanding** in regional languages.

---

## Five Core Modules

| # | Module | Route | What It Does |
|---|---|---|---|
| 1 | **CreditStart** | `/credit-start` | Beginner lessons on credit history, `<30%` utilisation, full-due discipline, and a persisted readiness checklist. Never invents a CIBIL score for no-file users. |
| 2 | **CIBIL Improvement** | `/cibil-improvement` | Explicit consent gate before analysing a preloaded demo report or user-uploaded `.json`/`.csv`/`.txt` summary; generates plain-English findings, reminders, and official bureau dispute steps. |
| 3 | **Purchase Assistance** | `/purchase-assistance` | Trusted sponsor request flow (preloaded with Raju's ₹50,000 laptop request to Vikram), sponsor accept/reject, and simulated purchase confirmation—collecting **zero** card numbers, CVVs, PINs, or OTPs. |
| 4 | **Private Lending & Borrowing** | `/private-lending` | Known-party loan & reimbursement documentation with simple/compound interest calculator, independent dual-party acceptance, payment references, neutral disputes, and audit history. |
| 5 | **Credit Kundali** | `/kundali` | Central dashboard strictly separating **A. Official Credit Profile**, **B. Private Financial Commitments**, and **C. Credit Health Guidance**, with user-controlled sharing toggles. |

---

## Voice-Powered Agreement Understanding (ElevenLabs)

Every private lending and purchase reimbursement agreement embeds an interactive voice review system (`components/voice/AgreementVoicePlayer.tsx`) backed by server-side synthesis (`/api/agreements/[id]/voice`):

- **Structured Source of Truth:** Spoken scripts are built deterministically from verified database fields—covering principal, interest rate & type, total repayable, duration, frequency, instalment amount, due dates, late-payment terms, and both parties' obligations.
- **Numerical & Date Accuracy Validator:** Checks every script against structured terms before synthesis.
- **Multilingual Support:** Designed for **English**, **Hindi**, and **Marathi**, with clause-by-clause playback (`Complete Summary`, `Principal & Interest`, `Instalments & Dates`, `Late Terms & Obligations`).
- **Honest Fallback & Non-Signature Safeguard:** Uses server-side `ELEVENLABS_API_KEY` with MP3 caching when configured, and falls back to a clearly labelled **Demo Voice Fallback** when keys are absent—never pretending simulated speech is live ElevenLabs audio, and never treating audio playback as a legal signature.

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Validation & Business Logic:** Zod, deterministic simple/compound repayment calculator, report summary analyser
- **Backend & Persistence:** Next.js Route Handlers, persistent runtime JSON store (`data/runtime/` locally, `/tmp` on Vercel), plus production-ready PostgreSQL / Supabase schema (`supabase/schema.sql`) with Row-Level Security
- **Voice AI:** ElevenLabs Text-to-Speech API (`eleven_multilingual_v2`) via server-only API routes

---

## Getting Started Locally

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev
```

Open `http://localhost:3000`. All five modules and the Demo Persona Switcher (**Raju Sharma**, **Ananya Verma**, **Vikram Mehta**) work immediately without external API keys.

### Optional Environment Variables (`.env.local`)

Copy `.env.example` to `.env.local` to enable live ElevenLabs audio or Supabase persistence:

```env
# Supabase (SQL schema in supabase/schema.sql)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# ElevenLabs (Server-side only — never expose in client code)
ELEVENLABS_API_KEY=
ELEVENLABS_MODEL_ID=eleven_multilingual_v2
ELEVENLABS_VOICE_EN=
ELEVENLABS_VOICE_HI=
ELEVENLABS_VOICE_MR=
```

### Verification Commands

```bash
npm run typecheck
npm run lint
npm run build
```

---

## Compliance & Prototype Boundaries

- **Educational & Record-Keeping Prototype:** Not an RBI-licensed NBFC-P2P, lender, or credit bureau; production deployment requires formal legal review and regulatory/partner authorisations.
- **Strict Separation:** Private repayments tracked in Munshi Ji do **not** automatically change official CIBIL scores and are never blended into a single misleading score.
- **Data Minimisation & Zero Card Data:** No card numbers, CVVs, PINs, or OTPs are ever collected or stored.
- **Clear Provenance Labels:** Every screen marks `Sample / Demo Data`, `User Entered`, or `Simulated Action`.

---

## Project Documentation

Additional architecture and planning documents live in [`docs/`](docs/):
- [`docs/PRODUCT_REQUIREMENTS.md`](docs/PRODUCT_REQUIREMENTS.md)
- [`docs/TECHNICAL_ARCHITECTURE.md`](docs/TECHNICAL_ARCHITECTURE.md)
- [`docs/COMPLIANCE_BOUNDARIES.md`](docs/COMPLIANCE_BOUNDARIES.md)
- [`docs/ELEVENLABS_INTEGRATION.md`](docs/ELEVENLABS_INTEGRATION.md)
- [`docs/DEVELOPMENT_PLAN.md`](docs/DEVELOPMENT_PLAN.md)
