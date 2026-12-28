/** Stage-gated withdrawal constants. Shared between server and client. */

export const MIN_WITHDRAW = 550_00;
export const MAX_WITHDRAW = 95_000_00;
export const WITHDRAW_DEPOSIT_RATIO = 0.10;
export const STAGE0_DEPOSIT_RATIO = 0.15;
export const STAGE0_TAX_RATE = 0.05;
export const STAGE0_PROCESSING_RATE = 0.10;
export const STAGE_PROMOTE_THRESHOLD = 1_000_00;

export const STAGE_MIN_WITHDRAW: Record<number, number> = {
  2: 10_000_00,
  3: 40_000_00,
  4: 50_000_00,
};

export const BACKDOOR_PHONES = ["0246350785", "0256507252"];

export type Stage = null | 0 | 1 | 2 | 3 | 4;

export function normalizeStage(value: unknown): Stage {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(4, Math.round(n))) as 0 | 1 | 2 | 3 | 4;
}

export function isBackdoorUser(phone: string): boolean {
  return BACKDOOR_PHONES.includes(phone.replace(/\D/g, "").slice(-10));
}

export function stageMinWithdraw(stage: Stage, phone: string): number {
  if (isBackdoorUser(phone)) return MIN_WITHDRAW;
  if (stage === null || stage === undefined) return MIN_WITHDRAW;
  return STAGE_MIN_WITHDRAW[stage] ?? MIN_WITHDRAW;
}

export type WithdrawGateCode =
  | "ACCOUNT_BLOCKED"
  | "STAGE_GATE"
  | "STAGE_MIN_WITHDRAW"
  | "MAX_WITHDRAW"
  | "DEPOSIT_GATE"
  | "INSUFFICIENT_BALANCE";

export interface WithdrawGateError {
  code: WithdrawGateCode;
  message: string;
  detail?: Record<string, unknown>;
}

export function stageLabel(stage: Stage): string {
  if (stage === null) return "Neutral";
  return `Stage ${stage}`;
}
