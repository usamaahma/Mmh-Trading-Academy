import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import AffiliateProfile from "@/models/AffiliateProfile";
import Commission from "@/models/Commission";
import Order from "@/models/Order";
import Withdrawal from "@/models/Withdrawal";
import { requireAdmin } from "@/lib/adminAuth";
import { getTier, roundMoney } from "@/lib/affiliateConfig";
import { releaseMaturedCommissions } from "@/lib/affiliateService";
// Program metrics + every partner with their headline numbers.
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  await dbConnect();
  await releaseMaturedCommissions();

  const [affiliates, commissionTotals, perAffiliate, revenue, pendingPayouts] = await Promise.all([
    AffiliateProfile.find({}).populate("user", "username").sort({ createdAt: -1 }).lean(),
    Commission.aggregate([{ $group: { _id: "$status", total: { $sum: "$amount" }, count: { $sum: 1 } } }]),
    Commission.aggregate([
      { $group: { _id: { affiliate: "$affiliate", status: "$status" }, total: { $sum: "$amount" } } },
    ]),
    Order.aggregate([
      { $match: { status: "APPROVED", affiliate: { $ne: null } } },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    Withdrawal.aggregate([
      { $match: { status: "pending" } },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
  ]);

  const statusTotal = (status) => commissionTotals.find((row) => row._id === status) || { total: 0, count: 0 };
  const earnings = {};
  for (const row of perAffiliate) {
    const key = String(row._id.affiliate);
    earnings[key] ??= { pending: 0, approved: 0, paid: 0 };
    if (earnings[key][row._id.status] !== undefined) earnings[key][row._id.status] += row.total;
  }

  return NextResponse.json({
    success: true,
    metrics: {
      totalPartners: affiliates.filter((a) => a.status === "approved").length,
      pendingApplications: affiliates.filter((a) => a.status === "pending").length,
      affiliateRevenue: roundMoney(revenue[0]?.total || 0),
      affiliateOrders: revenue[0]?.count || 0,
      pendingCommissions: roundMoney(statusTotal("pending").total),
      approvedCommissions: roundMoney(statusTotal("approved").total),
      paidCommissions: roundMoney(statusTotal("paid").total),
      pendingPayouts: roundMoney(pendingPayouts[0]?.total || 0),
      pendingPayoutCount: pendingPayouts[0]?.count || 0,
    },
    affiliates: affiliates.map(({ signupIp, ...affiliate }) => ({
      ...affiliate,
      tier: getTier(affiliate.successfulSales, affiliate.isEliteApproved),
      earnings: earnings[String(affiliate._id)] || { pending: 0, approved: 0, paid: 0 },
    })),
  });
}
