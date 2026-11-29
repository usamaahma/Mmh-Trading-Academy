import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import { REFERRAL_COOKIE, VISITOR_COOKIE } from "@/lib/affiliateConfig";
import { recordReferralClick, referralCookieOptions } from "@/lib/affiliateService";
import { readJson } from "@/lib/routeAuth";

// Called by the site when a page is opened with ?ref=code.
export async function POST(req) {
  try {
    await dbConnect();
    const { code, path } = await readJson(req);
    const result = await recordReferralClick(req, code, typeof path === "string" ? path : "/");
    if (!result) return NextResponse.json({ success: false }, { status: 404 });

    const res = NextResponse.json({ success: true });
    res.cookies.set(REFERRAL_COOKIE, result.affiliate.code, referralCookieOptions());
    res.cookies.set(VISITOR_COOKIE, result.visitorId, { ...referralCookieOptions(), maxAge: 365 * 24 * 60 * 60 });
    return res;
  } catch (error) {
    console.error("Referral track error:", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
