import mongoose from "mongoose";
import { CRYPTO_METHOD_KEYS } from "../lib/paymentMethods.js";

const OrderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    productType: { type: String, enum: ["COURSE", "SIGNALS"], required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course" },
    productName: { type: String, required: true },
    listPrice: { type: Number, required: true, min: 0 },
    discountPercent: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "USD" },

    // Referral attribution (coupon wins over the cookie).
    affiliate: { type: mongoose.Schema.Types.ObjectId, ref: "AffiliateProfile", index: true },
    referralCode: { type: String, default: "" },
    couponCode: { type: String, default: "" },
    // TEAM = buyer is in the partner's team (joined via their referral link); the team code is applied automatically.
    referralSource: { type: String, enum: ["", "COUPON", "LINK", "TEAM"], default: "" },
    referralBlockedReason: { type: String, default: "" },
    // Soft warning for the admin (e.g. buyer on the same network as the partner). Does not block.
    referralWarning: { type: String, default: "" },

    // Customers pay in crypto to MMH's wallet; transactionId is the blockchain tx hash.
    paymentMethod: { type: String, enum: CRYPTO_METHOD_KEYS, required: true },
    transactionId: { type: String, required: true, trim: true },
    payerWallet: { type: String, default: "", trim: true },
    payerName: { type: String, default: "", trim: true },
    // Customer's WhatsApp number, used to confirm the payment.
    payerPhone: { type: String, default: "", trim: true },
    screenshotUrl: { type: String, required: true },
    buyerIp: { type: String, default: "" },

    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED", "REFUNDED"],
      default: "PENDING",
      index: true,
    },
    adminNote: { type: String, default: "" },
    approvedAt: Date,
    refundedAt: Date,
    // Signals subscription end date granted by this order.
    accessUntil: Date,
  },
  { timestamps: true }
);

export default mongoose.models.Order || mongoose.model("Order", OrderSchema);
