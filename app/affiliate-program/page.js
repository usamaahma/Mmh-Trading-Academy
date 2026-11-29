import Link from "next/link";
import {
  ArrowRight, Banknote, BarChart3, BookOpen, CalendarClock, Crown, Gift, Link2, Radio, ShieldCheck,
  Smartphone, UserPlus, Wallet,
} from "lucide-react";
import { AFFILIATE_SETTINGS, AFFILIATE_TIERS, PRODUCT_SETTINGS } from "@/lib/affiliateConfig";
import dbConnect from "@/lib/dbConnect";
import Course from "@/models/Course";

async function getSellableCourses() {
  try {
    await dbConnect();
    return await Course.find({ price: { $gt: 0 }, isActive: { $ne: false } }).select("courseName price").sort({ price: 1 }).lean();
  } catch {
    return [];
  }
}

export const metadata = {
  title: "MMH Affiliate Program | Earn up to 20% Commission",
  description: "Refer traders to MMH Trading Academy and earn 8% to 20% commission on every course and signals sale.",
};

const STEPS = [
  { icon: UserPlus, title: "Apply", text: "Fill a short application. Our team reviews it, usually within 24 hours." },
  { icon: Link2, title: "Build your team", text: "Share your referral link. Everyone who signs up through it joins your team permanently." },
  { icon: Gift, title: "They save", text: `Your team gets ${AFFILIATE_SETTINGS.referralDiscountPercent}% off every purchase, and you earn on every one of them.` },
  { icon: Wallet, title: "You earn", text: "A commission is credited for every verified sale. Withdraw to JazzCash, Easypaisa or your bank." },
];

const TIER_STYLES = [
  "border-white/10",
  "border-cyan-500/30",
  "border-violet-400/30",
  "border-amber-300/50 bg-gradient-to-br from-amber-300/10 via-[#0D1117] to-cyan-400/10",
];

export const dynamic = "force-dynamic";

