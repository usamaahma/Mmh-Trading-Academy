"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, Gift, Loader2, MessageCircle, RefreshCw, RotateCcw, X, XCircle } from "lucide-react";
import { explorerLink, whatsappLink } from "@/lib/paymentMethods";
import {
  Alert, EmptyState, Loading, StatCard, StatusBadge, cardClass, formatDateTime,
  ghostButton, inputClass, labelClass, money, paymentLabel, primaryButton,
} from "@/components/affiliate/ui";

const FILTERS = ["PENDING", "APPROVED", "REJECTED", "REFUNDED", "ALL"];

export default function OrdersManager() {
  const [filter, setFilter] = useState("PENDING");
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(null);

  const [reloadKey, setReloadKey] = useState(0);
  const load = useCallback(() => {
    setData(null);
    setReloadKey((key) => key + 1);
  }, []);

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/orders?status=${filter}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => active && setData(json.success ? json : { orders: [], counts: [] }))
      .catch(() => active && setData({ orders: [], counts: [] }));
    return () => { active = false; };
  }, [filter, reloadKey]);

  const count = (status) => data?.counts?.find((c) => c._id === status) || { count: 0, revenue: 0 };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Awaiting verification" value={count("PENDING").count} accent="amber" />
        <StatCard label="Approved orders" value={count("APPROVED").count} accent="green" />
        <StatCard label="Revenue (approved)" value={money(count("APPROVED").revenue)} accent="cyan" />
        <StatCard label="Refunded" value={count("REFUNDED").count} accent="slate" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => { setData(null); setFilter(f); }}
            className={`rounded-full border px-4 py-2 text-[10px] font-black uppercase tracking-widest transition-all ${filter === f ? "border-cyan-500 bg-cyan-500 text-black" : "border-white/10 text-slate-400 hover:text-white"}`}>
            {f}{f !== "ALL" && count(f).count ? ` (${count(f).count})` : ""}
          </button>
        ))}
        <button onClick={load} className="ml-auto rounded-full border border-white/10 p-2 text-slate-400 hover:text-cyan-400" aria-label="Refresh"><RefreshCw size={14} /></button>
      </div>

      {!data ? (
        <Loading label="Loading orders..." />
      ) : data.orders.length === 0 ? (
        <EmptyState title={`No ${filter.toLowerCase()} orders`} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {data.orders.map((order) => (
            <button key={order._id} onClick={() => setSelected(order)} className={`${cardClass} p-4 text-left transition-all hover:border-cyan-500/40`}>
              <div className="flex gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={order.screenshotUrl} alt="Payment screenshot" className="h-20 w-16 shrink-0 rounded-xl border border-white/10 object-cover bg-black" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-black text-white truncate">{order.productName}</p>
                    <StatusBadge status={order.status === "APPROVED" ? "paid" : order.status} label={order.status.toLowerCase()} />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400 truncate">{order.user?.username} · {order.user?.email}</p>
                  <p className="mt-2 text-lg font-black text-cyan-300">{money(order.amount)}</p>
                  <p className="text-[10px] text-slate-500">{paymentLabel(order.paymentMethod)} · {formatDateTime(order.createdAt)}</p>
                  {order.affiliate && <p className="mt-1 flex items-center gap-1 text-[10px] font-bold text-green-400"><Gift size={11} /> {order.affiliate.fullName} ({{ COUPON: "coupon", TEAM: "team", LINK: "link" }[order.referralSource] || "link"})</p>}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {selected && <OrderModal order={selected} onClose={() => setSelected(null)} onDone={() => { setSelected(null); load(); }} />}
    </div>
  );
}

function OrderModal({ order, onClose, onDone }) {
  const [note, setNote] = useState(order.adminNote || "");
  const [revokeAccess, setRevokeAccess] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const act = async (action) => {
    const confirmText = {
      approve: `Approve ${order.orderNumber}? The customer gets access immediately${order.affiliate ? " and the partner's commission is created" : ""}.`,
      reject: `Reject ${order.orderNumber}?`,
      refund: `Mark ${order.orderNumber} as refunded? ${order.affiliate ? "The partner commission will be reversed." : ""}`,
    }[action];
    if (!window.confirm(confirmText)) return;
    setBusy(action);
    setError("");
    const res = await fetch(`/api/admin/orders/${order._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, note, revokeAccess }),
    });
    const json = await res.json();
    setBusy("");
    if (!res.ok) setError(json.error);
    else onDone();
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-t-[2rem] sm:rounded-[2rem] border border-white/10 bg-[#0D1117] p-5 sm:p-8" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">{order.orderNumber}</p>
            <h2 className="mt-1 text-xl sm:text-2xl font-black uppercase italic text-white break-words">{order.productName}</h2>
          </div>
          <button onClick={onClose} className="shrink-0 rounded-full bg-white/5 p-2 text-slate-400 hover:text-white" aria-label="Close"><X size={18} /></button>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <a href={order.screenshotUrl} target="_blank" rel="noreferrer" className="group relative block overflow-hidden rounded-2xl border border-white/10 bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={order.screenshotUrl} alt="Payment screenshot" className="max-h-[60vh] w-full object-contain" />
            <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-black/80 px-3 py-1.5 text-[10px] font-black uppercase text-white"><ExternalLink size={12} /> Full size</span>
          </a>

          <div className="space-y-4 text-sm">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
              <Item label="Customer" value={`${order.user?.username || "—"}`} sub={order.user?.email} />
              <Item label="Status" value={<StatusBadge status={order.status === "APPROVED" ? "paid" : order.status} label={order.status.toLowerCase()} />} />
              <Item label="Amount" value={money(order.amount)} sub={order.paymentMethod?.startsWith("USDT") ? `${order.amount.toFixed(2)} USDT expected` : "USD value in crypto"} />
              <Item label="List price" value={money(order.listPrice)} sub={order.discountAmount ? `−${money(order.discountAmount)} referral discount` : "No discount"} />
              <Item label="Method" value={paymentLabel(order.paymentMethod)} />
              <Item label="WhatsApp" value={order.payerPhone || "—"} sub={order.payerWallet ? `Sent from: ${order.payerWallet}` : ""} />
              <Item label="Submitted" value={formatDateTime(order.createdAt)} />
              <div className="col-span-2 min-w-0">
                <dt className="text-[9px] font-black uppercase tracking-widest text-slate-500">Transaction hash (TxID)</dt>
                <dd className="mt-1 break-all font-mono text-xs text-white">{order.transactionId}</dd>
              </div>
            </dl>

            <div className="flex flex-col sm:flex-row gap-2">
              {explorerLink(order.paymentMethod, order.transactionId) && (
                <a href={explorerLink(order.paymentMethod, order.transactionId)} target="_blank" rel="noreferrer" className={`${ghostButton} flex-1`}>
                  <ExternalLink size={14} /> Verify on blockchain
                </a>
              )}
              {order.payerPhone && (
                <a
                  href={whatsappLink(
                    order.payerPhone.replace(/^0/, "92"),
                    `Hi ${order.user?.username || ""}, this is MMH Trading Academy about your order ${order.orderNumber} (${order.productName}).`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className={`${ghostButton} flex-1 hover:!bg-green-500`}
                >
                  <MessageCircle size={14} /> WhatsApp customer
                </a>
              )}
            </div>

            {order.affiliate ? (
              <Alert type="success">Referred by <b>{order.affiliate.fullName}</b> ({order.affiliate.code}) via {order.referralSource === "TEAM" ? "team member" :order.referralSource === "COUPON" ? `coupon ${order.couponCode}` : "referral link"}.</Alert>
            ) : order.referralBlockedReason ? (
              <Alert>Referral blocked: {order.referralBlockedReason}</Alert>
            ) : null}

            {order.affiliate && order.referralWarning && (
              <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3.5 text-xs font-bold leading-relaxed text-amber-300">
                ⚠️ {order.referralWarning} If you think it&apos;s self-referral, approve the order and then reject the commission in Admin → Affiliates → Commissions.
              </div>
            )}

            <div>
              <label className={labelClass}>Note to customer {order.status === "PENDING" && "(required for rejection)"}</label>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className={inputClass} placeholder="e.g. Amount received was incomplete" />
            </div>

            {order.status === "APPROVED" && (
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input type="checkbox" checked={revokeAccess} onChange={(e) => setRevokeAccess(e.target.checked)} className="accent-cyan-500" />
                Also remove the customer&apos;s access on refund
              </label>
            )}

            <Alert>{error}</Alert>

            <div className="flex flex-col sm:flex-row gap-2">
              {order.status === "PENDING" && (
                <>
                  <button onClick={() => act("approve")} disabled={!!busy} className={`${primaryButton} flex-1`}>
                    {busy === "approve" ? <Loader2 size={14} className="animate-spin" /> : <><CheckCircle2 size={14} /> Approve & unlock</>}
                  </button>
                  <button onClick={() => act("reject")} disabled={!!busy} className={`${ghostButton} flex-1 hover:bg-red-500! hover:text-white!`}>
                    {busy === "reject" ? <Loader2 size={14} className="animate-spin" /> : <><XCircle size={14} /> Reject</>}
                  </button>
                </>
              )}
              {order.status === "APPROVED" && (
                <button onClick={() => act("refund")} disabled={!!busy} className={`${ghostButton} flex-1 hover:bg-red-500! hover:text-white!`}>
                  {busy === "refund" ? <Loader2 size={14} className="animate-spin" /> : <><RotateCcw size={14} /> Refund / cancel order</>}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Item({ label, value, sub }) {
  return (
    <div className="min-w-0">
      <dt className="text-[9px] font-black uppercase tracking-widest text-slate-500">{label}</dt>
      <dd className="mt-1 font-bold text-white break-words">{value}</dd>
      {sub && <dd className="text-[10px] text-slate-500 break-words">{sub}</dd>}
    </div>
  );
}
