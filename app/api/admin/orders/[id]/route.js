import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import { requireAdmin } from "@/lib/adminAuth";
import { approveOrder, refundOrder, rejectOrder } from "@/lib/orderService";
import { jsonError, readJson } from "@/lib/routeAuth";

// { action: "approve" | "reject" | "refund", note?, revokeAccess? }
export async function PATCH(req, ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  await dbConnect();

  const { id } = await ctx.params;
  const { action, note = "", revokeAccess = true } = await readJson(req);
  const adminNote = String(note).slice(0, 500);

  let result;
  if (action === "approve") result = await approveOrder(id, adminNote);
  else if (action === "reject") {
    if (!adminNote.trim()) return jsonError("Give a reason so the customer knows what went wrong");
    result = await rejectOrder(id, adminNote);
  } else if (action === "refund") result = await refundOrder(id, { adminNote, revokeAccess: revokeAccess !== false });
  else return jsonError("Unknown action");

  if (result.error) return jsonError(result.error, 409);
  return NextResponse.json({ success: true, order: result.order, commission: result.commission || null });
}
