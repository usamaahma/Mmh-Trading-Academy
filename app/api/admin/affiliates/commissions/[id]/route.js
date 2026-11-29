import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import AffiliateProfile from "@/models/AffiliateProfile";
import Commission from "@/models/Commission";
import { requireAdmin } from "@/lib/adminAuth";
import { jsonError, readJson } from "@/lib/routeAuth";

// { action: "approve" | "reject", note? } — approve early (skip the hold) or reject a suspicious commission.
export async function PATCH(req, ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  await dbConnect();
  const { id } = await ctx.params;
  const { action, note = "" } = await readJson(req);

  const commission = await Commission.findById(id);
  if (!commission) return jsonError("Commission not found", 404);
  if (commission.withdrawal || commission.status === "paid") {
    return jsonError("This commission is part of a withdrawal. Reject the withdrawal or refund the order instead.", 409);
  }

  if (action === "approve") {
    if (commission.status !== "pending") return jsonError("Only pending commissions can be approved");
    commission.status = "approved";
  } else if (action === "reject") {
    if (!["pending", "approved"].includes(commission.status)) return jsonError("This commission can't be rejected");
    commission.status = "rejected";
    commission.note = String(note).slice(0, 300);
    if (commission.countedAsSale) {
      commission.countedAsSale = false;
      await AffiliateProfile.updateOne(
        { _id: commission.affiliate, successfulSales: { $gt: 0 } },
        { $inc: { successfulSales: -1 } }
      );
    }
  } else {
    return jsonError("Unknown action");
  }
  await commission.save();
  return NextResponse.json({ success: true, commission });
}
