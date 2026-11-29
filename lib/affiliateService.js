import crypto from "crypto";
import mongoose from "mongoose";
import AffiliateProfile from "@/models/AffiliateProfile";
import Commission from "@/models/Commission";
import Order from "@/models/Order";
import ReferralClick from "@/models/ReferralClick";
import User from "@/models/User";
import Withdrawal from "@/models/Withdrawal";
import { AFFILIATE_SETTINGS, VISITOR_COOKIE, getTier, roundMoney } from "@/lib/affiliateConfig";
import { couponStatus, currentCoupon, parseCoupon } from "@/lib/couponRotation";

const DAY_MS = 24 * 60 * 60 * 1000;

// ---------- request helpers ----------

export function getClientIp(req) {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "";
}

export function hashIp(ip) {
  if (!ip) return "";
  return crypto.createHash("sha256").update(`${ip}:${process.env.NEXTAUTH_SECRET || "mmh"}`).digest("hex").slice(0, 32);
}

export function normalizePhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  // Compare on the last 10 digits so 0300…, +92300… and 92300… all match.
  return digits.slice(-10);
}

export function referralCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: AFFILIATE_SETTINGS.cookieDays * 24 * 60 * 60,
  };
}

// ---------- lookups ----------

export async function findApprovedAffiliateByCode(code) {
  const clean = String(code || "").trim().toLowerCase();
  if (!/^[a-z0-9_-]{3,40}$/.test(clean)) return null;
  return AffiliateProfile.findOne({ code: clean, status: "approved" });
}

/**
 * Looks up a weekly rotating coupon (e.g. ALI123-K7QP).
 * Returns { affiliate, coupon } when valid, or { error } explaining why not.
 */
export async function findApprovedAffiliateByCoupon(input) {
  const parsed = parseCoupon(input);
  if (!parsed) return { error: "This coupon code is not valid." };
  const affiliate = await AffiliateProfile.findOne({ code: parsed.code, status: "approved" });
  if (!affiliate) return { error: "This coupon code is not valid." };
  if (couponStatus(parsed.code, parsed.suffix) === "expired") {
    return { error: "This coupon has expired. Coupons change every week — ask your partner for this week's code." };
  }
  return { affiliate, coupon: parsed.normalized };
}

/** Unique referral code like "ali123" built from the username. */
export async function generateAffiliateCode(username) {
  const base = String(username || "partner").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12) || "partner";
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const suffix = attempt === 0 ? "" : String(crypto.randomInt(10, 9999));
    const code = `${base}${suffix}`;
    if (code.length < 3) continue;
    const taken = await AffiliateProfile.exists({ $or: [{ code }, { couponCode: code.toUpperCase() }] });
    if (!taken) return code;
  }
  return `${base}${crypto.randomBytes(3).toString("hex")}`;
}

// ---------- click tracking ----------

/** Records a click and returns the cookies to set, or null for an unknown / inactive code. */
export async function recordReferralClick(req, code, landingPath = "/") {
  const affiliate = await findApprovedAffiliateByCode(code);
  if (!affiliate) return null;

  const existingVisitor = req.cookies.get(VISITOR_COOKIE)?.value;
  const visitorId = existingVisitor && /^[a-f0-9]{32}$/.test(existingVisitor)
    ? existingVisitor
    : crypto.randomBytes(16).toString("hex");

  const recent = await ReferralClick.exists({
    affiliate: affiliate._id,
    visitorId,
    createdAt: { $gte: new Date(Date.now() - DAY_MS) },
  });

  await ReferralClick.create({
    affiliate: affiliate._id,
    code: affiliate.code,
    visitorId,
    ipHash: hashIp(getClientIp(req)),
    userAgent: String(req.headers.get("user-agent") || "").slice(0, 300),
    landingPath: String(landingPath).slice(0, 200),
    referer: String(req.headers.get("referer") || "").slice(0, 300),
    isUnique: !recent,
  });

  await AffiliateProfile.updateOne(
    { _id: affiliate._id },
    { $inc: { totalClicks: 1, uniqueClicks: recent ? 0 : 1 } }
  );

  return { affiliate, visitorId };
}

// ---------- checkout attribution ----------

/**
 * Works out which affiliate (if any) gets credit for a purchase, and whether the
 * buyer gets the referral discount.
 *  1. Team: a buyer who joined a partner's team (via their referral link) always buys through
 *     that partner. Their current coupon is applied automatically; other coupons are refused.
 *  2. Otherwise a coupon code entered at checkout.
 *  3. Otherwise the referral cookie (visitor clicked a link but has no team yet).
 */
