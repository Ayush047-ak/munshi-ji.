<div align="center">
  <img src="public/images/munshi-ji-logo.jpg" alt="Munshi Ji Official Logo" width="140" />
  <h1>Munshi Ji</h1>
  <p>
    <strong>मुहिम आपकी <span style="color:#1E7A46;">credit life</span> आसान बनाने के लिए।</strong>
  </p>
  <p>
    A compliance-first credit-life management platform designed to help students, first-time credit users, and everyday borrowers understand credit, review reports safely, coordinate trusted purchase sponsorships, and document known-party agreements with regional-language voice clarity.
  </p>
</div>

---

## Executive Overview

Millions of students and early-career earners across India struggle with four connected challenges:
1. **Zero Credit History:** Confusion around how bureaus work and pressure to take unnecessary loans just to generate a score.
2. **Low or Damaged CIBIL Scores:** Lack of plain-language diagnosis distinguishing factual bureau entries from actionable next steps.
3. **Purchase Access Without a Credit Card:** Relying on a trusted friend or family member for an essential purchase (e.g., a ₹50,000 study laptop) without structured reimbursement records.
4. **Informal Borrowing Disputes:** Verbal commitments among known contacts breaking down due to undocumented interest, dates, and unclear party obligations.

**Munshi Ji** connects five focused modules into a single coherent journey while enforcing strict legal, privacy, and data-separation boundaries.

---

## Five Connected Modules

| # | Module | Route | Core Capabilities |
|---|---|---|---|
| 1 | **CreditStart** | `/credit-start` | Beginner education distinguishing *No Credit History* from *Low Score*, `<30%` utilisation rules, full-due habits, secured starter concepts, and a persisted readiness checklist. Never invents an official CIBIL score. |
| 2 | **CIBIL Improvement** | `/cibil-improvement` | Mandatory consent gate, `.pdf`/`.json`/`.csv`/`.txt` report parsing, strict separation of **Official Report Facts** vs **AI Guidance Observations**, prioritised actions (`Priority 1–3`), official bureau dispute links, and user-controlled data deletion. |
| 3 | **Purchase Assistance** | `/purchase-assistance` | Trusted sponsor request flow (item, merchant, amount, proposed reimbursement schedule), sponsor approval creating a dual-acceptance sponsorship agreement, independent purchase recording, and zero collection of card numbers, CVVs, PINs, or OTPs. |
| 4 | **Private Agreement Tracker** | `/private-lending` | Known-party record keeping gated by independent prior agreement outside Munshi Ji, deterministic simple/compound schedules, mandatory no-harassment & emergency-notice clauses, version invalidation on edit, independent two-party acceptance, self-reported vs counterparty-acknowledged repayments, and structured grievance logs. |
| 5 | **Credit Kundali** | `/kundali` | Consolidated financial overview keeping **Section A (Official Credit Profile)**, **Section B (Private Financial Commitments)**, and **Section C (Credit Health Guidance)** strictly isolated with user-controlled sharing toggles. |

---

## System Architecture

Munshi Ji uses a layered, modular full-stack architecture built on **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS v4**, and **server-side API routes** so financial calculations, consent verification, session signing, and ElevenLabs API credentials never touch browser code.

