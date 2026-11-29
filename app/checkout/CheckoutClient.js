"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  AlertTriangle, ArrowRight, BadgePercent, BookOpen, CheckCircle2, Clock, Coins, Gift, Loader2,
  LogIn, MessageCircle, Radio, ShieldCheck, Tag, UserPlus,
} from "lucide-react";
import {
  Alert, CopyField, ImageUpload, Loading, cardClass, ghostButton, inputClass, labelClass,
  moneyShort, money, primaryButton,
} from "@/components/affiliate/ui";
import VerificationTimer from "@/components/affiliate/VerificationTimer";
import { OTHER_METHOD, payFeesMessage, whatsappLink } from "@/lib/paymentMethods";

export default function CheckoutClient() {
  const params = useSearchParams();
  const { data: session, status } = useSession();
  const courseId = params.get("course");
  const productType = courseId ? "COURSE" : params.get("product") === "signals" ? "SIGNALS" : null;

  const [catalog, setCatalog] = useState(null);
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState("");
  const [quoting, setQuoting] = useState(true);

  const [method, setMethod] = useState("");
  const [form, setForm] = useState({ transactionId: "", payerWallet: "", payerPhone: "", screenshotUrl: "" });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [placedOrder, setPlacedOrder] = useState(null);

  const callbackUrl = useMemo(() => {
    const query = params.toString();
    return `/checkout${query ? `?${query}` : ""}`;
  }, [params]);

  useEffect(() => {
    fetch("/api/products").then((r) => r.json()).then((data) => data.success && setCatalog(data)).catch(() => {});
  }, []);

  const loadQuote = useCallback(async () => {
    if (!productType) return;
    setQuoting(true);
    setQuoteError("");
    try {
      const res = await fetch("/api/checkout/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productType, courseId }),
      });
      const data = await res.json();
      if (!res.ok) setQuoteError(data.error || "This product is not available");
      else setQuote(data);
    } catch {
      setQuoteError("Network error. Please refresh the page.");
    } finally {
      setQuoting(false);
    }
  }, [productType, courseId]);

  useEffect(() => {
    if (status === "loading") return;
    loadQuote();
  }, [loadQuote, status]);

  const accounts = catalog?.paymentAccounts || [];
  // No wallets configured yet → only the WhatsApp "Other" option makes sense.
  const activeMethod = method || accounts[0]?.method || OTHER_METHOD;
  const account = accounts.find((a) => a.method === activeMethod);
  const isOther = activeMethod === OTHER_METHOD;
  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    if (!form.screenshotUrl) return setSubmitError("Please upload a screenshot of your payment.");
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productType, courseId, paymentMethod: activeMethod, ...form }),
      });
      const data = await res.json();
      if (!res.ok) setSubmitError(data.error || "Could not submit your order");
      else setPlacedOrder({ ...data.order, whatsappUrl: data.whatsappUrl, verifyMinutes: data.verifyMinutes });
    } catch {
      setSubmitError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!productType) {
    return (
      <Shell>
        <div className={`${cardClass} p-8 text-center`}>
          <p className="text-white font-black uppercase italic text-xl">Choose what to buy</p>
          <p className="mt-2 text-sm text-slate-400">Pick a course or the premium signals plan to continue.</p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/courses" className={primaryButton}>Browse Courses</Link>
            <Link href="/checkout?product=signals" className={ghostButton}>Premium Signals</Link>
          </div>
        </div>
      </Shell>
    );
  }

  if (quoting && !quote) return <Shell><Loading label="Preparing checkout..." /></Shell>;

  if (quoteError && !quote) {
    return (
      <Shell>
        <div className={`${cardClass} p-8 text-center`}>
          <p className="text-white font-black uppercase italic text-xl">Not available</p>
          <p className="mt-2 text-sm text-slate-400">{quoteError}</p>
          <Link href="/courses" className={`${primaryButton} mt-6`}>Back to Courses</Link>
        </div>
      </Shell>
    );
  }

  if (placedOrder) {
    return (
      <Shell>
        <div className={`${cardClass} p-8 md:p-12 text-center max-w-xl mx-auto`}>
          <CheckCircle2 className="mx-auto text-green-400" size={54} />
          <h2 className="mt-5 text-2xl md:text-3xl font-black uppercase italic text-white">Payment Submitted</h2>
          <p className="mt-3 text-sm text-slate-400 leading-relaxed">
            Order <span className="font-black text-cyan-400">{placedOrder.orderNumber}</span> is being verified.
            Access unlocks as soon as our team confirms your payment on the blockchain.
          </p>

          <div className="mt-8">
            <VerificationTimer order={placedOrder} verifyMinutes={placedOrder.verifyMinutes} whatsappUrl={placedOrder.whatsappUrl} poll />
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/orders" className={primaryButton}>Track My Orders <ArrowRight size={14} /></Link>
            <Link href="/elite-signals" className={ghostButton}>Free Elite Signals</Link>
          </div>
        </div>
      </Shell>
    );
  }

  const product = quote.product;
  const isSignals = product.productType === "SIGNALS";
  const course = catalog?.courses?.find((c) => c._id === product.course);

  return (
    <Shell>
      <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr] lg:items-start">
        {/* ORDER SUMMARY */}
        <aside className={`${cardClass} p-5 sm:p-7 lg:sticky lg:top-32 space-y-6`}>
          <div className="flex items-start gap-4">
            <div className="shrink-0 rounded-2xl bg-cyan-500/10 p-3.5 text-cyan-400">
              {isSignals ? <Radio size={22} /> : <BookOpen size={22} />}
            </div>
            <div className="min-w-0">
              {course?.level && (
                <span className="text-[9px] px-2.5 py-0.5 border border-cyan-500/30 text-cyan-400 rounded-full uppercase font-black tracking-widest">{course.level}</span>
              )}
              <h2 className="mt-2 text-lg sm:text-xl font-black uppercase italic text-white leading-tight break-words">{product.productName}</h2>
              <p className="mt-1 text-xs text-slate-500">
                {isSignals
                  ? `Premium Forex, Stocks & Crypto signals for ${catalog?.signals?.durationDays || 30} days. Renew anytime.`
                  : course?.shortDescription || "Lifetime access to all lessons."}
              </p>
            </div>
          </div>

          {quote.alreadyOwned ? (
            <Alert type="info">You already own this course. <Link href={`/courses/${product.course}`} className="underline">Open it</Link>.</Alert>
          ) : null}

          {/* Referral discount: applied automatically for team members; no code is ever shown or typed */}
          {quote.referral && (
            <div className="flex items-start gap-3 rounded-2xl border border-green-500/30 bg-green-500/10 p-4">
              <Gift size={18} className="mt-0.5 shrink-0 text-green-400" />
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-green-300">
                  {quote.referral.source === "TEAM" ? `${quote.referral.partnerName}'s team discount applied` : `Referred by ${quote.referral.partnerName}`}
                </p>
                <p className="mt-1 text-[11px] text-green-200/80">You save {quote.discountPercent}% on this purchase.</p>
              </div>
            </div>
          )}

          {/* Totals */}
          <div className="space-y-3 border-t border-white/5 pt-5 text-sm">
            <Row label="Price" value={money(quote.listPrice)} />
            {quote.discountAmount > 0 && (
              <Row label={<span className="flex items-center gap-1.5 text-green-400"><BadgePercent size={14} /> Referral discount ({quote.discountPercent}%)</span>} value={<span className="text-green-400">−{money(quote.discountAmount)}</span>} />
            )}
            <div className="flex items-end justify-between border-t border-white/5 pt-4">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total</span>
              <div className="text-right">
                <p className="text-3xl font-black text-white">{money(quote.amount)}</p>
                <p className="text-xs font-bold text-cyan-400">Pay in USDT or crypto</p>
              </div>
            </div>
          </div>

          <ul className="space-y-2 text-[11px] text-slate-400">
            <li className="flex gap-2"><ShieldCheck size={14} className="shrink-0 text-cyan-500" /> Crypto payment verified by the MMH team on the blockchain</li>
            <li className="flex gap-2"><Clock size={14} className="shrink-0 text-cyan-500" /> Access unlocks as soon as your payment is approved</li>
          </ul>
        </aside>

        {/* PAYMENT */}
        <section className={`${cardClass} p-5 sm:p-7`}>
          {status !== "authenticated" ? (
            <div className="space-y-6 py-4 text-center">
              <div className="mx-auto w-fit rounded-2xl bg-cyan-500/10 p-4 text-cyan-400"><UserPlus size={28} /></div>
              <div>
                <h3 className="text-xl font-black uppercase italic text-white">Create your account to continue</h3>
                <p className="mt-2 text-sm text-slate-400">Your purchase is linked to your MMH account so you can log in and access it anytime.
                  {quote.referral && " Your referral discount stays applied."}</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link href={`/signup?callbackUrl=${encodeURIComponent(callbackUrl)}`} className={primaryButton}><UserPlus size={14} /> Create Account</Link>
                <Link href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`} className={ghostButton}><LogIn size={14} /> I have an account</Link>
              </div>
            </div>
          ) : quote.alreadyOwned ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="mx-auto text-green-400" size={44} />
              <p className="mt-4 text-white font-black uppercase italic text-lg">You already have access</p>
              <Link href={`/courses/${product.course}`} className={`${primaryButton} mt-6`}>Open Course</Link>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-6">
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.3em] text-cyan-500">Step 1</p>
                <h3 className="mt-1 text-lg font-black uppercase italic text-white">Send payment</h3>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {accounts.map((a) => {
                  const active = activeMethod === a.method;
                  return (
                    <button
                      key={a.method}
                      type="button"
                      onClick={() => setMethod(a.method)}
                      className={`flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-4 transition-all ${active ? "border-cyan-500 bg-cyan-500/10 text-cyan-300" : "border-white/10 text-slate-400 hover:border-white/30"}`}
                    >
                      <Coins size={18} />
                      <span className="text-[10px] font-black uppercase tracking-wider">{a.coin}</span>
                      <span className="text-[9px] font-bold text-slate-500">{a.label.replace(/^USDT\s*/, "").replace(/[()]/g, "")}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setMethod(OTHER_METHOD)}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-4 transition-all ${isOther ? "border-green-500 bg-green-500/10 text-green-300" : "border-white/10 text-slate-400 hover:border-white/30"}`}
                >
                  <MessageCircle size={18} />
                  <span className="text-[10px] font-black uppercase tracking-wider">Other</span>
                  <span className="text-[9px] font-bold text-slate-500">via WhatsApp</span>
                </button>
              </div>

              {account && (
                <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/[0.04] p-4 sm:p-5 space-y-4">
                  <p className="text-sm text-slate-300">
                    Send exactly <span className="font-black text-white">{quote.amount.toFixed(2)} USDT</span> on the{" "}
                    <b className="text-white">{account.network}</b> network to:
                  </p>
                  <CopyField label={`MMH ${account.label} address`} value={account.address} />
                  <p className="flex gap-2 text-[11px] leading-relaxed text-amber-300">
                    <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                    Only send USDT on {account.network}. Funds sent on another network are lost and cannot be refunded. Network fees are paid by you.
                  </p>
                </div>
              )}

              {isOther && (
                <div className="rounded-2xl border border-green-500/30 bg-green-500/[0.05] p-5 space-y-4 text-center">
                  <MessageCircle className="mx-auto text-green-400" size={32} />
                  <div>
                    <p className="text-base font-black uppercase italic text-white">Pay another way</p>
                    <p className="mt-1 text-xs text-slate-400">
                      Chat with the MMH admin on WhatsApp. A message is ready for you — just tap send and we&apos;ll share how to pay.
                    </p>
                  </div>
                  <pre className="whitespace-pre-wrap rounded-xl border border-white/10 bg-[#010409] p-3 text-left font-sans text-[11px] text-slate-300">
                    {payFeesMessage({ productName: product.productName, amount: quote.amount, username: session?.user?.name })}
                  </pre>
                  <a
                    href={whatsappLink(catalog?.whatsappNumber, payFeesMessage({ productName: product.productName, amount: quote.amount, username: session?.user?.name }))}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-green-500 px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-black transition-all hover:bg-white"
                  >
                    <MessageCircle size={16} /> Message admin on WhatsApp
                  </a>
                </div>
              )}

              {!isOther && (
              <>
              <div className="border-t border-white/5 pt-6">
                <p className="text-[9px] font-black uppercase tracking-[0.3em] text-cyan-500">Step 2</p>
                <h3 className="mt-1 text-lg font-black uppercase italic text-white">Log your payment</h3>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelClass}>Transaction hash (TxID) *</label>
                  <input required value={form.transactionId} onChange={update("transactionId")} className={`${inputClass} font-mono text-xs`} placeholder="e.g. 7f3a…c91e (copy it from your wallet / exchange)" autoComplete="off" spellCheck={false} />
                </div>
                <div>
                  <label className={labelClass}>Your WhatsApp number *</label>
                  <input required value={form.payerPhone} onChange={update("payerPhone")} className={inputClass} placeholder="+92 3XX XXXXXXX" inputMode="tel" />
                </div>
                <div>
                  <label className={labelClass}>Sent from (wallet / exchange)</label>
                  <input value={form.payerWallet} onChange={update("payerWallet")} className={inputClass} placeholder="Binance, Trust Wallet or address" />
                </div>
              </div>

              <div>
                <label className={labelClass}>Payment screenshot *</label>
                <ImageUpload value={form.screenshotUrl} onChange={(url) => setForm((f) => ({ ...f, screenshotUrl: url }))} label="Upload payment screenshot" hint="PNG or JPG, max 8MB" />
              </div>

              <Alert>{submitError}</Alert>

              <button type="submit" disabled={submitting} className={`${primaryButton} w-full py-4`}>
                {submitting ? <Loader2 size={16} className="animate-spin" /> : <>Submit for verification · {moneyShort(quote.amount)}</>}
              </button>
              </>
              )}
              <p className="text-center text-[10px] text-slate-500">
                By paying you agree to our <Link href="/terms" className="text-cyan-500">Terms</Link>. Track status anytime in <Link href="/orders" className="text-cyan-500">My Orders</Link>.
              </p>
            </form>
          )}
        </section>
      </div>
    </Shell>
  );
}

function Shell({ children }) {
  return (
    <div className="min-h-screen bg-[#010409] text-slate-400 px-4 sm:px-6 pt-32 md:pt-40 pb-20">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8 md:mb-10">
          <div className="flex items-center gap-3 text-cyan-500 uppercase tracking-[0.4em] text-[9px] font-black">
            <div className="h-px w-6 bg-cyan-500" /> Secure Checkout
          </div>
          <h1 className="mt-3 text-3xl md:text-5xl font-black italic uppercase tracking-tighter text-white">
            Complete your <span className="text-cyan-500">Enrollment</span>
          </h1>
        </div>
        {children}
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-slate-400">{label}</span>
      <span className="font-bold text-white">{value}</span>
    </div>
  );
}
