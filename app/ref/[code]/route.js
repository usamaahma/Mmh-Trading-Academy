import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import { REFERRAL_COOKIE, VISITOR_COOKIE, isSafeRelativePath } from "@/lib/affiliateConfig";
import { recordReferralClick, referralCookieOptions } from "@/lib/affiliateService";

// mmhacademy.com/ref/ali123  →  record the click and open the signup page, where the visitor
// joins this partner's team. (?to=/path sends them on after signing up.)
export async function GET(req, ctx) {
  const { code } = await ctx.params;
  const to = req.nextUrl.searchParams.get("to");
  const signupUrl = new URL("/signup", req.url);
  const res = NextResponse.redirect(signupUrl);

  try {
    await dbConnect();
    const result = await recordReferralClick(req, code, "/signup");
    if (result) {
      signupUrl.searchParams.set("ref", result.affiliate.code);
      if (isSafeRelativePath(to)) signupUrl.searchParams.set("callbackUrl", to);
      res.headers.set("Location", signupUrl.toString());
      // Last click wins: a newer referral link replaces the old partner.
      res.cookies.set(REFERRAL_COOKIE, result.affiliate.code, referralCookieOptions());
      res.cookies.set(VISITOR_COOKIE, result.visitorId, { ...referralCookieOptions(), maxAge: 365 * 24 * 60 * 60 });
    }
  } catch (error) {
    console.error("Referral redirect error:", error);
  }
  return res;
}
