// models/User.js
import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  email: {
    type: String,
    lowercase: true,
    trim: true,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  },
  password: { type: String, required: true },
  role: {
    type: String,
    enum: ["ADMIN", "STUDENT"],
    default: "STUDENT"
  },
  // 👇 Yeh field add kiya gaya hai courses ki access control karne ke liye
  enrolledCourses: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course" // Yeh "Course" aapke Course model ka naam hona chahiye
    }
  ],
  // Admin grants this per user; without it a student cannot open the signals pages.
  signalsAccess: { type: Boolean, default: false },
  // SELF = user registered from the public signup page; ADMIN = created by an admin.
  signupSource: { type: String, enum: ["ADMIN", "SELF"], default: "ADMIN" },
  // Set when signals are bought (monthly). Empty = no expiry (admin grant or legacy access).
  signalsExpiresAt: { type: Date, default: null },
  // Affiliate whose referral link the user arrived through when signing up.
  referredBy: { type: mongoose.Schema.Types.ObjectId, ref: "AffiliateProfile", default: null },
  referredAt: Date,
  signupIp: { type: String, default: "" },
}, { timestamps: true });

export default mongoose.models.User || mongoose.model("User", UserSchema);