"use client";
import React from "react";
import Link from "next/link";
import { signOut } from "next-auth/react"; // 👈 NextAuth ka logout function
import {
  LayoutDashboard,
  Zap,
  BarChart3,
  BookOpen,
  LogOut,
  Trophy,
  Briefcase,
  Inbox,
  User,
  Home,
  Globe,
  ShoppingCart,
  Handshake,
  X,
} from "lucide-react";

export default function AdminSidebar({ activeTab, setActiveTab, open = false, onClose = () => {} }) {
  const menuItems = [
    { id: "dashboard", label: "Overview", icon: <Home size={18} /> },
    { id: "orders", label: "Orders & Payments", icon: <ShoppingCart size={18} /> },
    { id: "affiliates", label: "Affiliates", icon: <Handshake size={18} /> },
    { id: "landing", label: "Landing", icon: <User size={18} /> },
    { id: "users", label: "Users", icon: <User size={18} /> },
    { id: "signals", label: "Active Signals", icon: <Zap size={18} /> },
    { id: "analysis", label: "Market Analysis", icon: <BarChart3 size={18} /> },
    { id: "results", label: "Trade Results", icon: <Trophy size={18} /> },
    { id: "courses", label: "Manage Courses", icon: <BookOpen size={18} /> },
    { id: "brokers", label: "Add Brokers", icon: <Briefcase size={18} /> },
    { id: "contactus", label: "Contact Us Forms", icon: <Inbox size={18} /> },
    { id: "leads", label: "Lead Forms", icon: <Inbox size={18} /> },

  ];

  // 👈 Logout Function
  const handleLogout = async () => {
    // Ye function session clear karega aur redirect karega
    await signOut({
      callbackUrl: "/login", // Logout ke baad kahan bhejna hai
      redirect: true
    });
  };

  return (
    <>
    {/* Mobile backdrop */}
    <div
      onClick={onClose}
      className={`fixed inset-0 z-40 bg-black/70 backdrop-blur-sm transition-opacity lg:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
    />
    <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0D1117] border-r border-white/5 flex flex-col h-screen transition-transform duration-300 lg:sticky lg:top-0 lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="p-6 border-b border-white/5 flex items-start justify-between">
        <div>
          <h2 className="text-cyan-500 font-black tracking-tighter text-xl italic uppercase">
            Admin Terminal
          </h2>
          <p className="text-[8px] text-slate-500 uppercase tracking-widest mt-1 font-bold">
            Control Center v3.0
          </p>
        </div>
        <button onClick={onClose} className="lg:hidden text-slate-400 hover:text-white" aria-label="Close menu">
          <X size={20} />
        </button>
      </div>

      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === item.id
              ? "bg-cyan-500 text-black shadow-[0_0_20px_rgba(34,211,238,0.2)]"
              : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
          >
            {item.icon} {item.label}
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-white/5 space-y-1">
        <Link
          href="/"
          className="w-full flex items-center gap-3 px-4 py-3 text-slate-400 text-[10px] font-black uppercase hover:bg-white/5 hover:text-cyan-400 rounded-xl transition-all"
        >
          <Globe size={18} /> View Website
        </Link>
        {/* 👈 Logout Button */}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 text-red-500 text-[10px] font-black uppercase hover:bg-red-500/10 rounded-xl transition-all group"
        >
          <LogOut size={18} className="group-hover:-translate-x-1 transition-transform" />
          Terminate Session
        </button>
      </div>
    </aside>
    </>
  );
}