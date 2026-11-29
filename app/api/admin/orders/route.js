import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Order from "@/models/Order";
import { requireAdmin } from "@/lib/adminAuth";
import "@/models/User";
import "@/models/AffiliateProfile";

export async function GET(req) {
  const denied = await requireAdmin();
  if (denied) return denied;
  await dbConnect();

  const status = req.nextUrl.searchParams.get("status");
  const query = status && status !== "ALL" ? { status } : {};
  const [orders, counts] = await Promise.all([
    Order.find(query)
      .populate("user", "username email")
      .populate("affiliate", "fullName code")
      .sort({ createdAt: -1 })
      .limit(300)
      .lean(),
    Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 }, revenue: { $sum: "$amount" } } }]),
  ]);
  return NextResponse.json({ success: true, orders, counts });
}
