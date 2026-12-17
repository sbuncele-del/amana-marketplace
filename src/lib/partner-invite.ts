export const INVITE_MIN = 3500;
export const INVITE_MAX = 30000;

export const INVITE_OPTIONS = {
  '1M': {label: 'Back within 1 month', rate: 0.07, ratePct: '7%'},
  '6M': {label: 'Back in 6 months', rate: 0.2, ratePct: '20%'},
} as const;

export type InviteOption = keyof typeof INVITE_OPTIONS;

export function inviteReturn(amount: number, option: InviteOption) {
  return Math.round(amount * (1 + INVITE_OPTIONS[option].rate));
}

export const formatRand = (n: number) => 'R' + n.toLocaleString('en-US');

/** Typical published South African bank rates, % a year, December 2026 (nominal). Re-check before each campaign. */
export const BANK_RATES = {
  savings: 5.9,
  notice32: 7.2,
  fixed6: 7.0,
  fixed12Low: 7.5,
  fixed12High: 7.85,
  repo: 7.25,
  prime: 10.75,
  asOf: 'December 2026',
} as const;

/** What the same amount earns at a bank over the option's period: 32-day notice for 1 month, 6-month fixed deposit for 6 months. */
export function bankInterest(amount: number, option: InviteOption) {
  return Math.round(option === '1M' ? (amount * BANK_RATES.notice32) / 100 / 12 : (amount * BANK_RATES.fixed6) / 100 / 2);
}

const TITLES = new Set(['dr', 'mr', 'mrs', 'ms', 'miss', 'prof', 'meh', 'mme', 'rev', 'pastor', 'bishop', 'chief', 'adv']);
/** "Dr Chunda" stays "Dr Chunda"; "Thabo Mokoena" becomes "Thabo". */
export function greetingName(name: string) {
  const parts = name.trim().split(/\s+/);
  return parts.length > 1 && TITLES.has(parts[0].toLowerCase().replace('.', '')) ? `${parts[0]} ${parts[1]}` : parts[0];
}
