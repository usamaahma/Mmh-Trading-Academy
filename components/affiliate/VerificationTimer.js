"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Hourglass, MessageCircle, XCircle } from "lucide-react";

const pad = (n) => String(n).padStart(2, "0");

/**
 * Shown after a customer submits a payment screenshot: a countdown while the admin verifies,
 * plus a "Verify through WhatsApp" button for faster confirmation.
 * With `poll`, it checks the order status itself and flips to "verified" when the admin approves.
 */
export default function VerificationTimer({ order: initialOrder, verifyMinutes = 30, whatsappUrl, poll = false, compact = false }) {
  const [order, setOrder] = useState(initialOrder);
  const [now, setNow] = useState(() => Date.now());

  // Parent-provided order changes (e.g. the orders list refreshed).
  const current = poll ? order : initialOrder;
  const status = current.status;

  useEffect(() => {
    if (status !== "PENDING") return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [status]);

  useEffect(() => {
    if (!poll || status !== "PENDING") return;
    const check = setInterval(async () => {
      try {
        const res = await fetch("/api/orders", { cache: "no-store" });
        const json = await res.json();
        const fresh = json.orders?.find((o) => String(o._id) === String(current._id));
        if (fresh && fresh.status !== "PENDING") setOrder(fresh);
      } catch {
        // Try again on the next tick.
      }
    }, 15000);
    return () => clearInterval(check);
  }, [poll, status, current._id]);

  if (status === "APPROVED") {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-green-500/30 bg-green-500/10 p-4 text-left">
        <CheckCircle2 className="shrink-0 text-green-400" size={22} />
        <div>
          <p className="text-sm font-black uppercase italic text-white">Payment verified</p>
          <p className="text-[11px] text-green-300">Your access is unlocked. Enjoy learning!</p>
        </div>
      </div>
    );
  }

  if (status === "REJECTED" || status === "REFUNDED") {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-left">
        <XCircle className="shrink-0 text-red-400" size={22} />
        <div>
          <p className="text-sm font-black uppercase italic text-white">{status === "REJECTED" ? "Payment not verified" : "Order refunded"}</p>
          {current.adminNote && <p className="text-[11px] text-red-300">{current.adminNote}</p>}
        </div>
      </div>
    );
  }

  const total = verifyMinutes * 60 * 1000;
  const elapsed = Math.max(0, now - new Date(current.createdAt).getTime());
  const remaining = Math.max(0, total - elapsed);
  const overdue = remaining === 0;
  const progress = Math.min(100, (elapsed / total) * 100);
  const minutes = Math.floor(remaining / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);

  return (
    <div className={`rounded-2xl border border-cyan-500/30 bg-cyan-500/[0.05] text-left ${compact ? "p-4" : "p-5"}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <Hourglass className="mt-0.5 shrink-0 animate-pulse text-cyan-400" size={20} />
          <div className="min-w-0">
            <p className="text-sm font-black uppercase italic text-white">Admin is verifying your payment</p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {overdue
                ? "Taking a little longer than usual. Verify through WhatsApp for a faster response."
                : "Your access unlocks automatically as soon as the payment is verified."}
            </p>
          </div>
        </div>
        {!overdue && (
          <span className="shrink-0 font-mono text-2xl font-black text-cyan-300 tabular-nums" aria-label="Estimated time remaining">
            {pad(minutes)}:{pad(seconds)}
          </span>
        )}
      </div>

      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
        <div className={`h-full rounded-full transition-all duration-1000 ${overdue ? "bg-amber-400" : "bg-cyan-400"}`} style={{ width: `${progress}%` }} />
      </div>

      {whatsappUrl && (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] text-slate-400">Want it faster? Send your screenshot to the admin on WhatsApp.</p>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-green-500 px-5 py-3 text-[10px] font-black uppercase tracking-[0.15em] text-black transition-all hover:bg-white"
          >
            <MessageCircle size={15} /> Verify through WhatsApp
          </a>
        </div>
      )}
    </div>
  );
}
