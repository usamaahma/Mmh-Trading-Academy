import mongoose from "mongoose";

const AffiliateAssetSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    type: { type: String, enum: ["banner", "copy"], default: "banner" },
    imageUrl: { type: String, default: "" },
    size: { type: String, default: "" },
    text: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.AffiliateAsset || mongoose.model("AffiliateAsset", AffiliateAssetSchema);
