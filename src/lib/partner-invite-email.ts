import {INVITE_OPTIONS, formatRand, type InviteOption} from '@/lib/partner-invite';

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]!));

/** South African friendly WhatsApp number: 0821234567 -> 27821234567. */
export function waNumber(phone: string) {
  const digits = phone.replace(/\D/g, '');
  return phone.trim().startsWith('+') ? digits : digits.startsWith('0') ? `27${digits.slice(1)}` : digits;
}

export function partnerCommitmentEmail(b: {name: string; phone: string; amount: number; option: InviteOption; back: number}) {
  const opt = INVITE_OPTIONS[b.option];
  const interest = b.back - b.amount;
  const months = b.option === '1M' ? 1 : 6;
  const due = new Date();
  due.setMonth(due.getMonth() + months);
  const dueText = due.toLocaleDateString('en-ZA', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Johannesburg'});
  const when = new Date().toLocaleString('en-ZA', {dateStyle: 'long', timeStyle: 'short', timeZone: 'Africa/Johannesburg'});
  const wa = `https://wa.me/${waNumber(b.phone)}?text=${encodeURIComponent(`Hi ${b.name}, thank you for accepting your place with Plentovo. I would like to confirm the details with you.`)}`;
  const red = '#DA292B';
  const row = (label: string, value: string, strong = false) =>
    `<tr><td style="padding:12px 0;border-bottom:1px solid #EEEEEE;color:#6B6B6B;font-size:14px">${label}</td><td style="padding:12px 0;border-bottom:1px solid #EEEEEE;text-align:right;font-size:15px;color:#111111;${strong ? 'font-weight:700' : ''}">${value}</td></tr>`;
  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#F3F3F3">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(b.name)} has accepted their place: ${formatRand(b.amount)}, back ${opt.label.toLowerCase().replace('back ', '')}.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F3F3F3"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#FFFFFF;border-radius:16px;overflow:hidden;font-family:Arial,Helvetica,sans-serif">
<tr><td style="background:#16191E;padding:26px 32px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
  <td style="width:44px"><img src="https://plentovo.com/brand/plentovo-icon.png" width="40" height="40" alt="Plentovo" style="display:block;border-radius:9px"></td>
  <td style="padding-left:12px;color:#FFFFFF;font-size:20px;font-weight:700">plentovo</td>
  <td align="right" style="color:#F26B6C;font-size:11px;font-weight:700;letter-spacing:2px">PARTNER INVITATION</td></tr></table>
</td></tr>
<tr><td style="background:${red};padding:30px 32px">
  <p style="margin:0;color:#FFD9D9;font-size:12px;font-weight:700;letter-spacing:2px">A PLACE HAS BEEN ACCEPTED</p>
  <h1 style="margin:10px 0 0;color:#FFFFFF;font-size:28px;line-height:34px">${esc(b.name)} is in.</h1>
  <p style="margin:8px 0 0;color:#FFFFFF;font-size:16px">${formatRand(b.amount)} &middot; back ${esc(opt.label.toLowerCase().replace('back ', ''))}</p>
</td></tr>
<tr><td style="padding:28px 32px 8px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
    <td width="33%" style="padding-right:8px"><div style="background:#F7F7F7;border-radius:12px;padding:16px"><div style="font-size:11px;color:#6B6B6B;letter-spacing:1px">AMOUNT</div><div style="font-size:20px;font-weight:700;color:#111111;margin-top:6px">${formatRand(b.amount)}</div></div></td>
    <td width="33%" style="padding:0 4px"><div style="background:#F7F7F7;border-radius:12px;padding:16px"><div style="font-size:11px;color:#6B6B6B;letter-spacing:1px">INTEREST ${esc(opt.ratePct)}</div><div style="font-size:20px;font-weight:700;color:${red};margin-top:6px">+${formatRand(interest)}</div></div></td>
    <td width="33%" style="padding-left:8px"><div style="background:#F7F7F7;border-radius:12px;padding:16px"><div style="font-size:11px;color:#6B6B6B;letter-spacing:1px">TOTAL BACK</div><div style="font-size:20px;font-weight:700;color:#111111;margin-top:6px">${formatRand(b.back)}</div></div></td>
  </tr></table>
</td></tr>
<tr><td style="padding:12px 32px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">
  ${row('Partner', esc(b.name), true)}
  ${row('Phone / WhatsApp', esc(b.phone))}
  ${row('Repayment option', `${esc(opt.label)} &middot; ${esc(opt.ratePct)}`)}
  ${row('Repayment due around', dueText)}
  ${row('Accepted', when)}
</table></td></tr>
<tr><td style="padding:28px 32px 8px">
  <table role="presentation" cellpadding="0" cellspacing="0"><tr>
  <td style="background:${red};border-radius:10px"><a href="${wa}" style="display:inline-block;padding:14px 24px;color:#FFFFFF;font-size:15px;font-weight:700;text-decoration:none">Confirm on WhatsApp</a></td>
  <td style="padding-left:12px"><a href="tel:+${waNumber(b.phone)}" style="display:inline-block;padding:13px 22px;color:#111111;font-size:15px;font-weight:700;text-decoration:none;border:1px solid #CCCCCC;border-radius:10px">Call</a></td>
  </tr></table>
</td></tr>
<tr><td style="padding:16px 32px 30px"><p style="margin:0;color:#6B6B6B;font-size:13px;line-height:20px">Their acceptance is an intention only. Nothing has been paid yet. Contact them personally to confirm the details and how to pay.</p></td></tr>
<tr><td style="background:#FAFAFA;border-top:1px solid #EEEEEE;padding:18px 32px"><p style="margin:0;color:#8A8A8A;font-size:12px;line-height:18px">Plentovo &middot; Masaphokati Global Shelf (Pty) Ltd &middot; Reg. 2026/850096/07<br>Saved in the partner commitments list.</p></td></tr>
</table></td></tr></table></body></html>`;
  return {subject: `Partner commitment: ${b.name} · ${formatRand(b.amount)} · ${opt.label}`, html};
}
