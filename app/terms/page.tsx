import { AppShell } from "@/components/layout/AppShell";

export default function TermsPage() {
  return (
    <AppShell
      title="Terms & Conditions"
      subtitle="Clear rules, responsibilities, and regulatory boundaries for using Munshi Ji."
    >
      <div className="max-w-3xl space-y-5 rounded-xl border border-[#E4DCCB] bg-white p-6 text-sm leading-relaxed text-[#1F2937]">
        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[#0F2C59]">
            1. Educational &amp; Documentation Scope
          </h2>
          <p>
            Munshi Ji provides financial education and structured
            record-keeping for arrangements independently agreed between known
            parties. Munshi Ji does not provide legal, tax, or investment advice
            and does not guarantee repayment or credit score increases.
          </p>
        </section>

        <section className="space-y-1.5 border-t border-[#E4DCCB] pt-4">
          <h2 className="text-base font-bold text-[#0F2C59]">
            2. Private Agreement Tracker Boundaries
          </h2>
          <p>
            Users may only document arrangements they have independently agreed
            upon outside Munshi Ji with people they already know. Both parties
            must review and accept the same agreement version using separate
            accounts. Any edit generates a new version requiring fresh
            acceptance from both parties.
          </p>
          <p className="text-xs text-[#525D6D]">
            Applicable Indian legal frameworks to review prior to commercial
            use include the Maharashtra Money-Lending (Regulation) Act, 2014,
            RBI NBFC-P2P and Digital Lending Directions (2025), the Information
            Technology Act (including Section 10A), and state stamp-duty laws.
            Electronic checkboxes in an MVP do not replace formal legal review
            or stamp compliance.
          </p>
        </section>

        <section className="space-y-1.5 border-t border-[#E4DCCB] pt-4">
          <h2 className="text-base font-bold text-[#0F2C59]">
            3. Purchase Assistance &amp; Cardholder Responsibility
          </h2>
          <p>
            When a trusted sponsor agrees to assist with a purchase, the sponsor
            independently executes the transaction using their own authorised
            payment method and remains solely responsible to their card issuer
            or lender. A private reimbursement schedule never transfers card
            liability and never authorises card-credential sharing.
          </p>
        </section>

        <section className="space-y-1.5 border-t border-[#E4DCCB] pt-4">
          <h2 className="text-base font-bold text-[#0F2C59]">
            4. No Harassment &amp; Lawful Conduct
          </h2>
          <p>
            Users must never use Munshi Ji for threats, intimidation, public
            shaming, or unlawful recovery practices. Disputes must be logged
            factually and resolved respectfully or through lawful civil
            remedies.
          </p>
        </section>

        <section className="space-y-1.5 border-t border-[#E4DCCB] pt-4">
          <h2 className="text-base font-bold text-[#0F2C59]">
            5. Voice Explanations
          </h2>
          <p>
            Audio explanations generated via ElevenLabs are assistive summaries
            only. They are not legal advice and do not constitute a legal
            signature. The written agreement text remains authoritative.
          </p>
        </section>
      </div>
    </AppShell>
  );
}
