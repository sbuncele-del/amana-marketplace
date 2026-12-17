import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {randomUUID} from 'node:crypto';
import {sameRequestOrigin} from '@/lib/experience/request-origin';
import {limitPublicRequest} from '@/lib/experience/public-rate-limit';
import {transaction} from '@/lib/experience/store';
import {mailConfigured, sendMail} from '@/lib/mail/send';
import {buildAgreementPdf} from '@/lib/partner-agreement';
import {partnerCommitmentEmail, partnerWelcomeEmail} from '@/lib/partner-invite-email';
import {INVITE_MAX, INVITE_MIN, inviteReturn, formatRand} from '@/lib/partner-invite';

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  amount: z.number().int().min(INVITE_MIN).max(INVITE_MAX),
  option: z.enum(['1M', '6M']),
  requestKey: z.string().uuid(),
});


export async function POST(request: NextRequest) {
  try {
    if (!sameRequestOrigin(request) || !request.headers.get('content-type')?.includes('application/json'))
      return NextResponse.json({error: 'Please use the invitation page.'}, {status: 403});
    if (Number(request.headers.get('content-length') || 0) > 4000) return NextResponse.json({error: 'Request too large.'}, {status: 413});
    await limitPublicRequest(request, 'invite');
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({error: `Please check your name, email address and an amount between ${formatRand(INVITE_MIN)} and ${formatRand(INVITE_MAX)}.`}, {status: 400});
    const b = parsed.data;
    const back = inviteReturn(b.amount, b.option);
    const id = randomUUID();
    const created = await transaction(async client => {
      await client.query(`CREATE TABLE IF NOT EXISTS partner_commitments (
        id text PRIMARY KEY, request_key text NOT NULL UNIQUE, name text NOT NULL, phone text NOT NULL DEFAULT '',
        amount integer NOT NULL, option text NOT NULL, repay_total integer NOT NULL,
        status text NOT NULL DEFAULT 'COMMITTED', created_at timestamptz NOT NULL DEFAULT now())`);
      await client.query('ALTER TABLE partner_commitments ADD COLUMN IF NOT EXISTS email text');
      await client.query("ALTER TABLE partner_commitments ALTER COLUMN phone SET DEFAULT ''");
      const res = await client.query(
        'INSERT INTO partner_commitments(id,request_key,name,email,amount,option,repay_total) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(request_key) DO NOTHING',
        [id, b.requestKey, b.name, b.email, b.amount, b.option, back],
      );
      return (res.rowCount ?? 0) > 0;
    });
    if (created && mailConfigured()) {
      const owner = process.env.PARTNER_INVITE_NOTIFY_EMAIL || process.env.SUPPORT_NOTIFY_EMAIL;
      const pdf = await buildAgreementPdf({id, name: b.name, email: b.email, amount: b.amount, option: b.option}).catch(() => null);
      const attachments = pdf ? [{filename: `Plentovo-Partner-Agreement-${b.name.replace(/[^A-Za-z0-9]+/g, '-')}.pdf`, content: pdf}] : undefined;
      if (owner) {
        const mail = partnerCommitmentEmail({name: b.name, email: b.email, amount: b.amount, option: b.option, back});
        await sendMail({to: owner, subject: mail.subject, html: mail.html, attachments, replyTo: b.email, tags: {type: 'partner-commitment'}})
          .catch(() => console.error('[invite] email alert failed'));
      }
      if (process.env.PARTNER_AGREEMENT_AUTOSEND !== 'off' && attachments) {
        const welcome = partnerWelcomeEmail({name: b.name, amount: b.amount, option: b.option, back});
        await sendMail({to: b.email, subject: welcome.subject, html: welcome.html, attachments, replyTo: owner, tags: {type: 'partner-agreement'}})
          .catch(() => console.error('[invite] agreement email failed'));
      }
    }
    return NextResponse.json({ok: true, back}, {status: 201, headers: {'Cache-Control': 'no-store'}});
  } catch (e) {
    const code = e instanceof Error ? e.message : '';
    return NextResponse.json({error: code === 'RATE_LIMIT' ? 'Please wait a little before trying again.' : 'We could not record that. Please try again shortly.'}, {status: code === 'RATE_LIMIT' ? 429 : 503});
  }
}
