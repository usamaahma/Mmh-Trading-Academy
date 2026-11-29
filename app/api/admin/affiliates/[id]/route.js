import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import AffiliateProfile from "@/models/AffiliateProfile";
import Commission from "@/models/Commission";
import Order from "@/models/Order";
import ReferralClick from "@/models/ReferralClick";
import User from "@/models/User";
import Withdrawal from "@/models/Withdrawal";
import { requireAdmin } from "@/lib/adminAuth";
import { generateAffiliateCode, getAffiliateStats, serializeAffiliate } from "@/lib/affiliateService";
import { jsonError, readJson } from "@/lib/routeAuth";

// Full detail of one partner: stats, click log, referred orders, commissions, withdrawals.
export async function GET(req, ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  await dbConnect();
  const { id } = await ctx.params;

  const affiliate = await AffiliateProfile.findById(id).populate("user", "username email createdAt");
  if (!affiliate) return jsonError("Partner not found", 404);

  const [stats, clicks, orders, commissions, withdrawals, referredUsers] = await Promise.all([
    affiliate.status === "approved" ? getAffiliateStats(affiliate) : null,
    ReferralClick.find({ affiliate: affiliate._id }).select("-ipHash -visitorId").sort({ createdAt: -1 }).limit(100).lean(),
    Order.find({ affiliate: affiliate._id }).populate("user", "username email").select("-buyerIp").sort({ createdAt: -1 }).limit(200).lean(),
    Commission.find({ affiliate: affiliate._id }).sort({ createdAt: -1 }).limit(200).lean(),
    Withdrawal.find({ affiliate: affiliate._id }).sort({ createdAt: -1 }).lean(),
    User.find({ referredBy: affiliate._id }).select("username email createdAt").sort({ createdAt: -1 }).limit(200).lean(),
  ]);

  return NextResponse.json({
    success: true,
    affiliate: serializeAffiliate(affiliate),
    stats,
    clicks,
    orders,
    commissions,
    withdrawals,
    referredUsers,
  });
}

// { action: "approve" | "reject" | "suspend" | "reactivate", reason?, isEliteApproved? }
export async function PATCH(req, ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  await dbConnect();
  const { id } = await ctx.params;
  const body = await readJson(req);

  const affiliate = await AffiliateProfile.findById(id).populate("user", "username");
  if (!affiliate) return jsonError("Partner not found", 404);

  if (typeof body.isEliteApproved === "boolean") affiliate.isEliteApproved = body.isEliteApproved;

  const reason = String(body.reason || "").slice(0, 300);
  switch (body.action) {
    case undefined:
      break;
    case "approve":
    case "reactivate":
      if (!affiliate.code) {
        affiliate.code = await generateAffiliateCode(affiliate.user?.username || affiliate.fullName);
        affiliate.couponCode = affiliate.code.toUpperCase();
      }
      affiliate.status = "approved";
      affiliate.statusReason = "";
      affiliate.approvedAt ??= new Date();
      break;
    case "reject":
      affiliate.status = "rejected";
      affiliate.statusReason = reason;
      break;
    case "suspend":
      affiliate.status = "suspended";
      affiliate.statusReason = reason;
      break;
    default:
      return jsonError("Unknown action");
  }

  await affiliate.save();
  return NextResponse.json({ success: true, affiliate: serializeAffiliate(affiliate) });
}
