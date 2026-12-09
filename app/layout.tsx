import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Munshi Ji — मुहिम आपकी credit life आसान बनाने के लिए।",
  description:
    "A responsible, transparent credit-life management platform for building first credit, understanding CIBIL reports, purchase sponsorship tracking, private loan documentation, and Credit Kundali.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#FAF6EE] text-[#1F2937] antialiased">
        {children}
      </body>
    </html>
  );
}
