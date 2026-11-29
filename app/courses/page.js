"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { BookOpen, ChevronRight, Loader2, Lock, Radio, Search, ShoppingCart, Unlock } from "lucide-react";

export default function CoursesPage() {
    const { data: session } = useSession();
    const [catalog, setCatalog] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        fetch("/api/products")
            .then((res) => res.json())
            .then((json) => setCatalog(json.success ? json : { courses: [] }))
            .catch(() => setCatalog({ courses: [] }));
    }, []);

    const isAdmin = session?.user?.role === "ADMIN";
    const owns = (id) => isAdmin || (session?.user?.enrolledCourses || []).map(String).includes(String(id));

    const filteredCourses = (catalog?.courses || []).filter((course) =>
        course.courseName.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (!catalog) return (
        <div className="min-h-screen bg-[#010409] flex flex-col items-center justify-center">
            <Loader2 className="animate-spin text-cyan-500 mb-4" size={40} />
            <p className="text-[10px] font-black uppercase tracking-[0.5em] text-slate-500">Accessing Database...</p>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#010409] text-white pt-32 pb-20 px-4 sm:px-6">
            <div className="max-w-7xl mx-auto">

                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12 border-b border-white/5 pb-8">
                    <div className="space-y-3">
                        <div className="flex items-center gap-3 text-cyan-500 uppercase tracking-[0.4em] text-[9px] font-black">
                            <div className="h-px w-6 bg-cyan-500" />
                            Learning Terminal
                        </div>
                        <h1 className="text-3xl md:text-5xl font-black italic uppercase tracking-tighter leading-none">
                            The MMH <span className="text-cyan-500">Academy</span>
                        </h1>
                    </div>

                    <div className="relative group w-full md:w-72">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-cyan-500 transition-colors" size={14} />
                        <input
                            type="text"
                            placeholder="Search Mentorship..."
                            className="w-full bg-white/5 border border-white/10 p-3 pl-10 rounded-xl outline-none focus:border-cyan-500/50 transition-all font-bold text-[10px]"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {filteredCourses.map((course) => {
                        const owned = owns(course._id);
                        const forSale = course.price > 0;
                        const href = owned || !forSale ? `/courses/${course._id}` : `/checkout?course=${course._id}`;
                        return (
                            <Link
                                href={href}
                                key={course._id}
                                className="group relative bg-[#0D1117] border border-white/5 rounded-[1.5rem] p-5 hover:border-cyan-500/30 transition-all duration-500 flex flex-col justify-between overflow-hidden shadow-xl"
                            >
                                <div className="absolute -top-10 -right-10 w-32 h-32 bg-cyan-500/5 blur-[50px] group-hover:bg-cyan-500/10 transition-all" />

                                <div>
                                    <div className="flex justify-between items-start mb-6">
                                        <div className="p-3 bg-black/40 border border-white/10 rounded-xl text-cyan-500 group-hover:bg-cyan-500 group-hover:text-black transition-all duration-500">
                                            <BookOpen size={18} />
                                        </div>
                                        {course.level ? (
                                            <span className="text-[9px] px-3 py-1 border border-cyan-500/30 text-cyan-400 rounded-full uppercase font-black tracking-widest">
                                                {course.level}
                                            </span>
                                        ) : owned ? (
                                            <Unlock size={14} className="text-green-400" />
                                        ) : (
                                            <Lock size={14} className="text-slate-600" />
                                        )}
                                    </div>

                                    <h2 className="text-xl font-black italic uppercase tracking-tighter text-white mb-3 leading-tight group-hover:text-cyan-400 transition-colors">
                                        {course.courseName}
                                    </h2>

                                    <p className="text-[11px] text-slate-500 font-medium leading-relaxed line-clamp-3">
                                        {course.shortDescription || "Advanced market analysis mentorship for professional traders."}
                                    </p>
                                </div>

                                <div className="mt-8 flex items-center justify-between border-t border-white/5 pt-4">
                                    <span className="text-lg font-black text-white">
                                        {owned ? <span className="text-[10px] uppercase tracking-widest text-green-400">Enrolled</span> : forSale ? `$${course.price}` : ""}
                                    </span>
                                    <span className="flex items-center gap-1 text-[9px] font-black text-cyan-500 uppercase tracking-[0.1em] group-hover:translate-x-1 transition-transform">
                                        {owned ? <>Open <ChevronRight size={12} /></> : forSale ? <><ShoppingCart size={12} /> Enroll now</> : <>View <ChevronRight size={12} /></>}
                                    </span>
                                </div>
                            </Link>
                        );
                    })}
                </div>

                {filteredCourses.length === 0 && (
                    <div className="text-center py-32 border-2 border-dashed border-white/5 rounded-[2rem]">
                        <p className="text-slate-700 font-black uppercase tracking-[0.4em] text-xs italic">NO COURSES FOUND IN TERMINAL</p>
                    </div>
                )}

                {/* Signals plan */}
                {catalog.signals && (
                    <div className="mt-12 flex flex-col gap-6 rounded-[2rem] border border-cyan-500/20 bg-gradient-to-br from-cyan-500/10 via-[#0D1117] to-[#0D1117] p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
                        <div className="flex items-start gap-4">
                            <div className="shrink-0 rounded-2xl bg-cyan-500/10 p-3.5 text-cyan-400"><Radio size={22} /></div>
                            <div>
                                <h2 className="text-xl md:text-2xl font-black uppercase italic text-white">Premium Signals</h2>
                                <p className="mt-1 text-sm text-slate-400">Forex, Stocks & Crypto setups for {catalog.signals.durationDays} days. MMH Elite Signals stay free.</p>
                            </div>
                        </div>
                        <Link href="/checkout?product=signals" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-cyan-500 px-7 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-black transition-all hover:bg-white">
                            ${catalog.signals.price} / month <ChevronRight size={14} />
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}
