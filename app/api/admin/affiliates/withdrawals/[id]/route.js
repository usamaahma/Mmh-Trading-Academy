import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Commission from "@/models/Commission";
import Withdrawal from "@/models/Withdrawal";
import { requireAdmin } from "@/lib/adminAuth";
import { jsonError, readJson } from "@/lib/routeAuth";

// { action: "pay", transactionRef? } marks it paid; { action: "reject", reason } returns the money to the balance.
export async function PATCH(req, ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  await dbConnect();
  const { id } = await ctx.params;
  const { action, transactionRef = "", reason = "" } = await readJson(req);

  if (action === "pay") {
    const withdrawal = await Withdrawal.findOneAndUpdate(
      { _id: id, status: "pending" },
      { $set: { status: "paid", transactionRef: String(transactionRef).slice(0, 120), processedAt: new Date() } },
      { new: true }
    );
    if (!withdrawal) return jsonError("Withdrawal not found or already processed", 409);
    await Commission.updateMany(
      { withdrawal: withdrawal._id, status: "approved" },
      { $set: { status: "paid", paidAt: new Date() } }
    );
    return NextResponse.json({ success: true, withdrawal });
  }

  if (action === "reject") {
    if (!String(reason).trim()) return jsonError("Give a reason for rejecting");
    const withdrawal = await Withdrawal.findOneAndUpdate(
      { _id: id, status: "pending" },
      { $set: { status: "rejected", rejectReason: String(reason).slice(0, 300), processedAt: new Date() } },
      { new: true }
    );
    if (!withdrawal) return jsonError("Withdrawal not found or already processed", 409);
    // Unlock the commissions so they're available again.
    await Commission.updateMany({ withdrawal: withdrawal._id }, { $set: { withdrawal: null } });
    return NextResponse.json({ success: true, withdrawal });
  }

  return jsonError("Unknown action");
}
