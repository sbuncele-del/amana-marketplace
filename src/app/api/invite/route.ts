import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {randomUUID} from 'node:crypto';
import {sameRequestOrigin} from '@/lib/experience/request-origin';
import {limitPublicRequest} from '@/lib/experience/public-rate-limit';
import {transaction} from '@/lib/experience/store';
import {mailConfigured, sendMail} from '@/lib/mail/send';
import {INVITE_MAX, INVITE_MIN, INVITE_OPTIONS, inviteReturn, formatRand} from '@/lib/partner-invite';

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^\+?[0-9 ()-]{8,22}$/),
  amount: z.number().int().min(INVITE_MIN).max(INVITE_MAX),
  option: z.enum(['1M', '6M']),
  requestKey: z.string().uuid(),
});

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]!));

export async function POST(request: NextRequest) {
  try {
    if (!sameRequestOrigin(request) || !request.headers.get('content-type')?.includes('application/json'))
      return NextResponse.json({error: 'Please use the invitation page.'}, {status: 403});
    if (Number(request.headers.get('content-length') || 0) > 4000) return NextResponse.json({error: 'Request too large.'}, {status: 413});
    await limitPublicRequest(request, 'invite');
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({error: `Please check your name, contact number and an amount between ${formatRand(INVITE_MIN)} and ${formatRand(INVITE_MAX)}.`}, {status: 400});
    const b = parsed.data;
    const back = inviteReturn(b.amount, b.option);
    const created = await transaction(async client => {
      await client.query(`CREATE TABLE IF NOT EXISTS partner_commitments (
        id text PRIMARY KEY, request_key text NOT NULL UNIQUE, name text NOT NULL, phone text NOT NULL,
        amount integer NOT NULL, option text NOT NULL, repay_total integer NOT NULL,
        status text NOT NULL DEFAULT 'COMMITTED', created_at timestamptz NOT NULL DEFAULT now())`);
      const res = await client.query(
        'INSERT INTO partner_commitments(id,request_key,name,phone,amount,option,repay_total) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(request_key) DO NOTHING',
        [randomUUID(), b.requestKey, b.name, b.phone, b.amount, b.option, back],
      );
      return (res.rowCount ?? 0) > 0;
    });
    const to = process.env.PARTNER_INVITE_NOTIFY_EMAIL || process.env.SUPPORT_NOTIFY_EMAIL;
    if (created && to && mailConfigured()) {
      const opt = INVITE_OPTIONS[b.option];
      await sendMail({
        to,
        subject: `Partner commitment: ${b.name} · ${formatRand(b.amount)} · ${opt.label}`,
        html: `<div style="font-family:Arial,sans-serif;max-width:560px"><h2 style="color:#DA292B">New partner commitment</h2>
          <p><strong>${esc(b.name)}</strong> has accepted their place.</p>
          <table style="border-collapse:collapse;width:100%">
          <tr><td style="padding:6px 0;color:#666">Amount</td><td style="text-align:right"><strong>${formatRand(b.amount)}</strong></td></tr>
          <tr><td style="padding:6px 0;color:#666">Repayment</td><td style="text-align:right">${opt.label} · ${opt.ratePct}</td></tr>
          <tr><td style="padding:6px 0;color:#666">Total back</td><td style="text-align:right"><strong>${formatRand(back)}</strong></td></tr>
          <tr><td style="padding:6px 0;color:#666">Phone</td><td style="text-align:right">${esc(b.phone)}</td></tr></table>
          <p style="color:#888;font-size:12px">Saved in partner_commitments. Contact them to confirm the details.</p></div>`,
        tags: {type: 'partner-commitment'},
      }).catch(() => console.error('[invite] email alert failed'));
    }
    return NextResponse.json({ok: true, back}, {status: 201, headers: {'Cache-Control': 'no-store'}});
  } catch (e) {
    const code = e instanceof Error ? e.message : '';
    return NextResponse.json({error: code === 'RATE_LIMIT' ? 'Please wait a little before trying again.' : 'We could not record that. Please try again shortly.'}, {status: code === 'RATE_LIMIT' ? 429 : 503});
  }
}
