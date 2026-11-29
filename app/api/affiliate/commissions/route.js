import { NextResponse } from "next/server";
import Commission from "@/models/Commission";
import { releaseMaturedCommissions } from "@/lib/affiliateService";
import { requireAffiliate } from "@/lib/routeAuth";

export async function GET() {
  const { affiliate, response } = await requireAffiliate();
  if (response) return response;
  await releaseMaturedCommissions(affiliate._id);
  const commissions = await Commission.find({ affiliate: affiliate._id })
    .select("productName orderAmount rate amount status type holdUntil createdAt note withdrawal")
    .sort({ createdAt: -1 })
    .limit(500)
    .lean();
  return NextResponse.json({ success: true, commissions });
}
