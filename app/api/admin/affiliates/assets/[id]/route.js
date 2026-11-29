import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import AffiliateAsset from "@/models/AffiliateAsset";
import { requireAdmin } from "@/lib/adminAuth";
import { jsonError, readJson } from "@/lib/routeAuth";
import { cleanAsset } from "@/lib/affiliateAssets";

export async function PATCH(req, ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  await dbConnect();
  const { id } = await ctx.params;
  const asset = await AffiliateAsset.findByIdAndUpdate(id, cleanAsset(await readJson(req)), { new: true });
  if (!asset) return jsonError("Asset not found", 404);
  return NextResponse.json({ success: true, asset });
}

export async function DELETE(req, ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  await dbConnect();
  const { id } = await ctx.params;
  await AffiliateAsset.findByIdAndDelete(id);
  return NextResponse.json({ success: true });
}
