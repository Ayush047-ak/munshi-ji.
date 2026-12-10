"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, LogIn, UserPlus, LogOut } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import type { SupportedLanguage, UserPersona } from "@/types/munshi";

export default function AccountPage() {
  const [activeUser, setActiveUser] = useState<UserPersona | null>(null);
  const [accounts, setAccounts] = useState<UserPersona[]>([]);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [preferredLanguage, setPreferredLanguage] =
    useState<SupportedLanguage>("en");
  const [loginIdentifier, setLoginIdentifier] = useState("");

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAccount = useCallback(async () => {
    const res = await fetch("/api/state", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setActiveUser(data.activePersona ?? null);
      setAccounts(data.knownContacts ?? []);
    }
  }, []);

  useEffect(() => {
    void loadAccount();
  }, [loadAccount]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "register",
          fullName,
          email,
          preferredLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Registration failed.");
      setFullName("");
      setEmail("");
      setMessage(
        `Account created and signed in as ${data.user.fullName}. Your session cookie is active.`
      );
      window.dispatchEvent(new Event("munshi-session-updated"));
      await loadAccount();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Registration failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "login",
          identifier: loginIdentifier,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sign-in failed.");
      setLoginIdentifier("");
      setMessage(`Signed in as ${data.user.fullName}.`);
      window.dispatchEvent(new Event("munshi-session-updated"));
      await loadAccount();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setBusy(true);
    await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    setMessage("Signed out of current session.");
    window.dispatchEvent(new Event("munshi-session-updated"));
    await loadAccount();
    setBusy(false);
  };

  return (
    <AppShell
      title="Account & Access"
      subtitle="Each agreement party must review and accept terms from their own separate account."
    >
      {error && (
        <div className="mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}
      {message && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-[#B8D4C2] bg-[#EAF5EE] p-3 text-sm text-[#1E7A46]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {activeUser && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E4DCCB] bg-white p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#525D6D]">
              Signed-In Account
            </p>
            <p className="mt-1 text-lg font-bold text-[#0F2C59]">
              {activeUser.fullName}
            </p>
            <p className="text-xs text-[#525D6D]">
              {activeUser.email} • Preferred voice language:{" "}
              {activeUser.preferredLanguage.toUpperCase()}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] px-4 py-2 text-xs font-semibold text-[#0F2C59] hover:bg-[#F3EDE0]"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Create Separate User Account */}
        <form
          onSubmit={handleRegister}
          className="rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-[#E4DCCB] pb-3">
            <UserPlus className="h-5 w-5 text-[#1E7A46]" />
            <h2 className="text-base font-bold text-[#0F2C59]">
              Create a New Account
            </h2>
          </div>
          <p className="text-xs text-[#525D6D]">
            Create separate accounts for borrower and lender/sponsor to review
            and independently accept agreements.
          </p>

          <div>
            <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Priya Nair"
              className="w-full rounded-lg border border-[#E4DCCB] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="priya@example.in"
              className="w-full rounded-lg border border-[#E4DCCB] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
              Preferred Explanation Language
            </label>
            <select
              value={preferredLanguage}
              onChange={(e) =>
                setPreferredLanguage(e.target.value as SupportedLanguage)
              }
              className="w-full rounded-lg border border-[#E4DCCB] bg-white px-3 py-2 text-sm"
            >
              <option value="en">English</option>
              <option value="hi">Hindi (हिन्दी)</option>
              <option value="mr">Marathi (मराठी)</option>
              <option value="te">Telugu (తెలుగు)</option>
              <option value="bn">Bengali (বাংলা)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-[#1E7A46] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#176037] disabled:opacity-60"
          >
            Create Account &amp; Sign In
          </button>
        </form>

        {/* Sign In to Existing Account */}
        <form
          onSubmit={handleLogin}
          className="rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-[#E4DCCB] pb-3">
            <LogIn className="h-5 w-5 text-[#0F2C59]" />
            <h2 className="text-base font-bold text-[#0F2C59]">
              Sign In to Existing Account
            </h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
              Account Email or ID
            </label>
            <input
              type="text"
              required
              value={loginIdentifier}
              onChange={(e) => setLoginIdentifier(e.target.value)}
              placeholder="Enter email address"
              className="w-full rounded-lg border border-[#E4DCCB] px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-[#0F2C59] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A2042] disabled:opacity-60"
          >
            Sign In
          </button>

          {accounts.filter((a) => !a.isEvaluatorDemo).length > 0 && (
            <div className="border-t border-[#E4DCCB] pt-3">
              <p className="text-xs font-semibold text-[#525D6D] mb-2">
                Registered Member Accounts
              </p>
              <div className="space-y-1.5 text-xs">
                {accounts
                  .filter((a) => !a.isEvaluatorDemo)
                  .map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setLoginIdentifier(a.email)}
                      className="flex w-full items-center justify-between rounded border border-[#E4DCCB] bg-[#FAF6EE] px-3 py-2 text-left hover:bg-[#F3EDE0]"
                    >
                      <span className="font-semibold text-[#0F2C59]">
                        {a.fullName}
                      </span>
                      <span className="text-[#525D6D]">{a.email}</span>
                    </button>
                  ))}
              </div>
            </div>
          )}
        </form>
      </div>
    </AppShell>
  );
}
