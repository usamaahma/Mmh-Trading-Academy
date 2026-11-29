import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import dbConnect from "@/lib/dbConnect";
import AffiliateProfile from "@/models/AffiliateProfile";
import User from "@/models/User";
import { getClientIp, hashIp } from "@/lib/affiliateService";
import { jsonError, readJson } from "@/lib/routeAuth";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_PATTERN = /^[a-z0-9._-]{3,30}$/;
const METHODS = ["JAZZCASH", "EASYPAISA", "BANK"];

// Partner application. Logged-in users apply with their account; visitors also create an account here.
export async function POST(req) {
  try {
    await dbConnect();
    const body = await readJson(req);
    if (body.website) return NextResponse.json({ success: true }); // honeypot

    const fullName = String(body.fullName || "").trim().slice(0, 80);
    const phone = String(body.phone || "").trim().slice(0, 30);
    const promotionChannel = String(body.promotionChannel || "").trim().slice(0, 300);
    const payoutMethod = String(body.payoutMethod || "").toUpperCase();
    const payoutDetails = {
      accountTitle: String(body.payoutDetails?.accountTitle || "").trim().slice(0, 80),
      accountNumber: String(body.payoutDetails?.accountNumber || "").trim().slice(0, 40),
      bankName: payoutMethod === "BANK" ? String(body.payoutDetails?.bankName || "").trim().slice(0, 80) : "",
    };

    if (fullName.length < 2) return jsonError("Enter your full name");
    if (phone.replace(/\D/g, "").length < 10) return jsonError("Enter a valid phone / WhatsApp number");
    if (!promotionChannel) return jsonError("Tell us where you will promote MMH (a social link or channel)");
    if (!METHODS.includes(payoutMethod)) return jsonError("Choose a payout method");
    if (!body.agreed) return jsonError("Please accept the affiliate terms");

    const session = await getServerSession(authOptions);
    let user;
    let createdAccount = false;
    const ipHash = hashIp(getClientIp(req));

    if (session?.user?.id) {
      user = await User.findById(session.user.id);
      if (!user) return jsonError("Account not found", 401);
    } else {
      const username = String(body.username || "").trim().toLowerCase();
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      if (!USERNAME_PATTERN.test(username)) return jsonError("Username must be 3-30 characters: letters, numbers, dot, dash or underscore");
      if (!EMAIL_PATTERN.test(email)) return jsonError("Enter a valid email address");
      if (password.length < 8) return jsonError("Password must be at least 8 characters");

      const existing = await User.findOne({ $or: [{ username }, { email }] }).select("username").lean();
      if (existing) {
        return jsonError(
          existing.username === username
            ? "That username is taken. If it's yours, log in first and then apply."
            : "That email already has an account. Log in first and then apply.",
          409
        );
      }
      user = await User.create({
        username,
        email,
        password: await bcrypt.hash(password, 12),
        role: "STUDENT",
        enrolledCourses: [],
        signalsAccess: false,
        signupSource: "SELF",
        signupIp: ipHash,
      });
      createdAccount = true;
    }

    if (!user.email) return jsonError("Your account needs an email address. Please contact support.");

    const existingProfile = await AffiliateProfile.findOne({ user: user._id });
    if (existingProfile && existingProfile.status !== "rejected") {
      return jsonError(`You have already applied. Status: ${existingProfile.status}`, 409);
    }

    const profileData = {
      user: user._id,
      fullName,
      email: user.email,
      phone,
      promotionChannel,
      payoutMethod,
      payoutDetails,
      status: "pending",
      statusReason: "",
      signupIp: ipHash,
    };
    const profile = existingProfile
      ? await AffiliateProfile.findByIdAndUpdate(existingProfile._id, profileData, { new: true })
      : await AffiliateProfile.create(profileData);

    return NextResponse.json({
      success: true,
      createdAccount,
      username: user.username,
      message: "Application received! Our team will review it shortly.",
      status: profile.status,
    }, { status: 201 });
  } catch (error) {
    if (error?.code === 11000) return jsonError("You have already applied", 409);
    console.error("Affiliate register error:", error);
    return jsonError("Could not submit your application. Please try again.", 500);
  }
}
