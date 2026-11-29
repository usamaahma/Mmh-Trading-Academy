import mongoose from "mongoose";

const WithdrawalSchema = new mongoose.Schema(
  {
    affiliate: { type: mongoose.Schema.Types.ObjectId, ref: "AffiliateProfile", required: true, index: true },
    amount: { type: Number, required: true },
    method: { type: String, enum: ["JAZZCASH", "EASYPAISA", "BANK"], required: true },
    payoutDetails: {
      accountTitle: String,
      accountNumber: String,
      bankName: String,
    },
    status: { type: String, enum: ["pending", "paid", "rejected"], default: "pending", index: true },
    transactionRef: { type: String, default: "" },
    rejectReason: { type: String, default: "" },
    processedAt: Date,
  },
  { timestamps: true }
);

export default mongoose.models.Withdrawal || mongoose.model("Withdrawal", WithdrawalSchema);
