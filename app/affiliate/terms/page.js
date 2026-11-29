import Link from "next/link";
import { AFFILIATE_SETTINGS, AFFILIATE_TIERS } from "@/lib/affiliateConfig";

export const metadata = {
  title: "Affiliate Program Terms | MMH Trading Academy",
};

export default function AffiliateTermsPage() {
  const s = AFFILIATE_SETTINGS;
  const sections = [
    {
      title: "1. The program",
      items: [
        "The MMH Affiliate Program is single-level. You earn a one-time commission on direct sales you refer. There are no downline, recruitment or multi-level commissions.",
        "Eligible products: all paid MMH courses and the Premium Signals plan. Free products (such as MMH Elite Signals) do not earn commission.",
        "Applications are reviewed by the MMH team. We may approve, reject or suspend any partner account at our discretion.",
      ],
    },
    {
      title: "2. Commission rates",
      items: [
        ...AFFILIATE_TIERS.map((t, i) => {
          const next = AFFILIATE_TIERS[i + 1];
          const range = next ? `${t.minSales}–${next.minSales - 1}` : `${t.minSales}+`;
          return `${t.name}: ${t.rate}% for ${range} successful referrals${t.requiresApproval ? " (requires approval by the MMH team; until approved you stay at the Ultra-Pro rate)" : ""}.`;
        }),
        "Your tier upgrades automatically when you cross a threshold. The new rate applies to sales made after the upgrade; earlier commissions are not recalculated.",
        `Commission is calculated on the amount the customer actually pays, after their ${s.referralDiscountPercent}% referral discount.`,
      ],
    },
    {
      title: "3. Tracking & attribution",
      items: [
        "Your referral link opens the MMH signup page. Everyone who creates an account through it joins your team permanently.",
        "Every purchase a team member makes is credited to you, and their discount is applied automatically at checkout. A team member cannot switch to another partner's team.",
        `If a visitor opens your link but signs up later, the link is remembered in their browser for ${s.cookieDays} days.`,
        "Your referral link is permanent.",
        "Each order can generate only one commission.",
      ],
    },
    {
      title: "4. Self-referral & fraud",
      items: [
        "You may not buy through your own referral link. Purchases where the buyer's account, email, phone number, payment number or network matches yours are automatically excluded.",
        "Spam, misleading claims (such as guaranteed profits), bidding on MMH brand keywords and fake accounts are not allowed and lead to suspension and forfeiture of unpaid commissions.",
      ],
    },
    {
      title: "5. Refunds & clawbacks",
      items: [
        `New commissions stay pending for ${s.holdDays} days while the payment is cleared.`,
        "If an order is refunded or cancelled, its commission is reversed. If it was already paid out, the amount is deducted from your next payout.",
        "A reversed sale no longer counts toward your tier.",
      ],
    },
    {
      title: "6. Payouts",
      items: [
        "Payouts are sent to JazzCash, Easypaisa or a Pakistani bank account (account title, account number/IBAN and bank name required).",
        `The minimum withdrawal is $${s.minWithdrawal}. Payouts are processed in a monthly cycle. Amounts are converted to PKR at the rate on the payout date.`,
        "You are responsible for giving correct payout details. MMH is not liable for payments sent to incorrect details you provided.",
      ],
    },
    {
      title: "7. Changes",
      items: [
        "MMH may update these terms, rates or eligible products. Changes apply from the date they are published on this page.",
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[#010409] text-slate-400 px-4 sm:px-6 pt-32 md:pt-40 pb-20">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-3 text-cyan-500 uppercase tracking-[0.4em] text-[9px] font-black">
          <div className="h-px w-6 bg-cyan-500" /> Partner Program
        </div>
        <h1 className="mt-3 text-3xl md:text-5xl font-black italic uppercase tracking-tighter text-white">Affiliate <span className="text-cyan-500">Terms</span></h1>

        <div className="mt-10 space-y-6">
          {sections.map((section) => (
            <section key={section.title} className="rounded-[1.5rem] border border-white/5 bg-[#0D1117] p-5 sm:p-7">
              <h2 className="text-lg font-black uppercase italic text-white">{section.title}</h2>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed">
                {section.items.map((item) => (
                  <li key={item} className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-500" />{item}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="mt-10 flex flex-col sm:flex-row gap-3">
          <Link href="/affiliate/register" className="inline-flex items-center justify-center rounded-2xl bg-cyan-500 px-7 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-black hover:bg-white">Apply now</Link>
          <Link href="/affiliate/dashboard" className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-7 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-white hover:bg-white hover:text-black">Partner dashboard</Link>
        </div>
      </div>
    </div>
  );
}