export async function resolveReferral({ couponCode, cookieCode, buyer, buyerIp, payerPhone }) {
  let affiliate = null;
  let source = "";
  let couponError = "";
  let coupon = "";

  if (buyer?.referredBy) {
    const teamPartner = await AffiliateProfile.findOne({ _id: buyer.referredBy, status: "approved" });
    if (teamPartner) {
      if (couponCode) {
        const parsed = parseCoupon(couponCode);
        if (!parsed || parsed.code !== teamPartner.code) {
          couponError = `You're in ${teamPartner.fullName.split(" ")[0]}'s team — your team code is already applied.`;
        }
      }
      affiliate = teamPartner;
      coupon = currentCoupon(teamPartner.code).code;
      source = "TEAM";
    }
  }

  if (!affiliate && couponCode) {
    const result = await findApprovedAffiliateByCoupon(couponCode);
    if (result.affiliate) {
      affiliate = result.affiliate;
      coupon = result.coupon;
      source = "COUPON";
    } else {
      couponError = result.error;
    }
  }
  if (!affiliate && cookieCode) {
    affiliate = await findApprovedAffiliateByCode(cookieCode);
    if (affiliate) source = "LINK";
  }
  if (!affiliate) return { affiliate: null, source: "", coupon: "", couponError, blockedReason: "" };

  const blockedReason = await detectSelfReferral(affiliate, { buyer, buyerIp, payerPhone });
  if (blockedReason) {
    return { affiliate: null, source: "", coupon: "", couponError: couponCode ? "You cannot use your own referral coupon." : "", blockedReason };
  }
  return { affiliate, source, coupon, couponError, blockedReason: "" };
}

/** Returns a reason string when the buyer looks like the affiliate themself. */
export async function detectSelfReferral(affiliate, { buyer, buyerIp, payerPhone }) {
  if (!affiliate || !buyer) return "";
  if (String(affiliate.user) === String(buyer._id)) return "Buyer is the affiliate (same account)";

  const buyerEmail = String(buyer.email || "").toLowerCase();
  if (buyerEmail && buyerEmail === String(affiliate.email || "").toLowerCase()) return "Buyer email matches affiliate";

  const affiliateUser = await User.findById(affiliate.user).select("email").lean();
  if (buyerEmail && affiliateUser?.email && buyerEmail === affiliateUser.email.toLowerCase()) {
    return "Buyer email matches affiliate account";
  }

  const buyerPhone = normalizePhone(payerPhone);
  if (buyerPhone.length >= 10 && buyerPhone === normalizePhone(affiliate.phone)) return "Payer phone matches affiliate";

  const payoutNumber = normalizePhone(affiliate.payoutDetails?.accountNumber);
  if (buyerPhone.length >= 10 && buyerPhone === payoutNumber) return "Payer phone matches affiliate payout account";

  // Same IP is NOT blocked: family, offices, hostels and mobile networks share IPs.
  // It is only flagged for the admin (see detectSameNetwork).
  void buyerIp;
  return "";
}

/**
 * Soft check for the admin: the buyer is on the same network (IP) the partner signed up from,
 * or signed up from the same IP. Returns a warning string, never blocks.
 */
export async function detectSameNetwork(affiliate, { buyer, buyerIp }) {
  if (!affiliate || !buyer) return "";
  const affiliateUser = await User.findById(affiliate.user).select("signupIp").lean();
  const affiliateIps = [affiliate.signupIp, affiliateUser?.signupIp].filter(Boolean);
  if (!affiliateIps.length) return "";
  const buyerIps = [buyerIp ? hashIp(buyerIp) : "", buyer.signupIp || ""].filter(Boolean);
  return buyerIps.some((ip) => affiliateIps.includes(ip))
    ? "Buyer is on the same network (IP) as the partner. Could be family/office, or the partner buying for themselves."
    : "";
}

export function applyReferralDiscount(listPrice, hasReferral) {
  const discountPercent = hasReferral ? AFFILIATE_SETTINGS.referralDiscountPercent : 0;
  const discountAmount = roundMoney((listPrice * discountPercent) / 100);
  return { discountPercent, discountAmount, amount: roundMoney(listPrice - discountAmount) };
}

// ---------- commissions ----------

/**
 * Creates the commission for an approved order. Idempotent: a second call for the
 * same order returns the existing commission (unique index on `order`).
 */
