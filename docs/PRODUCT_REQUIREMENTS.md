# Product Requirements Document (PRD) — Munshi Ji

## 1. Product Overview

- **Project Name:** Munshi Ji
- **Approved Tagline:** मुहिम आपकी <span style="color:#1E7A46">credit life</span> आसान बनाने के लिए।
  *(Styling rule: `credit life` in muted/brand green; all surrounding Hindi text and punctuation in black ink. Never use the English tagline from the infographic.)*
- **Brand Logo:** Approved circular Namaste Munshi Ji mascot + "मुंशी जी" Hindi wordmark (must be used unmodified, uncropped, and with original aspect ratio).
- **Mission:** A credit-life management platform built for students, first-time credit users, young professionals, people with thin/no or low credit history, and individuals entering transparent purchase-sponsorship or private lending arrangements.

---

## 2. Target Users & Personas

1. **First-Time / Zero-Credit User (CreditStart):** College student or early-career earner who has never held a credit card or loan and needs safe, jargon-free guidance without falling into unnecessary debt.
2. **Score-Recovery User (CIBIL Improvement):** User with a low or damaged credit score who wants to understand report errors, utilisation issues, and a step-by-step improvement roadmap.
3. **Assisted Purchaser & Trusted Sponsor (Purchase Assistance):** e.g., Raju (no credit card, needs a ₹50,000 laptop) and his trusted friend/family sponsor who independently completes the purchase using their own payment method while both track reimbursement transparently.
4. **Private Lender & Borrower (Private Lending & Borrowing):** Friends or relatives documenting an informal loan (principal, interest type/rate, duration, instalments, due dates, receipts, and dispute notes) so misunderstandings do not turn into conflicts.

---

## 3. Core MVP Modules & Functional Scope

### Module 1 — CreditStart (No Credit History)
- Plain-language lessons on what credit history is, how credit scores work, credit utilisation, and repayment discipline.
- Overview of beginner-safe pathways (such as eligible secured credit products), framed purely as educational options—never pushing unnecessary loans.
- Interactive personalised educational checklist (tracks completion in DB/session).
- Explicit warning against borrowing purely to "create a score", and strict rule **never** to fabricate an official CIBIL score for no-file users.

### Module 2 — CIBIL Improvement
- Explicit consent gate before processing any uploaded or demo credit report.
- Support for user-uploaded report (JSON/CSV/text/PDF metadata parse in MVP) + a rich pre-loaded **Sample/Demo Report** for hackathon walkthroughs.
- Structured analysis flagging: missed/late payments, high credit utilisation (>30%), high inquiry count, and potential inaccuracies.
- Plain-language explanation of findings + personalised action plan + payment reminder checklist.
- Official bureau dispute guidance (directing users to official bureau dispute portals rather than pretending Munshi Ji alters scores directly).

### Module 3 — Purchase Assistance (Simulated MVP Workflow)
- Borrower creates a purchase request: item name, merchant, amount (e.g., ₹50,000 laptop), proposed reimbursement schedule, and optional notes.
- Trusted sponsor reviews the request (and listens to terms via ElevenLabs voice explanation) and accepts or rejects it.
- Upon acceptance, sponsor marks a **Simulated Purchase Confirmation** (no real card payment processing; strictly zero collection/storage of card numbers, CVVs, PINs, or OTPs).
- Mutually agreed reimbursement schedule becomes active and tracked under Private Financial Commitments.

### Module 4 — Private Lending and Borrowing
- Create structured private loan records between known parties (never a public stranger marketplace):
  - Principal amount
  - Interest rate & interest type (**Simple** or **Compound**)
  - Loan duration & repayment frequency
  - Generated instalment/repayment schedule
- Dual-party review and **separate timestamped acceptance** by both borrower and lender on the exact agreement version.
- Immutable agreement version history & audit log.
- Repayment logging with payment reference numbers, receipt notes, and status updates.
- Structured, respectful **Dispute Reporting** mechanism (zero intimidation/shaming features).

### Module 5 — Credit Kundali (Central Dashboard)
The central hub of Munshi Ji, strictly divided into **three visually and structurally separated sections**:
1. **A. Official Credit Profile** *(labelled clearly as Sample/Demo or User-Uploaded unless from an authorised API)*:
   - Official score (only when provided/uploaded or demo-labelled), credit accounts, reported repayment history, utilisation %, outstanding dues, report discrepancies.
2. **B. Private Financial Commitments** *(Munshi Ji internal records — never merged into official score)*:
   - Active private lending/borrowing agreements, purchase sponsorship arrangements, upcoming obligations, repayment schedules, recorded repayments.
3. **C. Credit Health Guidance**:
   - Personalised educational next steps, repayment reminders, improvement roadmap, and affordability guidance.

---

## 4. Core Cross-Cutting Requirement — ElevenLabs Voice Explanation System

- Embedded directly inside the **Agreement Review & Acceptance** workflow (for both Private Lending agreements and Purchase Sponsorship reimbursement agreements).
- Converts structured agreement fields (never invented text) into clear explanations in **English, Hindi, and Marathi** (only languages verified against the chosen ElevenLabs model/voice are enabled).
- Covers all mandatory terms: principal, interest rate, simple/compound, total payable, duration, frequency, instalment amount, due dates, late-payment terms, obligations of both parties, and material conditions.
- Supports full playback, play/pause, replay, and **clause-by-clause replay**, plus a clearly labelled **Demo Fallback Mode** if the ElevenLabs API key is missing or unreachable.
- Explicit disclaimer visible next to the player: explanation is AI-generated for understanding; original written agreement controls; listening is not a legal signature.

---

## 5. Out of Scope for Hackathon MVP (Future Commercial Roadmap)
- Live authorised CIBIL / Experian / Equifax bureau API integration.
- Real payment gateway / UPI AutoPay / escrow or NBFC-P2P loan disbursement.
- Automated Aadhaar/PAN eKYC and legally binding Aadhaar eSign.
- Public lender-borrower discovery marketplace.
