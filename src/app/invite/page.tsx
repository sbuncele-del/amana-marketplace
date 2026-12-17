import type {Metadata} from 'next';
import Image from 'next/image';
import {Banknote, ChevronRight, Package, ShoppingCart, Truck} from 'lucide-react';
import {InviteForm} from './invite-form';
import {business} from '@/lib/business';
import {BANK_RATES, formatRand, inviteReturn} from '@/lib/partner-invite';

const shareTitle = 'You are invited to partner with Plentovo';
const shareText = 'A private invitation, for a select few, to partner with us and be part of our growth and opportunity.';

export const metadata: Metadata = {
  title: 'A private invitation',
  description: shareText,
  robots: {index: false, follow: false},
  openGraph: {
    type: 'website',
    siteName: 'Plentovo',
    url: 'https://plentovo.com/invite',
    title: shareTitle,
    description: shareText,
    images: [{url: '/brand/plentovo-invite-og-v2.jpg', width: 1200, height: 630, alt: shareTitle}],
  },
  twitter: {card: 'summary_large_image', title: shareTitle, description: shareText, images: ['/brand/plentovo-invite-og-v2.jpg']},
};

const shop = [
  ['Kitchen', '/brand/categories/cookware-v1.webp'],
  ['Home', '/brand/categories/home-decor-v1.webp'],
  ['Beauty', '/brand/categories/skincare-v1.webp'],
  ['Electronics', '/brand/categories/audio-v1.webp'],
] as const;

