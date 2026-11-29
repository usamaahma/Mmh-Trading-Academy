import mongoose from "mongoose";

const AffiliateProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    promotionChannel: { type: String, default: "", trim: true },
    payoutMethod: { type: String, enum: ["JAZZCASH", "EASYPAISA", "BANK"], default: "JAZZCASH" },
    payoutDetails: {
      accountTitle: { type: String, default: "", trim: true },
      accountNumber: { type: String, default: "", trim: true },
      bankName: { type: String, default: "", trim: true },
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "suspended"],
      default: "pending",
      index: true,
    },
    statusReason: { type: String, default: "" },
    // Generated when the application is approved.
    code: { type: String, lowercase: true, trim: true, unique: true, sparse: true },
    couponCode: { type: String, uppercase: true, trim: true, unique: true, sparse: true },
    isEliteApproved: { type: Boolean, default: false },
    successfulSales: { type: Number, default: 0, min: 0 },
    totalClicks: { type: Number, default: 0 },
    uniqueClicks: { type: Number, default: 0 },
    signupIp: { type: String, default: "" },
    approvedAt: Date,
  },
  { timestamps: true }
);

export default mongoose.models.AffiliateProfile || mongoose.model("AffiliateProfile", AffiliateProfileSchema);
