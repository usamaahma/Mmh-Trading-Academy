"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import { Crown, Loader2, Lock, User } from "lucide-react";
import { Alert, cardClass, primaryButton } from "@/components/affiliate/ui";

const field = "w-full bg-[#010409] border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white text-sm outline-none focus:border-cyan-500/50 transition-all font-bold";

export default function AffiliateLoginPage() {
  const { status } = useSession();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const destination = () => {
    const next = new URLSearchParams(window.location.search).get("next");
    return next === "register" ? "/affiliate/register" : "/affiliate/dashboard";
  };

  useEffect(() => {
    if (status === "authenticated") router.replace(destination());
  }, [status, router]);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await signIn("credentials", { username: username.trim().toLowerCase(), password, redirect: false });
    if (res?.error) {
      setError("Invalid username or password");
      setLoading(false);
      return;
    }
    router.replace(destination());
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#010409] flex items-center justify-center px-4 sm:px-6 pt-32 pb-16">
      <div className={`${cardClass} w-full max-w-md p-6 sm:p-10`}>
        <div className="text-center mb-8">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1 text-[9px] font-black uppercase tracking-[0.2em] text-amber-200">
            <Crown size={12} /> Partner Portal
          </div>
          <h1 className="mt-4 text-3xl font-black italic uppercase text-white tracking-tighter">Partner <span className="text-cyan-500">Login</span></h1>
          <p className="mt-2 text-[10px] font-black text-slate-500 uppercase tracking-[0.25em]">Use your MMH account</p>
        </div>

        <form onSubmit={submit} className="space-y-5">
          <Alert>{error}</Alert>
          <div className="relative">
            <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
            <input required value={username} onChange={(e) => setUsername(e.target.value)} className={field} placeholder="Username or email" autoComplete="username" />
          </div>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
            <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} placeholder="Password" autoComplete="current-password" />
          </div>
          <button type="submit" disabled={loading} className={`${primaryButton} w-full py-4`}>
            {loading ? <Loader2 className="animate-spin" size={18} /> : "Enter Dashboard"}
          </button>
        </form>

        <p className="text-center mt-8 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
          Not a partner yet?{" "}
          <Link href="/affiliate/register" className="text-cyan-500 hover:text-white">Apply now</Link>
        </p>
      </div>
    </div>
  );
}
