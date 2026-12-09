import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Handshake,
  LayoutDashboard,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  Volume2,
} from "lucide-react";
import {
  MunshiJiBrand,
  MunshiJiTagline,
} from "@/components/brand/MunshiJiBrand";

const MODULES = [
  {
    step: "1",
    title: "CreditStart",
    subtitle: "No Credit History",
    description:
      "Learn how credit history, utilisation, and first secured credit products work—without taking unnecessary loans.",
    href: "/credit-start",
    icon: BookOpen,
  },
  {
    step: "2",
    title: "CIBIL Improvement",
    subtitle: "Low or Damaged Score",
    description:
      "Consent-first analysis of your report to spot missed payments, high utilisation, and errors with official dispute guidance.",
    href: "/cibil-improvement",
    icon: TrendingUp,
  },
  {
    step: "3",
    title: "Purchase Assistance",
    subtitle: "Trusted Sponsor Support",
    description:
      "Request help for essential purchases like a ₹50,000 laptop while tracking clear reimbursement terms—never sharing card credentials.",
    href: "/purchase-assistance",
    icon: ShoppingBag,
  },
  {
    step: "4",
    title: "Private Lending",
    subtitle: "Known-Party Agreements",
    description:
      "Document loans with friends or family using clear schedules, dual acceptance, payment references, and neutral dispute records.",
    href: "/private-lending",
    icon: Handshake,
  },
  {
    step: "5",
    title: "Credit Kundali",
    subtitle: "Unified Financial Passport",
    description:
      "View Official Credit Profile, Private Financial Commitments, and Credit Health Guidance cleanly separated on one dashboard.",
    href: "/kundali",
    icon: LayoutDashboard,
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6EE] text-[#1F2937]">
      {/* Top Header */}
      <header className="border-b border-[#E4DCCB] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <MunshiJiBrand size="sm" showWordmark showTagline={false} href="/" />
          <nav
            aria-label="Top navigation"
            className="flex items-center gap-2 sm:gap-3"
          >
            <Link
              href="/credit-start"
              className="hidden sm:inline-block rounded-lg px-3 py-2 text-sm font-medium text-[#1F2937] hover:bg-[#F3EDE0]"
            >
              CreditStart
            </Link>
            <Link
              href="/private-lending"
              className="hidden sm:inline-block rounded-lg px-3 py-2 text-sm font-medium text-[#1F2937] hover:bg-[#F3EDE0]"
            >
              Agreements
            </Link>
            <Link
              href="/kundali"
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F2C59] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A2042] transition-colors"
            >
              <span>Open Credit Kundali</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="border-b border-[#E4DCCB] bg-[#FAF6EE]">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8 lg:py-16">
            <div className="lg:col-span-7 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                <img
                  src="/images/munshi-ji-logo.jpg"
                  alt="Munshi Ji official logo"
                  className="h-28 w-28 shrink-0 rounded-full object-contain bg-[#FAF6EE]"
                />
                <div className="space-y-1.5">
                  <span className="inline-block rounded-md border border-[#E4DCCB] bg-white px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-[#0F2C59]">
                    Credit-Life Management Platform
                  </span>
                  <h1 className="text-3xl font-bold tracking-tight text-[#0F2C59] sm:text-4xl">
                    Munshi Ji
                  </h1>
                  <MunshiJiTagline size="lg" />
                </div>
              </div>

              <p className="max-w-2xl text-base leading-relaxed text-[#1F2937] sm:text-lg">
                Whether you are starting with zero credit history, working to
                recover a low CIBIL score, coordinating a trusted purchase
                sponsorship, or documenting a loan between known contacts,{" "}
                <strong className="text-[#0F2C59]">Munshi Ji</strong> keeps your
                commitments structured, transparent, and easy to understand.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/kundali"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0F2C59] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0A2042] transition-colors"
                >
                  <span>Explore Credit Kundali</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/purchase-assistance"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#1E7A46] bg-[#EAF5EE] px-5 py-3 text-sm font-semibold text-[#1E7A46] hover:bg-[#dcf0e3] transition-colors"
                >
                  <span>Try Raju&apos;s Laptop Flow</span>
                </Link>
                <Link
                  href="/credit-start"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E4DCCB] bg-white px-5 py-3 text-sm font-semibold text-[#1F2937] hover:bg-[#F3EDE0] transition-colors"
                >
                  <span>New to Credit? Start Here</span>
                </Link>
              </div>
            </div>

            {/* Right-side Structured Trust & Voice Summary Panel */}
            <div className="lg:col-span-5">
              <div className="rounded-xl border border-[#E4DCCB] bg-white p-6 space-y-5">
                <div className="flex items-start gap-3 border-b border-[#E4DCCB] pb-4">
                  <div className="rounded-lg bg-[#EAF5EE] p-2.5 text-[#1E7A46]">
                    <Volume2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-[#0F2C59]">
                      Voice-Powered Agreement Understanding
                    </h2>
                    <p className="mt-1 text-sm text-[#525D6D]">
                      Every private lending and purchase reimbursement agreement
                      includes spoken explanations in familiar languages powered
                      by <strong>ElevenLabs</strong>—covering principal,
                      interest, instalments, and due dates before either party
                      accepts.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-[#F3EDE0] p-2.5 text-[#0F2C59]">
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-[#0F2C59]">
                      Built Around Compliance &amp; Clarity
                    </h2>
                    <ul className="mt-2 space-y-1.5 text-sm text-[#525D6D]">
                      <li>
                        • Official bureau records and private Munshi Ji records
                        are never merged into a misleading score.
                      </li>
                      <li>
                        • Card numbers, CVVs, PINs, and OTPs are never collected
                        or stored.
                      </li>
                      <li>
                        • Private agreements are strictly for known parties—not
                        a public loan marketplace.
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Five Core Modules */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-8 max-w-2xl">
            <h2 className="text-2xl font-bold text-[#0F2C59]">
              Five Connected Modules for Your Credit Journey
            </h2>
            <p className="mt-1 text-sm text-[#525D6D] sm:text-base">
              Select any stage below to inspect the live prototype module.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.href}
                  href={mod.href}
                  className="group flex flex-col justify-between rounded-xl border border-[#E4DCCB] bg-white p-5 transition-colors hover:border-[#0F2C59]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#F3EDE0] text-xs font-bold text-[#0F2C59]">
                        {mod.step}
                      </span>
                      <Icon
                        className="h-5 w-5 text-[#1E7A46]"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="mt-4 text-lg font-semibold text-[#0F2C59] group-hover:underline">
                      {mod.title}
                    </h3>
                    <p className="text-xs font-medium uppercase tracking-wide text-[#1E7A46]">
                      {mod.subtitle}
                    </p>
                    <p className="mt-2 text-sm text-[#525D6D]">
                      {mod.description}
                    </p>
                  </div>
                  <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F2C59]">
                    <span>Open Module</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E4DCCB] bg-white py-6 text-xs text-[#525D6D]">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            <strong className="text-[#0F2C59]">Munshi Ji</strong> — Hackathon
            Prototype. Educational guidance and private agreement documentation
            only. Not an RBI-licensed NBFC-P2P or credit bureau.
          </p>
          <MunshiJiTagline size="sm" />
        </div>
      </footer>
    </div>
  );
}
