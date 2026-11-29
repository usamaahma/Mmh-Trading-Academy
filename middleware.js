import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
    function middleware(req) {
        const token = req.nextauth.token;
        const { pathname } = req.nextUrl;

        // 1. Admin Protection
        // Agar /admin par ja raha hai aur role ADMIN nahi hai toh block
        if (pathname.startsWith("/admin") && token?.role !== "ADMIN") {
            return NextResponse.redirect(new URL("/", req.url));
        }

        // 2. Specific Course Protection
        // Sirf /courses/:id ko check karega
        if (pathname.startsWith("/courses/") && pathname !== "/courses") {
            // Agar Admin hai toh allow karein
            if (token?.role === "ADMIN") return NextResponse.next();

            const pathSegments = pathname.split("/"); 
            const courseId = pathSegments[2]; 

            // Check access
            const hasAccess = token?.enrolledCourses?.includes(courseId);

            if (!hasAccess) {
                // Course access nahi hai toh checkout par bhej do
                return NextResponse.redirect(new URL(`/checkout?course=${courseId}`, req.url));
            }
        }

        // 3. Signals & Calculator
        // Yahan humne koi extra check nahi lagaya, 
        // Matlab agar user logged in hai (jo niche authorized callback check kar raha hai),
        // Toh wo in pages ko dekh sakta hai.
        return NextResponse.next();
    },
    {
        secret: process.env.NEXTAUTH_SECRET,
        pages: {
            signIn: "/login",
        },
        callbacks: {
            // !!token ka matlab hai user logged in hona chahiye bas.
            // Signals, Calculator aur Courses sab ke liye login zaroori hai.
            // Course pages run the check above even for guests, so a locked course opens its
            // checkout form (which handles sign-up) instead of the login page.
            authorized: ({ token, req }) => !!token || req.nextUrl.pathname.startsWith("/courses/"),
        },
    }
);

export const config = {
    // Ye middleware in paths par trigger hoga
    matcher: [
        "/admin/:path*", 
        // :path+ = only /courses/<id>; the /courses list itself is public.
        "/courses/:path+",
        // /signals is not listed: the page itself sends visitors without access to the
        // signals checkout (which handles sign-up), and the signals API stays protected.
        "/Lot-size-calculator",
        "/orders",
        "/affiliate/dashboard",
        "/affiliate/commissions",
        "/affiliate/withdrawals",
    ],
};