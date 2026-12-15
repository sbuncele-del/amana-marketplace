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
