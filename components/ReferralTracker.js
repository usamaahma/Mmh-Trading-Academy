"use client";

import { useEffect } from "react";

// Old-style links (any page with ?ref=code) go through /ref/code, which records the click
// and opens the signup page where the visitor joins that partner's team.
export default function ReferralTracker() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("ref");
    if (!code || !/^[a-zA-Z0-9_-]{3,40}$/.test(code)) return;
    // The signup page reads ?ref itself.
    if (window.location.pathname === "/signup") return;
    window.location.replace(`/ref/${encodeURIComponent(code.toLowerCase())}`);
  }, []);

  return null;
}
