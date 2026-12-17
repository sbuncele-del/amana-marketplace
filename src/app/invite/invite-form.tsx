'use client';
import {useMemo, useState} from 'react';
import {INVITE_MAX, INVITE_MIN, INVITE_OPTIONS, BANK_RATES, bankInterest, greetingName, inviteReturn, formatRand, type InviteOption} from '@/lib/partner-invite';

const WHATSAPP = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '27740126873').replace(/\D/g, '');

export function InviteForm({initialName}: {initialName: string}) {
  const [option, setOption] = useState<InviteOption>('6M');
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState('');
  const [amountText, setAmountText] = useState('10000');
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');
  const requestKey = useMemo(() => crypto.randomUUID(), []);
  const amount = Number(amountText.replace(/\D/g, ''));
  const valid = amount >= INVITE_MIN && amount <= INVITE_MAX;
  const back = valid ? inviteReturn(amount, option) : 0;

  async function accept(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!valid) return setError(`Please choose an amount between ${formatRand(INVITE_MIN)} and ${formatRand(INVITE_MAX)}.`);
    setState('sending');
    try {
      const res = await fetch('/api/invite', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({name, email, amount, option, requestKey})});
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Something went wrong.');
      setState('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      setState('idle');
    }
  }

  if (state === 'done') {
    const text = `Hi Sibusiso, this is ${name}. I would like to invest ${formatRand(amount)} in Plentovo, with my money back ${INVITE_OPTIONS[option].label.toLowerCase().replace('back ', '')} (${formatRand(back)} in total). My email for the agreement and next steps is ${email}.`;
    return (
      <div role="status" className="mt-8 rounded-3xl bg-[#171B20] p-8 text-white">
        <p className="text-xs font-bold uppercase tracking-[.25em] text-[#DA292B]">Your intention to invest is noted</p>
        <h3 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-extrabold">Thank you, {greetingName(name)}.</h3>
        <p className="mt-4 leading-7 text-white/80" style={{textAlign: 'justify'}}>
          {formatRand(amount)} · {INVITE_OPTIONS[option].label.toLowerCase()} · {formatRand(back)} back. Send us a quick WhatsApp to confirm. We will then email you the agreement and share how to pay. Nothing has been paid yet.
        </p>
        <a href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="mt-6 inline-block rounded-xl bg-[#DA292B] px-6 py-3 font-bold text-white">Confirm on WhatsApp →</a>
      </div>
    );
  }

  return (
    <form onSubmit={accept} className="mt-8 space-y-6">
      <p className="text-sm font-bold">Step 1. Choose how you want to be repaid</p>
      <div className="grid gap-4 sm:grid-cols-2" role="radiogroup" aria-label="Repayment option">
        {(Object.keys(INVITE_OPTIONS) as InviteOption[]).map(k => {
          const o = INVITE_OPTIONS[k];
          const on = option === k;
          return (
            <button type="button" key={k} role="radio" aria-checked={on} onClick={() => setOption(k)}
              className={`rounded-2xl border-2 p-6 text-left transition ${on ? 'border-[#DA292B] bg-white shadow-md' : 'border-black/10 bg-white hover:border-black/30'}`}>
              <p className="text-5xl font-extrabold text-[#DA292B]">{o.ratePct}</p>
              <p className="mt-2 font-bold">Your money back {o.label.replace("Back ","")}, with {o.ratePct} interest</p>
              <p className="mt-1 text-sm text-[#666]">{valid ? `${formatRand(inviteReturn(amount, k))} back on your ${formatRand(amount)}` : `${formatRand(inviteReturn(10000, k))} back on every R10,000`}</p>
            </button>
          );
        })}
      </div>

      <p className="text-sm font-bold">Step 2. Your details and how much you would like to invest</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Your name
          <input required value={name} onChange={e => setName(e.target.value)} autoComplete="name" className="mt-1 w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-base font-normal" />
        </label>
        <label className="block text-sm font-semibold">Your email address
          <input required type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" inputMode="email" className="mt-1 w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-base font-normal" />
        </label>
      </div>
      <div className="rounded-2xl border border-black/10 p-5">
        <label className="block text-sm font-semibold">Amount you would like to invest (R3,500 to R30,000)
          <input required value={amountText} onChange={e => setAmountText(e.target.value)} inputMode="numeric" className="mt-1 w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-2xl font-extrabold" />
        </label>
        <input type="range" aria-label="Amount to invest" min={INVITE_MIN} max={INVITE_MAX} step={500} value={valid ? amount : INVITE_MIN}
          onChange={e => setAmountText(e.target.value)} className="mt-4 w-full accent-[#DA292B]" />
        <div className="mt-1 flex justify-between text-xs text-[#666]"><span>{formatRand(INVITE_MIN)}</span><span>{formatRand(INVITE_MAX)}</span></div>
        <div className="mt-4 flex flex-wrap gap-2">
          {[3500, 5000, 10000, 15000, 20000, 30000].map(v => (
            <button type="button" key={v} onClick={() => setAmountText(String(v))}
              className={`rounded-full border px-4 py-2 text-sm font-bold ${amount === v ? 'border-[#DA292B] bg-[#DA292B] text-white' : 'border-black/15 bg-white hover:border-black/40'}`}>{formatRand(v)}</button>
          ))}
        </div>

        {valid ? (
          <div className="mt-5" aria-live="polite">
            <p className="text-sm font-bold">If you invest {formatRand(amount)}, you make:</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {(Object.keys(INVITE_OPTIONS) as InviteOption[]).map(k => {
                const o = INVITE_OPTIONS[k];
                const total = inviteReturn(amount, k);
                const interest = total - amount;
                const months = k === '1M' ? 1 : 6;
                const bank = bankInterest(amount, k);
                const on = option === k;
                return (
                  <button type="button" key={k} onClick={() => setOption(k)}
                    className={`rounded-2xl border-2 p-5 text-left transition ${on ? 'border-[#DA292B] bg-[#FFF5F5]' : 'border-black/10 bg-white hover:border-black/30'}`}>
                    <p className="text-xs font-bold uppercase tracking-widest text-[#666]">{o.label}</p>
                    <p className="mt-1 text-3xl font-extrabold text-[#DA292B]">+{formatRand(interest)}</p>
                    <p className="text-sm font-semibold">interest ({o.ratePct}) over {months} {months === 1 ? 'month' : 'months'}</p>
                    {months > 1 && <p className="mt-1 text-sm text-[#555]">about {formatRand(Math.round(interest / months))} a month, passive income</p>}
                    <p className="mt-3 border-t border-black/10 pt-3 text-sm">You receive <strong>{formatRand(total)}</strong> in total</p>
                    <p className="mt-2 rounded-lg bg-[#F7F7F7] p-2 text-xs text-[#444]">
                      Same {formatRand(amount)} at a bank ({k === '1M' ? `32-day notice, ${BANK_RATES.notice32}% a year` : `6-month fixed deposit, ${BANK_RATES.fixed6}% a year`}): about <strong>+{formatRand(bank)}</strong>. <strong>{formatRand(interest - bank)} more</strong> with Plentovo.
                    </p>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-[#666]">Interest is paid together with your capital at the end of the period.</p>
          </div>
        ) : (
          <p className="mt-4 text-sm font-semibold text-red-700">Enter an amount between {formatRand(INVITE_MIN)} and {formatRand(INVITE_MAX)}.</p>
        )}
      </div>

      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      <button disabled={state === 'sending'} className="w-full rounded-2xl bg-[#DA292B] px-8 py-4 text-lg font-extrabold text-white disabled:opacity-60 sm:w-auto">
        {state === 'sending' ? 'Securing your place…' : valid ? `Step 3. Accept: I would like to invest ${formatRand(amount)}` : 'Step 3. Accept my place'}
      </button>
    </form>
  );
}
