import type {Metadata} from 'next';
import {InviteForm} from './invite-form';

export const metadata: Metadata = {
  title: 'A private invitation',
  robots: {index: false, follow: false},
};

const firstName = (raw?: string | string[]) => {
  const v = (Array.isArray(raw) ? raw[0] : raw) ?? '';
  return v.replace(/[^\p{L}\p{M}' -]/gu, '').trim().slice(0, 40);
};

export default async function InvitePage({searchParams}: {searchParams: Promise<{name?: string | string[]}>}) {
  const name = firstName((await searchParams).name);
  const j = {textAlign: 'justify', hyphens: 'auto'} as const;
  return (
    <main className="min-h-screen bg-[#F6F3EE] text-[#171B20]">
      <section className="bg-[#171B20] px-6 pb-16 pt-12 text-white">
        <div className="mx-auto max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[.3em] text-[#DA292B]">Plentovo · By personal invitation</p>
          <h1 className="mt-6 font-[family-name:var(--font-playfair)] text-4xl font-extrabold leading-tight md:text-6xl">
            {name ? <>{name}, you are invited to be part of the growth.</> : <>You are invited to be part of the growth.</>}
          </h1>
          <p className="mt-6 max-w-xl text-lg text-white/75">A limited number of places, extended to a select few we trust.</p>
          <div className="mt-10 grid gap-px overflow-hidden rounded-2xl bg-white/15 sm:grid-cols-3">
            {[['4.4 million', 'Takealot customers now see our products'], ['Every Thursday', 'Takealot pays us, week in, week out'], ['Debt, not equity', 'Your capital is repaid with interest']].map(([a, b]) => (
              <div key={a} className="bg-[#171B20] p-5"><p className="text-2xl font-extrabold">{a}</p><p className="mt-1 text-sm text-white/65">{b}</p></div>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-6 py-14">
        <p className="text-lg leading-8" style={j}>
          It is an honour to extend this invitation to you personally. Plentovo, our growing South African online shop, has been approved to sell on Takealot, one of the country&rsquo;s largest online marketplaces, with over 4.4 million customers. Our products now reach that audience, and we are opening a limited number of places for trusted people to stand alongside us as this growth takes shape.
        </p>

        <h2 className="mt-14 text-xs font-bold uppercase tracking-[.25em] text-[#DA292B]">How we work</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {['A customer orders and pays on Takealot', 'We source the product from our supplier', 'Takealot delivers it and pays us every Thursday'].map((t, i) => (
            <div key={t} className="rounded-2xl bg-white p-5 shadow-sm"><p className="text-4xl font-extrabold text-[#DA292B]">{i + 1}</p><p className="mt-2 font-bold leading-6">{t}</p></div>
          ))}
        </div>
        <p className="mt-5 leading-7 text-[#444]" style={j}>We do not speculate. A product is sourced only once the order has been placed and paid for. Takealot handles fulfilment, delivery and the final customer conversation.</p>

        <h2 className="mt-14 text-xs font-bold uppercase tracking-[.25em] text-[#DA292B]">Your place</h2>
        <p className="mt-3 leading-7 text-[#444]" style={j}>Take a place from R3,500 up to R30,000. This is debt, not equity: your capital is repaid to you with interest. Choose how you would like to be repaid, and accept your place below.</p>
        <InviteForm initialName={name} />

        <p className="mt-16 border-t border-black/10 pt-6 text-sm text-[#666]">Plentovo · Masaphokati Global Shelf (Pty) Ltd · Reg. 2026/850096/07<br />Sibusiso Mavuso</p>
      </div>
    </main>
  );
}
