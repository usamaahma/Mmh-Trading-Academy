import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import dbConnect from "@/lib/dbConnect";
import AffiliateProfile from "@/models/AffiliateProfile";
import User from "@/models/User";
import { AFFILIATE_SETTINGS } from "@/lib/affiliateConfig";
import { findApprovedAffiliateByCode } from "@/lib/affiliateService";

// Public: who owns a referral code (first name only), for the "You're joining X's team" banner.
// For a logged-in viewer it also says whether they can still join.
export async function GET(req) {
  await dbConnect();
  const affiliate = await findApprovedAffiliateByCode(req.nextUrl.searchParams.get("code"));
  if (!affiliate) return NextResponse.json({ success: false }, { status: 404 });

  const result = {
    success: true,
    code: affiliate.code,
    partnerName: affiliate.fullName.split(" ")[0],
    discountPercent: AFFILIATE_SETTINGS.referralDiscountPercent,
    viewer: null,
  };

  const session = await getServerSession(authOptions);
  if (session?.user?.id) {
    const user = await User.findById(session.user.id).select("referredBy").lean();
    const team = user?.referredBy ? await AffiliateProfile.findById(user.referredBy).select("fullName code").lean() : null;
    result.viewer = {
      isOwnCode: String(affiliate.user) === String(session.user.id),
      teamCode: team?.code || null,
      teamPartnerName: team ? team.fullName.split(" ")[0] : null,
    };
  }
  return NextResponse.json(result);
}
