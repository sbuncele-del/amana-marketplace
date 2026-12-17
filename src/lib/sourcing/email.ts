import {esc} from '@/lib/mail/layout';
import {siteUrl} from '@/lib/site';
import type {LineQuote, Offer} from './quote';

const rand = (n: number) => `${n < 0 ? '-' : ''}R${Math.abs(n).toLocaleString('en-ZA', {minimumFractionDigits: 0, maximumFractionDigits: 0})}`;
const date = (d: Date) => d.toLocaleDateString('en-ZA', {weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Africa/Johannesburg'});
const LABEL = {EXACT: 'Exact', CLOSE: 'Close: check', SIMILAR: 'Similar: not the same'} as const;
const COLOUR = {EXACT: '#0a7d36', CLOSE: '#9a6700', SIMILAR: '#a40e26'} as const;

function row(o: Offer, i: number, best: boolean) {
  const bg = best ? '#E8F6EC' : o.level === 'EXACT' ? '#FFFFFF' : '#FFF8E5';
  const td = 'padding:8px 6px;border-bottom:1px solid #E6E6E6;font-size:12.5px;vertical-align:top;';
  const stock = o.inStock === false ? '<span style="color:#a40e26">Out</span>' : o.inStock ? 'In stock' : 'Not shown';
  return `<tr style="background:${bg}">
<td style="${td}">${best ? '<b>BUY</b>' : i + 1}</td>
<td style="${td}"><b>${esc(o.supplier)}</b>${o.ours ? '<br><span style="display:inline-block;background:#16191E;color:#fff;font-size:10px;font-weight:700;padding:2px 6px;border-radius:3px;letter-spacing:.5px">OUR SUPPLIER</span>' : ''}<br><span style="color:#707070;font-size:11px">${esc(o.how)}</span></td>
<td style="${td}"><a href="${esc(o.url)}" style="color:#0563C1">${esc(o.title)}</a></td>
<td style="${td}"><b style="color:${COLOUR[o.level]}">${LABEL[o.level]}</b><br><span style="color:#707070;font-size:11px">${esc(o.why.join('; '))}</span></td>
<td style="${td}">${stock}</td>
<td style="${td}text-align:right">${rand(o.price)}</td>
<td style="${td}text-align:right">${rand(o.total)}</td>
<td style="${td}">${esc(date(o.readyBy))}</td>
<td style="${td}text-align:right;color:${o.profitTotal < 0 ? '#a40e26' : '#16191E'}">${o.level === 'EXACT' ? `<b>${rand(o.profitTotal)}</b>` : '<span style="color:#707070">n/a</span>'}</td>
<td style="${td}text-align:right;color:${o.marginPct < 0 ? '#a40e26' : '#16191E'}">${o.level === 'EXACT' ? `<b>${(o.marginPct * 100).toFixed(0)}%</b>` : '<span style="color:#707070">n/a</span>'}</td></tr>`;
}

export function sourcingEmail(args: {orderRef: string; quotes: LineQuote[]; generatedAt?: Date}) {
  const {orderRef, quotes} = args;
  const th = 'padding:8px 6px;background:#16191E;color:#FFFFFF;font-size:11px;text-align:left;letter-spacing:.5px;';
  const blocks = quotes.map((q) => {
    const rec = q.recommended;
    const banner = rec
      ? `<div style="background:#E8F6EC;border-left:4px solid #0a7d36;padding:12px 14px;margin:10px 0;font-size:14px"><b>Recommended: buy at ${esc(rec.supplier)}</b>, ${rand(rec.price)} each (${rand(rec.total)} for ${q.line.quantity}). Ready by ${esc(date(rec.readyBy))}. Expected profit ${rand(rec.profitTotal)} (${(rec.marginPct * 100).toFixed(0)}% margin). This is an exact match.${rec.profitTotal < 0 ? ' <b style="color:#a40e26">WARNING: this sale loses money at the Takealot price. Think before you buy.</b>' : ''}</div>`
      : `<div style="background:#FDECEC;border-left:4px solid #DA292B;padding:12px 14px;margin:10px 0;font-size:14px"><b>No exact match to recommend.</b> ${esc(q.warning ?? '')}</div>`;
    const table = q.offers.length
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #E6E6E6">
<tr><th style="${th}">#</th><th style="${th}">Shop</th><th style="${th}">Their listing</th><th style="${th}">Is it the same product?</th><th style="${th}">Stock</th><th style="${th}text-align:right">Price each</th><th style="${th}text-align:right">Total</th><th style="${th}">Ready by</th><th style="${th}text-align:right">Profit</th><th style="${th}text-align:right">Margin</th></tr>
${q.offers.map((o, i) => row(o, i, o === rec)).join('')}</table>`
      : '<p style="font-size:13px;color:#707070">No shop found with this product below the Takealot price.</p>';
    const fails = q.failures.length ? `<p style="font-size:11px;color:#a40e26;margin:6px 0 0">Shops that could not be searched right now: ${q.failures.map((f) => `${esc(f.supplier)} (${esc(f.error)})`).join('; ')}</p>` : '';
    return `<h3 style="margin:22px 0 4px;font-size:16px">${esc(q.line.name)}</h3>
<p style="margin:0;font-size:13px;color:#555">Ordered: <b>${q.line.quantity}</b> at <b>${rand(q.line.sellPrice)}</b> each on Takealot${q.line.sku ? ` &middot; SKU ${esc(q.line.sku)}` : ''}${q.ourSupplierName ? ` &middot; Our supplier: <b>${esc(q.ourSupplierName)}</b>` : ''}</p>${banner}${table}${fails}`;
  }).join('');
  const html = `<!doctype html><html><body style="margin:0;background:#F3F3F3;font-family:Arial,Helvetica,sans-serif;color:#16191E">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:18px 8px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:820px;background:#fff;border-radius:12px;overflow:hidden">
<tr><td style="background:#16191E;padding:20px 24px"><img src="${siteUrl}/brand/plentovo-light-email.png" width="150" alt="Plentovo" style="display:block"></td></tr>
<tr><td style="background:#DA292B;padding:20px 24px;color:#fff"><div style="font-size:11px;letter-spacing:2px;font-weight:700;color:#FFD9D9">TAKEALOT ORDER: WHERE TO BUY</div><div style="font-size:22px;font-weight:700;margin-top:6px">Order ${esc(orderRef)}</div></td></tr>
<tr><td style="padding:8px 24px 24px">${blocks}
<p style="font-size:11px;color:#707070;margin-top:22px;line-height:1.6">Internal only. Prices are what each supplier shows right now. Profit is after Takealot's fees (success fee and fulfilment, plus VAT on both) and the parcel to the Takealot warehouse; those fee numbers are unconfirmed settings. "Ready by" counts business days from today and ignores public holidays. Only an <b>Exact</b> match is ever recommended or given a profit figure. <b>OUR SUPPLIER</b> marks where the shop normally sources the product. Nothing has been bought.</p></td></tr>
</table></td></tr></table></body></html>`;
  const top = quotes.map((q) => q.recommended ? `${q.line.name}: ${q.recommended.supplier} ${rand(q.recommended.price)}` : `${q.line.name}: no exact match`).join(' | ');
  return {subject: `Takealot order ${orderRef}: ${top}`.slice(0, 180), html};
}
