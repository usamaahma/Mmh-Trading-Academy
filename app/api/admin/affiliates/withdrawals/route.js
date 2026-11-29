import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Withdrawal from "@/models/Withdrawal";
import { requireAdmin } from "@/lib/adminAuth";
import "@/models/AffiliateProfile";

export async function GET(req) {
  const denied = await requireAdmin();
  if (denied) return denied;
  await dbConnect();
  const status = req.nextUrl.searchParams.get("status");
  const query = status && status !== "all" ? { status } : {};
  const withdrawals = await Withdrawal.find(query)
    .populate("affiliate", "fullName code phone email")
    .sort({ createdAt: -1 })
    .limit(300)
    .lean();
  return NextResponse.json({ success: true, withdrawals });
}