const firstName = (raw?: string | string[]) => {
  const v = (Array.isArray(raw) ? raw[0] : raw) ?? '';
  return v.replace(/[^\p{L}\p{M}' -]/gu, '').trim().slice(0, 40);
};

export default async function InvitePage({searchParams}: {searchParams: Promise<{name?: string | string[]}>}) {
  const name = firstName((await searchParams).name);
  const j = {textAlign: 'justify'} as const;
  return (
    <main className="min-h-screen bg-white text-[#171B20]">
      <section className="relative overflow-hidden bg-[#171B20] px-6 pb-16 pt-12 text-white">
        <Image src="/brand/plentovo-hero-v2.webp" alt="" fill priority sizes="100vw" className="object-cover object-right opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#171B20] via-[#171B20]/85 to-transparent" />
        <div className="relative mx-auto max-w-3xl">
          <Image src="/brand/plentovo-icon.png" alt="Plentovo" width={56} height={56} className="mb-8 rounded-xl" />
          <p className="text-xs font-bold uppercase tracking-[.3em] text-[#DA292B]">Plentovo · By personal invitation</p>
          <h1 className="mt-6 font-[family-name:var(--font-playfair)] text-4xl font-extrabold leading-tight md:text-6xl">
            {name ? <>{name}, you are invited to be part of the growth.</> : <>You are invited to be part of the growth.</>}
          </h1>
          <p className="mt-6 max-w-xl text-lg text-white/75">We invite you to partner with us by investing between R3,500 and R30,000 with us. You are repaid in full with interest: 7% after 1 month, or 20% after 6 months.</p>
          <div className="mt-10 grid gap-px overflow-hidden rounded-2xl bg-white/15 sm:grid-cols-3">
            {[['4.4 million', 'Takealot customers now see our products'], ['Every Thursday', 'Takealot pays us, week in, week out'], ['Debt, not equity', 'Your capital is repaid with interest']].map(([a, b]) => (
              <div key={a} className="bg-[#171B20]/95 p-5"><p className="text-2xl font-extrabold">{a}</p><p className="mt-1 text-sm text-white/65">{b}</p></div>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-6 py-14">
        <p className="text-lg leading-8" style={j}>
          It is an honour to extend this invitation to you personally. Plentovo, our growing South African online shop, has been approved to sell on Takealot, one of the country&rsquo;s largest online marketplaces, with over 4.4 million customers. Our products now reach that audience, and we are opening a limited number of places for trusted people to stand alongside us as this growth takes shape.
        </p>

        <h2 className="mt-14 text-xs font-bold uppercase tracking-[.25em] text-[#DA292B]">What we are asking</h2>
        <div className="mt-5 rounded-2xl border-2 border-[#DA292B] p-6">
          <p className="text-xl font-extrabold leading-8">Invest between R3,500 and R30,000 in Plentovo, and be repaid with interest.</p>
          <ul className="mt-4 space-y-3 leading-7 text-[#333]">
            <li><strong>It is a loan, not a share.</strong> You do not become an owner of the company. Your money is repaid to you.</li>
            <li><strong>It is used for one thing only:</strong> buying the products customers order on Takealot, before Takealot pays us.</li>
            <li><strong>You choose your repayment:</strong> your money back after 1 month with 7% interest, or after 6 months with 20% interest.</li>
          </ul>
        </div>

        <h2 className="mt-14 text-xs font-bold uppercase tracking-[.25em] text-[#DA292B]">Why invest in Plentovo instead of saving</h2>
        <p className="mt-3 leading-7 text-[#444]" style={j}>This is what R10,000 earns over 6 months, at typical South African bank rates compared with investing in Plentovo.</p>
        <div className="mt-5 space-y-3 rounded-2xl border border-black/10 p-5">
          {[
            ['Bank savings account', `${BANK_RATES.savings}% a year`, Math.round(10000 * BANK_RATES.savings / 100 / 2), false],
            ['Bank 6-month fixed deposit', `${BANK_RATES.fixed6}% a year`, Math.round(10000 * BANK_RATES.fixed6 / 100 / 2), false],
            ['Invest in Plentovo, 6 months', '20% for the 6 months', inviteReturn(10000, '6M') - 10000, true],
          ].map(([label, rate, earn, us]) => (
            <div key={label as string}>
              <div className="flex items-baseline justify-between gap-3 text-sm"><span className={us ? 'font-extrabold' : 'font-semibold'}>{label as string}</span><span className="text-[#666]">{rate as string}</span></div>
              <div className="mt-1 flex items-center gap-3">
                <div className={`h-6 rounded-full ${us ? 'bg-[#DA292B]' : 'bg-black/25'}`} style={{width: `${Math.max(6, (Number(earn) / 2000) * 100)}%`}} />
                <span className={`text-sm ${us ? 'font-extrabold text-[#DA292B]' : 'font-bold'}`}>+{formatRand(Number(earn))}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 overflow-hidden rounded-2xl border border-black/10 text-sm">
          {[
            ['Bank savings account', `about ${BANK_RATES.savings}% a year`],
            ['Bank 32-day notice account', `about ${BANK_RATES.notice32}% a year`],
            ['Bank 6-month fixed deposit', `about ${BANK_RATES.fixed6}% a year`],
            ['Bank 12-month fixed deposit', `about ${BANK_RATES.fixed12Low}% to ${BANK_RATES.fixed12High}% a year`],
            ['SARB repo rate / prime lending rate', `${BANK_RATES.repo}% / ${BANK_RATES.prime}% (what banks charge borrowers, not what savers earn)`],
            ['Invest in Plentovo', '7% for 1 month, or 20% for 6 months'],
          ].map(([a, b], i, all) => (
            <div key={a} className={`flex justify-between gap-4 px-4 py-3 ${i === all.length - 1 ? 'bg-[#FFF5F5] font-bold' : i % 2 ? 'bg-[#FAFAFA]' : ''}`}><span>{a}</span><span className="text-right">{b}</span></div>
          ))}
        </div>
        <h3 className="mt-6 text-lg font-extrabold">Why it pays more than a bank</h3>
        <p className="mt-2 leading-7 text-[#444]" style={j}>
          A bank pays its savers from the interest it earns on its loans. Plentovo repays you from its daily operations. Every day, customers order and pay on Takealot, we source those products, and Takealot pays us every Thursday. Those weekly payments are what repay your loan, with the interest we have agreed.
        </p>
        <p className="mt-3 text-sm leading-6 text-[#666]" style={j}>
          This is a loan to Plentovo, not a bank deposit. The bank rates shown are typical published rates for {BANK_RATES.asOf}. Rates change often, so please check with your bank for today&rsquo;s rate.
        </p>

        <h2 className="mt-14 text-xs font-bold uppercase tracking-[.25em] text-[#DA292B]">How we work</h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-4">
          {[
            [ShoppingCart, 'A customer orders and pays on Takealot'],
            [Package, 'We source the product from our supplier'],
            [Truck, 'Takealot delivers it to the customer'],
            [Banknote, 'Takealot settles with us every Thursday'],
          ].map(([Icon, t], i, all) => {
            const I = Icon as typeof ShoppingCart;
            return (
              <div key={t as string} className="relative rounded-2xl border border-black/10 bg-white p-5">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#DA292B] text-white"><I size={24} strokeWidth={2} /></span>
                <p className="mt-4 text-xs font-bold uppercase tracking-widest text-[#DA292B]">Step {i + 1}</p>
                <p className="mt-1 font-bold leading-6">{t as string}</p>
                {i < all.length - 1 && <ChevronRight aria-hidden className="absolute -right-3 top-8 z-10 hidden rounded-full bg-white text-[#DA292B] sm:block" size={22} />}
              </div>
            );
          })}
        </div>
        <p className="mt-5 leading-7 text-[#444]" style={j}>We do not speculate. A product is sourced only once the order has been placed and paid for. Takealot handles fulfilment, delivery and the final customer conversation.</p>

        <figure className="mt-8 overflow-hidden rounded-2xl border border-black/10">
          <Image src="/invite/takealot-approval.jpg" alt="Takealot's email confirming Plentovo's application to sell on takealot.com was approved" width={1732} height={818} className="w-full" />
          <figcaption className="bg-[#F7F7F7] px-4 py-3 text-xs text-[#666]">Takealot&rsquo;s approval email to Plentovo.</figcaption>
        </figure>

        <h2 className="mt-14 text-xs font-bold uppercase tracking-[.25em] text-[#DA292B]">Your place</h2>
        <p className="mt-3 leading-7 text-[#444]" style={j}>To take your place, follow the three steps below. Accepting tells us you intend to invest the amount you choose. We will then contact you personally to confirm the details and how to pay. Nothing is paid on this page.</p>
        <InviteForm initialName={name} />

        <h2 className="mt-16 text-xs font-bold uppercase tracking-[.25em] text-[#DA292B]">The shop behind it</h2>
        <p className="mt-3 leading-7 text-[#444]" style={j}>Plentovo is a South African online shop for everyday home, kitchen, beauty and electronics, with delivery across the country. Browse it any time at plentovo.com.</p>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {shop.map(([label, src]) => (
            <div key={label} className="overflow-hidden rounded-2xl border border-black/10 bg-white">
              <Image src={src} alt={label} width={400} height={400} className="aspect-square w-full object-cover" />
              <p className="p-3 text-sm font-bold">{label}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 rounded-2xl border border-black/10 bg-white p-6 text-sm leading-7 text-[#444]">
          <p className="font-bold text-[#171B20]">{business.brand} · {business.legalName}</p>
          <p>Reg. {business.registrationNumber} · {business.registeredOffice}</p>
          <p>
            <a className="font-semibold text-[#DA292B]" href="https://plentovo.com">plentovo.com</a> · {business.email} · WhatsApp {business.phone}
          </p>
        </div>

        <p className="mt-16 border-t border-black/10 pt-6 text-sm text-[#666]">Plentovo · Masaphokati Global Shelf (Pty) Ltd · Reg. 2026/850096/07<br />Sibusiso Mavuso</p>
      </div>
    </main>
  );
}
