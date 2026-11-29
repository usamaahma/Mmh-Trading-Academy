"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ban, Clock, Crown, FileText, LayoutDashboard, Receipt, Wallet, XCircle } from "lucide-react";
import { Loading, cardClass, ghostButton, primaryButton } from "@/components/affiliate/ui";

const TABS = [
  { href: "/affiliate/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/affiliate/commissions", label: "Commissions", icon: Receipt },
  { href: "/affiliate/withdrawals", label: "Withdrawals", icon: Wallet },
  { href: "/affiliate/terms", label: "Terms", icon: FileText },
];

/**
 * Wraps every partner page: loads the partner profile, shows the right screen for
 * pending / rejected / suspended partners, and renders `children(data, reload)` for approved ones.
 */
export default function PortalShell({ children }) {
  const pathname = usePathname();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const [reloadKey, setReloadKey] = useState(0);
  const load = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    let active = true;
    fetch("/api/affiliate/me", { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!active) return;
        if (!res.ok) setError(json.error || "Could not load your partner account");
        else setData(json);
      })
      .catch(() => active && setError("Network error. Please refresh."));
    return () => { active = false; };
  }, [reloadKey]);

  let body;
  if (error) body = <StatusScreen icon={XCircle} title="Something went wrong" text={error} />;
  else if (!data) body = <Loading label="Loading partner portal..." />;
  else if (!data.affiliate) {
    body = (
      <StatusScreen icon={Crown} title="You're not a partner yet" text="Apply to the MMH Affiliate Program to get your referral link and start earning.">
        <Link href="/affiliate/register" className={primaryButton}>Apply now</Link>
        <Link href="/affiliate-program" className={ghostButton}>Learn more</Link>
      </StatusScreen>
    );
  } else if (data.affiliate.status === "pending") {
    body = <StatusScreen icon={Clock} title="Application under review" text="Thanks for applying! Our team usually reviews applications within 24 hours. Your referral link will appear here once approved." />;
  } else if (data.affiliate.status === "rejected") {
    body = (
      <StatusScreen icon={XCircle} title="Application not approved" text={data.affiliate.statusReason || "Your application was not approved this time."}>
        <Link href="/affiliate/register" className={primaryButton}>Apply again</Link>
      </StatusScreen>
    );
  } else if (data.affiliate.status === "suspended") {
    body = <StatusScreen icon={Ban} title="Account suspended" text={data.affiliate.statusReason || "Your partner account is suspended. Please contact MMH support."} />;
  } else {
    body = children(data, load);
  }

  return (
    <div className="min-h-screen bg-[#010409] text-slate-400 px-4 sm:px-6 pt-32 md:pt-40 pb-20">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between mb-6">
          <div>
            <div className="flex items-center gap-3 text-cyan-500 uppercase tracking-[0.4em] text-[9px] font-black">
              <div className="h-px w-6 bg-cyan-500" /> Partner Portal
            </div>
            <h1 className="mt-3 text-3xl md:text-5xl font-black italic uppercase tracking-tighter text-white leading-none">
              {data?.affiliate?.fullName ? <>Hi, <span className="text-cyan-500">{data.affiliate.fullName.split(" ")[0]}</span></> : <>MMH <span className="text-cyan-500">Affiliate</span></>}
            </h1>
          </div>
        </div>

        <nav className="-mx-4 sm:mx-0 mb-8 overflow-x-auto px-4 sm:px-0 scrollbar-hide">
          <div className="flex w-max gap-2 rounded-2xl border border-white/5 bg-[#0D1117] p-1.5">
            {TABS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link key={href} href={href}
                  className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-[10px] font-black uppercase tracking-widest transition-all ${active ? "bg-cyan-500 text-black" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}>
                  <Icon size={14} /> {label}
                </Link>
              );
            })}
          </div>
        </nav>

        {body}
      </div>
    </div>
  );
}

function StatusScreen({ icon: Icon, title, text, children }) {
  return (
    <div className={`${cardClass} p-8 md:p-14 text-center`}>
      <div className="mx-auto w-fit rounded-2xl bg-cyan-500/10 p-4 text-cyan-400"><Icon size={30} /></div>
      <h2 className="mt-5 text-2xl font-black uppercase italic text-white">{title}</h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-400">{text}</p>
      {children && <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">{children}</div>}
    </div>
  );
}
