import { ApiError, rateLimit, readJson, requireMember, route, str } from "@/lib/server/api";
import { requestRef } from "@/lib/server/ids";
import { toRequest, type RequestRow } from "@/lib/server/mappers";
import { normalizePhone } from "@/lib/wallet/validate";
import { readSettings } from "@/lib/server/data";
import {
  normalizeStage,
  isBackdoorUser,
  stageMinWithdraw,
  MAX_WITHDRAW,
  WITHDRAW_DEPOSIT_RATIO,
  STAGE0_DEPOSIT_RATIO,
} from "@/lib/wallet/stage";

export const dynamic = "force-dynamic";

const NETWORKS = ["MTN Mobile Money", "Telecel Cash", "AirtelTigo Money"];

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Requests a withdrawal. The gate order matches stage.md exactly. */
export async function POST(request: Request) {
  return route(async () => {
    const member = await requireMember();
    if ((await readSettings()).maintenanceMode) throw new ApiError("Withdrawals are paused for maintenance. Try again later.", 503);

    if (member.status === "suspended") throw new ApiError("This account is suspended. Contact support.", 403);
    if (member.can_withdraw === false) throw new ApiError("Withdrawals are turned off for this account. Contact support.", 403);

    await rateLimit(`withdraw:${member.id}`, 10, 60, "You have sent many withdrawal requests this hour. Try again later.");

    const body = await readJson(request);
    const amount = body.amount;
    const phone = normalizePhone(str(body.phone));
    const network = str(body.network);

    if (typeof amount !== "number" || !Number.isSafeInteger(amount) || amount <= 0) {
      throw new ApiError("Enter an amount greater than zero.");
    }
    if (!phone) throw new ApiError("Enter the 10-digit phone number for the payout.");
    if (!NETWORKS.includes(network)) throw new ApiError("Choose a payout network.");

    const stage = normalizeStage(member.stage);
    const blocked = member.blocked ?? false;
    const totalDeposited = Number(member.total_deposited ?? 0);
    const backdoor = isBackdoorUser(member.phone);

    // --- Gate 1: Blocked (except Stage 3, which has its own two-step gate) ---
    if (blocked && stage !== 3) {
      throw new ApiError(
        "Your account is locked. Deposit GHS 2,000 and contact support to unlock it.",
        403,
      );
    }

    // --- Gate 2: Stage gate (null, 1 cannot withdraw) ---
    if (stage === null || stage === 1) {
      throw new ApiError(
        "Deposit GHS 1,000 and have your account verified by an administrator before withdrawing.",
        403,
      );
    }

    // --- Gate 2b: Stage 0 deposit-ratio gate (15% = 5% tax + 10% processing) ---
    if (stage === 0) {
      const requiredForStage0 = round2(amount * STAGE0_DEPOSIT_RATIO);
      if (totalDeposited < requiredForStage0) {
        const shortfall = requiredForStage0 - totalDeposited;
        throw new ApiError(
          `A 15% withdrawal deposit is required (5% tax + 10% processing). ` +
          `You need GH₵ ${(requiredForStage0 / 100).toFixed(2)} in deposits. ` +
          `You have GH₵ ${(totalDeposited / 100).toFixed(2)}. Deposit GH₵ ${(shortfall / 100).toFixed(2)} more.`,
          400,
        );
      }
    }

    // --- Gate 3: Stage-specific minimum ---
    const minForStage = stageMinWithdraw(stage, member.phone);
    if (amount < minForStage) {
      throw new ApiError(
        `The minimum withdrawal at ${backdoor ? "your level" : `Stage ${stage}`} is GH₵ ${(minForStage / 100).toFixed(2)}.`,
        400,
      );
    }

    // --- Gate 4: Global max per transaction ---
    if (amount > MAX_WITHDRAW) {
      throw new ApiError(
        `The largest withdrawal per request is GH₵ ${(MAX_WITHDRAW / 100).toFixed(2)}.`,
        400,
      );
    }

    // --- Gate 5: Deposit-ratio gate (10%) ---
    const requiredDeposit = round2(amount * WITHDRAW_DEPOSIT_RATIO);
    if (totalDeposited < requiredDeposit) {
      const shortfall = requiredDeposit - totalDeposited;
      throw new ApiError(
        `You need GH₵ ${(requiredDeposit / 100).toFixed(2)} in approved deposits to withdraw this amount. ` +
        `You have GH₵ ${(totalDeposited / 100).toFixed(2)}. Deposit GH₵ ${(shortfall / 100).toFixed(2)} more.`,
        400,
      );
    }

    // --- Gate 6: Stage 3 blocked lock (after deposit-ratio passes) ---
    if (blocked) {
      throw new ApiError(
        "Your account is locked. Contact support to complete your verification.",
        403,
      );
    }

    // --- Gate 7: Balance check + reserve ---
    // The admin-configured min/max from Settings still apply as an outer bound.
    const settings = await readSettings();
    if (amount < settings.withdrawMin) throw new ApiError(`The smallest withdrawal is GH₵ ${(settings.withdrawMin / 100).toFixed(2)}.`);
    if (amount > settings.withdrawMax) throw new ApiError(`The largest withdrawal is GH₵ ${(settings.withdrawMax / 100).toFixed(2)}.`);

    try {
      const row = await queryWithdrawal(member.id, amount, phone, network);
      return Response.json(toRequest(row));
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message.includes("insufficient_balance")) throw new ApiError("That is more than your available balance.");
      throw error;
    }
  });
}

async function queryWithdrawal(memberId: string, amount: number, phone: string, network: string): Promise<RequestRow> {
  const { queryOne } = await import("@/lib/server/db");
  const row = await queryOne<RequestRow>("select * from create_withdrawal($1, $2, $3, $4, $5)", [
    memberId,
    amount,
    phone,
    network,
    requestRef("WDR"),
  ]);
  if (!row) throw new Error("withdrawal_not_created");
  return row;
}
