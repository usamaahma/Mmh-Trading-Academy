"use client";

import { useEffect, useMemo, useState } from "react";
import PortalShell from "@/components/affiliate/PortalShell";
import { EmptyState, Loading, StatusBadge, cardClass, formatDate, money } from "@/components/affiliate/ui";

const FILTERS = ["all", "pending", "approved", "paid", "rejected"];

export default function AffiliateCommissionsPage() {
  return <PortalShell>{() => <Commissions />}</PortalShell>;
}

function statusOf(commission) {
  if (commission.status === "reversed") return "rejected";
  return commission.status;
}

function Commissions() {
  const [rows, setRows] = useState(null);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    fetch("/api/affiliate/commissions", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setRows(d.commissions || []))
      .catch(() => setRows([]));
  }, []);

  const visible = useMemo(
    () => (rows || []).filter((row) => filter === "all" || statusOf(row) === filter),
    [rows, filter]
  );

  const totals = useMemo(() => {
    const sum = (status) => (rows || []).filter((r) => statusOf(r) === status).reduce((acc, r) => acc + r.amount, 0);
    return { pending: sum("pending"), approved: sum("approved"), paid: sum("paid") };
  }, [rows]);

  if (rows === null) return <Loading label="Loading commissions..." />;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        <Mini label="Pending" value={money(totals.pending)} tone="text-amber-300" />
        <Mini label="Approved" value={money(totals.approved)} tone="text-cyan-300" />
        <Mini label="Paid" value={money(totals.paid)} tone="text-green-400" />
      </div>

      <div className="-mx-4 sm:mx-0 overflow-x-auto px-4 sm:px-0 scrollbar-hide">
        <div className="flex w-max gap-2">
          {FILTERS.map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`rounded-full border px-4 py-2 text-[10px] font-black uppercase tracking-widest transition-all ${filter === f ? "border-cyan-500 bg-cyan-500 text-black" : "border-white/10 text-slate-400 hover:text-white"}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState title="No commissions yet">Share your referral link — every verified sale shows up here.</EmptyState>
      ) : (
        <>
          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {visible.map((row) => (
              <div key={row._id} className={`${cardClass} p-4`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-black text-white break-words">{row.productName}</p>
                    <p className="mt-1 text-[11px] text-slate-500">{formatDate(row.createdAt)}</p>
                  </div>
                  <StatusBadge status={statusOf(row)} label={row.status === "reversed" ? "reversed" : undefined} />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/5 pt-3 text-[11px]">
                  <div><p className="text-slate-500">Order</p><p className="font-bold text-white">{row.type === "sale" ? money(row.orderAmount) : "—"}</p></div>
                  <div><p className="text-slate-500">Rate</p><p className="font-bold text-white">{row.type === "sale" ? `${row.rate}%` : "—"}</p></div>
                  <div className="text-right"><p className="text-slate-500">Earned</p><p className={`font-black ${row.amount < 0 ? "text-red-400" : "text-cyan-300"}`}>{money(row.amount)}</p></div>
                </div>
                {row.note && <p className="mt-2 text-[10px] text-slate-500">{row.note}</p>}
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className={`${cardClass} hidden md:block overflow-hidden`}>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/5 text-[10px] font-black uppercase tracking-widest text-slate-500">
                <tr>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Product</th>
                  <th className="px-6 py-4 text-right">Order amount</th>
                  <th className="px-6 py-4 text-right">Rate</th>
                  <th className="px-6 py-4 text-right">Commission</th>
                  <th className="px-6 py-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {visible.map((row) => (
                  <tr key={row._id} className="hover:bg-white/[0.02]">
                    <td className="px-6 py-4 whitespace-nowrap text-slate-400">{formatDate(row.createdAt)}</td>
                    <td className="px-6 py-4 font-bold text-white">
                      {row.productName}
                      {row.note && <span className="block text-[10px] font-normal text-slate-500">{row.note}</span>}
                    </td>
                    <td className="px-6 py-4 text-right">{row.type === "sale" ? money(row.orderAmount) : "—"}</td>
                    <td className="px-6 py-4 text-right">{row.type === "sale" ? `${row.rate}%` : "—"}</td>
                    <td className={`px-6 py-4 text-right font-black ${row.amount < 0 ? "text-red-400" : "text-cyan-300"}`}>{money(row.amount)}</td>
                    <td className="px-6 py-4">
                      <StatusBadge status={statusOf(row)} label={row.status === "reversed" ? "reversed" : undefined} />
                      {row.status === "pending" && row.holdUntil && (
                        <span className="block mt-1 text-[10px] text-slate-500">clears {formatDate(row.holdUntil)}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function Mini({ label, value, tone }) {
  return (
    <div className={`${cardClass} p-3 sm:p-5`}>
      <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">{label}</p>
      <p className={`mt-2 text-base sm:text-2xl font-black ${tone}`}>{value}</p>
    </div>
  );
}
