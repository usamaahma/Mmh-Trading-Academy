import crypto from "crypto";

// Weekly rotating partner coupons, e.g. ALI123-K7QP this week and ALI123-M2XD next week.
// Nothing is stored: each week's code is derived from the partner code + week number + a secret,
// so codes can't be guessed and no cron job is needed. Weeks start Monday 00:00 Pakistan time.

const DAY_MS = 24 * 60 * 60 * 1000;
const PKT_OFFSET_MS = 5 * 60 * 60 * 1000; // UTC+5, no daylight saving
const GRACE_DAYS = 2; // last week's code still works until Wednesday 00:00
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I/L
const SUFFIX_LENGTH = 4;

const secret = () => process.env.COUPON_SECRET || process.env.NEXTAUTH_SECRET || "mmh-coupons";

/** Week number since the epoch, with weeks starting Monday 00:00 PKT (1970-01-01 was a Thursday). */
export function weekIndex(date = new Date()) {
  const days = Math.floor((date.getTime() + PKT_OFFSET_MS) / DAY_MS);
  return Math.floor((days + 3) / 7);
}

export function weekStart(index) {
  return new Date((index * 7 - 3) * DAY_MS - PKT_OFFSET_MS);
}

function suffixFor(code, index) {
  const digest = crypto.createHmac("sha256", secret()).update(`${String(code).toLowerCase()}:${index}`).digest();
  let out = "";
  for (let i = 0; i < SUFFIX_LENGTH; i += 1) out += ALPHABET[digest[i] % ALPHABET.length];
  return out;
}

export function couponFor(code, index = weekIndex()) {
  return `${String(code).toUpperCase()}-${suffixFor(code, index)}`;
}

/** This week's coupon for a partner, when it changes, and the code it replaced. */
export function currentCoupon(code, now = new Date()) {
  const index = weekIndex(now);
  return {
    code: couponFor(code, index),
    validFrom: weekStart(index),
    changesAt: weekStart(index + 1),
  };
}

/** Splits "ALI123-K7QP" into the partner code and the weekly suffix. */
export function parseCoupon(input) {
  const match = String(input || "").trim().toUpperCase().match(/^([A-Z0-9]{3,40})-([A-Z0-9]{4})$/);
  return match ? { code: match[1].toLowerCase(), suffix: match[2], normalized: `${match[1]}-${match[2]}` } : null;
}

/** "valid" (this week's code), "grace" (last week's, within the grace period) or "expired". */
export function couponStatus(code, suffix, now = new Date()) {
  const index = weekIndex(now);
  if (suffix === suffixFor(code, index)) return "valid";
  const inGrace = now.getTime() < weekStart(index).getTime() + GRACE_DAYS * DAY_MS;
  if (inGrace && suffix === suffixFor(code, index - 1)) return "grace";
  return "expired";
}
