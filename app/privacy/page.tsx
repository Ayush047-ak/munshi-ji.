import { AppShell } from "@/components/layout/AppShell";

export default function PrivacyPage() {
  return (
    <AppShell
      title="Privacy Policy"
      subtitle="How Munshi Ji protects your credit reports, private agreements, and personal information."
    >
      <div className="max-w-3xl space-y-5 rounded-xl border border-[#E4DCCB] bg-white p-6 text-sm leading-relaxed text-[#1F2937]">
        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[#0F2C59]">
            1. Explicit Consent &amp; Data Minimisation
          </h2>
          <p>
            Munshi Ji collects only the fields necessary to document private
            agreements, track purchase reimbursements, or analyse a credit
            summary you explicitly consent to share. You may delete your
            uploaded credit summary and revoke consent at any time inside the
            CIBIL Improvement module.
          </p>
        </section>

        <section className="space-y-1.5 border-t border-[#E4DCCB] pt-4">
          <h2 className="text-base font-bold text-[#0F2C59]">
            2. Zero Payment Credentials Stored
          </h2>
          <p>
            Munshi Ji never requests, collects, processes, or stores credit
            card numbers, debit card numbers, CVVs, PINs, or OTPs.
          </p>
        </section>

        <section className="space-y-1.5 border-t border-[#E4DCCB] pt-4">
          <h2 className="text-base font-bold text-[#0F2C59]">
            3. Access Control &amp; Separation
          </h2>
          <p>
            Uploaded credit summaries and private agreements are visible only to
            authorised account holders and designated agreement counterparties.
            Official credit data and private commitments are never combined into
            a single score, and Credit Kundali sharing remains off by default.
          </p>
        </section>

        <section className="space-y-1.5 border-t border-[#E4DCCB] pt-4">
          <h2 className="text-base font-bold text-[#0F2C59]">
            4. External Voice Processing (ElevenLabs)
          </h2>
          <p>
            When generating spoken explanations, Munshi Ji sends only the
            structured agreement summary text to the server-side ElevenLabs API.
            Emails, phone numbers, card details, and sensitive account IDs are
            excluded from speech payloads.
          </p>
        </section>
      </div>
    </AppShell>
  );
}
