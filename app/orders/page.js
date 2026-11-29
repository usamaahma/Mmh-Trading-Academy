"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Radio, ShoppingBag } from "lucide-react";
import {
  EmptyState, Loading, SectionTitle, StatusBadge, cardClass, formatDate,
  money, paymentLabel, primaryButton,
} from "@/components/affiliate/ui";
import VerificationTimer from "@/components/affiliate/VerificationTimer";
import { verifyPaymentMessage, whatsappLink } from "@/lib/paymentMethods";

const STATUS_TEXT = {
  PENDING: "Verifying payment",
  APPROVED: "Access unlocked",
  REJECTED: "Payment not verified",
  REFUNDED: "Refunded",
};

export default function MyOrdersPage() {
  const [data, setData] = useState(null);
  const orders = data?.orders ?? null;
  const hasPending = Boolean(orders?.some((order) => order.status === "PENDING"));

  useEffect(() => {
    fetch("/api/orders", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => setData({ ...json, orders: json.orders || [] }))
      .catch(() => setData({ orders: [] }));
  }, []);

  // While a payment is being verified, refresh so the status flips as soon as the admin approves.
  useEffect(() => {
    if (!hasPending) return;
    const id = setInterval(() => {
      fetch("/api/orders", { cache: "no-store" })
        .then((r) => r.json())
        .then((json) => json.orders && setData({ ...json, orders: json.orders }))
        .catch(() => {});
    }, 15000);
    return () => clearInterval(id);
  }, [hasPending]);

  return (
    <div className="min-h-screen bg-[#010409] text-slate-400 px-4 sm:px-6 pt-32 md:pt-40 pb-20">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-b border-white/5 pb-8">
          <SectionTitle eyebrow="Purchases" title="My" accent="Orders" />
          <Link href="/courses" className={primaryButton}><ShoppingBag size={14} /> Browse courses</Link>
        </div>

        {orders === null ? (
          <Loading label="Loading orders..." />
        ) : orders.length === 0 ? (
          <EmptyState title="No orders yet">
            <Link href="/courses" className="text-cyan-400 underline">Browse courses</Link> or{" "}
            <Link href="/checkout?product=signals" className="text-cyan-400 underline">get premium signals</Link>.
          </EmptyState>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <article key={order._id} className={`${cardClass} p-5 sm:p-6`}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="shrink-0 rounded-2xl bg-cyan-500/10 p-3 text-cyan-400">
                      {order.productType === "SIGNALS" ? <Radio size={20} /> : <BookOpen size={20} />}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base sm:text-lg font-black uppercase italic text-white break-words">{order.productName}</h2>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {order.orderNumber} · {formatDate(order.createdAt)} · {paymentLabel(order.paymentMethod)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <StatusBadge status={order.status === "APPROVED" ? "paid" : order.status} label={STATUS_TEXT[order.status]} />
                    <div className="text-right">
                      <p className="text-lg font-black text-white">{money(order.amount)}</p>
                      <p className="max-w-[160px] truncate font-mono text-[10px] text-slate-500" title={order.transactionId}>{order.transactionId}</p>
                    </div>
                  </div>
                </div>

                {order.status === "PENDING" && (
                  <div className="mt-4">
                    <VerificationTimer
                      compact
                      order={order}
                      verifyMinutes={data.verifyMinutes}
                      whatsappUrl={whatsappLink(data.whatsappNumber, verifyPaymentMessage({ ...order, username: data.username }))}
                    />
                  </div>
                )}

                {(order.discountAmount > 0 || order.adminNote || order.accessUntil || order.status === "APPROVED") && (
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/5 pt-4 text-[11px]">
                    {order.discountAmount > 0 && <span className="text-green-400">Referral discount: −{money(order.discountAmount)}</span>}
                    {order.accessUntil && <span>Signals active until <b className="text-white">{formatDate(order.accessUntil)}</b></span>}
                    {order.adminNote && <span className="text-slate-300">Note: {order.adminNote}</span>}
                    {order.status === "APPROVED" && order.productType === "COURSE" && (
                      <Link href={`/courses/${order.course}`} className="ml-auto font-black uppercase tracking-widest text-cyan-400">Open course →</Link>
                    )}
                    {order.status === "APPROVED" && order.productType === "SIGNALS" && (
                      <Link href="/signals/forex" className="ml-auto font-black uppercase tracking-widest text-cyan-400">Open signals →</Link>
                    )}
                    {order.status === "REJECTED" && (
                      <Link href={order.productType === "SIGNALS" ? "/checkout?product=signals" : `/checkout?course=${order.course}`} className="ml-auto font-black uppercase tracking-widest text-cyan-400">Try again →</Link>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
