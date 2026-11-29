import { NextResponse } from "next/server";
import Commission from "@/models/Commission";
import Withdrawal from "@/models/Withdrawal";
import { AFFILIATE_SETTINGS, roundMoney } from "@/lib/affiliateConfig";
import { getAffiliateBalances, releaseMaturedCommissions } from "@/lib/affiliateService";
import { jsonError, requireAffiliate } from "@/lib/routeAuth";

export async function GET() {
  const { affiliate, response } = await requireAffiliate();
  if (response) return response;
  await releaseMaturedCommissions(affiliate._id);
  const [withdrawals, balances] = await Promise.all([
    Withdrawal.find({ affiliate: affiliate._id }).sort({ createdAt: -1 }).lean(),
    getAffiliateBalances(affiliate._id),
  ]);
  return NextResponse.json({
    success: true,
    withdrawals,
    balances,
    minWithdrawal: AFFILIATE_SETTINGS.minWithdrawal,
    payoutMethod: affiliate.payoutMethod,
    payoutDetails: affiliate.payoutDetails,
  });
}

// Withdraw the full available (approved) balance. Those commissions are locked to this request.
export async function POST() {
  const { affiliate, response } = await requireAffiliate();
  if (response) return response;
  await releaseMaturedCommissions(affiliate._id);

  if (!affiliate.payoutDetails?.accountNumber || !affiliate.payoutDetails?.accountTitle) {
    return jsonError("Add your payout account details first");
  }
  if (await Withdrawal.exists({ affiliate: affiliate._id, status: "pending" })) {
    return jsonError("You already have a pending withdrawal request");
  }

  const balances = await getAffiliateBalances(affiliate._id);
  if (balances.available < AFFILIATE_SETTINGS.minWithdrawal) {
    return jsonError(`Minimum withdrawal is $${AFFILIATE_SETTINGS.minWithdrawal}. Available: $${balances.available.toFixed(2)}`);
  }

  const withdrawal = await Withdrawal.create({
    affiliate: affiliate._id,
    amount: 0,
    method: affiliate.payoutMethod,
    payoutDetails: affiliate.payoutDetails,
  });

  // Lock exactly the commissions that make up this request.
  await Commission.updateMany(
    { affiliate: affiliate._id, status: "approved", withdrawal: null },
    { $set: { withdrawal: withdrawal._id } }
  );
  const locked = await Commission.find({ withdrawal: withdrawal._id }).select("amount").lean();
  const amount = roundMoney(locked.reduce((sum, row) => sum + row.amount, 0));

  if (amount < AFFILIATE_SETTINGS.minWithdrawal) {
    await Commission.updateMany({ withdrawal: withdrawal._id }, { $set: { withdrawal: null } });
    await Withdrawal.deleteOne({ _id: withdrawal._id });
    return jsonError("Your available balance changed. Please try again.");
  }

  withdrawal.amount = amount;
  await withdrawal.save();
  return NextResponse.json({ success: true, withdrawal }, { status: 201 });
}
