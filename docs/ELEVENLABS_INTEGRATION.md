# ElevenLabs Integration Specification — Munshi Ji

## 1. Role in Product
Feature Name: **Voice-Powered Agreement Understanding System**
ElevenLabs is embedded directly inside Munshi Ji's agreement review workflow (both **Private Lending & Borrowing** and **Purchase Assistance Reimbursement** agreements) so users can hear exact contract terms in familiar regional languages before accepting.

---

## 2. Supported Languages & Gating Rule
Planned languages:
- **English (`en`)**
- **Hindi (`hi`)**
- **Marathi (`mr`)**

**Strict Testing Rule:** Only languages verified to pronounce numbers, currency (₹), percentages, and dates clearly with the chosen ElevenLabs model (e.g., `eleven_multilingual_v2`) and selected voice IDs will be marked as `Active` in the UI. Unverified or failing languages must be hidden or marked `Coming Soon / Unavailable`.

---

## 3. Data Flow & Architecture

```text
Structured Agreement Version (DB)
        │
        ▼ (Server-side only: services/elevenlabs/scriptBuilder.ts)
Deterministic Script Generator (Full + Individual Clauses)
        │
        ▼ (Server-side check: services/elevenlabs/accuracyValidator.ts)
Verify Principal, Interest Rate/Type, Instalment, Duration, Dates match DB
        │
        ▼ (Check cache in agreement_audio by version_id + language + clause_key)
   ┌────┴────┐
Cached?     Not cached
   │             │
   ▼             ▼ (POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id})
Return       ElevenLabs API (ELEVENLABS_API_KEY in server env only)
Audio            │
                 ▼
         Save metadata/audio -> Return audio stream + verified transcript
```

---

## 4. Mandatory Accuracy & Privacy Safeguards
1. **Source of Truth:** Scripts are constructed deterministically from structured database fields (`principal`, `interest_rate`, `interest_type`, `total_repayable`, `duration_months`, `repayment_frequency`, `instalment_amount`, `due_dates`, `late_fee_terms`, `borrower_obligations`, `lender_obligations`). We **do not** let an LLM invent or paraphrase legal obligations.
2. **Missing/Ambiguous Term Handling:** If an optional field (e.g., `late_fee_terms`) is empty, the script explicitly states: *"No late-payment fee is specified in this record"* rather than inventing one.
3. **Pre-Speech Validator:** Before calling ElevenLabs, `accuracyValidator.ts` verifies that the generated script contains the exact formatted principal, rate, and instalment values from the `agreement_versions` row.
4. **PII Minimisation:** Never send user emails, phone numbers, bank/card identifiers, or sensitive IDs to ElevenLabs. Use neutral role labels or first-name/role context only where needed for obligations.
5. **Non-Signature Disclaimer:** UI explicitly states: *"This audio explanation is AI-generated to help you understand the terms. Please read the written agreement carefully. Listening to audio does not constitute a legal signature."*

---

## 5. UI Component Requirements (`components/voice/AgreementVoicePlayer.tsx`)
- Language selector (only verified languages enabled).
- **Explain Agreement** primary action button.
- Clause selector tabs/buttons:
  1. Complete Agreement Summary
  2. Principal, Interest & Total Payable
  3. Instalments & Due Dates
  4. Late Payment & Party Responsibilities
- Audio player controls: Play / Pause, Replay, progress bar, loading spinner, and clear retryable error banner.
- Transcript drawer showing the exact verified text being spoken.
- **Fallback Demo Mode Badge:** If `ELEVENLABS_API_KEY` is missing or quota fails, clearly display `"Demo Voice Fallback Active (Simulated — Not Live ElevenLabs Audio)"` and never pretend simulated audio is real ElevenLabs output.
