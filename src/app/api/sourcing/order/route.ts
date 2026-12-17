import {timingSafeEqual} from 'node:crypto';
import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {mailConfigured, sendMail} from '@/lib/mail/send';
import {sourcingEmail} from '@/lib/sourcing/email';
import {quoteLine} from '@/lib/sourcing/quote';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

const body = z.object({
  orderRef: z.string().trim().min(1).max(60),
  lines: z.array(z.object({
    name: z.string().trim().min(3).max(200),
    sku: z.string().trim().max(60).optional(),
    ourSupplier: z.string().trim().max(60).optional(),
    quantity: z.number().int().min(1).max(500),
    sellPrice: z.number().min(1).max(500000),
    category: z.enum(['small_kitchen', 'large', 'other']).optional(),
    weightKg: z.number().min(0).max(1000).optional(),
  })).min(1).max(20),
});

function authorised(request: NextRequest) {
  const secret = process.env.SOURCING_API_SECRET;
  if (!secret) return 'unconfigured' as const;
  const given = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const a = Buffer.from(given), b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Internal: tells us where to buy what a Takealot order contains. Called by the Takealot integration (once the
 * seller account exists) or by hand with the shared secret. Buys nothing; it only emails the comparison.
 */
export async function POST(request: NextRequest) {
  const ok = authorised(request);
  if (ok === 'unconfigured') return NextResponse.json({error: 'Sourcing is not configured.'}, {status: 503});
  if (!ok) return NextResponse.json({error: 'Not allowed.'}, {status: 401});
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({error: 'Check the order details.', issues: parsed.error.issues.map((i) => i.message)}, {status: 400});
  const quotes = [];
  for (const line of parsed.data.lines) quotes.push(await quoteLine(line));
  const mail = sourcingEmail({orderRef: parsed.data.orderRef, quotes});
  const dryRun = request.nextUrl.searchParams.get('dryRun') === '1';
  const to = process.env.SOURCING_NOTIFY_EMAIL || process.env.PARTNER_INVITE_NOTIFY_EMAIL || process.env.SUPPORT_NOTIFY_EMAIL;
  if (!dryRun && to && mailConfigured()) {
    await sendMail({to, subject: mail.subject, html: mail.html, tags: {type: 'sourcing-order'}});
  }
  return NextResponse.json({
    emailed: !dryRun && Boolean(to) && mailConfigured(),
    quotes: quotes.map((q) => ({line: q.line.name, recommended: q.recommended ? {supplier: q.recommended.supplier, price: q.recommended.price, marginPct: q.recommended.marginPct} : null, warning: q.warning, offers: q.offers.length, failures: q.failures})),
    ...(dryRun ? {subject: mail.subject, html: mail.html} : {}),
  });
}
