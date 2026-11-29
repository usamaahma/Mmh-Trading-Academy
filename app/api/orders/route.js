import { NextResponse } from "next/server";
import Order from "@/models/Order";
import {
  ADMIN_WHATSAPP_NUMBER, PAYMENT_VERIFY_MINUTES, PRODUCT_SETTINGS, REFERRAL_COOKIE, getPaymentAccounts,
} from "@/lib/affiliateConfig";
import { applyReferralDiscount, detectSameNetwork, getClientIp, hashIp, resolveReferral } from "@/lib/affiliateService";
import { generateOrderNumber, resolveProduct, userOwnsProduct } from "@/lib/orderService";
import { verifyPaymentMessage, whatsappLink } from "@/lib/paymentMethods";
import { jsonError, readJson, requireUser } from "@/lib/routeAuth";

// USDT transaction hashes on Tron, BSC and Ethereum are 64 hex characters (BSC/Ethereum with a 0x prefix).
const TX_HASH = /^(0x)?[a-f0-9]{64}$/;
const CLOUDINARY_URL = /^https:\/\/res\.cloudinary\.com\/[^\s]+$/;

// The logged-in customer's orders.
export async function GET() {
  const { user, response } = await requireUser();
  if (response) return response;
  const orders = await Order.find({ user: user._id })
    .select("-buyerIp -referralBlockedReason -referralWarning")
    .sort({ createdAt: -1 })
    .lean();
  return NextResponse.json({
    success: true,
    orders,
    username: user.username,
    whatsappNumber: ADMIN_WHATSAPP_NUMBER,
    verifyMinutes: PAYMENT_VERIFY_MINUTES,
  });
}

// Submit a manual payment (screenshot + transaction ID) for admin verification.
export async function POST(req) {
  try {
    const { user, response } = await requireUser();
    if (response) return response;
    const body = await readJson(req);

    const product = await resolveProduct({ productType: body.productType, courseId: body.courseId });
    if (!product) return jsonError("This product is not available for purchase", 404);
    if (userOwnsProduct(user, product)) return jsonError("You already have access to this course", 409);

    const paymentMethod = String(body.paymentMethod || "").toUpperCase();
    const transactionId = String(body.transactionId || "").trim().toLowerCase();
    const payerWallet = String(body.payerWallet || "").trim().slice(0, 120);
    const payerName = String(body.payerName || "").trim().slice(0, 80);
    const payerPhone = String(body.payerPhone || "").trim().slice(0, 30);
    const screenshotUrl = String(body.screenshotUrl || "").trim();

    if (!getPaymentAccounts().some((account) => account.method === paymentMethod)) {
      return jsonError("Choose a crypto payment method");
    }
    if (!TX_HASH.test(transactionId)) {
      return jsonError("Enter the full transaction hash (TxID) from your wallet or exchange");
    }
    if (payerPhone.replace(/\D/g, "").length < 10) {
      return jsonError("Enter your WhatsApp number so we can confirm your payment");
    }
    if (!CLOUDINARY_URL.test(screenshotUrl)) return jsonError("Upload a screenshot of your payment");

    const duplicateTxn = await Order.exists({ transactionId, status: { $ne: "REJECTED" } });
    if (duplicateTxn) return jsonError("This transaction hash was already submitted", 409);

    const pendingSame = await Order.findOne({
      user: user._id,
      productType: product.productType,
      course: product.course || null,
      status: "PENDING",
    }).select("orderNumber").lean();
    if (pendingSame) {
      return jsonError(`You already have a pending order (${pendingSame.orderNumber}) for this. Please wait for verification.`, 409);
    }

    const buyerIp = getClientIp(req);
    const referral = await resolveReferral({
      // Coupon codes are not used by customers: the discount comes from the team / referral link only.
      couponCode: "",
      cookieCode: req.cookies.get(REFERRAL_COOKIE)?.value,
      buyer: user,
      buyerIp,
      payerPhone,
    });
    // A wrong coupon blocks the order, except for team members: their team code is used instead.
    if (referral.couponError && !referral.blockedReason && referral.source !== "TEAM") return jsonError(referral.couponError);

    const pricing = applyReferralDiscount(product.listPrice, Boolean(referral.affiliate));

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: user._id,
      productType: product.productType,
      course: product.course || undefined,
      productName: product.productName,
      listPrice: product.listPrice,
      ...pricing,
      currency: PRODUCT_SETTINGS.currency,
      affiliate: referral.affiliate?._id,
      referralCode: referral.affiliate?.code || "",
      couponCode: referral.coupon || "",
      referralSource: referral.source,
      referralBlockedReason: referral.blockedReason,
      referralWarning: referral.affiliate ? await detectSameNetwork(referral.affiliate, { buyer: user, buyerIp }) : "",
      paymentMethod,
      transactionId,
      payerWallet,
      payerName,
      payerPhone,
      screenshotUrl,
      buyerIp: hashIp(buyerIp),
    });

    return NextResponse.json({
      success: true,
      message: "Payment submitted. We will verify it and unlock your access shortly.",
      order: {
        _id: order._id,
        orderNumber: order.orderNumber,
        productName: order.productName,
        amount: order.amount,
        paymentMethod: order.paymentMethod,
        transactionId: order.transactionId,
        status: order.status,
        createdAt: order.createdAt,
      },
      verifyMinutes: PAYMENT_VERIFY_MINUTES,
      // Pre-filled WhatsApp message so the customer can ask for faster verification in one tap.
      whatsappUrl: whatsappLink(ADMIN_WHATSAPP_NUMBER, verifyPaymentMessage({ ...order.toObject(), username: user.username })),
    }, { status: 201 });
  } catch (error) {
    console.error("Order create error:", error);
    return jsonError("Could not submit your order. Please try again.", 500);
  }
}
