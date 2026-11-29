// Central settings for products, payments and the affiliate program.
// Every value can be overridden with an environment variable (see README section "Affiliate & Payments").

import { CRYPTO_METHODS } from "@/lib/paymentMethods";

const num = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
};

export const REFERRAL_COOKIE = "mmh_ref";
export const VISITOR_COOKIE = "mmh_vid";

export const AFFILIATE_SETTINGS = {
  cookieDays: num(process.env.AFFILIATE_COOKIE_DAYS, 30),
  holdDays: num(process.env.AFFILIATE_HOLD_DAYS, 7),
  minWithdrawal: num(process.env.AFFILIATE_MIN_WITHDRAWAL, 10),
  // Discount a customer gets when they arrive through a referral link or use a referral coupon.
  referralDiscountPercent: num(process.env.AFFILIATE_REFERRAL_DISCOUNT_PERCENT, 5),
};

// Ordered from lowest to highest. `minSales` = successful referred sales needed for the tier.
export const AFFILIATE_TIERS = [
  { key: "STARTER", name: "Starter Partner", minSales: 0, rate: 8 },
  { key: "PRO", name: "Pro Partner", minSales: 10, rate: 12 },
  { key: "ULTRA", name: "Ultra-Pro Partner", minSales: 20, rate: 16 },
  { key: "ELITE", name: "Elite Partner", minSales: 30, rate: 20, requiresApproval: true },
];

export const PRODUCT_SETTINGS = {
  signalsPrice: num(process.env.SIGNALS_PRICE_USD, 50),
  signalsDurationDays: num(process.env.SIGNALS_DURATION_DAYS, 30),
  currency: "USD",
};

// Partner payouts (money MMH sends to affiliates) — separate from how customers pay.
export const PAYOUT_METHODS = {
  JAZZCASH: "JazzCash",
  EASYPAISA: "Easypaisa",
  BANK: "Bank Transfer",
};

// Admin WhatsApp (digits with country code). Customers send their payment proof here.
export const ADMIN_WHATSAPP_NUMBER = String(process.env.ADMIN_WHATSAPP_NUMBER || "966549357534").replace(/\D/g, "");

// How long we tell customers payment verification usually takes (countdown after submitting).
export const PAYMENT_VERIFY_MINUTES = num(process.env.PAYMENT_VERIFY_MINUTES, 30);

/** Crypto wallets customers pay into. Only methods with an address configured are offered. */
export function getPaymentAccounts() {
  return Object.entries(CRYPTO_METHODS)
    .map(([method, info]) => ({
      method,
      label: info.label,
      coin: info.coin,
      network: info.network,
      address: String(process.env[info.envKey] || "").trim(),
    }))
    .filter((account) => account.address);
}

/**
 * Tier for an affiliate with `sales` successful sales.
 * Elite (20%) is only unlocked when an admin has approved it; otherwise the partner stays on Ultra-Pro.
 */
export function getTier(sales = 0, isEliteApproved = false) {
  let current = AFFILIATE_TIERS[0];
  for (const tier of AFFILIATE_TIERS) {
    if (sales < tier.minSales) break;
    if (tier.requiresApproval && !isEliteApproved) break;
    current = tier;
  }
  const index = AFFILIATE_TIERS.indexOf(current);
  const next = AFFILIATE_TIERS[index + 1] || null;
  return {
    ...current,
    next,
    salesToNext: next ? Math.max(0, next.minSales - sales) : 0,
    // Reached the Elite sales count but still waiting for admin approval.
    awaitingEliteApproval: Boolean(next?.requiresApproval && sales >= next.minSales && !isEliteApproved),
  };
}

export const roundMoney = (value) => Math.round((Number(value) || 0) * 100) / 100;

export function isSafeRelativePath(path) {
  return typeof path === "string" && path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\");
}
