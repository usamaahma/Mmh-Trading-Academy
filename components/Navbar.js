"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import {
  Phone,
  Mail,
  ChevronDown,
  Calculator,
  Zap,
  ChevronRight,
  Gift,
  Menu,
  X,
  LogOut,
  User as UserIcon,
  Lock,
  Bell,
  Crown,
  Handshake,
  ShoppingBag,
  LayoutDashboard,
  BarChart3,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import Image from "next/image";

export default function Navbar() {
  const { data: session, status } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [courses, setCourses] = useState([]);
  const [coursesLoaded, setCoursesLoaded] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsOwnerId, setNotificationsOwnerId] = useState(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const ADMIN_WHATSAPP = "https://wa.me/966549357534";

  // 1. Fetch Courses
  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const res = await fetch("/api/course?scope=menu");
        const json = await res.json();
        if (json.success) {
          setCourses(json.data);
        }
      } catch (err) {
        console.error("Navbar courses fetch error:", err);
      } finally {
        setCoursesLoaded(true);
      }
    };
    fetchCourses();
  }, [status]);

  useEffect(() => {
    if (status !== "authenticated") return;

    let active = true;
    const loadNotifications = async () => {
      try {
        const res = await fetch("/api/notifications", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (active) {
          setNotifications(data.notifications || []);
          setUnreadCount(data.unreadCount || 0);
          setNotificationsOwnerId(session.user.id);
        }
      } catch (error) {
        console.error("Notification fetch error:", error);
      }
    };

    loadNotifications();
    const intervalId = setInterval(loadNotifications, 30000);
    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [status, session?.user?.id]);

  const markNotificationRead = (notificationId) => {
    setNotifications((current) => current.map((notification) =>
      notification._id === notificationId
        ? { ...notification, readAt: new Date().toISOString() }
        : notification
    ));
    setUnreadCount((count) => Math.max(0, count - 1));
    fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notificationId }),
    }).catch((error) => console.error("Notification update error:", error));
  };

  // 2. Course Access Logic: locked courses go to checkout (it handles login/signup too).
  const handleCourseClick = (e, courseId) => {
    if (session?.user?.role === "ADMIN") return;

    const isEnrolled = session?.user?.enrolledCourses?.includes(courseId);
    if (!isEnrolled) {
      e.preventDefault();
      window.location.assign(`/checkout?course=${courseId}`);
    }
  };

  // 3. Scroll Effect
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // 4. Prevent Scroll when Mobile Menu Open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
  }, [isOpen]);

  const toggleDropdown = (name) => {
    setActiveDropdown(activeDropdown === name ? null : name);
  };

  const signalCategories = [
    {
      name: "Forex",
      slug: "forex",
      sub: [
        { label: "Scalping", strategy: "SCALPING" },
        { label: "Long Term", strategy: "LONG_TERM" },
        { label: "Results", strategy: "RESULTS" },
        { label: "MMH Elite Signals", strategy: "ELITE_SIGNALS" }
      ]
    },
    {
      name: "Stocks",
      slug: "stocks",
      sub: [
        { label: "Intraday", strategy: "INTRADAY" },
        { label: "Swing Trading", strategy: "SWING" },
        { label: "Analysis", strategy: "ANALYSIS" }
      ]
    },
    {
      name: "Crypto",
      slug: "crypto",
      sub: [
        { label: "Spot", strategy: "SPOT" },
        { label: "Futures", strategy: "FUTURE" },
      ]
    },
  ];

  const visibleNotifications = notificationsOwnerId === session?.user?.id ? notifications : [];
  const visibleUnreadCount = notificationsOwnerId === session?.user?.id ? unreadCount : 0;

  return (
    <div className="fixed top-0 left-0 w-full z-[100]">
      {/* --- TOP PROMO BANNER --- */}
      <div className="bg-cyan-500 py-1.5 px-4 shadow-lg relative z-[110]">
        <div className="flex items-center justify-center gap-2 sm:gap-3 text-black text-center font-black uppercase tracking-[0.12em] sm:tracking-[0.2em] text-[9px] md:text-[10px] whitespace-nowrap">
          <Gift size={14} className="animate-bounce shrink-0" />
          <span className="hidden sm:inline">Institutional Protocol:</span> <span className="underline">50% Discount</span>
          <Link href="/offers" className="bg-black text-white px-2 py-0.5 rounded text-[8px] ml-1 sm:ml-2 uppercase">Claim</Link>
        </div>
      </div>

      <nav className={`transition-all duration-300 border-b ${scrolled || isOpen ? "bg-[#010409]/95 backdrop-blur-xl border-cyan-500/20" : "bg-transparent border-transparent"}`}>
        <div className="max-w-[1400px] mx-auto flex items-center justify-between gap-6 px-4 lg:px-10 py-4">

          {/* LOGO */}
          <Link href="/" className="flex items-center shrink-0 z-[110]">
            <Image
              src="/mmhlogo.png"
              alt="MMH Trading Academy"
              width={120}
              height={80}
              className="object-contain h-auto w-[90px] md:w-[120px]"
              priority
            />
          </Link>

          {/* --- DESKTOP NAVIGATION --- */}
          <ul className="hidden xl:flex items-center gap-7 whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
            {/* Public: no login needed */}
            <Link
              href="/elite-signals"
              className="relative flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-300/50 bg-gradient-to-r from-amber-300/20 to-cyan-400/20 px-3.5 py-1.5 font-black text-amber-200 shadow-[0_0_18px_rgba(252,211,77,0.25)] transition-all hover:from-amber-300 hover:to-cyan-400 hover:text-black"
            >
              <span className="absolute -right-0.5 -top-0.5 flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-green-400" />
              </span>
              <Crown size={12} /> MMH Elite Signals
            </Link>

            {/* Signals Dropdown (Accessible to all logged in users) */}
            <li className="relative group py-2 cursor-pointer hover:text-cyan-400 transition-all">
              <span className="flex items-center gap-1">Signals <ChevronDown size={12} className="group-hover:rotate-180 transition-transform" /></span>
              <div className="absolute top-full left-0 pt-4 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 translate-y-2 group-hover:translate-y-0">
                <div className="bg-[#0D1117] border border-white/10 p-2 rounded-xl w-52 shadow-2xl">
                  {signalCategories.map((cat) => (
                    <div key={cat.name} className="group/sub relative">
                      <Link href={`/signals/${cat.slug}`} prefetch={false} className="flex items-center justify-between p-2.5 hover:bg-cyan-500/10 hover:text-cyan-400 rounded-lg transition-colors">
                        <span>{cat.name}</span>
                        <ChevronRight size={12} className="opacity-40" />
                      </Link>
                      <div className="absolute left-full top-0 ml-2 opacity-0 invisible group-hover/sub:opacity-100 group-hover/sub:visible transition-all duration-200 translate-x-1 group-hover/sub:translate-x-0">
                        <div className="bg-[#161B22] border border-white/10 p-2 rounded-xl w-44 shadow-2xl">
                          {cat.sub.map((s) => (
                            <Link key={s.label} href={`/signals/${cat.slug}?strategy=${s.strategy}`} prefetch={false} className="block p-2 text-[9px] text-slate-400 hover:text-cyan-400 hover:bg-white/5 rounded-md transition-colors">{s.label}</Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </li>

            <Link href="/results" className="hover:text-cyan-400 transition-colors uppercase">Results</Link>
            <Link href="/brokers" className="hover:text-cyan-400 transition-colors uppercase">Brokers</Link>

            {/* Courses Dropdown (Restricted Access) */}
            <li className="relative group py-2 cursor-pointer hover:text-cyan-400 transition-all">
              <div className="flex items-center gap-1">
                <Link href="/courses" className="hover:text-cyan-400 transition-colors">Courses</Link>
                <ChevronDown size={12} className="group-hover:rotate-180 transition-transform" />
              </div>
              <div className="absolute top-full left-0 pt-4 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 translate-y-2 group-hover:translate-y-0">
                <div className="bg-[#0D1117] border border-white/10 p-2 rounded-xl min-w-[220px] shadow-2xl overflow-hidden">
                  {courses.length > 0 ? (
                    courses.map((course) => {
                      const hasAccess = session?.user?.role === "ADMIN" || session?.user?.enrolledCourses?.includes(course._id);
                      return (
                        <Link 
                          key={course._id} 
                          href={`/courses/${course._id}`} 
                          onClick={(e) => handleCourseClick(e, course._id, course.courseName)}
                          className="flex items-center justify-between p-3 hover:bg-white/5 rounded-lg transition group/item"
                        >
                          <span className="text-[9px] text-slate-400 group-hover/item:text-cyan-400 uppercase font-black tracking-widest">
                            {course.courseName}
                          </span>
                          {!hasAccess && (
                            <Lock size={10} className="text-slate-700 group-hover/item:text-cyan-500/40" />
                          )}
                        </Link>
                      );
                    })
                  ) : coursesLoaded ? (
                    <p className="p-4 text-[8px] text-slate-600 font-black uppercase tracking-widest text-center">No Courses Available</p>
                  ) : (
                    <p className="p-4 text-[8px] text-slate-600 animate-pulse font-black uppercase tracking-widest text-center">Initialising Data...</p>
                  )}
                </div>
              </div>
            </li>

            <Link href="/offers" className="text-cyan-400 font-black flex items-center gap-1 uppercase italic">
              <Zap size={12} fill="currentColor" /> Offers
            </Link>

            {/* More: secondary links grouped to keep the bar clean */}
            <li className="relative group py-2 cursor-pointer hover:text-cyan-400 transition-all">
              <span className="flex items-center gap-1">More <ChevronDown size={12} className="group-hover:rotate-180 transition-transform" /></span>
              <div className="absolute top-full right-0 pt-4 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 translate-y-2 group-hover:translate-y-0">
                <div className="bg-[#0D1117] border border-white/10 p-2 rounded-xl w-56 shadow-2xl">
                  {session?.user?.role === "ADMIN" && (
                    <Link href="/admin" className="flex items-center gap-2.5 p-2.5 rounded-lg text-orange-400 hover:bg-orange-500/10 transition-colors">
                      <LayoutDashboard size={14} /> Admin Panel
                    </Link>
                  )}
                  <Link href="/analysis" className="flex items-center gap-2.5 p-2.5 rounded-lg hover:bg-cyan-500/10 hover:text-cyan-400 transition-colors">
                    <BarChart3 size={14} className="text-cyan-500" /> Market Analysis
                  </Link>
                  <Link href="/Lot-size-calculator" className="flex items-center gap-2.5 p-2.5 rounded-lg hover:bg-cyan-500/10 hover:text-cyan-400 transition-colors">
                    <Calculator size={14} className="text-cyan-500" /> Risk Calculator
                  </Link>
                  <div className="my-1.5 border-t border-white/5" />
                  <Link href="/affiliate-program" className="flex items-center gap-2.5 p-2.5 rounded-lg text-amber-200 hover:bg-amber-300/10 transition-colors">
                    <Handshake size={14} className="text-amber-300" /> Partner Program
                  </Link>
                  {status === "authenticated" && (
                    <Link href="/affiliate/dashboard" className="flex items-center gap-2.5 p-2.5 rounded-lg hover:bg-cyan-500/10 hover:text-cyan-400 transition-colors">
                      <Crown size={14} className="text-amber-300" /> Partner Dashboard
                    </Link>
                  )}
                </div>
              </div>
            </li>
          </ul>

          {/* --- RIGHT ACTIONS --- */}
          <div className="flex shrink-0 items-center gap-3">
            {status === "authenticated" && (
              <div className="relative z-[130]">
                <button
                  type="button"
                  aria-label={`Notifications${visibleUnreadCount ? `, ${visibleUnreadCount} unread` : ""}`}
                  aria-expanded={notificationsOpen}
                  onClick={() => setNotificationsOpen((open) => !open)}
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white transition-colors hover:border-cyan-500/40 hover:text-cyan-400"
                >
                  <Bell size={18} />
                  {visibleUnreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-black text-white">
                      {visibleUnreadCount > 9 ? "9+" : visibleUnreadCount}
                    </span>
                  )}
                </button>

                {notificationsOpen && (
                  <section className="absolute right-0 top-full mt-3 w-[min(92vw,24rem)] overflow-hidden rounded-2xl border border-white/10 bg-[#0D1117] shadow-2xl">
                    <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                      <h2 className="text-sm font-black uppercase tracking-wider text-white">Notifications</h2>
                      {visibleUnreadCount > 0 && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                          {visibleUnreadCount} new
                        </span>
                      )}
                    </div>
                    <div className="max-h-[min(65vh,28rem)] overflow-y-auto">
                      {visibleNotifications.length === 0 ? (
                        <p className="px-4 py-8 text-center text-xs text-slate-500">You&apos;re all caught up.</p>
                      ) : visibleNotifications.map((notification) => {
                        const signal = notification.signal;
                        if (!signal) {
                          return (
                            <div key={notification._id} className="border-b border-white/5 px-4 py-4 text-xs text-slate-500">
                              This signal is no longer available.
                            </div>
                          );
                        }

                        const signalHref = `/signals/${signal.category.toLowerCase()}?strategy=${encodeURIComponent(signal.strategy)}&signal=${signal._id}`;
                        return (
                          <Link
                            key={notification._id}
                            href={signalHref}
                            prefetch={false}
                            onClick={() => {
                              setNotificationsOpen(false);
                              setIsOpen(false);
                              if (!notification.readAt) markNotificationRead(notification._id);
                            }}
                            className={`flex items-start gap-3 border-b border-white/5 px-4 py-4 transition-colors hover:bg-white/5 ${notification.readAt ? "" : "bg-cyan-500/[0.06]"}`}
                          >
                            <span className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${notification.readAt ? "bg-white/5 text-slate-500" : "bg-cyan-500/10 text-cyan-400"}`}>
                              <Bell size={15} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-xs leading-relaxed text-slate-300">
                                Admin added a signal: <strong className="text-white">{signal.heading || signal.pair}</strong>
                              </span>
                              <span className="mt-1 block text-[10px] font-bold uppercase tracking-wider text-cyan-500">
                                {signal.pair} · {signal.category}
                              </span>
                              <span className="mt-1 block text-[10px] text-slate-600">
                                {new Date(notification.createdAt).toLocaleString()}
                              </span>
                            </span>
                            {!notification.readAt && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-cyan-400" />}
                          </Link>
                        );
                      })}
                    </div>
                  </section>
                )}
              </div>
            )}

            {status === "authenticated" && (
              <Link
                href="/orders"
                title="My Orders"
                aria-label="My Orders"
                className="hidden sm:flex items-center justify-center bg-white/5 border border-white/10 text-cyan-400 p-2.5 rounded-xl hover:bg-cyan-500 hover:text-black transition-all"
              >
                <ShoppingBag size={14} />
              </Link>
            )}

            {status === "authenticated" ? (
              <button
                onClick={() => signOut()}
                className="hidden sm:flex items-center gap-2 bg-white/5 border border-white/10 text-white px-5 py-2.5 rounded-xl font-black text-[9px] uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all group shadow-2xl"
              >
                <LogOut size={14} className="text-red-500 group-hover:text-white transition-colors" />
                Logout
              </button>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link href="/login" className="bg-cyan-500 text-black px-6 py-2.5 rounded-xl font-black text-[9px] uppercase tracking-widest hover:bg-white transition-all shadow-lg shadow-cyan-500/20">
                  Login
                </Link>
                <Link href="/signup" className="bg-white/5 border border-white/10 text-white px-5 py-2.5 rounded-xl font-black text-[9px] uppercase tracking-widest hover:bg-white hover:text-black transition-all">
                  Sign Up
                </Link>
              </div>
            )}

            <button onClick={() => setIsOpen(!isOpen)} className="xl:hidden text-white z-[120] p-2 outline-none">
              {isOpen ? <X size={28} className="text-cyan-500" /> : <Menu size={28} />}
            </button>
          </div>
        </div>

        {/* --- MOBILE MENU OVERLAY --- */}
        <div className={`fixed inset-0 h-screen w-full bg-[#010409] z-[105] transition-all duration-500 ease-in-out ${isOpen ? "opacity-100 translate-x-0" : "opacity-0 translate-x-full pointer-events-none"} xl:hidden`}>
          <div className="flex flex-col h-full pt-32 px-6 pb-10 overflow-y-auto scrollbar-hide">
            
            {session && (
              <div className="flex items-center gap-4 bg-white/5 p-4 rounded-3xl mb-8 border border-white/10 shadow-2xl">
                <div className="bg-cyan-500 p-3 rounded-2xl text-black shadow-lg shrink-0"><UserIcon size={22} /></div>
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">{session.user.role || 'Member'}</p>
                  <p className="text-sm text-white font-semibold break-all">{session.user.username || session.user.name}</p>
                </div>
              </div>
            )}

            <Link
              href="/elite-signals"
              onClick={() => setIsOpen(false)}
              className="mb-4 flex items-center justify-between gap-3 rounded-3xl border border-amber-300/40 bg-gradient-to-r from-amber-300/15 to-cyan-400/15 p-5 shadow-[0_0_30px_rgba(252,211,77,0.12)]"
            >
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.2em] text-green-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse" /> Live · Free access
                </span>
                <span className="mt-1 block text-xl font-black uppercase italic text-white">MMH Elite Signals</span>
              </span>
              <Crown size={26} className="shrink-0 text-amber-300" />
            </Link>

            <div className="flex flex-col space-y-1">
              <div className="border-b border-white/5">
                <button onClick={() => toggleDropdown('courses')} className="w-full flex items-center justify-between text-white font-black uppercase text-xl italic py-5">
                  Academy Courses <ChevronDown size={20} className={`text-cyan-500 transition-transform duration-300 ${activeDropdown === 'courses' ? "rotate-180" : ""}`} />
                </button>
                {activeDropdown === 'courses' && (
                  <div className="grid grid-cols-1 gap-1 py-4 pl-4 border-l-2 border-cyan-500/20 mb-4 animate-in slide-in-from-top-2">
                    {courses.map(course => {
                      const hasAccess = session?.user?.role === "ADMIN" || session?.user?.enrolledCourses?.includes(course._id);
                      return (
                        <Link 
                          key={course._id} 
                          href={`/courses/${course._id}`} 
                          onClick={(e) => { setIsOpen(false); handleCourseClick(e, course._id, course.courseName); }} 
                          className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase py-3 hover:text-cyan-400 transition-colors"
                        >
                          {course.courseName}
                          {!hasAccess && <Lock size={12} className="text-slate-800" />}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>

              <Link href="/signals/forex" prefetch={false} onClick={() => setIsOpen(false)} className="py-5 border-b border-white/5 text-white font-black uppercase text-xl italic">Signals Protocol</Link>
              <Link href="/results" onClick={() => setIsOpen(false)} className="py-5 border-b border-white/5 text-white font-black uppercase text-xl italic">Performance</Link>
              <Link href="/analysis" onClick={() => setIsOpen(false)} className="py-5 border-b border-white/5 text-white font-black uppercase text-xl italic">Market Analysis</Link>
              <Link href="/brokers" onClick={() => setIsOpen(false)} className="py-5 border-b border-white/5 text-white font-black uppercase text-xl italic">Trusted Brokers</Link>
              <Link href="/Lot-size-calculator" onClick={() => setIsOpen(false)} className="py-5 border-b border-white/5 text-white font-black uppercase text-xl italic flex items-center justify-between">Risk Calculator <Calculator size={22} className="text-cyan-500" /></Link>
              <Link href="/offers" onClick={() => setIsOpen(false)} className="py-5 border-b border-white/5 text-cyan-400 font-black uppercase text-xl italic flex items-center justify-between">Special Offers <Zap size={22} fill="currentColor" /></Link>
              <Link href="/affiliate-program" onClick={() => setIsOpen(false)} className="py-5 border-b border-white/5 text-amber-200 font-black uppercase text-xl italic flex items-center justify-between">Partner Program <Handshake size={22} /></Link>
              {status === "authenticated" && (
                <>
                  <Link href="/orders" onClick={() => setIsOpen(false)} className="py-5 border-b border-white/5 text-white font-black uppercase text-xl italic flex items-center justify-between">My Orders <ShoppingBag size={22} className="text-cyan-500" /></Link>
                  <Link href="/affiliate/dashboard" onClick={() => setIsOpen(false)} className="py-5 border-b border-white/5 text-white font-black uppercase text-xl italic flex items-center justify-between">Partner Dashboard <Crown size={22} className="text-amber-300" /></Link>
                </>
              )}
            </div>

            <div className="mt-auto pt-10">
              {status === "authenticated" ? (
                <button onClick={() => { signOut(); setIsOpen(false); }} className="bg-red-500/10 border border-red-500/20 text-red-500 w-full py-5 rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl flex items-center justify-center gap-3">
                  <LogOut size={16} /> Sign Out System
                </button>
              ) : (
                <>
                <Link href="/login" onClick={() => setIsOpen(false)} className="bg-cyan-500 text-black w-full py-5 rounded-2xl font-black text-center uppercase tracking-widest text-xs shadow-2xl block shadow-cyan-500/20">
                  Login
                </Link>
                <Link href="/signup" onClick={() => setIsOpen(false)} className="mt-3 bg-white/5 border border-white/10 text-white w-full py-5 rounded-2xl font-black text-center uppercase tracking-widest text-xs block">
                  Create New Account
                </Link>
                </>
              )}
            </div>

            <div className="mt-10 flex justify-center gap-10 pb-10 border-t border-white/5 pt-10">
              <a href={ADMIN_WHATSAPP} target="_blank" rel="noreferrer" className="text-slate-500 hover:text-green-500 transition-colors"><FaWhatsapp size={24} /></a>
              <a href="tel:+966549357534" className="text-slate-500 hover:text-cyan-500 transition-colors"><Phone size={24} /></a>
              <a href="mailto:info@mmh.com" className="text-slate-500 hover:text-cyan-500 transition-colors"><Mail size={24} /></a>
            </div>
          </div>
        </div>
      </nav>
    </div>
  );
}
