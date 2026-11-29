import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Commission from "@/models/Commission";
import { requireAdmin } from "@/lib/adminAuth";
import { releaseMaturedCommissions } from "@/lib/affiliateService";
import "@/models/AffiliateProfile";
import "@/models/User";
import "@/models/Order";

export async function GET(req) {
  const denied = await requireAdmin();
  if (denied) return denied;
  await dbConnect();
  await releaseMaturedCommissions();
  const status = req.nextUrl.searchParams.get("status");
  const query = status && status !== "all" ? { status } : {};
  const commissions = await Commission.find(query)
    .populate("affiliate", "fullName code")
    .populate("customer", "username email")
    .populate("order", "orderNumber status")
    .sort({ createdAt: -1 })
    .limit(300)
    .lean();
  return NextResponse.json({ success: true, commissions });
}
