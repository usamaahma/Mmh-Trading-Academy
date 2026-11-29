import { NextResponse } from "next/server";
import AffiliateAsset from "@/models/AffiliateAsset";
import { requireAffiliate } from "@/lib/routeAuth";

export async function GET() {
  const { response } = await requireAffiliate();
  if (response) return response;
  const assets = await AffiliateAsset.find({ isActive: true }).sort({ createdAt: -1 }).lean();
  return NextResponse.json({ success: true, assets });
}
