import { NextResponse } from "next/server";
import User from "@/models/User";
import { findApprovedAffiliateByCode } from "@/lib/affiliateService";
import { jsonError, readJson, requireUser } from "@/lib/routeAuth";

// An existing user (no team yet) joins a partner's team from that partner's referral link.
export async function POST(req) {
  const { user, response } = await requireUser();
  if (response) return response;

  const { code } = await readJson(req);
  const affiliate = await findApprovedAffiliateByCode(code);
  if (!affiliate) return jsonError("This referral link is not valid", 404);
  if (String(affiliate.user) === String(user._id)) return jsonError("You can't join your own team");

  // Only set it if the user has no team yet (atomic, so two clicks can't switch teams).
  const updated = await User.updateOne(
    { _id: user._id, referredBy: null },
    { $set: { referredBy: affiliate._id, referredAt: new Date() } }
  );
  if (!updated.modifiedCount) return jsonError("You are already in a team", 409);

  return NextResponse.json({ success: true, partnerName: affiliate.fullName.split(" ")[0] });
}
