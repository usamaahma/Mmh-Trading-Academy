"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarClock, Loader2, Save, Wallet } from "lucide-react";
import PortalShell from "@/components/affiliate/PortalShell";
import {
  Alert, EmptyState, Loading, METHOD_LABELS, StatusBadge, cardClass, formatDate, inputClass,
  labelClass, money, primaryButton, ghostButton,
} from "@/components/affiliate/ui";

export default function AffiliateWithdrawalsPage() {
  return <PortalShell>{() => <Withdrawals />}</PortalShell>;
}

function Withdrawals() {
  const [data, setData] = useState(null);
  const [requesting, setRequesting] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const [reloadKey, setReloadKey] = useState(0);
  const load = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    let active = true;
    fetch("/api/affiliate/withdrawals", { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (active && res.ok) setData(json);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [reloadKey]);

  const request = async () => {
    if (!window.confirm(`Request a payout of ${money(data.balances.available)} to your ${METHOD_LABELS[data.payoutMethod]} account?`)) return;
    setRequesting(true);
    setMessage({ type: "", text: "" });
    const res = await fetch("/api/affiliate/withdrawals", { method: "POST" });
    const json = await res.json();
    setRequesting(false);
    if (!res.ok) setMessage({ type: "error", text: json.error });
    else {
      setMessage({ type: "success", text: `Withdrawal of ${money(json.withdrawal.amount)} requested. Payouts are processed in the monthly cycle.` });
      load();
    }
  };

  if (!data) return <Loading label="Loading payouts..." />;

  const { balances, minWithdrawal, withdrawals } = data;
  const hasPending = withdrawals.some((w) => w.status === "pending");
  const canWithdraw = balances.available >= minWithdrawal && !hasPending && data.payoutDetails?.accountNumber;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        {/* BALANCE */}
        <section className={`${cardClass} p-5 sm:p-7 space-y-5`}>
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-cyan-500/10 p-2.5 text-cyan-400"><Wallet size={18} /></span>
            <h2 className="text-lg font-black uppercase italic text-white">Request withdrawal</h2>
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Available balance</p>
            <p className="mt-2 text-4xl font-black text-white">{money(balances.available)}</p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[11px]">
              <span>Pending: <b className="text-amber-300">{money(balances.pending)}</b></span>
              {balances.inWithdrawal > 0 && <span>In withdrawal: <b className="text-cyan-300">{money(balances.inWithdrawal)}</b></span>}
              <span>Paid: <b className="text-green-400">{money(balances.paid)}</b></span>
            </div>
          </div>

          <Alert type={message.type}>{message.text}</Alert>

          <button onClick={request} disabled={!canWithdraw || requesting} className={`${primaryButton} w-full py-4`}>
            {requesting ? <Loader2 size={16} className="animate-spin" /> : `Withdraw ${money(balances.available)}`}
          </button>
          <ul className="space-y-1.5 text-[11px] text-slate-500">
            <li>• Minimum withdrawal: <b className="text-slate-300">${minWithdrawal}</b>. Your full available balance is withdrawn.</li>
            <li>• One open request at a time{hasPending && <b className="text-amber-300"> — you have one pending</b>}.</li>
            <li className="flex items-center gap-1.5"><CalendarClock size={12} /> Payouts are processed in a monthly cycle.</li>
          </ul>
        </section>

        <PayoutSettings data={data} onSaved={load} />
      </div>

      {/* HISTORY */}
      <section className="space-y-4">
        <h2 className="text-lg font-black uppercase italic text-white">Withdrawal history</h2>
        {withdrawals.length === 0 ? (
          <EmptyState title="No withdrawals yet" />
        ) : (
          <div className={`${cardClass} divide-y divide-white/5 overflow-hidden`}>
            {withdrawals.map((w) => (
              <div key={w._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="min-w-0">
                  <p className="text-lg font-black text-white">{money(w.amount)}</p>
                  <p className="text-[11px] text-slate-500">
                    {formatDate(w.createdAt)} · {METHOD_LABELS[w.method]} · {w.payoutDetails?.accountNumber}
                  </p>
                  {w.transactionRef && <p className="mt-1 text-[11px] text-green-400">Ref: {w.transactionRef}</p>}
                  {w.rejectReason && <p className="mt-1 text-[11px] text-red-400">Reason: {w.rejectReason}</p>}
                </div>
                <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                  <StatusBadge status={w.status} />
                  {w.processedAt && <span className="text-[10px] text-slate-500">{formatDate(w.processedAt)}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function PayoutSettings({ data, onSaved }) {
  const [method, setMethod] = useState(data.payoutMethod || "JAZZCASH");
  const [details, setDetails] = useState({
    accountTitle: data.payoutDetails?.accountTitle || "",
    accountNumber: data.payoutDetails?.accountNumber || "",
    bankName: data.payoutDetails?.bankName || "",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: "", text: "" });
    const res = await fetch("/api/affiliate/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payoutMethod: method, payoutDetails: details }),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) setMessage({ type: "error", text: json.error });
    else {
      setMessage({ type: "success", text: "Payout details saved." });
      onSaved();
    }
  };

  const update = (field) => (e) => setDetails((d) => ({ ...d, [field]: e.target.value }));

  return (
    <form onSubmit={save} className={`${cardClass} p-5 sm:p-7 space-y-5`}>
      <h2 className="text-lg font-black uppercase italic text-white">Payout method</h2>
      <div className="grid grid-cols-3 gap-2">
        {Object.entries(METHOD_LABELS).map(([value, label]) => (
          <button key={value} type="button" onClick={() => setMethod(value)}
            className={`rounded-2xl border px-2 py-3.5 text-[9px] sm:text-[10px] font-black uppercase tracking-wider transition-all ${method === value ? "border-cyan-500 bg-cyan-500/10 text-cyan-300" : "border-white/10 text-slate-400 hover:border-white/30"}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {method === "BANK" && (
          <div className="sm:col-span-2">
            <label className={labelClass}>Bank name</label>
            <input required value={details.bankName} onChange={update("bankName")} className={inputClass} placeholder="Meezan Bank" />
          </div>
        )}
        <div>
          <label className={labelClass}>Account title</label>
          <input required value={details.accountTitle} onChange={update("accountTitle")} className={inputClass} placeholder="Name on the account" />
        </div>
        <div>
          <label className={labelClass}>{method === "BANK" ? "Account no. / IBAN" : "Mobile account number"}</label>
          <input required value={details.accountNumber} onChange={update("accountNumber")} className={inputClass} placeholder={method === "BANK" ? "PK00XXXX..." : "03XX XXXXXXX"} />
        </div>
      </div>
      <Alert type={message.type}>{message.text}</Alert>
      <button type="submit" disabled={saving} className={`${ghostButton} w-full`}>
        {saving ? <Loader2 size={14} className="animate-spin" /> : <><Save size={14} /> Save payout details</>}
      </button>
    </form>
  );
}
