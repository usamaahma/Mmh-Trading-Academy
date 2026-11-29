import crypto from "crypto";
import Course from "@/models/Course";
import Order from "@/models/Order";
import User from "@/models/User";
import { PRODUCT_SETTINGS } from "@/lib/affiliateConfig";
import { createCommissionForOrder, reverseCommissionForOrder } from "@/lib/affiliateService";

const DAY_MS = 24 * 60 * 60 * 1000;

export function generateOrderNumber() {
  const date = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  return `MMH-${date}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

/** Product being bought, from checkout params. Returns null if it can't be sold. */
export async function resolveProduct({ productType, courseId }) {
  if (productType === "SIGNALS") {
    return {
      productType: "SIGNALS",
      course: null,
      productName: `MMH Premium Signals (${PRODUCT_SETTINGS.signalsDurationDays} days)`,
      listPrice: PRODUCT_SETTINGS.signalsPrice,
    };
  }
  if (productType === "COURSE" && /^[a-f0-9]{24}$/i.test(String(courseId || ""))) {
    const course = await Course.findById(courseId).select("courseName price isActive").lean();
    if (!course || course.isActive === false || !(course.price > 0)) return null;
    return { productType: "COURSE", course: course._id, productName: course.courseName, listPrice: course.price };
  }
  return null;
}

export function userOwnsProduct(user, product) {
  if (!user || !product) return false;
  if (product.productType === "COURSE") {
    return (user.enrolledCourses || []).some((id) => String(id) === String(product.course));
  }
  return false; // Signals can always be renewed.
}

export function hasActiveSignals(user) {
  if (!user) return false;
  if (user.role === "ADMIN") return true;
  if (user.signalsAccess !== true) return false;
  return !user.signalsExpiresAt || new Date(user.signalsExpiresAt) > new Date();
}

/** Admin approved the payment: give access, then credit the affiliate. */
export async function approveOrder(orderId, adminNote = "") {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, status: "PENDING" },
    { $set: { status: "APPROVED", approvedAt: new Date(), adminNote } },
    { new: true }
  );
  if (!order) return { error: "Order not found or already processed" };

  const user = await User.findById(order.user);
  if (user) {
    if (order.productType === "COURSE" && order.course) {
      await User.updateOne({ _id: user._id }, { $addToSet: { enrolledCourses: order.course } });
    } else if (order.productType === "SIGNALS") {
      // Renewals stack on top of an active subscription. Lifetime access (no expiry) stays lifetime.
      const lifetime = user.signalsAccess === true && !user.signalsExpiresAt;
      if (!lifetime) {
        const currentEnd = user.signalsExpiresAt && new Date(user.signalsExpiresAt) > new Date()
          ? new Date(user.signalsExpiresAt)
          : new Date();
        const accessUntil = new Date(currentEnd.getTime() + PRODUCT_SETTINGS.signalsDurationDays * DAY_MS);
        await User.updateOne({ _id: user._id }, { $set: { signalsAccess: true, signalsExpiresAt: accessUntil } });
        order.accessUntil = accessUntil;
        await order.save();
      }
    }
  }

  const commission = await createCommissionForOrder(order);

  // A customer without a team who bought with a partner's coupon joins that partner's team.
  if (commission && order.affiliate) {
    await User.updateOne(
      { _id: order.user, referredBy: null },
      { $set: { referredBy: order.affiliate, referredAt: new Date() } }
    );
  }
  return { order, commission };
}

export async function rejectOrder(orderId, adminNote = "") {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, status: "PENDING" },
    { $set: { status: "REJECTED", adminNote } },
    { new: true }
  );
  return order ? { order } : { error: "Order not found or already processed" };
}

/** Refund / cancel an approved order: optionally remove access and reverse the commission. */
export async function refundOrder(orderId, { adminNote = "", revokeAccess = true } = {}) {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, status: "APPROVED" },
    { $set: { status: "REFUNDED", refundedAt: new Date(), adminNote } },
    { new: true }
  );
  if (!order) return { error: "Only approved orders can be refunded" };

  if (revokeAccess) {
    if (order.productType === "COURSE" && order.course) {
      await User.updateOne({ _id: order.user }, { $pull: { enrolledCourses: order.course } });
    } else if (order.productType === "SIGNALS" && order.accessUntil) {
      const days = PRODUCT_SETTINGS.signalsDurationDays * DAY_MS;
      const user = await User.findById(order.user).select("signalsExpiresAt");
      if (user?.signalsExpiresAt) {
        user.signalsExpiresAt = new Date(new Date(user.signalsExpiresAt).getTime() - days);
        await user.save();
      }
    }
  }

  const commission = await reverseCommissionForOrder(order._id, adminNote || "Order refunded");
  return { order, commission };
}
