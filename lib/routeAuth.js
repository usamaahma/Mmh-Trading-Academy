import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/User";
import AffiliateProfile from "@/models/AffiliateProfile";

export const jsonError = (error, status = 400) => NextResponse.json({ success: false, error }, { status });

/** Logged-in user document, or a 401 response. */
export async function requireUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return { response: jsonError("Please log in first", 401) };
  await dbConnect();
  const user = await User.findById(session.user.id).select("-password");
  if (!user) return { response: jsonError("Account not found", 401) };
  return { user };
}

/** Logged-in user's affiliate profile. With `approvedOnly`, pending/rejected partners get a 403. */
export async function requireAffiliate({ approvedOnly = true } = {}) {
  const { user, response } = await requireUser();
  if (response) return { response };
  const affiliate = await AffiliateProfile.findOne({ user: user._id });
  if (!affiliate) return { response: jsonError("You are not registered as a partner yet", 404) };
  if (approvedOnly && affiliate.status !== "approved") {
    return { response: jsonError(`Your partner account is ${affiliate.status}`, 403) };
  }
  return { user, affiliate };
}

export async function readJson(req) {
  return req.json().catch(() => ({}));
}
