"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import { CheckCircle2, Clock, Crown, Loader2 } from "lucide-react";
import { Alert, Loading, cardClass, inputClass, labelClass, primaryButton } from "@/components/affiliate/ui";

const PAYOUT_OPTIONS = [
  { value: "JAZZCASH", label: "JazzCash" },
  { value: "EASYPAISA", label: "Easypaisa" },
  { value: "BANK", label: "Bank Transfer" },
];

export default function AffiliateRegisterPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [existing, setExisting] = useState(undefined);
  const [form, setForm] = useState({
    fullName: "", phone: "", promotionChannel: "", payoutMethod: "JAZZCASH",
    accountTitle: "", accountNumber: "", bankName: "",
    username: "", email: "", password: "", website: "",
  });
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  // Logged-in users may already have an application; visitors never do.
  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/affiliate/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => setExisting(data.affiliate || null))
      .catch(() => setExisting(null));
  }, [status]);
  const profile = status === "authenticated" ? existing : status === "loading" ? undefined : null;

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const loggedIn = status === "authenticated";

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!agreed) return setError("Please accept the affiliate terms");
    setLoading(true);
    try {
      const res = await fetch("/api/affiliate/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: form.fullName,
          phone: form.phone,
          promotionChannel: form.promotionChannel,
          payoutMethod: form.payoutMethod,
          payoutDetails: { accountTitle: form.accountTitle, accountNumber: form.accountNumber, bankName: form.bankName },
          username: form.username.trim().toLowerCase(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
          website: form.website,
          agreed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit your application");
        setLoading(false);
        return;
      }
      if (data.createdAccount) {
        await signIn("credentials", { username: data.username, password: form.password, redirect: false });
      }
      setDone(true);
      setTimeout(() => {
        router.replace("/affiliate/dashboard");
        router.refresh();
      }, 1800);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  if (profile === undefined) return <Wrapper><Loading /></Wrapper>;

  if (profile && profile.status !== "rejected") {
    return (
      <Wrapper>
        <div className={`${cardClass} p-8 md:p-10 text-center`}>
          <Clock className="mx-auto text-cyan-400" size={44} />
          <h2 className="mt-4 text-2xl font-black uppercase italic text-white">You&apos;ve already applied</h2>
          <p className="mt-2 text-sm text-slate-400">Application status: <b className="uppercase text-white">{profile.status}</b></p>
          <Link href="/affiliate/dashboard" className={`${primaryButton} mt-6`}>Go to dashboard</Link>
        </div>
      </Wrapper>
    );
  }

  if (done) {
    return (
      <Wrapper>
        <div className={`${cardClass} p-8 md:p-10 text-center`}>
          <CheckCircle2 className="mx-auto text-green-400" size={50} />
          <h2 className="mt-4 text-2xl font-black uppercase italic text-white">Application received</h2>
          <p className="mt-2 text-sm text-slate-400">We&apos;ll review it shortly. Taking you to your partner dashboard...</p>
          <Loader2 className="mx-auto mt-5 animate-spin text-cyan-500" size={20} />
        </div>
      </Wrapper>
    );
  }

  return (
    <Wrapper>
      <form onSubmit={submit} className={`${cardClass} p-5 sm:p-8 space-y-7`}>
        {profile?.status === "rejected" && (
          <Alert type="info">Your previous application was not approved{profile.statusReason ? `: ${profile.statusReason}` : ""}. You can apply again below.</Alert>
        )}

        <input type="text" name="website" value={form.website} onChange={update("website")} tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

        {!loggedIn ? (
          <Fieldset title="Your account" subtitle={<>Already a student? <Link href="/affiliate/login?next=register" className="text-cyan-400 underline">Log in first</Link> to apply with your existing account.</>}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Username *"><input required value={form.username} onChange={update("username")} className={inputClass} placeholder="trader_id" autoComplete="username" /></Field>
              <Field label="Email *"><input required type="email" value={form.email} onChange={update("email")} className={inputClass} placeholder="you@example.com" autoComplete="email" /></Field>
              <div className="sm:col-span-2">
                <Field label="Password *"><input required type="password" minLength={8} value={form.password} onChange={update("password")} className={inputClass} placeholder="Min 8 characters" autoComplete="new-password" /></Field>
              </div>
            </div>
          </Fieldset>
        ) : (
          <Alert type="info">Applying as <b>{session?.user?.name}</b>. Your partner account will be linked to this login.</Alert>
        )}

        <Fieldset title="Partner details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name *"><input required value={form.fullName} onChange={update("fullName")} className={inputClass} placeholder="Ali Khan" /></Field>
            <Field label="Phone / WhatsApp *"><input required value={form.phone} onChange={update("phone")} className={inputClass} placeholder="03XX XXXXXXX" inputMode="tel" /></Field>
            <div className="sm:col-span-2">
              <Field label="Where will you promote MMH? *">
                <input required value={form.promotionChannel} onChange={update("promotionChannel")} className={inputClass} placeholder="https://youtube.com/@yourchannel, WhatsApp group, TikTok..." />
              </Field>
            </div>
          </div>
        </Fieldset>

        <Fieldset title="Payout method" subtitle="You can change this later from your dashboard.">
          <div className="grid grid-cols-3 gap-2 mb-4">
            {PAYOUT_OPTIONS.map((option) => (
              <button key={option.value} type="button" onClick={() => setForm((f) => ({ ...f, payoutMethod: option.value }))}
                className={`rounded-2xl border px-2 py-3.5 text-[9px] sm:text-[10px] font-black uppercase tracking-wider transition-all ${form.payoutMethod === option.value ? "border-cyan-500 bg-cyan-500/10 text-cyan-300" : "border-white/10 text-slate-400 hover:border-white/30"}`}>
                {option.label}
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {form.payoutMethod === "BANK" && (
              <div className="sm:col-span-2"><Field label="Bank name"><input value={form.bankName} onChange={update("bankName")} className={inputClass} placeholder="Meezan Bank" /></Field></div>
            )}
            <Field label="Account title"><input value={form.accountTitle} onChange={update("accountTitle")} className={inputClass} placeholder="Name on the account" /></Field>
            <Field label={form.payoutMethod === "BANK" ? "Account number / IBAN" : "Mobile account number"}>
              <input value={form.accountNumber} onChange={update("accountNumber")} className={inputClass} placeholder={form.payoutMethod === "BANK" ? "PK00XXXX..." : "03XX XXXXXXX"} />
            </Field>
          </div>
        </Fieldset>

        <label className="flex items-start gap-3 text-xs text-slate-400 cursor-pointer select-none">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 accent-cyan-500" />
          <span>I agree to the <Link href="/affiliate/terms" target="_blank" className="text-cyan-400 underline">Affiliate Program Terms</Link>, including the self-referral and refund clawback rules.</span>
        </label>

        <Alert>{error}</Alert>

        <button type="submit" disabled={loading} className={`${primaryButton} w-full py-4`}>
          {loading ? <Loader2 className="animate-spin" size={16} /> : "Submit Application"}
        </button>
      </form>
    </Wrapper>
  );
}

function Wrapper({ children }) {
  return (
    <div className="min-h-screen bg-[#010409] text-slate-400 px-4 sm:px-6 pt-32 md:pt-40 pb-20">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8 text-center">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1 text-[9px] font-black uppercase tracking-[0.2em] text-amber-200">
            <Crown size={12} /> Partner Program
          </div>
          <h1 className="mt-4 text-3xl md:text-5xl font-black italic uppercase tracking-tighter text-white">Become a <span className="text-cyan-500">Partner</span></h1>
          <p className="mt-3 text-sm text-slate-400">Earn 8%–20% on every course and signals sale you refer.</p>
        </div>
        {children}
      </div>
    </div>
  );
}

function Fieldset({ title, subtitle, children }) {
  return (
    <fieldset className="space-y-4">
      <div>
        <legend className="text-sm font-black uppercase italic tracking-wide text-white">{title}</legend>
        {subtitle && <p className="mt-1 text-[11px] text-slate-500">{subtitle}</p>}
      </div>
      {children}
    </fieldset>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      {children}
    </div>
  );
}
