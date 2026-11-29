"use client";

import { useState } from "react";
import { CldUploadWidget } from "next-cloudinary";
import { Check, Copy, ImagePlus, Loader2, X } from "lucide-react";
import { CRYPTO_METHODS } from "@/lib/paymentMethods";

export const money = (value) => `$${(Number(value) || 0).toFixed(2)}`;
export const moneyShort = (value) => {
  const n = Number(value) || 0;
  return Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`;
};
export const pkr = (value) => `PKR ${Math.round(Number(value) || 0).toLocaleString("en-PK")}`;
export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";
export const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";

// Partner payout methods (MMH pays affiliates).
export const METHOD_LABELS = { JAZZCASH: "JazzCash", EASYPAISA: "Easypaisa", BANK: "Bank Transfer" };
// How a customer paid for an order (crypto).
export const paymentLabel = (method) => CRYPTO_METHODS[method]?.label || METHOD_LABELS[method] || method || "—";

export const inputClass =
  "w-full bg-[#010409] border border-white/10 rounded-2xl px-4 py-3.5 text-white text-sm outline-none focus:border-cyan-500/60 transition-all placeholder:text-slate-600";
export const labelClass = "block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1";
export const cardClass = "bg-[#0D1117] border border-white/5 rounded-[1.5rem] md:rounded-[2rem] shadow-2xl";
export const primaryButton =
  "inline-flex items-center justify-center gap-2 bg-cyan-500 text-black px-6 py-3.5 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] hover:bg-white transition-all shadow-[0_0_30px_rgba(34,211,238,0.2)] disabled:opacity-50 disabled:cursor-not-allowed";
export const ghostButton =
  "inline-flex items-center justify-center gap-2 bg-white/5 border border-white/10 text-white px-5 py-3 rounded-2xl font-black uppercase text-[10px] tracking-[0.15em] hover:bg-white hover:text-black transition-all disabled:opacity-50";

const STATUS_STYLES = {
  pending: "bg-amber-400/10 text-amber-300 border-amber-400/30",
  approved: "bg-cyan-500/10 text-cyan-300 border-cyan-500/30",
  paid: "bg-green-500/10 text-green-400 border-green-500/30",
  rejected: "bg-red-500/10 text-red-400 border-red-500/30",
  reversed: "bg-red-500/10 text-red-400 border-red-500/30",
  refunded: "bg-red-500/10 text-red-400 border-red-500/30",
  suspended: "bg-orange-500/10 text-orange-300 border-orange-500/30",
};

export function StatusBadge({ status, label }) {
  const key = String(status || "").toLowerCase();
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[9px] font-black uppercase tracking-widest whitespace-nowrap ${STATUS_STYLES[key] || "bg-white/5 text-slate-400 border-white/10"}`}>
      {label || key}
    </span>
  );
}

export function StatCard({ label, value, hint, icon: Icon, accent = "cyan" }) {
  const accents = {
    cyan: "text-cyan-400 bg-cyan-500/10",
    green: "text-green-400 bg-green-500/10",
    amber: "text-amber-300 bg-amber-400/10",
    violet: "text-violet-300 bg-violet-500/10",
    slate: "text-slate-300 bg-white/5",
  };
  return (
    <div className={`${cardClass} p-4 sm:p-5 min-w-0`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-slate-500 leading-snug">{label}</p>
        {Icon && (
          <span className={`shrink-0 rounded-xl p-2 ${accents[accent] || accents.cyan}`}>
            <Icon size={15} />
          </span>
        )}
      </div>
      <p className="mt-3 text-xl sm:text-2xl font-black text-white tracking-tight break-words">{value}</p>
      {hint && <p className="mt-1 text-[10px] text-slate-500 leading-snug">{hint}</p>}
    </div>
  );
}

export function CopyField({ value, label }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy this:", value);
    }
  };
  return (
    <div className="min-w-0">
      {label && <p className={labelClass}>{label}</p>}
      <div className="flex items-stretch gap-2">
        <code className="flex-1 min-w-0 truncate rounded-2xl border border-white/10 bg-[#010409] px-4 py-3 text-xs sm:text-sm font-bold text-cyan-300">
          {value}
        </code>
        <button type="button" onClick={copy} className={`${copied ? "bg-green-500" : "bg-cyan-500 hover:bg-white"} shrink-0 rounded-2xl px-4 text-black transition-all`} aria-label={`Copy ${label || "value"}`}>
          {copied ? <Check size={16} /> : <Copy size={16} />}
        </button>
      </div>
    </div>
  );
}

export function Alert({ type = "error", children }) {
  if (!children) return null;
  const styles = type === "error"
    ? "bg-red-500/10 border-red-500/20 text-red-400"
    : type === "success"
      ? "bg-green-500/10 border-green-500/20 text-green-400"
      : "bg-cyan-500/10 border-cyan-500/20 text-cyan-300";
  return <div className={`rounded-2xl border p-3.5 text-xs font-bold leading-relaxed ${styles}`}>{children}</div>;
}

export function Loading({ label = "Loading..." }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <Loader2 className="animate-spin text-cyan-500" size={34} />
      <p className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-500">{label}</p>
    </div>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className="rounded-[1.5rem] border-2 border-dashed border-white/5 px-6 py-14 text-center">
      <p className="text-xs font-black uppercase tracking-[0.3em] text-slate-500">{title}</p>
      {children && <div className="mt-3 text-sm text-slate-500">{children}</div>}
    </div>
  );
}

/** Image upload through the site's Cloudinary preset (the same one the admin panel uses). */
export function ImageUpload({ value, onChange, label = "Upload screenshot", hint }) {
  return (
    <div>
      {value ? (
        <div className="relative overflow-hidden rounded-2xl border border-cyan-500/30 bg-[#010409]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="Uploaded" className="max-h-72 w-full object-contain" />
          <button type="button" onClick={() => onChange("")} className="absolute right-3 top-3 rounded-full bg-black/80 p-2 text-white hover:bg-red-500" aria-label="Remove image">
            <X size={14} />
          </button>
        </div>
      ) : (
        <CldUploadWidget
          uploadPreset="mmhtrading"
          options={{ multiple: false, maxFiles: 1, resourceType: "image", clientAllowedFormats: ["png", "jpg", "jpeg", "webp"], maxFileSize: 8000000 }}
          onSuccess={(result) => onChange(result?.info?.secure_url || "")}
        >
          {({ open }) => (
            <button
              type="button"
              onClick={() => open()}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-white/10 bg-[#010409] px-4 py-8 text-slate-400 transition-all hover:border-cyan-500/50 hover:text-cyan-400"
            >
              <ImagePlus size={26} />
              <span className="text-[10px] font-black uppercase tracking-widest">{label}</span>
              {hint && <span className="text-[10px] text-slate-600">{hint}</span>}
            </button>
          )}
        </CldUploadWidget>
      )}
    </div>
  );
}

export function SectionTitle({ eyebrow, title, accent, children }) {
  return (
    <div className="space-y-3">
      {eyebrow && (
        <div className="flex items-center gap-3 text-cyan-500 uppercase tracking-[0.4em] text-[9px] font-black">
          <div className="h-px w-6 bg-cyan-500" />
          {eyebrow}
        </div>
      )}
      <h1 className="text-3xl sm:text-4xl md:text-5xl font-black italic uppercase tracking-tighter leading-none text-white">
        {title} {accent && <span className="text-cyan-500">{accent}</span>}
      </h1>
      {children && <p className="max-w-2xl text-sm text-slate-400 leading-relaxed">{children}</p>}
    </div>
  );
}
