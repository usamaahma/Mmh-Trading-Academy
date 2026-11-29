import mongoose from "mongoose";

// A ledger entry. `type: "sale"` is a commission from one order; `type: "adjustment"` is a
// negative clawback created when an order is refunded after its commission was already paid out.
const CommissionSchema = new mongoose.Schema(
  {
    affiliate: { type: mongoose.Schema.Types.ObjectId, ref: "AffiliateProfile", required: true, index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
    type: { type: String, enum: ["sale", "adjustment"], default: "sale" },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    productName: { type: String, default: "" },
    orderAmount: { type: Number, default: 0 },
    rate: { type: Number, default: 0 },
    amount: { type: Number, required: true },
    tierKey: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "approved", "paid", "rejected", "reversed"],
      default: "pending",
      index: true,
    },
    holdUntil: Date,
    withdrawal: { type: mongoose.Schema.Types.ObjectId, ref: "Withdrawal", default: null },
    note: { type: String, default: "" },
    // Whether this sale counted toward the affiliate's successfulSales (so reversals undo it exactly once).
    countedAsSale: { type: Boolean, default: false },
    paidAt: Date,
  },
  { timestamps: true }
);

// One commission per order, ever.
CommissionSchema.index(
  { order: 1 },
  { unique: true, partialFilterExpression: { type: "sale" } }
);

export default mongoose.models.Commission || mongoose.model("Commission", CommissionSchema);
