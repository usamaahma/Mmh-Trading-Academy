import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import CheckoutClient from "./CheckoutClient";

export const metadata = {
  title: "Checkout | MMH Trading Academy",
};

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#010409]"><Loader2 className="animate-spin text-cyan-500" size={34} /></div>}>
      <CheckoutClient />
    </Suspense>
  );
}
