# Compliance & Legal Boundaries — Munshi Ji

> **Important Notice:** Munshi Ji is a hackathon prototype and educational/record-keeping platform. Implementing technical safeguards does **not** make the prototype legally certified or production-compliant. Any commercial launch requires formal legal review, state/central regulatory alignment, and authorised financial/bureau partnerships.

---

## 1. Mandatory Product Guardrails

| Domain | Strict Boundary / What Munshi Ji NEVER Does | What Munshi Ji DOES Instead |
|---|---|---|
| **No-History Users (CreditStart)** | Never invents an official CIBIL score; never urges unnecessary loans just to build credit. | Explains credit basics, risks of debt, and optional beginner pathways (e.g., secured products). |
| **Credit Reports (CIBIL Improvement)** | Never reads/processes a report without explicit user consent; never claims to directly alter a CIBIL score or guarantee score points; never exposes full reports to third parties by default. | Logs explicit consent first; explains uploaded or clearly-labelled demo reports; points users to official bureau dispute channels. |
| **Purchase Assistance** | Never collects, stores, transmits, or asks for card numbers, CVV, PIN, or OTP; never lets a borrower impersonate a cardholder or auto-charge a sponsor's card. | Sponsor independently completes the purchase externally (simulated in MVP); Munshi Ji only documents and tracks the private reimbursement plan. |
| **Private Lending & Borrowing** | Never operates a public P2P marketplace matching strangers; never holds, pools, or disburses loan funds; never presents itself as an RBI-licensed NBFC-P2P or lender; never facilitates threats, intimidation, or public shaming. | Restricts agreements to known parties; maintains transparent dual-accepted records, receipts, and neutral dispute logging. |
| **Credit Kundali** | Never combines official bureau data and private Munshi Ji repayments into a single misleading "score". | Keeps **A. Official Credit Profile**, **B. Private Financial Commitments**, and **C. Credit Health Guidance** visibly and technically separate. |
| **ElevenLabs Voice AI** | Never fabricates, alters, or omits financial terms; never treats voice playback as a legal signature; never sends unnecessary PII (like email, phone, PAN, or full address) to ElevenLabs. | Builds audio scripts strictly from verified structured agreement fields; displays an AI-explanation disclaimer and requires independent written review & acceptance. |

---

## 2. Data Labeling Standard (Visible in UI)

Every data widget in Munshi Ji must display one of four clear provenance badges where relevant:
1. **`User Entered`** — Real details typed by the active user (e.g., loan terms, repayment reference).
2. **`Sample / Demo Data`** — Synthetic data used for hackathon walkthroughs (e.g., demo CIBIL 650 profile, Raju's laptop scenario).
3. **`Simulated Action`** — Mocked external events (e.g., "Sponsor Confirmed Purchase" without real card processing).
4. **`Verified External Source`** — Reserved for future authorised bureau/partner APIs (not active in MVP).

---

## 3. Data Privacy, Retention & Auditability
- **Data Minimisation:** Only collect fields required for the agreement, educational checklist, or Kundali view.
- **Audit Trail:** Every agreement version creation, dual-party acceptance, repayment entry, and dispute submission appends an immutable row to `audit_logs`.
- **Consent & Deletion:** Store timestamped consent records (`consent_records`) and provide a clear user-facing explanation of what data is stored and how demo/test records can be cleared.
