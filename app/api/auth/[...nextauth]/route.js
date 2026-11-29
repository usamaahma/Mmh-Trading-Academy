import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/User";
import bcrypt from "bcryptjs";

export const authOptions = {
    providers: [
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                username: { label: "Username", type: "text" },
                password: { label: "Password", type: "password" }
            },
            async authorize(credentials) {
                await dbConnect();

                // Login with either username or email
                const identifier = String(credentials?.username || "").trim().toLowerCase();
                if (!identifier || !credentials?.password) throw new Error("Invalid Username or Password");

                const user = await User.findOne({ username: identifier })
                    || await User.findOne({ email: identifier });

                if (!user) throw new Error("Invalid Username or Password");

                const isPasswordCorrect = await bcrypt.compare(credentials.password, user.password);
                if (!isPasswordCorrect) throw new Error("Invalid Username or Password");

                // 👇 Yahan enrolledCourses return karna zaroori hai
                return {
                    id: user._id.toString(),
                    name: user.username,
                    role: user.role,
                    enrolledCourses: user.enrolledCourses || []
                };
            }
        })
    ],
    callbacks: {
        async jwt({ token, user }) {
            // Jab user login karega, user object available hoga
            if (user) {
                token.id = user.id;
                token.role = user.role;
                token.enrolledCourses = user.enrolledCourses;
                token.refreshedAt = Date.now();
                return token;
            }

            // Purchases are approved by an admin while the student is logged in, so refresh
            // course access from the database at most once a minute instead of waiting for re-login.
            if (token?.id && Date.now() - (token.refreshedAt || 0) > 60 * 1000) {
                try {
                    await dbConnect();
                    const fresh = await User.findById(token.id).select("role enrolledCourses").lean();
                    if (fresh) {
                        token.role = fresh.role;
                        token.enrolledCourses = (fresh.enrolledCourses || []).map(String);
                    }
                    token.refreshedAt = Date.now();
                } catch (error) {
                    console.error("Session refresh error:", error);
                }
            }
            return token;
        },
        async session({ session, token }) {
            // Token se data nikal kar session mein daalna
            if (token) {
                session.user.id = token.id;
                session.user.role = token.role;
                session.user.enrolledCourses = token.enrolledCourses;
            }
            return session;
        }
    },
    pages: {
        signIn: "/login",
    },
    session: {
        strategy: "jwt",
        maxAge: 2 * 60 * 60,
    },
    secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };