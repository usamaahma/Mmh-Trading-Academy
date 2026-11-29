import dbConnect from "@/lib/dbConnect";
import { NextResponse } from "next/server";
import Course from "@/models/Course";
import { getCurrentUser, requireAdmin } from "@/lib/adminAuth";
import { visibleCourseFilter } from "@/lib/courseVisibility";

export async function GET(req) {
  try {
    await dbConnect();

    // Navbar menu: every visitor sees all course names (locked ones show a lock icon).
    // Only names and IDs are exposed; course content stays protected.
    // Hidden courses only show for admins and students already enrolled in them.
    if (req?.nextUrl?.searchParams.get("scope") === "menu") {
      const viewer = await getCurrentUser();
      const menuCourses = await Course.find(visibleCourseFilter(viewer?.user)).select("courseName _id").sort({ createdAt: -1 }).lean();
      return NextResponse.json({ success: true, data: menuCourses });
    }

    // 1. Session check karein (lekin block nahi karna guest ko)
    const currentUser = await getCurrentUser();

    // Case A: GUEST (Login nahi hai) -> Navbar ke liye sirf Names aur IDs bhej do
    if (!currentUser) {
      const publicCourses = await Course.find(visibleCourseFilter(null)).select("courseName _id").sort({ createdAt: -1 });
      return NextResponse.json({ success: true, data: publicCourses, isGuest: true });
    }

    // Case B: ADMIN -> Saare courses ka full data bhej do
    if (currentUser.user.role === "ADMIN") {
      const allCourses = await Course.find({}).sort({ createdAt: -1 });
      return NextResponse.json({ success: true, data: allCourses });
    }

    // Case C: STUDENT -> Sirf wahi courses jo khariday hain
    const enrolledFilter = {
      _id: { $in: currentUser.user.enrolledCourses || [] }
    };
    const studentCourses = await Course.find(enrolledFilter).sort({ createdAt: -1 });

    return NextResponse.json({ success: true, data: studentCourses });

  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

// POST Method (Admin security ke sath same rahega)
export async function POST(req) {
  try {
    await dbConnect();
    const denied = await requireAdmin();
    if (denied) return denied;

    const body = await req.json();
    if (!body.courseName) {
      return NextResponse.json({ success: false, message: "Course Name is required" }, { status: 400 });
    }

    const newCourse = new Course(body);
    await newCourse.save();

    return NextResponse.json({ success: true, data: newCourse }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}