'use client';
import {useMemo, useState} from 'react';
import {INVITE_MAX, INVITE_MIN, INVITE_OPTIONS, inviteReturn, formatRand, type InviteOption} from '@/lib/partner-invite';

const WHATSAPP = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '27740126873').replace(/\D/g, '');

export function InviteForm({initialName}: {initialName: string}) {
  const [option, setOption] = useState<InviteOption>('6M');
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState('');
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
      const res = await fetch('/api/invite', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({name, phone, amount, option, requestKey})});
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Something went wrong.');
      setState('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      setState('idle');
    }
  }

  if (state === 'done') {
    const text = `Hi Sibusiso, this is ${name}. I would like to lend Plentovo ${formatRand(amount)}, with my money back ${INVITE_OPTIONS[option].label.toLowerCase().replace('back ', '')} (${formatRand(back)} in total). Please confirm the next steps.`;
    return (
      <div role="status" className="mt-8 rounded-3xl bg-[#171B20] p-8 text-white">
        <p className="text-xs font-bold uppercase tracking-[.25em] text-[#DA292B]">Your intention to lend is noted</p>
        <h3 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-extrabold">Thank you, {name.split(' ')[0]}.</h3>
        <p className="mt-4 leading-7 text-white/80" style={{textAlign: 'justify'}}>
          {formatRand(amount)} · {INVITE_OPTIONS[option].label.toLowerCase()} · {formatRand(back)} back. We will contact you personally to confirm the details and how to pay. Nothing has been paid yet.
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
              <p className="mt-1 text-sm text-[#666]">{formatRand(inviteReturn(10000, k))} back on every R10,000</p>
            </button>
          );
        })}
      </div>

      <p className="text-sm font-bold">Step 2. Your details and how much you would like to lend</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Your name
          <input required value={name} onChange={e => setName(e.target.value)} autoComplete="name" className="mt-1 w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-base font-normal" />
        </label>
        <label className="block text-sm font-semibold">WhatsApp / phone number
          <input required value={phone} onChange={e => setPhone(e.target.value)} autoComplete="tel" inputMode="tel" className="mt-1 w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-base font-normal" />
        </label>
      </div>
      <label className="block text-sm font-semibold">Amount you would like to lend (R3,500 to R30,000)
        <input required value={amountText} onChange={e => setAmountText(e.target.value)} inputMode="numeric" className="mt-1 w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-base font-normal" />
      </label>

      {valid && (
        <p className="rounded-2xl bg-[#F7F7F7] p-5 text-lg" style={{textAlign: 'justify'}}>
          You lend <strong>{formatRand(amount)}</strong>. You receive <strong>{formatRand(back)}</strong> back {INVITE_OPTIONS[option].label.toLowerCase().replace('back ','')}: your {formatRand(amount)} plus {formatRand(back - amount)} interest, paid together.
        </p>
      )}
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      <button disabled={state === 'sending'} className="w-full rounded-2xl bg-[#DA292B] px-8 py-4 text-lg font-extrabold text-white disabled:opacity-60 sm:w-auto">
        {state === 'sending' ? 'Securing your place…' : valid ? `Step 3. Accept: I would like to lend ${formatRand(amount)}` : 'Step 3. Accept my place'}
      </button>
    </form>
  );
}
