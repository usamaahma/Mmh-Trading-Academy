import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import AffiliateAsset from "@/models/AffiliateAsset";
import { requireAdmin } from "@/lib/adminAuth";
import { jsonError, readJson } from "@/lib/routeAuth";
import { cleanAsset } from "@/lib/affiliateAssets";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  await dbConnect();
  const assets = await AffiliateAsset.find({}).sort({ createdAt: -1 }).lean();
  return NextResponse.json({ success: true, assets });
}

export async function POST(req) {
  const denied = await requireAdmin();
  if (denied) return denied;
  await dbConnect();
  const data = cleanAsset(await readJson(req));
  if (!data.title) return jsonError("Title is required");
  if (data.type === "banner" && !data.imageUrl) return jsonError("Upload a banner image");
  if (data.type === "copy" && !data.text.trim()) return jsonError("Write the promotional text");
  const asset = await AffiliateAsset.create(data);
  return NextResponse.json({ success: true, asset }, { status: 201 });
}