```mermaid
flowchart TB
    subgraph Client["Presentation Layer (Next.js App Router + React 19 + Tailwind CSS)"]
        UI_Home["Landing & Navigation Shell<br/>(AppShell + Notifications Bell)"]
        UI_Modules["5 Core Modules<br/>(CreditStart, CIBIL, Purchase, Agreement Tracker, Kundali)"]
        UI_Voice["AgreementVoicePlayer<br/>(5-Language Streaming & Clause Selector)"]
        UI_Auth["Account Session & Isolated Evaluator<br/>(/account, /evaluator)"]
    end

    subgraph API["Server API Layer (Next.js Route Handlers + Zod Validation)"]
        Auth["/api/auth & HMAC Session<br/>(HTTP-only Signed Cookie)"]
        CreditAPI["/api/credit-start & /api/cibil/analyze<br/>(Consent Gate + 2MB File/PDF Guard)"]
        AgrAPI["/api/purchase-requests & /api/agreements<br/>(Gate Check, Dual Accept, Version Invalidation)"]
        VoiceAPI["/api/agreements/[id]/voice & /voice/stream<br/>(Party Access Check + Chunked MP3 Stream)"]
    end

    subgraph Services["Domain & Integration Services (Server-Only)"]
        Calc["Repayment Calculator<br/>(Simple & Monthly Compound Engine)"]
        PDF["Report Analyzer<br/>(FlateDecode PDF Text + JSON/CSV/TXT Parser)"]
        Script["Voice Script Builder<br/>(Deterministic EN/HI/MR/TE/BN Scripts)"]
        Validator["Accuracy Validator<br/>(Principal, Rate, Instalment & Date Verification)"]
        ELClient["ElevenLabs Streaming Client<br/>(In-Memory Cache + In-Flight Stream Multiplexer)"]
    end

    subgraph External["External Services & Persistence"]
        ELAPI["ElevenLabs TTS API<br/>(eleven_flash_v2_5 for EN/HI, eleven_v3 for MR/TE/BN)"]
        Store["Runtime Persistence & Audit Log<br/>(Local JSON / Vercel /tmp + Supabase PostgreSQL Schema)"]
    end

    UI_Modules --> Auth
    UI_Modules --> CreditAPI
    UI_Modules --> AgrAPI
    UI_Voice --> VoiceAPI
    UI_Auth --> Auth

    CreditAPI --> PDF
    AgrAPI --> Calc
    VoiceAPI --> Script
    Script --> Validator
    Validator --> ELClient
    ELClient --> ELAPI

    Auth --> Store
    CreditAPI --> Store
    AgrAPI --> Store
    VoiceAPI --> Store
```

### Architecture Highlights
1. **Strict Server-Side Trust Boundary:** All financial schedule calculations, party authorisation checks (`borrowerId` / `lenderOrSponsorId`), consent enforcement, and ElevenLabs API requests execute exclusively inside Next.js Route Handlers validated with **Zod** schemas.
2. **Signed HTTP-Only Sessions (`lib/auth/session.ts`):** User sessions are signed via `HMAC-SHA256` (`crypto.timingSafeEqual` verification) in HTTP-only cookies so each party must review and accept agreements from their own separate account.
3. **Data Minimisation & Zero Credential Storage:** Database schemas and UI forms contain zero fields for card numbers, CVVs, PINs, or OTPs. ElevenLabs payloads contain only structured agreement text—never user emails, phone numbers, or account identifiers.
4. **Clean Persistence Abstraction:** Works immediately locally (`data/runtime/munshi-db.json`) and on Vercel serverless (`/tmp/munshi-ji-runtime`), paired with a production-ready 14-table PostgreSQL schema with Row-Level Security (`supabase/schema.sql`).

---

## End-to-End Data Flows

### 1. Private Agreement Tracker & Credit Kundali Separation Flow

```mermaid
sequenceDiagram
    actor PartyA as Party A (Account 1)
    actor PartyB as Party B (Account 2)
    participant API as Next.js API + Zod
    participant Calc as Repayment Calculator
    participant DB as Store + Audit Log
    participant Kundali as Credit Kundali

    PartyA->>API: Confirm outside agreement = YES + submit terms
    API->>Calc: Validate & compute simple/compound schedule
    Calc-->>API: Verified total, instalments & due dates
    API->>DB: Save Agreement v1 (status: pending_acceptance) + notify Party B
    PartyA->>API: Independent acceptance (v1)
    PartyB->>API: Independent acceptance (v1)
    API->>DB: Record dual timestamps -> status: active

    Note over PartyA,DB: Editing terms creates v2 and invalidates all prior acceptances

    PartyA->>API: Record self-reported payment (Ref + Receipt)
    API->>DB: Save status = self_reported + notify Party B
    PartyB->>API: Acknowledge receipt
    API->>DB: Update verificationStatus = acknowledged
    DB-->>Kundali: Render under Section B (Strictly isolated from Section A Official Profile)
```

**Why this matters:**
- **No Unlicensed P2P Matching:** Users must confirm they independently arranged terms outside Munshi Ji before creating a record; selecting *"No"* blocks creation.
- **Version Integrity:** Any term modification increments `versionNumber`, preserves `versionHistory`, clears prior acceptances, and notifies the counterparty to re-review.
- **Honest Payment States:** Self-reported payment references are never mislabelled as bank-verified; they explicitly transition from `self_reported` to `acknowledged` only when the counterparty confirms receipt.
- **Zero Score Blending:** Section B (*Private Commitments*) never leaks into or alters Section A (*Official Credit Profile*) inside Credit Kundali.

---

### 2. Low-Latency 5-Language ElevenLabs Voice Pipeline

