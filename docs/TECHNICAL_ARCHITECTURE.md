# Technical Architecture — Munshi Ji

## 1. Architecture Principles (Beginner-Friendly & Maintainable)
- **Single cohesive full-stack framework:** Next.js (App Router) + TypeScript + Tailwind CSS. No separate microservices or unnecessary build complexity.
- **Strict separation of layers:**
  - `app/` — Pages, layouts, and secure server API route handlers (`app/api/...`).
  - `components/` — Modular UI components (`voice/`, `agreements/`, `credit/`, `layout/`, `ui/`).
  - `services/` — Business logic & external integrations (repayment calculator, CIBIL report analyzer, `services/elevenlabs/`).
  - `lib/` — Database client (Supabase server/browser helpers), validation schemas, auth helpers.
  - `types/` — Shared TypeScript interfaces for agreements, Kundali sections, voice payloads, and compliance flags.
  - `public/` — Static assets, including the **unmodified approved Munshi Ji logo**.
  - `docs/` — Living product, compliance, ElevenLabs, and architecture documentation.

---

## 2. Technology Stack

| Layer | Choice | Why |
|---|---|---|
| Frontend & SSR | Next.js (App Router), React, TypeScript | Fast iteration, server components, clean routing, single deployment |
| Styling | Tailwind CSS | Restrained custom design tokens (cream, navy, charcoal, muted green) |
| Backend API | Next.js Route Handlers (`app/api/*`) | Keeps ElevenLabs API keys and DB service calls strictly server-side |
| Database & Auth | Supabase (PostgreSQL + Supabase Auth + Storage if needed) | Built-in auth, relational PostgreSQL schema, Row-Level Security (RLS) |
| Voice AI | ElevenLabs Text-to-Speech API (server-side) | High-quality multilingual audio (English, Hindi, Marathi) |
| Hosting | Vercel | Native Next.js deployment with environment variable management |
| Version Control | Git & GitHub | Milestone checkpoints after each stable stage |

---

## 3. Core Database Schema (PostgreSQL / Supabase)

1. **`users`** — Profile metadata (`id`, `full_name`, `email`, `preferred_language`, `role_context`, `created_at`).
2. **`consent_records`** — Explicit consent log (`id`, `user_id`, `consent_type` e.g. `credit_report_analysis` | `voice_script_generation`, `granted`, `consent_version`, `granted_at`).
3. **`credit_profiles`** — Official or demo credit summary (`id`, `user_id`, `source_type`: `demo` | `user_upload` | `authorized_api`, `official_score` nullable, `utilisation_pct`, `active_accounts_count`, `summary_json`, `updated_at`).
4. **`credit_report_uploads`** — Uploaded report metadata & parsed findings (`id`, `user_id`, `consent_id`, `file_name`, `source_label`, `findings_json`, `discrepancies_json`, `created_at`).
5. **`purchase_requests`** — Assisted purchase requests (`id`, `requester_id`, `sponsor_id`, `item_name`, `merchant`, `amount`, `proposed_tenure_months`, `status`: `pending` | `accepted` | `rejected` | `simulated_purchased` | `completed`, `created_at`).
6. **`purchase_sponsors`** — Sponsor action & simulated purchase confirmation (`id`, `purchase_request_id`, `sponsor_id`, `decision`, `simulated_purchase_confirmed`, `confirmed_at`, `disclaimer_acknowledged`).
7. **`private_agreements`** — Master agreement record (`id`, `agreement_type`: `private_loan` | `purchase_reimbursement`, `lender_or_sponsor_id`, `borrower_id`, `purchase_request_id` nullable, `current_version_id`, `status`: `draft` | `pending_acceptance` | `active` | `disputed` | `settled`, `created_at`).
8. **`agreement_versions`** — Immutable structured terms snapshot (`id`, `agreement_id`, `version_number`, `principal`, `interest_rate`, `interest_type`: `simple` | `compound`, `duration_months`, `repayment_frequency`, `instalment_amount`, `total_repayable`, `late_fee_terms`, `obligations_json`, `terms_hash`, `lender_accepted_at`, `borrower_accepted_at`, `created_at`).
9. **`agreement_audio`** — Metadata for cached voice explanations (`id`, `agreement_version_id`, `language`: `en` | `hi` | `mr`, `clause_key`: `full` | `principal_interest` | `schedule` | `late_terms` | `obligations`, `script_text`, `audio_storage_path`, `provider_mode`: `elevenlabs` | `demo_fallback`, `created_at`).
10. **`repayments`** — Scheduled & recorded instalments (`id`, `agreement_id`, `instalment_number`, `due_date`, `amount_due`, `amount_paid`, `payment_reference`, `receipt_note`, `status`: `upcoming` | `paid` | `overdue`, `recorded_by`, `recorded_at`).
11. **`credit_kundali`** — Aggregated or view-model state tying together `official_profile` (Section A), `private_commitments` (Section B), and `health_guidance` (Section C) without ever blending A and B into a single score.
12. **`audit_logs`** — Append-only trail (`id`, `actor_id`, `entity_type`, `entity_id`, `action`, `metadata_json`, `created_at`).
13. **`disputes`** — Structured dispute records (`id`, `agreement_id`, `raised_by`, `category`, `description`, `status`: `open` | `under_review` | `resolved`, `created_at`).

---

## 4. Security & Data-Separation Boundaries

- **Server-only secrets:** `ELEVENLABS_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` live strictly in `.env.local` (never prefixed with `NEXT_PUBLIC_`).
- **Row-Level Security (RLS) / Access Checks:** Users can only view agreements, uploads, audio, and Kundali records where they are the owner, borrower, or designated sponsor/lender.
- **No Card Data:** Schema intentionally has **zero columns** for card number, CVV, PIN, or OTP.
- **Official vs Private Isolation:** API responses for Credit Kundali return `officialProfile`, `privateCommitments`, and `guidance` as separate typed objects with explicit `dataSource` tags (`demo`, `user_provided`, `simulated`).
