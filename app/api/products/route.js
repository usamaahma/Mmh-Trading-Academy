import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Course from "@/models/Course";
import { getCurrentUser } from "@/lib/adminAuth";
import { visibleCourseFilter } from "@/lib/courseVisibility";
import {
  ADMIN_WHATSAPP_NUMBER, AFFILIATE_SETTINGS, PAYMENT_VERIFY_MINUTES, PRODUCT_SETTINGS, getPaymentAccounts,
} from "@/lib/affiliateConfig";

// Public catalogue: course names/prices (no content), the signals plan and where to pay.
export async function GET() {
  try {
    await dbConnect();
    const viewer = await getCurrentUser();
    const courses = await Course.find(visibleCourseFilter(viewer?.user))
      .select("courseName shortDescription price level isActive")
      .sort({ price: 1, createdAt: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      // Hidden courses (shown only to enrolled students/admins) are never for sale.
      courses: courses.map((course) => ({
        ...course,
        _id: String(course._id),
        price: course.isActive === false ? 0 : course.price,
      })),
      signals: {
        name: "MMH Premium Signals",
        price: PRODUCT_SETTINGS.signalsPrice,
        durationDays: PRODUCT_SETTINGS.signalsDurationDays,
      },
      whatsappNumber: ADMIN_WHATSAPP_NUMBER,
      verifyMinutes: PAYMENT_VERIFY_MINUTES,
      referralDiscountPercent: AFFILIATE_SETTINGS.referralDiscountPercent,
      paymentAccounts: getPaymentAccounts(),
    });
  } catch (error) {
    console.error("Products error:", error);
    return NextResponse.json({ success: false, error: "Could not load products" }, { status: 500 });
  }
}
