import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Handshake,
  LayoutDashboard,
  ShoppingBag,
  TrendingUp,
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
      "Understand credit history, <30% utilisation, and responsible starter pathways without taking unnecessary loans.",
    href: "/credit-start",
    icon: BookOpen,
  },
  {
    step: "2",
    title: "CIBIL Improvement",
    subtitle: "Credit Report Guidance",
    description:
      "Consent-first analysis of your uploaded report to identify missed payments, utilisation pressure, and official dispute steps.",
    href: "/cibil-improvement",
    icon: TrendingUp,
  },
  {
    step: "3",
    title: "Purchase Assistance",
    subtitle: "Trusted Sponsor Coordination",
    description:
      "Document essential purchase sponsorships with transparent reimbursement schedules—never sharing card credentials.",
    href: "/purchase-assistance",
    icon: ShoppingBag,
  },
  {
    step: "4",
    title: "Private Agreement Tracker",
    subtitle: "Known-Party Records",
    description:
      "Document independently agreed financial commitments with schedules, dual acceptance, regional voice explanations, and receipts.",
    href: "/private-lending",
    icon: Handshake,
  },
  {
    step: "5",
    title: "Credit Kundali",
    subtitle: "Central Financial Overview",
    description:
      "Keep Official Credit Profile, Private Financial Commitments, and Credit Health Guidance cleanly separated in one place.",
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
              Agreement Tracker
            </Link>
            <Link
              href="/account"
              className="hidden sm:inline-block rounded-lg px-3 py-2 text-sm font-medium text-[#0F2C59] hover:bg-[#F3EDE0]"
            >
              Sign In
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
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                  <img
                    src="/images/munshi-ji-logo.jpg"
                    alt="Munshi Ji official logo"
                    className="h-28 w-28 shrink-0 rounded-full object-contain bg-[#FAF6EE]"
                  />
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#1E7A46]">
                      Credit-Life Management Platform
                    </p>
                    <h1 className="text-3xl font-bold tracking-tight text-[#0F2C59] sm:text-4xl">
                      Munshi Ji
                    </h1>
                    <MunshiJiTagline size="lg" />
                  </div>
                </div>

                <p className="max-w-2xl text-base leading-relaxed text-[#1F2937] sm:text-lg">
                  Whether you are building credit awareness from scratch,
                  reviewing a credit report for actionable improvements,
                  coordinating a trusted purchase sponsorship, or documenting an
                  independently agreed arrangement with someone you know,{" "}
                  <strong className="text-[#0F2C59]">Munshi Ji</strong> keeps
                  every step transparent and easy to follow.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/kundali"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0F2C59] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0A2042] transition-colors"
                  >
                    <span>Open Credit Kundali</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/credit-start"
                    className="inline-flex items-center gap-2 rounded-lg border border-[#1E7A46] bg-[#EAF5EE] px-5 py-3 text-sm font-semibold text-[#1E7A46] hover:bg-[#dcf0e3] transition-colors"
                  >
                    <span>Start Credit Journey</span>
                  </Link>
                  <Link
                    href="/private-lending"
                    className="inline-flex items-center gap-2 rounded-lg border border-[#E4DCCB] bg-white px-5 py-3 text-sm font-semibold text-[#1F2937] hover:bg-[#F3EDE0] transition-colors"
                  >
                    <span>Record an Existing Agreement</span>
                  </Link>
                </div>
              </div>

              {/* Clean, restrained product-journey summary */}
              <div className="lg:col-span-4 border-l-0 lg:border-l border-[#E4DCCB] lg:pl-8 space-y-4">
                <h2 className="text-sm font-bold uppercase tracking-wide text-[#0F2C59]">
                  How Munshi Ji Works Together
                </h2>
                <ol className="space-y-3 text-sm text-[#1F2937]">
                  <li className="border-b border-[#E4DCCB] pb-2.5">
                    <span className="font-semibold text-[#0F2C59]">
                      1. Learn &amp; Diagnose:
                    </span>{" "}
                    Start with CreditStart or upload your report with explicit
                    consent.
                  </li>
                  <li className="border-b border-[#E4DCCB] pb-2.5">
                    <span className="font-semibold text-[#0F2C59]">
                      2. Document Clearly:
                    </span>{" "}
                    Record known-party loans or purchase sponsorships with exact
                    schedules and regional-language voice explanations.
                  </li>
                  <li>
                    <span className="font-semibold text-[#0F2C59]">
                      3. Track Separately:
                    </span>{" "}
                    Review official credit records and private commitments
                    side-by-side inside Credit Kundali without mixing scores.
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* Five Core Modules */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-8 max-w-2xl">
            <h2 className="text-2xl font-bold text-[#0F2C59]">
              Five Connected Modules for Your Credit Life
            </h2>
            <p className="mt-1 text-sm text-[#525D6D] sm:text-base">
              Choose the stage that fits where you are today.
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
                    <span>Open {mod.title}</span>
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

      {/* Clean Product Footer */}
      <footer className="border-t border-[#E4DCCB] bg-white py-6 text-xs text-[#525D6D]">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/about" className="font-medium text-[#0F2C59] hover:underline">
              About Munshi Ji
            </Link>
            <Link href="/terms" className="font-medium text-[#0F2C59] hover:underline">
              Terms &amp; Conditions
            </Link>
            <Link href="/privacy" className="font-medium text-[#0F2C59] hover:underline">
              Privacy Policy
            </Link>
            <Link href="/evaluator" className="text-[#525D6D] hover:text-[#0F2C59] hover:underline">
              Evaluator Guide
            </Link>
          </div>
          <MunshiJiTagline size="sm" />
        </div>
      </footer>
    </div>
  );
}