export async function createCommissionForOrder(order) {
  if (!order?.affiliate || order.status !== "APPROVED") return null;

  const existing = await Commission.findOne({ order: order._id, type: "sale" });
  if (existing) return existing;

  const affiliate = await AffiliateProfile.findById(order.affiliate);
  if (!affiliate || affiliate.status !== "approved") return null;

  const buyer = await User.findById(order.user).select("email").lean();
  const blocked = await detectSelfReferral(affiliate, {
    buyer: { _id: order.user, email: buyer?.email },
    buyerIp: order.buyerIp,
    payerPhone: order.payerPhone,
  });
  if (blocked) {
    await Order.updateOne({ _id: order._id }, { referralBlockedReason: blocked });
    return null;
  }

  // Rate is locked from the tier the partner is on *before* this sale.
  const tier = getTier(affiliate.successfulSales, affiliate.isEliteApproved);
  const amount = roundMoney((order.amount * tier.rate) / 100);

  try {
    const commission = await Commission.create({
      affiliate: affiliate._id,
      order: order._id,
      type: "sale",
      customer: order.user,
      productName: order.productName,
      orderAmount: order.amount,
      rate: tier.rate,
      tierKey: tier.key,
      amount,
      status: AFFILIATE_SETTINGS.holdDays > 0 ? "pending" : "approved",
      holdUntil: new Date(Date.now() + AFFILIATE_SETTINGS.holdDays * DAY_MS),
      countedAsSale: true,
    });
    await AffiliateProfile.updateOne({ _id: affiliate._id }, { $inc: { successfulSales: 1 } });
    return commission;
  } catch (error) {
    if (error?.code === 11000) return Commission.findOne({ order: order._id, type: "sale" });
    throw error;
  }
}

/** Undo a sale's commission after a refund / cancellation. */
export async function reverseCommissionForOrder(orderId, reason = "Order refunded") {
  const commission = await Commission.findOne({ order: orderId, type: "sale" });
  if (!commission || ["reversed", "rejected"].includes(commission.status)) return commission;

  const wasPaid = commission.status === "paid";
  const wasLockedInWithdrawal = commission.status === "approved" && commission.withdrawal;

  commission.status = "reversed";
  commission.note = reason;
  if (!wasPaid && wasLockedInWithdrawal) {
    // Pull it out of the pending withdrawal and shrink that request.
    await Withdrawal.updateOne({ _id: commission.withdrawal, status: "pending" }, { $inc: { amount: -commission.amount } });
    commission.withdrawal = null;
  }
  const countedAsSale = commission.countedAsSale;
  commission.countedAsSale = false;
  await commission.save();

  if (countedAsSale) {
    await AffiliateProfile.updateOne(
      { _id: commission.affiliate, successfulSales: { $gt: 0 } },
      { $inc: { successfulSales: -1 } }
    );
  }

  if (wasPaid) {
    // Money already left — deduct it from the partner's next payout.
    await Commission.create({
      affiliate: commission.affiliate,
      type: "adjustment",
      order: commission.order,
      customer: commission.customer,
      productName: `Clawback: ${commission.productName}`,
      amount: -commission.amount,
      status: "approved",
      note: reason,
    });
  }
  return commission;
}

/** Moves commissions whose holding period is over from pending to approved. */
export async function releaseMaturedCommissions(affiliateId) {
  const filter = { status: "pending", holdUntil: { $lte: new Date() } };
  if (affiliateId) filter.affiliate = affiliateId;
  await Commission.updateMany(filter, { $set: { status: "approved" } });
}

// ---------- balances & stats ----------

export async function getAffiliateBalances(affiliateId) {
  const id = new mongoose.Types.ObjectId(String(affiliateId));
  const rows = await Commission.aggregate([
    { $match: { affiliate: id } },
    {
      $group: {
        _id: {
          status: "$status",
          locked: { $cond: [{ $ifNull: ["$withdrawal", false] }, true, false] },
        },
        total: { $sum: "$amount" },
      },
    },
  ]);
  const sum = (status, locked) => rows
    .filter((row) => row._id.status === status && (locked === undefined || row._id.locked === locked))
    .reduce((acc, row) => acc + row.total, 0);

  return {
    pending: roundMoney(sum("pending")),
    available: roundMoney(sum("approved", false)),
    inWithdrawal: roundMoney(sum("approved", true)),
    paid: roundMoney(sum("paid")),
    reversed: roundMoney(sum("reversed")),
  };
}

export async function getAffiliateStats(affiliate) {
  await releaseMaturedCommissions(affiliate._id);
  const [balances, referredUsers, buyers] = await Promise.all([
    getAffiliateBalances(affiliate._id),
    User.distinct("_id", { referredBy: affiliate._id }),
    Order.distinct("user", { affiliate: affiliate._id }),
  ]);
  const referredCustomers = new Set([...referredUsers, ...buyers].map(String)).size;
  const clicks = affiliate.uniqueClicks || 0;
  const tier = getTier(affiliate.successfulSales, affiliate.isEliteApproved);

  return {
    tier,
    totalClicks: affiliate.totalClicks || 0,
    uniqueClicks: clicks,
    referredCustomers,
    successfulSales: affiliate.successfulSales || 0,
    conversionRate: clicks ? roundMoney((affiliate.successfulSales / clicks) * 100) : 0,
    ...balances,
  };
}

export function serializeAffiliate(affiliate) {
  if (!affiliate) return null;
  const plain = typeof affiliate.toObject === "function" ? affiliate.toObject() : affiliate;
  const { signupIp, ...rest } = plain;
  return rest;
}
