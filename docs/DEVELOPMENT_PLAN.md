# Development Plan — Munshi Ji (2–3 Hours / Day)

Designed for a beginner developer working ~2–3 hours per day in small, independently testable stages.

---

## Phase 0 — Understand & Plan (Completed upon Approval)
- Inspect and lock the approved Munshi Ji logo and exact tagline (`मुहिम आपकी credit life आसान बनाने के लिए।`).
- Finalise MVP scope, architecture, compliance guardrails, and ElevenLabs design.
- **Deliverables:** The 5 planning documents in `docs/`.

---

## Phase 1 — Foundation, Branding & App Shell (~2 Days / 4–6 Hours)
- **Day 1:**
  - Initialise Next.js + TypeScript + Tailwind CSS project inside `munshi-ji/`.
  - Copy the approved Munshi Ji logo untouched into `public/images/munshi-ji-logo.jpg`.
  - Configure brand tokens (warm cream `#FAF6EE`, deep navy `#0F2C59`, dark charcoal `#1F2937`, muted green `#1E7A46`, pure black `#111111` for tagline Hindi text).
  - Build reusable Header/Sidebar with exact logo + two-tone tagline.
- **Day 2:**
  - Build a clean, trustworthy Landing Page (no AI slop, realistic product overview, quick Demo Launcher).
  - Build the responsive Dashboard Shell with navigation to all 5 modules.
- **Verification Milestone 1:** App boots locally, logo and tagline match brand rules 100% on desktop & mobile, zero broken links.

---

## Phase 2 — Database, Auth & Core Credit Experience (~3 Days / 6–9 Hours)
- **Day 3:**
  - Set up Supabase project & PostgreSQL schema (`users`, `consent_records`, `credit_profiles`, `credit_report_uploads`, `credit_kundali`, plus local JSON/in-memory fallback if Supabase keys are pending during initial UI testing).
  - Implement simple Demo Persona Switcher + Supabase Auth login/signup.
- **Day 4:**
  - Build **Module 1: CreditStart** (interactive educational guide + checklist + no-score disclaimer).
  - Build **Module 2: CIBIL Improvement** (explicit consent modal, sample 650 demo report + upload parser, plain-English findings, action plan, official dispute links).
- **Day 5:**
  - Build **Module 5: Credit Kundali** with the 3 strictly separated panels (Official Credit Profile, Private Financial Commitments, Credit Health Guidance) and provenance badges.
- **Verification Milestone 2:** Users can switch/sign in, complete CreditStart checklist, consent & analyse a report, and inspect separated Credit Kundali panels.

---

## Phase 3 — Purchase Assistance & Private Lending Workflows (~3 Days / 6–9 Hours)
- **Day 6:**
  - Build deterministic loan & reimbursement calculator (`services/finance/repaymentCalculator.ts`) supporting Simple & Compound interest and instalment schedules.
  - Build **Module 3: Purchase Assistance** (Raju's ₹50,000 laptop request flow, sponsor accept/reject, simulated purchase confirmation with zero card fields).
- **Day 7:**
  - Build **Module 4: Private Lending & Borrowing** (create agreement, versioned structured terms, dual-party separate acceptance flow).
- **Day 8:**
  - Add repayment logging (payment reference, receipt notes), audit log viewer, and neutral dispute submission.
  - Wire active agreements and purchase reimbursements directly into Credit Kundali Section B.
- **Verification Milestone 3:** End-to-end Raju laptop workflow + private loan dual-acceptance + repayment tracking work cleanly and reflect in Credit Kundali.

---

## Phase 4 — ElevenLabs Core Voice Integration (~2 Days / 4–6 Hours)
- **Day 9:**
  - Build `services/elevenlabs/` server-side client, structured-data-to-script builder, and **numerical accuracy validator** (verifying principal, rate, dates, and instalments match structured terms).
  - Build `/api/agreements/[id]/voice` route with caching in `agreement_audio` (avoiding duplicate generation) and zero PII leakage.
- **Day 10:**
  - Build `<AgreementVoicePlayer />` UI component (language selector, Explain Agreement button, Play/Pause, Replay, Clause-by-Clause selector, loading/error states, AI disclaimer).
  - Test **English, Hindi, and Marathi** with real ElevenLabs key; wire **clearly labelled Demo Audio Fallback** (e.g., Web Speech API / pre-generated demo notice) when API key is absent.
- **Verification Milestone 4:** Judges can open any Private Loan or Purchase Sponsorship agreement, switch between tested languages, play full & clause audio, and see accuracy/disclaimer safeguards.

---

## Phase 5 — QA, Compliance Audit & Vercel Deployment (~2 Days / 4–6 Hours)
- **Day 11:**
  - Test every form, validation rule, RLS/permission boundary, Credit Kundali separation, mobile responsiveness, and ElevenLabs error handling.
- **Day 12:**
  - Final polish, deploy to Vercel, set production environment variables, verify live demo end-to-end, and tag Git release.
- **Total Estimated Effort:** ~12 days at 2–3 hours/day (~24–36 hours total).