```mermaid
sequenceDiagram
    participant UI as AgreementVoicePlayer
    participant Prep as POST /voice (prepareOnly)
    participant Stream as GET /voice/stream
    participant Cache as Memory/Disk Cache + Stream Multiplexer
    participant EL as ElevenLabs Streaming API

    UI->>Prep: Pre-fetch verified script on agreement/language load
    Prep-->>UI: Localized script (EN/HI/MR/TE/BN) + Accuracy Check Passed
    UI->>Stream: Background pre-warm MP3 stream
    Stream->>Cache: Check memoryAudioCache / activeStreams
    alt Cache Miss
        Stream->>EL: POST /v1/text-to-speech/{voice}/stream<br/>(eleven_flash_v2_5 for EN/HI, eleven_v3 for MR/TE/BN)
        EL-->>Cache: Progressive MP3 chunks (mp3_22050_32)
        Cache-->>Stream: Broadcast chunks immediately + save MP3
    end
    Note over UI,Stream: User clicks "Explain Agreement" -> <audio> plays cached/multiplexed stream immediately (<1s)
```

**Key Voice Engineering Decisions:**
- **Deterministic Source of Truth (`services/elevenlabs/scriptBuilder.ts`):** Every spoken explanation in **English, Hindi, Marathi, Telugu, and Bengali** is constructed deterministically from verified database fields—completely localized with zero English boilerplate mixed into regional outputs.
- **Pre-Synthesis Accuracy Validator (`services/elevenlabs/accuracyValidator.ts`):** Verifies that principal, interest rate, duration, instalment amount, total repayable, and due dates match the agreement version before streaming.
- **Smart Model Routing & Stream Multiplexing (`services/elevenlabs/elevenlabsClient.ts`):** Routes English and Hindi to **`eleven_flash_v2_5`** for sub-second streaming and Marathi, Telugu, and Bengali to **`eleven_v3`** for native regional pronunciation, while multiplexing concurrent pre-warm and playback requests so ElevenLabs is never called twice for the same clause.
- **Transparent Error & Fallback Handling:** If `ELEVENLABS_API_KEY` is missing or the API returns an error, the UI surfaces the real server error, keeps the verified written script readable with a **Retry** button, and offers an explicitly labelled browser-speech fallback option.

---

## Verified Calculation & Quality Benchmarks

- **Deterministic Financial Test (`₹12,000` principal, `6%` simple annual interest, `6` months):**
  - Calculated Interest: `₹360`
  - Total Repayment: `₹12,360`
  - Monthly Schedule: `6` equal instalments of `₹2,060`
- **Automated Verification Commands:**
  ```bash
  npm run typecheck
  npm run lint
  npm run build
  ```

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide React
- **Validation & Security:** Zod, HMAC-SHA256 signed HTTP-only session cookies, strict party-level API access checks, 2 MB upload limits
- **Document & Finance Engines:** Custom pure-TypeScript FlateDecode PDF text extractor + JSON/CSV/TXT credit summary parser; simple/compound schedule engine
- **Voice AI:** ElevenLabs Text-to-Speech Streaming API (`eleven_flash_v2_5` + `eleven_v3`)
- **Database Schema:** Production-ready 14-table Supabase PostgreSQL schema with Row-Level Security (`supabase/schema.sql`) + serverless runtime persistence

---

## Local Setup & Environment Variables

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (copy .env.example to .env.local)
# 3. Start local development server
npm run dev
```

### Environment Variables (`.env.local` / Vercel Settings)

```env
# Signed Session Cookie Secret
MUNSHI_SESSION_SECRET=

# ElevenLabs (Server-side only — never expose in client code)
ELEVENLABS_API_KEY=
ELEVENLABS_MODEL_ID=
ELEVENLABS_VOICE_DEFAULT=
ELEVENLABS_VOICE_EN=
ELEVENLABS_VOICE_HI=
ELEVENLABS_VOICE_MR=
ELEVENLABS_VOICE_TE=
ELEVENLABS_VOICE_BN=

# Supabase (SQL schema in supabase/schema.sql)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

---

## Compliance & Regulatory Disclosures

- Munshi Ji is an educational and private record-keeping platform—**not** an RBI-licensed bank, NBFC, NBFC-P2P marketplace, or licensed credit bureau.
- Commercial operation requires specialist Indian fintech legal review covering the Maharashtra Money-Lending (Regulation) Act (2014), RBI NBFC-P2P & Digital Lending Directions (2025), Information Technology Act (Section 10A), applicable stamp-duty rules, and DPDP data protection obligations.
- Full disclosures are surfaced inside the application under `/about`, `/terms`, and `/privacy`.
