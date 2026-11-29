"use client";
import React, { useState } from "react";
import { Menu } from "lucide-react";
import SignalManager from "./SignalManager";
import AdminSidebar from "./AdminSidebar";
import AnalysisForm from "./analysis";
import ManageCourses from "../../components-admin/managecourses";
import AdminBrokersPage from "./brokers";
import AdminContactPanel from "./contactus";
import ResultsManager from "./results";
import UserManager from "./UserManager";
import AdminLeadPanel from "./leads";
import LandingManager from "./Landing";
import OrdersManager from "./OrdersManager";
import AffiliateManager from "./AffiliateManager";

// Tabs that also have their own URL (/admin/orders, /admin/affiliates).
const TAB_ROUTES = { orders: "/admin/orders", affiliates: "/admin/affiliates" };

export default function AdminConsole({ initialTab = "signals" }) {
  const [activeTab, setActiveTabState] = useState(initialTab);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const setActiveTab = (tab) => {
    setActiveTabState(tab);
    setSidebarOpen(false);
    const path = TAB_ROUTES[tab] || "/admin";
    if (window.location.pathname !== path) window.history.replaceState(null, "", path);
  };

  return (
    <div className="flex h-screen bg-[#010409] overflow-hidden">
      <AdminSidebar activeTab={activeTab} setActiveTab={setActiveTab} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-10 overflow-y-auto">
        <header className="mb-8 lg:mb-10 flex justify-between items-center gap-4">
          <div className="flex items-center gap-3 min-w-0 animate-in slide-in-from-left duration-700">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden shrink-0 rounded-xl border border-white/10 bg-[#0D1117] p-2.5 text-cyan-400" aria-label="Open menu">
              <Menu size={20} />
            </button>
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-4xl font-black text-white uppercase italic tracking-tighter truncate">
                {activeTab}{" "}
                <span className="text-cyan-500 underline decoration-cyan-500/20 underline-offset-8">
                  Manager.
                </span>
              </h1>
              <div className="flex items-center gap-2 mt-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                <p className="text-slate-500 text-[10px] uppercase tracking-[0.4em] font-bold">
                  Terminal Online
                </p>
              </div>
            </div>
          </div>

          <div className="hidden md:flex bg-[#0D1117] px-6 py-3 rounded-2xl border border-white/5 text-[10px] font-black text-cyan-500 shadow-xl tracking-widest items-center gap-3">
            <span className="opacity-50">SYSTEM_ID:</span>
            ADMIN_v1.0
          </div>
        </header>

        <div className="animate-in fade-in slide-in-from-bottom-6 duration-700 pb-20">
          {activeTab === "signals" && <SignalManager />}
          {activeTab === "analysis" && <AnalysisForm />}
          {activeTab === "courses" && <ManageCourses />}
          {activeTab === "brokers" && <AdminBrokersPage />}
          {activeTab === "contactus" && <AdminContactPanel />}
          {activeTab === "results" && <ResultsManager />}
          {activeTab === "users" && <UserManager />}
          {activeTab === "leads" && <AdminLeadPanel />}
          {activeTab === "landing" && <LandingManager />}
          {activeTab === "orders" && <OrdersManager />}
          {activeTab === "affiliates" && <AffiliateManager />}
        </div>
      </main>
    </div>
  );
}
