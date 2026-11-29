"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Ban, CheckCircle2, Clock, Crown, DollarSign, Eye, Image as ImageIcon, Loader2, Plus, RefreshCw,
  Search, Trash2, Users, Wallet, X, XCircle,
} from "lucide-react";
import {
  Alert, EmptyState, ImageUpload, Loading, METHOD_LABELS, StatCard, StatusBadge, cardClass, formatDate,
  formatDateTime, ghostButton, inputClass, labelClass, money, primaryButton,
} from "@/components/affiliate/ui";

const SECTIONS = [
  { id: "partners", label: "Partners" },
  { id: "commissions", label: "Commissions" },
  { id: "withdrawals", label: "Withdrawals" },
  { id: "assets", label: "Banners & Copy" },
];

async function patch(url, body) {
  const res = await fetch(url, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Action failed");
  return json;
}

export default function AffiliateManager() {
  const [section, setSection] = useState("partners");
  const [overview, setOverview] = useState(null);

  const [overviewKey, setOverviewKey] = useState(0);
  const loadOverview = useCallback(() => setOverviewKey((key) => key + 1), []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/affiliates", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => active && setOverview(json.success ? json : { metrics: {}, affiliates: [] }))
      .catch(() => active && setOverview({ metrics: {}, affiliates: [] }));
    return () => { active = false; };
  }, [overviewKey]);

  const m = overview?.metrics || {};

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Active partners" value={m.totalPartners ?? "—"} hint={m.pendingApplications ? `${m.pendingApplications} applications waiting` : "No pending applications"} icon={Users} />
        <StatCard label="Affiliate revenue" value={money(m.affiliateRevenue)} hint={`${m.affiliateOrders || 0} referred orders`} icon={DollarSign} accent="green" />
        <StatCard label="Pending commissions" value={money(m.pendingCommissions)} hint={`${money(m.approvedCommissions)} cleared, unpaid`} icon={Clock} accent="amber" />
        <StatCard label="Pending payouts" value={money(m.pendingPayouts)} hint={`${m.pendingPayoutCount || 0} requests · ${money(m.paidCommissions)} paid total`} icon={Wallet} accent="violet" />
      </div>

      <div className="-mx-4 sm:mx-0 overflow-x-auto px-4 sm:px-0">
        <div className="flex w-max gap-2 rounded-2xl border border-white/5 bg-[#0D1117] p-1.5">
          {SECTIONS.map((s) => (
            <button key={s.id} onClick={() => setSection(s.id)}
              className={`whitespace-nowrap rounded-xl px-4 py-2.5 text-[10px] font-black uppercase tracking-widest transition-all ${section === s.id ? "bg-cyan-500 text-black" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}>
              {s.label}
              {s.id === "partners" && m.pendingApplications ? <span className="ml-2 rounded-full bg-amber-400 px-1.5 text-black">{m.pendingApplications}</span> : null}
              {s.id === "withdrawals" && m.pendingPayoutCount ? <span className="ml-2 rounded-full bg-amber-400 px-1.5 text-black">{m.pendingPayoutCount}</span> : null}
            </button>
          ))}
        </div>
      </div>

      {section === "partners" && <Partners overview={overview} reload={loadOverview} />}
      {section === "commissions" && <Commissions onChange={loadOverview} />}
      {section === "withdrawals" && <Withdrawals onChange={loadOverview} />}
      {section === "assets" && <Assets />}
    </div>
  );
}

// ---------------- PARTNERS ----------------

function Partners({ overview, reload }) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState(null);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (overview?.affiliates || []).filter((a) =>
      (filter === "all" || a.status === filter) &&
      (!q || [a.fullName, a.email, a.code, a.phone, a.user?.username].some((v) => String(v || "").toLowerCase().includes(q)))
    );
  }, [overview, filter, query]);

  if (!overview) return <Loading label="Loading partners..." />;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="flex flex-wrap gap-2">
          {["all", "pending", "approved", "suspended", "rejected"].map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`rounded-full border px-4 py-2 text-[10px] font-black uppercase tracking-widest ${filter === f ? "border-cyan-500 bg-cyan-500 text-black" : "border-white/10 text-slate-400 hover:text-white"}`}>
              {f}
            </button>
          ))}
        </div>
        <div className="relative md:ml-auto md:w-72">
          <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email, code..." className={`${inputClass} py-2.5 pl-10`} />
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState title="No partners found" />
      ) : (
        <div className={`${cardClass} overflow-hidden`}>
          <div className="hidden lg:grid grid-cols-[1.6fr_1fr_0.8fr_1fr_1fr_auto] gap-4 border-b border-white/5 px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">
            <span>Partner</span><span>Tier</span><span>Sales</span><span>Earned</span><span>Status</span><span />
          </div>
          <div className="divide-y divide-white/5">
            {list.map((a) => (
              <div key={a._id} className="grid gap-3 px-4 py-4 sm:px-6 lg:grid-cols-[1.6fr_1fr_0.8fr_1fr_1fr_auto] lg:items-center lg:gap-4">
                <div className="min-w-0">
                  <p className="font-black text-white truncate">{a.fullName}</p>
                  <p className="text-[11px] text-slate-500 truncate">{a.email} · {a.phone}</p>
                  {a.code && <p className="text-[11px] font-bold text-cyan-400">/{a.code}</p>}
                </div>
                <div className="text-xs">
                  <span className="font-bold text-white">{a.tier.name}</span>
                  <span className="text-cyan-400"> · {a.tier.rate}%</span>
                  {a.isEliteApproved && <Crown size={12} className="ml-1 inline text-amber-300" />}
                  {a.tier.awaitingEliteApproval && <span className="block text-[10px] font-bold text-amber-300">Eligible for Elite</span>}
                </div>
                <div className="text-xs text-slate-300"><span className="lg:hidden text-slate-500">Sales: </span>{a.successfulSales} <span className="text-slate-500">/ {a.uniqueClicks} clicks</span></div>
                <div className="text-xs">
                  <span className="font-black text-white">{money(a.earnings.paid + a.earnings.approved + a.earnings.pending)}</span>
                  <span className="block text-[10px] text-slate-500">{money(a.earnings.paid)} paid</span>
                </div>
                <div><StatusBadge status={a.status} /></div>
                <button onClick={() => setOpenId(a._id)} className={`${ghostButton} px-4 py-2.5`}><Eye size={13} /> Manage</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {openId && <PartnerDrawer id={openId} onClose={() => setOpenId(null)} onChange={reload} />}
    </div>
  );
}

function PartnerDrawer({ id, onClose, onChange }) {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("orders");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/affiliates/${id}`, { cache: "no-store" });
    const json = await res.json();
    if (res.ok) setData(json);
    else setError(json.error);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (body, label) => {
    let reason = "";
    if (body.action === "reject" || body.action === "suspend") {
      reason = window.prompt(`Reason to ${body.action} (shown to the partner):`) ?? null;
      if (reason === null) return;
    }
    setBusy(label);
    setError("");
    try {
      await patch(`/api/admin/affiliates/${id}`, { ...body, reason });
      await load();
      onChange();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  };

  const a = data?.affiliate;

  return (
    <div className="fixed inset-0 z-[200] flex justify-end bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div className="h-full w-full max-w-3xl overflow-y-auto border-l border-white/10 bg-[#0D1117] p-5 sm:p-8" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Partner</p>
            <h2 className="mt-1 text-2xl font-black uppercase italic text-white break-words">{a?.fullName || "..."}</h2>
          </div>
          <button onClick={onClose} className="shrink-0 rounded-full bg-white/5 p-2 text-slate-400 hover:text-white" aria-label="Close"><X size={18} /></button>
        </div>

        {!data ? (
          error ? <div className="mt-6"><Alert>{error}</Alert></div> : <Loading />
        ) : (
          <div className="mt-6 space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={a.status} />
              {a.code && <span className="rounded-full border border-cyan-500/30 px-3 py-1 text-[10px] font-black text-cyan-300">/ref/{a.code}</span>}
            </div>

            <dl className="grid grid-cols-1 gap-4 rounded-2xl border border-white/5 bg-[#010409] p-4 text-sm sm:grid-cols-2">
              <Info label="Account" value={a.user?.username} sub={a.email} />
              <Info label="Phone / WhatsApp" value={a.phone} />
              <Info label="Promotion channel" value={<span className="break-all">{a.promotionChannel}</span>} />
              <Info label="Payout" value={METHOD_LABELS[a.payoutMethod]} sub={[a.payoutDetails?.bankName, a.payoutDetails?.accountTitle, a.payoutDetails?.accountNumber].filter(Boolean).join(" · ")} />
              <Info label="Applied" value={formatDate(a.createdAt)} sub={a.approvedAt ? `Approved ${formatDate(a.approvedAt)}` : ""} />
              {a.statusReason && <Info label="Reason" value={a.statusReason} />}
            </dl>

            <Alert>{error}</Alert>

            <div className="flex flex-wrap gap-2">
              {a.status === "pending" && (
                <>
                  <ActionButton busy={busy === "approve"} onClick={() => act({ action: "approve" }, "approve")} primary icon={CheckCircle2}>Approve</ActionButton>
                  <ActionButton busy={busy === "reject"} onClick={() => act({ action: "reject" }, "reject")} icon={XCircle}>Reject</ActionButton>
                </>
              )}
              {a.status === "approved" && <ActionButton busy={busy === "suspend"} onClick={() => act({ action: "suspend" }, "suspend")} icon={Ban}>Suspend</ActionButton>}
              {(a.status === "suspended" || a.status === "rejected") && (
                <ActionButton busy={busy === "reactivate"} onClick={() => act({ action: "reactivate" }, "reactivate")} primary icon={CheckCircle2}>{a.status === "rejected" ? "Approve" : "Reactivate"}</ActionButton>
              )}
              <ActionButton busy={busy === "elite"} onClick={() => act({ isEliteApproved: !a.isEliteApproved }, "elite")} icon={Crown}>
                {a.isEliteApproved ? "Remove Elite approval" : "Approve Elite (20%)"}
              </ActionButton>
            </div>
            <p className="-mt-3 text-[11px] text-slate-500">Elite approval unlocks 20% once the partner reaches 30 successful sales. Until then they stay on their normal tier.</p>

            {data.stats && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Mini label="Tier" value={`${data.stats.tier.rate}%`} />
                <Mini label="Clicks" value={data.stats.uniqueClicks} />
                <Mini label="Sales" value={data.stats.successfulSales} />
                <Mini label="Conv." value={`${data.stats.conversionRate}%`} />
                <Mini label="Pending" value={money(data.stats.pending)} />
                <Mini label="Available" value={money(data.stats.available)} />
                <Mini label="In payout" value={money(data.stats.inWithdrawal)} />
                <Mini label="Paid" value={money(data.stats.paid)} />
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {[["orders", `Orders (${data.orders.length})`], ["referred", `Signups (${data.referredUsers.length})`], ["clicks", `Clicks (${data.clicks.length})`], ["withdrawals", `Payouts (${data.withdrawals.length})`]].map(([key, label]) => (
                <button key={key} onClick={() => setTab(key)}
                  className={`rounded-full border px-3.5 py-1.5 text-[10px] font-black uppercase tracking-widest ${tab === key ? "border-cyan-500 bg-cyan-500 text-black" : "border-white/10 text-slate-400"}`}>
                  {label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {tab === "orders" && (data.orders.length ? data.orders.map((o) => {
                const c = data.commissions.find((x) => String(x.order) === String(o._id) && x.type === "sale");
                return (
                  <Row key={o._id} title={o.productName} sub={`${o.user?.username || ""} · ${formatDateTime(o.createdAt)} · ${o.orderNumber}`}
                    right={<><p className="font-black text-white">{money(o.amount)}</p><p className="text-[10px] text-cyan-300">{c ? `${money(c.amount)} @ ${c.rate}% · ${c.status}` : o.referralBlockedReason || o.status.toLowerCase()}</p></>} />
                );
              }) : <EmptyState title="No referred orders" />)}

              {tab === "referred" && (data.referredUsers.length ? data.referredUsers.map((u) => (
                <Row key={u._id} title={u.username} sub={u.email} right={<span className="text-[11px] text-slate-500">{formatDate(u.createdAt)}</span>} />
              )) : <EmptyState title="No referred signups" />)}

              {tab === "clicks" && (data.clicks.length ? data.clicks.map((c) => (
                <Row key={c._id} title={c.landingPath} sub={`${c.referer || "Direct"} · ${c.userAgent.slice(0, 60)}`}
                  right={<><p className="text-[11px] text-slate-300">{formatDateTime(c.createdAt)}</p>{!c.isUnique && <p className="text-[10px] text-slate-500">repeat</p>}</>} />
              )) : <EmptyState title="No clicks yet" />)}

              {tab === "withdrawals" && (data.withdrawals.length ? data.withdrawals.map((w) => (
                <Row key={w._id} title={money(w.amount)} sub={`${METHOD_LABELS[w.method]} · ${formatDate(w.createdAt)}${w.transactionRef ? ` · Ref ${w.transactionRef}` : ""}`} right={<StatusBadge status={w.status} />} />
              )) : <EmptyState title="No payouts" />)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------- COMMISSIONS ----------------

function Commissions({ onChange }) {
  const [filter, setFilter] = useState("pending");
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setRows(null);
    const res = await fetch(`/api/admin/affiliates/commissions?status=${filter}`, { cache: "no-store" });
    const json = await res.json();
    setRows(json.commissions || []);
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (row, action) => {
    let note = "";
    if (action === "reject") {
      note = window.prompt("Reason for rejecting this commission:");
      if (note === null) return;
    }
    setBusy(row._id + action);
    setError("");
    try {
      await patch(`/api/admin/affiliates/commissions/${row._id}`, { action, note });
      await load();
      onChange();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {["pending", "approved", "paid", "rejected", "reversed", "all"].map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`rounded-full border px-4 py-2 text-[10px] font-black uppercase tracking-widest ${filter === f ? "border-cyan-500 bg-cyan-500 text-black" : "border-white/10 text-slate-400 hover:text-white"}`}>
            {f}
          </button>
        ))}
        <button onClick={load} className="ml-auto rounded-full border border-white/10 p-2 text-slate-400 hover:text-cyan-400" aria-label="Refresh"><RefreshCw size={14} /></button>
      </div>
      <p className="text-[11px] text-slate-500">Pending commissions clear automatically after the holding period. Refunds are handled from <b>Orders &amp; Payments</b> and reverse the commission automatically.</p>
      <Alert>{error}</Alert>

      {!rows ? <Loading /> : rows.length === 0 ? <EmptyState title={`No ${filter} commissions`} /> : (
        <div className={`${cardClass} divide-y divide-white/5 overflow-hidden`}>
          {rows.map((row) => (
            <div key={row._id} className="flex flex-col gap-3 p-4 sm:px-6 md:flex-row md:items-center">
              <div className="min-w-0 flex-1">
                <p className="font-bold text-white truncate">{row.productName}</p>
                <p className="text-[11px] text-slate-500 truncate">
                  Partner: <span className="text-cyan-300">{row.affiliate?.fullName}</span> · Buyer: {row.customer?.username || "—"} · {formatDateTime(row.createdAt)}
                  {row.order?.orderNumber && ` · ${row.order.orderNumber}`}
                </p>
                {row.note && <p className="text-[10px] text-slate-500">{row.note}</p>}
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className={`font-black ${row.amount < 0 ? "text-red-400" : "text-white"}`}>{money(row.amount)}</p>
                  {row.type === "sale" && <p className="text-[10px] text-slate-500">{row.rate}% of {money(row.orderAmount)}</p>}
                </div>
                <StatusBadge status={row.status} label={row.withdrawal && row.status === "approved" ? "in payout" : undefined} />
              </div>
              {!row.withdrawal && ["pending", "approved"].includes(row.status) && row.type === "sale" && (
                <div className="flex gap-2">
                  {row.status === "pending" && (
                    <ActionButton small busy={busy === row._id + "approve"} onClick={() => act(row, "approve")} primary icon={CheckCircle2}>Approve</ActionButton>
                  )}
                  <ActionButton small busy={busy === row._id + "reject"} onClick={() => act(row, "reject")} icon={XCircle}>Reject</ActionButton>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------- WITHDRAWALS ----------------

function Withdrawals({ onChange }) {
  const [filter, setFilter] = useState("pending");
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setRows(null);
    const res = await fetch(`/api/admin/affiliates/withdrawals?status=${filter}`, { cache: "no-store" });
    const json = await res.json();
    setRows(json.withdrawals || []);
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (row, action) => {
    const body = { action };
    if (action === "pay") {
      const ref = window.prompt(`Mark ${money(row.amount)} as PAID to ${row.affiliate?.fullName}.\nTransaction reference / receipt ID (optional):`, "");
      if (ref === null) return;
      body.transactionRef = ref;
    } else {
      const reason = window.prompt("Reason for rejecting (the amount goes back to the partner's balance):");
      if (!reason) return;
      body.reason = reason;
    }
    setBusy(row._id + action);
    setError("");
    try {
      await patch(`/api/admin/affiliates/withdrawals/${row._id}`, body);
      await load();
      onChange();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {["pending", "paid", "rejected", "all"].map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`rounded-full border px-4 py-2 text-[10px] font-black uppercase tracking-widest ${filter === f ? "border-cyan-500 bg-cyan-500 text-black" : "border-white/10 text-slate-400 hover:text-white"}`}>
            {f}
          </button>
        ))}
        <button onClick={load} className="ml-auto rounded-full border border-white/10 p-2 text-slate-400 hover:text-cyan-400" aria-label="Refresh"><RefreshCw size={14} /></button>
      </div>
      <Alert>{error}</Alert>

      {!rows ? <Loading /> : rows.length === 0 ? <EmptyState title={`No ${filter} withdrawals`} /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((row) => (
            <div key={row._id} className={`${cardClass} p-5 space-y-4`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-2xl font-black text-white">{money(row.amount)}</p>
                  <p className="text-xs font-bold text-cyan-300 truncate">{row.affiliate?.fullName}</p>
                  <p className="text-[10px] text-slate-500">{formatDateTime(row.createdAt)}</p>
                </div>
                <StatusBadge status={row.status} />
              </div>
              <div className="rounded-2xl border border-white/5 bg-[#010409] p-3 text-xs space-y-1">
                <p className="font-black text-white">{METHOD_LABELS[row.method]}</p>
                {row.payoutDetails?.bankName && <p>Bank: <b className="text-white">{row.payoutDetails.bankName}</b></p>}
                <p>Title: <b className="text-white">{row.payoutDetails?.accountTitle}</b></p>
                <p className="break-all">Account: <b className="text-white">{row.payoutDetails?.accountNumber}</b></p>
                <p className="text-slate-500">Contact: {row.affiliate?.phone}</p>
              </div>
              {row.transactionRef && <p className="text-[11px] text-green-400">Ref: {row.transactionRef}</p>}
              {row.rejectReason && <p className="text-[11px] text-red-400">Reason: {row.rejectReason}</p>}
              {row.status === "pending" && (
                <div className="flex gap-2">
                  <ActionButton busy={busy === row._id + "pay"} onClick={() => act(row, "pay")} primary icon={CheckCircle2}>Mark paid</ActionButton>
                  <ActionButton busy={busy === row._id + "reject"} onClick={() => act(row, "reject")} icon={XCircle}>Reject</ActionButton>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------- ASSETS ----------------

const EMPTY_ASSET = { title: "", type: "banner", imageUrl: "", size: "", text: "", isActive: true };

function Assets() {
  const [assets, setAssets] = useState(null);
  const [form, setForm] = useState(EMPTY_ASSET);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [reloadKey, setReloadKey] = useState(0);
  const load = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/affiliates/assets", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => active && setAssets(json.assets || []))
      .catch(() => active && setAssets([]));
    return () => { active = false; };
  }, [reloadKey]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await fetch(editingId ? `/api/admin/affiliates/assets/${editingId}` : "/api/admin/affiliates/assets", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) return setError(json.error);
    setForm(EMPTY_ASSET);
    setEditingId(null);
    load();
  };

  const remove = async (asset) => {
    if (!window.confirm(`Delete "${asset.title}"?`)) return;
    await fetch(`/api/admin/affiliates/assets/${asset._id}`, { method: "DELETE" });
    load();
  };

  const toggle = async (asset) => {
    await patch(`/api/admin/affiliates/assets/${asset._id}`, { ...asset, isActive: !asset.isActive });
    load();
  };

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  return (
    <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
      <form onSubmit={save} className={`${cardClass} p-5 sm:p-6 space-y-4 h-fit`}>
        <h3 className="flex items-center gap-2 text-sm font-black uppercase italic text-white"><Plus size={16} className="text-cyan-400" /> {editingId ? "Edit material" : "Add material"}</h3>
        <div className="grid grid-cols-2 gap-2">
          {[["banner", "Banner"], ["copy", "Caption / Copy"]].map(([value, label]) => (
            <button key={value} type="button" onClick={() => setForm((f) => ({ ...f, type: value }))}
              className={`rounded-xl border py-2.5 text-[10px] font-black uppercase tracking-widest ${form.type === value ? "border-cyan-500 bg-cyan-500/10 text-cyan-300" : "border-white/10 text-slate-400"}`}>
              {label}
            </button>
          ))}
        </div>
        <div><label className={labelClass}>Title</label><input value={form.title} onChange={update("title")} className={inputClass} placeholder="Instagram story – MSNR" /></div>
        {form.type === "banner" && (
          <>
            <ImageUpload value={form.imageUrl} onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))} label="Upload banner" />
            <div><label className={labelClass}>Size label</label><input value={form.size} onChange={update("size")} className={inputClass} placeholder="1080×1920" /></div>
          </>
        )}
        <div>
          <label className={labelClass}>{form.type === "copy" ? "Promotional text" : "Suggested caption (optional)"}</label>
          <textarea value={form.text} onChange={update("text")} rows={5} className={inputClass} placeholder={"Learn MSNR with MMH Trading Academy 🚀\nGet 5% off with my code {coupon}: {link}"} />
          <p className="mt-1 ml-1 text-[10px] text-slate-500"><code>{"{link}"}</code> and <code>{"{coupon}"}</code> are replaced with each partner&apos;s own link and coupon.</p>
        </div>
        <Alert>{error}</Alert>
        <div className="flex gap-2">
          <button type="submit" disabled={saving} className={`${primaryButton} flex-1`}>{saving ? <Loader2 size={14} className="animate-spin" /> : editingId ? "Save" : "Add"}</button>
          {editingId && <button type="button" onClick={() => { setEditingId(null); setForm(EMPTY_ASSET); }} className={ghostButton}>Cancel</button>}
        </div>
      </form>

      <div>
        {!assets ? <Loading /> : assets.length === 0 ? <EmptyState title="No materials yet">Partners see these on their dashboard.</EmptyState> : (
          <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
            {assets.map((asset) => (
              <div key={asset._id} className={`${cardClass} overflow-hidden ${asset.isActive ? "" : "opacity-50"}`}>
                {asset.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={asset.imageUrl} alt={asset.title} className="aspect-video w-full object-cover" />
                ) : (
                  <div className="flex aspect-video items-center justify-center bg-[#010409] p-4 text-center text-[11px] text-slate-400 line-clamp-5 whitespace-pre-line">{asset.text}</div>
                )}
                <div className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-black text-white">{asset.title}</p>
                    <span className="shrink-0 text-[9px] font-black uppercase text-slate-500 flex items-center gap-1">{asset.type === "banner" && <ImageIcon size={11} />}{asset.type}</span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => { setEditingId(asset._id); setForm({ ...EMPTY_ASSET, ...asset }); }} className={`${ghostButton} flex-1 px-3 py-2`}>Edit</button>
                    <button onClick={() => toggle(asset)} className={`${ghostButton} flex-1 px-3 py-2`}>{asset.isActive ? "Hide" : "Show"}</button>
                    <button onClick={() => remove(asset)} className={`${ghostButton} px-3 py-2 hover:bg-red-500! hover:text-white!`} aria-label="Delete"><Trash2 size={13} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------- small pieces ----------------

function ActionButton({ children, onClick, busy, primary, icon: Icon, small }) {
  return (
    <button onClick={onClick} disabled={busy}
      className={`${primary ? primaryButton : ghostButton} ${small ? "px-3 py-2" : "px-4 py-2.5"}`}>
      {busy ? <Loader2 size={13} className="animate-spin" /> : <>{Icon && <Icon size={13} />} {children}</>}
    </button>
  );
}

function Info({ label, value, sub }) {
  return (
    <div className="min-w-0">
      <dt className="text-[9px] font-black uppercase tracking-widest text-slate-500">{label}</dt>
      <dd className="mt-1 font-bold text-white break-words">{value || "—"}</dd>
      {sub && <dd className="text-[11px] text-slate-500 break-words">{sub}</dd>}
    </div>
  );
}

function Mini({ label, value }) {
  return (
    <div className="rounded-2xl border border-white/5 bg-[#010409] p-3">
      <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">{label}</p>
      <p className="mt-1 text-base font-black text-white">{value}</p>
    </div>
  );
}

function Row({ title, sub, right }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/5 bg-[#010409] p-3.5">
      <div className="min-w-0">
        <p className="text-sm font-bold text-white truncate">{title}</p>
        <p className="text-[10px] text-slate-500 truncate">{sub}</p>
      </div>
      <div className="shrink-0 text-right">{right}</div>
    </div>
  );
}
