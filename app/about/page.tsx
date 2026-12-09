import { AppShell } from "@/components/layout/AppShell";

export default function AboutPage() {
  return (
    <AppShell
      title="About Munshi Ji"
      subtitle="A transparent credit-life management platform designed to help individuals understand, document, and manage their credit journey."
    >
      <div className="max-w-3xl space-y-6 rounded-xl border border-[#E4DCCB] bg-white p-6 text-sm leading-relaxed text-[#1F2937]">
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-[#0F2C59]">What Munshi Ji Does</h2>
          <p>
            Munshi Ji connects five practical tools: foundational credit
            education (<strong>CreditStart</strong>), consent-based credit
            report insights (<strong>CIBIL Improvement</strong>), trusted
            purchase sponsorship tracking (<strong>Purchase Assistance</strong>),
            known-party record keeping (<strong>Private Agreement Tracker</strong>
            ), and a consolidated view (<strong>Credit Kundali</strong>).
          </p>
        </section>

        <section className="space-y-2 border-t border-[#E4DCCB] pt-4">
          <h2 className="text-lg font-bold text-[#0F2C59]">
            Regulatory &amp; Operational Scope
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              Munshi Ji is an educational guidance and private record-keeping
              platform. It is <strong>not</strong> an RBI-licensed bank, NBFC,
              NBFC-P2P platform, or licensed credit information company (bureau).
            </li>
            <li>
              Munshi Ji does not source loans, match unknown lenders and
              borrowers, pool public capital, or hold/disburse loan funds.
            </li>
            <li>
              Private agreements and purchase reimbursements tracked inside
              Munshi Ji do not automatically change official CIBIL or other
              bureau scores.
            </li>
            <li>
              Commercial deployment of financial features requires review by a
              qualified Indian fintech lawyer and any applicable regulatory or
              partner authorisations.
            </li>
          </ul>
        </section>
      </div>
    </AppShell>
  );
}
