import mongoose from "mongoose";

const ReferralClickSchema = new mongoose.Schema(
  {
    affiliate: { type: mongoose.Schema.Types.ObjectId, ref: "AffiliateProfile", required: true, index: true },
    code: { type: String, required: true },
    visitorId: { type: String, default: "" },
    ipHash: { type: String, default: "" },
    userAgent: { type: String, default: "" },
    landingPath: { type: String, default: "/" },
    referer: { type: String, default: "" },
    // First click from this visitor for this affiliate within 24 hours.
    isUnique: { type: Boolean, default: true },
  },
  { timestamps: true }
);

ReferralClickSchema.index({ affiliate: 1, visitorId: 1, createdAt: -1 });

export default mongoose.models.ReferralClick || mongoose.model("ReferralClick", ReferralClickSchema);
