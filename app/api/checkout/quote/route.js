import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/User";
import { REFERRAL_COOKIE, roundMoney } from "@/lib/affiliateConfig";
import { applyReferralDiscount, getClientIp, resolveReferral } from "@/lib/affiliateService";
import { resolveProduct, userOwnsProduct } from "@/lib/orderService";
import { readJson } from "@/lib/routeAuth";

// Price preview for the checkout page (coupon / referral discount included).
export async function POST(req) {
  try {
    await dbConnect();
    const body = await readJson(req);
    const product = await resolveProduct({ productType: body.productType, courseId: body.courseId });
    if (!product) return NextResponse.json({ success: false, error: "This product is not available for purchase" }, { status: 404 });

    const session = await getServerSession(authOptions);
    const buyer = session?.user?.id
      ? await User.findById(session.user.id).select("email enrolledCourses role referredBy").lean()
      : null;

    const referral = await resolveReferral({
      // Coupon codes are not used by customers: the discount comes from the team / referral link only.
      couponCode: "",
      cookieCode: req.cookies.get(REFERRAL_COOKIE)?.value,
      buyer,
      buyerIp: getClientIp(req),
    });
    const pricing = applyReferralDiscount(product.listPrice, Boolean(referral.affiliate));

    return NextResponse.json({
      success: true,
      product: { ...product, course: product.course ? String(product.course) : null },
      alreadyOwned: userOwnsProduct(buyer, product),
      ...pricing,
      listPrice: product.listPrice,
      referral: referral.affiliate
        ? { source: referral.source, partnerName: referral.affiliate.fullName.split(" ")[0] }
        : null,
      couponError: referral.couponError,
      selfReferral: Boolean(referral.blockedReason),
      savings: roundMoney(pricing.discountAmount),
    });
  } catch (error) {
    console.error("Quote error:", error);
    return NextResponse.json({ success: false, error: "Could not price this order" }, { status: 500 });
  }
}
