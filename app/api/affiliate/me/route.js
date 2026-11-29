import { NextResponse } from "next/server";
import { AFFILIATE_SETTINGS, AFFILIATE_TIERS } from "@/lib/affiliateConfig";
import { getAffiliateStats, serializeAffiliate } from "@/lib/affiliateService";import { jsonError, readJson, requireAffiliate, requireUser } from "@/lib/routeAuth";
import AffiliateProfile from "@/models/AffiliateProfile";

// Partner profile + dashboard numbers. Returns `affiliate: null` for users who never applied.
export async function GET() {
  const { user, response } = await requireUser();
  if (response) return response;
  const affiliate = await AffiliateProfile.findOne({ user: user._id });
  if (!affiliate) return NextResponse.json({ success: true, affiliate: null, user: { username: user.username, email: user.email } });

  const stats = affiliate.status === "approved" ? await getAffiliateStats(affiliate) : null;
  return NextResponse.json({
    success: true,
    affiliate: serializeAffiliate(affiliate),
    stats,
    tiers: AFFILIATE_TIERS,
    settings: AFFILIATE_SETTINGS,
  });
}

// Update payout method / details.
export async function PATCH(req) {
  const { affiliate, response } = await requireAffiliate({ approvedOnly: false });
  if (response) return response;
  const body = await readJson(req);
  const method = String(body.payoutMethod || "").toUpperCase();
  if (!["JAZZCASH", "EASYPAISA", "BANK"].includes(method)) return jsonError("Choose a payout method");

  const accountTitle = String(body.payoutDetails?.accountTitle || "").trim().slice(0, 80);
  const accountNumber = String(body.payoutDetails?.accountNumber || "").trim().slice(0, 40);
  const bankName = String(body.payoutDetails?.bankName || "").trim().slice(0, 80);
  if (!accountTitle || !accountNumber) return jsonError("Enter the account title and number");
  if (method === "BANK" && !bankName) return jsonError("Enter the bank name");

  affiliate.payoutMethod = method;
  affiliate.payoutDetails = { accountTitle, accountNumber, bankName: method === "BANK" ? bankName : "" };
  await affiliate.save();
  return NextResponse.json({ success: true, affiliate: serializeAffiliate(affiliate) });
}