export default async function AffiliateProgramPage() {
  const courses = await getSellableCourses();
  const example = courses.find((c) => c.price >= 100) || courses[0] || { courseName: "course", price: 248 };
  const exampleCommission = (example.price * (1 - AFFILIATE_SETTINGS.referralDiscountPercent / 100) * 0.12).toFixed(2);
  return (
    <div className="min-h-screen bg-[#010409] text-slate-400 pt-32 md:pt-40 pb-20 overflow-x-hidden">
      {/* HERO */}
      <section className="px-4 sm:px-6">
        <div className="relative max-w-6xl mx-auto overflow-hidden rounded-[2rem] border border-cyan-400/20 bg-gradient-to-br from-cyan-500/15 via-[#0D1117] to-amber-400/10 p-6 sm:p-10 md:p-14">
          <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-cyan-500/20 blur-[100px]" />
          <div className="relative max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1 text-[9px] font-black uppercase tracking-[0.2em] text-amber-200">
              <Crown size={12} /> MMH Partner Program
            </div>
            <h1 className="mt-5 text-4xl sm:text-5xl md:text-7xl font-black uppercase italic leading-[0.95] tracking-tighter text-white">
              Earn up to <span className="text-cyan-400">20%</span> on every sale
            </h1>
            <p className="mt-5 text-sm md:text-base leading-relaxed text-slate-300 max-w-2xl">
              Recommend MMH courses and premium signals to your audience. You earn a commission on every verified sale,
              and your followers get {AFFILIATE_SETTINGS.referralDiscountPercent}% off. Single-level only, no recruiting.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link href="/affiliate/register" className="inline-flex items-center justify-center gap-2 rounded-2xl bg-cyan-500 px-7 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-black shadow-[0_0_30px_rgba(34,211,238,0.3)] transition-all hover:bg-white">
                Become a Partner <ArrowRight size={14} />
              </Link>
              <Link href="/affiliate/login" className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-7 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-white transition-all hover:bg-white hover:text-black">
                Partner Login
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="px-4 sm:px-6 mt-16 md:mt-24">
        <div className="max-w-6xl mx-auto">
          <Heading eyebrow="How it works" title="Four simple" accent="steps" />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <div key={step.title} className="relative rounded-[1.5rem] border border-white/5 bg-[#0D1117] p-6">
                <span className="absolute right-5 top-4 text-4xl font-black italic text-white/5">0{index + 1}</span>
                <div className="w-fit rounded-2xl bg-cyan-500/10 p-3 text-cyan-400"><step.icon size={20} /></div>
                <h3 className="mt-5 text-lg font-black uppercase italic text-white">{step.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TIERS */}
      <section className="px-4 sm:px-6 mt-16 md:mt-24">
        <div className="max-w-6xl mx-auto">
          <Heading eyebrow="Commission tiers" title="Grow your" accent="rate">
            Your rate goes up automatically as your successful referrals grow. The new rate applies to every sale after you level up.
          </Heading>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {AFFILIATE_TIERS.map((tier, index) => {
              const next = AFFILIATE_TIERS[index + 1];
              return (
                <div key={tier.key} className={`rounded-[1.5rem] border bg-[#0D1117] p-6 ${TIER_STYLES[index]}`}>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{tier.name}</p>
                  <p className="mt-4 text-5xl font-black italic text-white">{tier.rate}<span className="text-2xl text-cyan-400">%</span></p>
                  <p className="mt-1 text-[10px] font-black uppercase tracking-widest text-slate-500">one-time commission</p>
                  <p className="mt-5 border-t border-white/5 pt-4 text-xs text-slate-300">
                    {next ? `${tier.minSales}–${next.minSales - 1} referrals` : `${tier.minSales}+ referrals`}
                    {tier.requiresApproval && <span className="block mt-1 text-amber-200">+ approval by MMH team</span>}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* PRODUCTS + PAYOUTS */}
      <section className="px-4 sm:px-6 mt-16 md:mt-24">
        <div className="max-w-6xl mx-auto grid gap-6 lg:grid-cols-2">
          <div className="rounded-[2rem] border border-white/5 bg-[#0D1117] p-6 sm:p-8">
            <h2 className="text-2xl font-black uppercase italic text-white">Eligible <span className="text-cyan-400">products</span></h2>
            <ul className="mt-6 space-y-4">
              {courses.map((course) => (
                <Product key={String(course._id)} icon={BookOpen} title={course.courseName} price={`$${course.price}`} />
              ))}
              <Product icon={Radio} title={`Premium Signals (${PRODUCT_SETTINGS.signalsDurationDays} days)`} price={`$${PRODUCT_SETTINGS.signalsPrice}`} />
            </ul>
            <p className="mt-6 text-[11px] text-slate-500">
              Example: a ${example.price} {example.courseName} sale at 12% earns you{" "}
              <b className="text-white">${exampleCommission}</b> (commission is
              calculated on the price the customer pays after their {AFFILIATE_SETTINGS.referralDiscountPercent}% discount).
            </p>
          </div>

          <div className="rounded-[2rem] border border-white/5 bg-[#0D1117] p-6 sm:p-8">
            <h2 className="text-2xl font-black uppercase italic text-white">Get <span className="text-cyan-400">paid</span></h2>
            <ul className="mt-6 space-y-4 text-sm">
              <Feature icon={Smartphone} title="JazzCash & Easypaisa" text="Instant mobile wallet payouts." />
              <Feature icon={Banknote} title="Bank Transfer" text="Any Pakistani bank account or IBAN." />
              <Feature icon={CalendarClock} title="Monthly payout cycle" text={`Request a payout once you have $${AFFILIATE_SETTINGS.minWithdrawal}+ available.`} />
              <Feature icon={ShieldCheck} title={`${AFFILIATE_SETTINGS.holdDays}-day clearance`} text="Commissions clear after a short refund-protection period." />
              <Feature icon={BarChart3} title="Live dashboard" text="Track clicks, sales, conversion and earnings in real time." />
            </ul>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 sm:px-6 mt-16 md:mt-24">
        <div className="max-w-6xl mx-auto rounded-[2rem] border border-cyan-500/20 bg-[#0D1117] p-8 md:p-12 text-center">
          <h2 className="text-3xl md:text-4xl font-black uppercase italic text-white">Ready to <span className="text-cyan-400">partner</span> with MMH?</h2>
          <p className="mt-3 text-sm text-slate-400">Free to join. Read the <Link href="/affiliate/terms" className="text-cyan-400 underline">program terms</Link>.</p>
          <Link href="/affiliate/register" className="mt-8 inline-flex items-center justify-center gap-2 rounded-2xl bg-cyan-500 px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-black transition-all hover:bg-white">
            Apply Now <ArrowRight size={14} />
          </Link>
        </div>
      </section>
    </div>
  );
}

function Heading({ eyebrow, title, accent, children }) {
  return (
    <div className="text-center max-w-2xl mx-auto">
      <p className="text-[9px] font-black uppercase tracking-[0.4em] text-cyan-500">{eyebrow}</p>
      <h2 className="mt-3 text-3xl md:text-4xl font-black uppercase italic tracking-tighter text-white">{title} <span className="text-cyan-400">{accent}</span></h2>
      {children && <p className="mt-3 text-sm text-slate-400">{children}</p>}
    </div>
  );
}

function Product({ icon: Icon, title, price }) {
  return (
    <li className="flex items-center justify-between gap-4 rounded-2xl border border-white/5 bg-[#010409] p-4">
      <span className="flex items-center gap-3 min-w-0">
        <Icon size={16} className="shrink-0 text-cyan-400" />
        <span className="text-sm font-bold text-white truncate">{title}</span>
      </span>
      <span className="shrink-0 font-black text-cyan-400">{price}</span>
    </li>
  );
}

function Feature({ icon: Icon, title, text }) {
  return (
    <li className="flex gap-4">
      <span className="shrink-0 h-fit rounded-xl bg-cyan-500/10 p-2.5 text-cyan-400"><Icon size={16} /></span>
      <span>
        <b className="block text-white">{title}</b>
        <span className="text-xs text-slate-400">{text}</span>
      </span>
    </li>
  );
}
