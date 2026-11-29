"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck, CheckCircle2, Clock, Crown, Download, Megaphone, MousePointerClick, Percent,
  ShoppingCart, TrendingUp, Users, Wallet,
} from "lucide-react";
import PortalShell from "@/components/affiliate/PortalShell";
import { CopyField, EmptyState, StatCard, cardClass, ghostButton, money, primaryButton } from "@/components/affiliate/ui";

export default function AffiliateDashboardPage() {
  return <PortalShell>{(data) => <Dashboard data={data} />}</PortalShell>;
}

function Dashboard({ data }) {
  const { affiliate, stats, tiers, settings } = data;
  // Referral links always point at the live site, even when the dashboard is opened elsewhere.
  const origin = (process.env.NEXT_PUBLIC_SITE_URL || "https://mmhtradingacademy.com").replace(/\/$/, "");
  const [assets, setAssets] = useState(null);

  useEffect(() => {
    fetch("/api/affiliate/assets").then((r) => r.json()).then((d) => setAssets(d.assets || [])).catch(() => setAssets([]));
  }, []);

  const tier = stats.tier;
  const referralLink = `${origin}/ref/${affiliate.code}`;
  const progress = tier.next
    ? Math.min(100, ((stats.successfulSales - tier.minSales) / (tier.next.minSales - tier.minSales)) * 100)
    : 100;

  return (
    <div className="space-y-6">
      {/* LINK + TIER */}
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <section className={`${cardClass} p-5 sm:p-7 space-y-5`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-black uppercase italic text-white">Your referral tools</h2>
            <span className="rounded-full bg-green-500/10 px-3 py-1 text-[9px] font-black uppercase tracking-widest text-green-400">Active</span>
          </div>
          <CopyField label="Your referral link" value={referralLink} />
          <p className="text-[11px] leading-relaxed text-slate-500">
            Your <b className="text-white">referral link opens the signup page</b>. Everyone who signs up through it joins your team
            permanently and gets <b className="text-green-400">{settings.referralDiscountPercent}% off</b> automatically on every purchase,
            and <b className="text-white">every purchase they make</b> earns you commission.
          </p>
        </section>

        <section className={`${cardClass} p-5 sm:p-7 relative overflow-hidden`}>
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-cyan-500/10 blur-[60px]" />
          <div className="relative">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Current tier</p>
            <div className="mt-3 flex items-center gap-3">
              <span className={`rounded-2xl p-3 ${tier.key === "ELITE" ? "bg-amber-300/15 text-amber-300" : "bg-cyan-500/10 text-cyan-400"}`}>
                {tier.key === "ELITE" ? <Crown size={22} /> : <BadgeCheck size={22} />}
              </span>
              <div>
                <p className="text-xl font-black uppercase italic text-white">{tier.name}</p>
                <p className="text-sm font-black text-cyan-400">{tier.rate}% commission</p>
              </div>
            </div>

            <div className="mt-6">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/5">
                <div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-cyan-300 transition-all" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-3 text-xs text-slate-300">
                {tier.next ? (
                  tier.awaitingEliteApproval ? (
                    <>You reached {tier.next.minSales} referrals! <b className="text-amber-200">Elite (20%)</b> unlocks after MMH team approval.</>
                  ) : (
                    <><b className="text-white">{stats.successfulSales} / {tier.next.minSales}</b> referrals to {tier.next.name} – {tier.next.rate}%</>
                  )
                ) : (
                  <>Top tier reached. Thank you for being an Elite Partner!</>
                )}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-1.5">
              {tiers.map((t) => (
                <span key={t.key} className={`rounded-full border px-2.5 py-1 text-[9px] font-black uppercase tracking-wider ${t.key === tier.key ? "border-cyan-500 bg-cyan-500/10 text-cyan-300" : "border-white/10 text-slate-500"}`}>
                  {t.rate}%
                </span>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total clicks" value={stats.uniqueClicks} hint={`${stats.totalClicks} incl. repeat visits`} icon={MousePointerClick} />
        <StatCard label="Team members" value={stats.referredCustomers} icon={Users} accent="violet" />
        <StatCard label="Successful sales" value={stats.successfulSales} icon={ShoppingCart} accent="green" />
        <StatCard label="Conversion rate" value={`${stats.conversionRate}%`} hint="Sales ÷ unique clicks" icon={Percent} accent="slate" />
        <StatCard label="Pending commission" value={money(stats.pending)} hint={`Clears after ${settings.holdDays} days`} icon={Clock} accent="amber" />
        <StatCard label="Available balance" value={money(stats.available)} hint={stats.inWithdrawal ? `${money(stats.inWithdrawal)} in withdrawal` : "Ready to withdraw"} icon={Wallet} accent="cyan" />
        <StatCard label="Paid out" value={money(stats.paid)} icon={CheckCircle2} accent="green" />
        <div className={`${cardClass} p-4 sm:p-5 flex flex-col justify-between gap-3`}>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Get paid</p>
          <Link href="/affiliate/withdrawals" className={`${primaryButton} w-full px-3`}><TrendingUp size={14} /> Withdraw</Link>
        </div>
      </div>

      {/* MARKETING */}
      <section className={`${cardClass} p-5 sm:p-7`}>
        <div className="flex items-center gap-3 mb-6">
          <span className="rounded-xl bg-cyan-500/10 p-2.5 text-cyan-400"><Megaphone size={18} /></span>
          <div>
            <h2 className="text-lg font-black uppercase italic text-white">Marketing materials</h2>
            <p className="text-[11px] text-slate-500">Banners and ready-to-post captions. Always include your referral link.</p>
          </div>
        </div>

        {assets === null ? (
          <p className="text-xs text-slate-500">Loading...</p>
        ) : assets.length === 0 ? (
          <EmptyState title="No materials yet">The MMH team will add banners and captions here soon.</EmptyState>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {assets.map((asset) => (
              <AssetCard key={asset._id} asset={asset} referralLink={referralLink} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function AssetCard({ asset, referralLink }) {
  const [copied, setCopied] = useState(false);
  // {coupon} is kept as an alias so older captions still read well.
  const text = (asset.text || "").replaceAll("{link}", referralLink).replaceAll("{coupon}", referralLink);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      window.prompt("Copy this:", text);
    }
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-white/5 bg-[#010409]">
      {asset.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={asset.imageUrl} alt={asset.title} className="aspect-video w-full object-cover" />
      )}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-black text-white">{asset.title}</p>
          {asset.size && <span className="shrink-0 text-[9px] font-bold text-slate-500">{asset.size}</span>}
        </div>
        {text && <p className="line-clamp-4 whitespace-pre-line text-[11px] leading-relaxed text-slate-400">{text}</p>}
        <div className="mt-auto flex gap-2">
          {asset.imageUrl && (
            <a href={asset.imageUrl.replace("/upload/", "/upload/fl_attachment/")} target="_blank" rel="noreferrer" className={`${ghostButton} flex-1 px-3 py-2.5`}>
              <Download size={13} /> Download
            </a>
          )}
          {text && (
            <button type="button" onClick={copy} className={`${ghostButton} flex-1 px-3 py-2.5`}>
              {copied ? "Copied!" : "Copy caption"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
