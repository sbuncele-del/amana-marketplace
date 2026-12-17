import {PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage} from 'pdf-lib';
import {INVITE_OPTIONS, formatRand, inviteReturn, type InviteOption} from '@/lib/partner-invite';

const RED = rgb(0.855, 0.161, 0.169);
const INK = rgb(0.086, 0.098, 0.118);
const GREY = rgb(0.44, 0.44, 0.44);
const LIGHT = rgb(0.968, 0.968, 0.968);
const W = 595.28;
const H = 841.89;
const M = 54;
const CW = W - M * 2;

export type AgreementInput = {id: string; name: string; email: string; amount: number; option: InviteOption; date?: Date};

async function logoBytes(file = 'plentovo-email.png') {
  try {
    const base = process.env.NEXT_PUBLIC_APP_URL || 'https://plentovo.com';
    const res = await fetch(`${base}/brand/${file}`);
    return res.ok ? new Uint8Array(await res.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

function wrap(text: string, font: PDFFont, size: number, width: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const t = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(t, size) <= width) line = t;
    else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function buildAgreementPdf(b: AgreementInput) {
  const doc = await PDFDocument.create();
  doc.setTitle('Plentovo Partner Agreement');
  doc.setAuthor('Plentovo');
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const logoData = await logoBytes();
  const logo = logoData ? await doc.embedPng(logoData) : null;
  const lightData = await logoBytes('plentovo-light-email.png');
  const logoLight = lightData ? await doc.embedPng(lightData) : null;
  const opt = INVITE_OPTIONS[b.option];
  const total = inviteReturn(b.amount, b.option);
  const interest = total - b.amount;
  const date = b.date ?? new Date();
  const dateText = date.toLocaleDateString('en-ZA', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Johannesburg'});
  const ref = `PLV-AGR-${date.getFullYear()}-${b.id.replace(/-/g, '').slice(0, 6).toUpperCase()}`;
  const period = b.option === '1M' ? 'one month' : 'six months';

  const pages: PDFPage[] = [];
  let page!: PDFPage;
  let y = 0;
  const newPage = () => {
    page = doc.addPage([W, H]);
    pages.push(page);
    const first = pages.length === 1;
    page.drawRectangle({x: 0, y: 0, width: W, height: 14, color: RED});
    page.drawRectangle({x: M, y: 40, width: CW, height: 0.6, color: rgb(0.85, 0.85, 0.85)});
    page.drawText(`Plentovo Partner Loan Agreement  |  ${ref}`, {x: M, y: 26, size: 7.5, font: reg, color: GREY});
    if (first) {
      page.drawRectangle({x: 0, y: H - 132, width: W, height: 132, color: INK});
      page.drawRectangle({x: 0, y: H - 136, width: W, height: 4, color: RED});
      if (logoLight) {
        const lh = 30;
        page.drawImage(logoLight, {x: M, y: H - 58, width: lh * (logoLight.width / logoLight.height), height: lh});
      }
      page.drawText('PARTNER LOAN AGREEMENT', {x: M, y: H - 98, size: 22, font: bold, color: rgb(1, 1, 1)});
      page.drawText('Between Plentovo and its Partner', {x: M, y: H - 118, size: 11, font: reg, color: rgb(0.95, 0.42, 0.43)});
      page.drawText(`Reference ${ref}`, {x: W - M - bold.widthOfTextAtSize(`Reference ${ref}`, 8.5), y: H - 52, size: 8.5, font: bold, color: rgb(1, 1, 1)});
      page.drawText(dateText, {x: W - M - reg.widthOfTextAtSize(dateText, 8.5), y: H - 65, size: 8.5, font: reg, color: rgb(0.8, 0.8, 0.8)});
      const pc = 'Private and confidential';
      page.drawText(pc, {x: W - M - reg.widthOfTextAtSize(pc, 8.5), y: H - 78, size: 8.5, font: reg, color: rgb(0.8, 0.8, 0.8)});
      y = H - 136 - 26;
    } else {
      if (logo) {
        const lh = 22;
        page.drawImage(logo, {x: M, y: H - M - lh + 6, width: lh * (logo.width / logo.height), height: lh});
      }
      page.drawRectangle({x: M, y: H - M - 18, width: CW, height: 1.2, color: RED});
      y = H - M - 44;
    }
  };
  const need = (h: number) => {
    if (y - h < 62) newPage();
  };
  const para = (text: string, o: {font?: PDFFont; size?: number; color?: ReturnType<typeof rgb>; indent?: number; justify?: boolean; gap?: number} = {}) => {
    const font = o.font ?? reg;
    const size = o.size ?? 10.5;
    const indent = o.indent ?? 0;
    const lines = wrap(text, font, size, CW - indent);
    need(lines.length * (size + 4.5) + 4);
    lines.forEach((l, i) => {
      const last = i === lines.length - 1;
      const words = l.split(' ');
      if (o.justify !== false && !last && words.length > 1) {
        const wordsW = words.reduce((a, w) => a + font.widthOfTextAtSize(w, size), 0);
        const gap = (CW - indent - wordsW) / (words.length - 1);
        let x = M + indent;
        for (const w of words) {
          page.drawText(w, {x, y, size, font, color: o.color ?? INK});
          x += font.widthOfTextAtSize(w, size) + gap;
        }
      } else page.drawText(l, {x: M + indent, y, size, font, color: o.color ?? INK});
      y -= size + 4.5;
    });
    y -= o.gap ?? 5;
  };
  const heading = (t: string) => {
    need(40);
    y -= 8;
    page.drawText(t, {x: M, y, size: 14, font: bold, color: RED});
    y -= 22;
  };
  const item = (marker: string, lead: string, text: string) => {
    const size = 10.5;
    const full = `${lead} ${text}`;
    const lines = wrap(full, reg, size, CW - 18);
    need(lines.length * (size + 4.5) + 4);
    page.drawText(marker, {x: M, y, size, font: bold, color: RED});
    lines.forEach((l, i) => {
      if (i === 0 && l.startsWith(lead)) {
        page.drawText(lead, {x: M + 18, y, size, font: bold, color: INK});
        page.drawText(l.slice(lead.length), {x: M + 18 + bold.widthOfTextAtSize(lead, size), y, size, font: reg, color: INK});
      } else page.drawText(l, {x: M + 18, y, size, font: reg, color: INK});
      y -= size + 4.5;
    });
    y -= 4;
  };
  const row = (label: string, value: string, lw = 150) => {
    const lines = wrap(value, reg, 10, CW - lw - 20);
    const labelLines = wrap(label, bold, 10, lw - 16);
    const h = Math.max(24, Math.max(lines.length, labelLines.length) * 14 + 10);
    need(h);
    page.drawRectangle({x: M, y: y - h + 14, width: lw, height: h, color: LIGHT});
    labelLines.forEach((l, i) => page.drawText(l, {x: M + 8, y: y - 2 - i * 14, size: 10, font: bold, color: INK}));
    lines.forEach((l, i) => page.drawText(l, {x: M + lw + 12, y: y - 2 - i * 14, size: 10, font: reg, color: INK}));
    page.drawRectangle({x: M, y: y - h + 13, width: CW, height: 0.6, color: rgb(0.87, 0.87, 0.87)});
    y -= h;
  };
  const clause = (num: string, text: string, lead?: string) => {
    const size = 10.2;
    const ind = 30;
    const full = lead ? `${lead} ${text}` : text;
    const lines = wrap(full, reg, size, CW - ind);
    need(lines.length * (size + 4.3) + 4);
    page.drawText(num, {x: M, y, size, font: bold, color: RED});
    lines.forEach((l, i) => {
      if (i === 0 && lead && l.startsWith(lead)) {
        page.drawText(lead, {x: M + ind, y, size, font: bold, color: INK});
        page.drawText(l.slice(lead.length), {x: M + ind + bold.widthOfTextAtSize(lead, size), y, size, font: reg, color: INK});
      } else {
        const last = i === lines.length - 1;
        const words = l.split(' ');
        if (!last && words.length > 1) {
          const wordsW = words.reduce((acc, w) => acc + reg.widthOfTextAtSize(w, size), 0);
          const gap = (CW - ind - wordsW) / (words.length - 1);
          let x = M + ind;
          for (const w of words) {
            page.drawText(w, {x, y, size, font: reg, color: INK});
            x += reg.widthOfTextAtSize(w, size) + gap;
          }
        } else page.drawText(l, {x: M + ind, y, size, font: reg, color: INK});
      }
      y -= size + 4.3;
    });
    y -= 3.5;
  };
  const section = (n: number, title: string, clauses: ([string, string] | string)[]) => {
    need(70);
    y -= 10;
    page.drawRectangle({x: M, y: y - 5, width: 20, height: 20, color: RED});
    page.drawText(String(n), {x: M + (n > 9 ? 4.5 : 7), y: y + 1, size: 11, font: bold, color: rgb(1, 1, 1)});
    page.drawText(title.toUpperCase(), {x: M + 30, y: y + 1, size: 11, font: bold, color: INK});
    page.drawRectangle({x: M + 30 + bold.widthOfTextAtSize(title.toUpperCase(), 11) + 10, y: y + 5, width: CW - 30 - bold.widthOfTextAtSize(title.toUpperCase(), 11) - 10, height: 0.6, color: rgb(0.85, 0.85, 0.85)});
    y -= 24;
    clauses.forEach((c, i) => (typeof c === 'string' ? clause(`${n}.${i + 1}`, c) : clause(`${n}.${i + 1}`, c[1], c[0])));
  };

  newPage();
  // Key terms
  const card = (x: number, w: number, label: string, value: string, hot = false) => {
    page.drawRectangle({x, y: y - 46, width: w, height: 56, color: hot ? rgb(1, 0.96, 0.96) : LIGHT});
    page.drawRectangle({x, y: y - 46, width: 3, height: 56, color: hot ? RED : rgb(0.8, 0.8, 0.8)});
    page.drawText(label, {x: x + 12, y: y - 4, size: 7.5, font: bold, color: GREY});
    page.drawText(value, {x: x + 12, y: y - 28, size: 17, font: bold, color: hot ? RED : INK});
  };
  page.drawText('KEY TERMS', {x: M, y, size: 9, font: bold, color: RED});
  y -= 16;
  const cw3 = (CW - 20) / 3;
  card(M, cw3, 'LOAN AMOUNT', formatRand(b.amount));
  card(M + cw3 + 10, cw3, `INTEREST (${opt.ratePct}, FIXED)`, formatRand(interest), true);
  card(M + (cw3 + 10) * 2, cw3, 'TOTAL REPAYABLE', formatRand(total));
  y -= 62;
  row('Partner', `${b.name}  |  ${b.email}`, 130);
  row('Repayment option', `${opt.label} (${period})`, 130);
  row('Start date', 'The day Plentovo confirms in writing that it has received the loan amount in full', 130);
  row('Due date', `${period.charAt(0).toUpperCase()}${period.slice(1)} after the start date`, 130);
  y -= 6;

  section(1, 'Parties', [
    ['Plentovo.', 'Masaphokati Global Shelf (Pty) Ltd, registration number 2026/850096/07, trading as Plentovo, of 26 Lemonwood Street, Eco-Park Estate, Centurion, Gauteng, 0157, represented by Sibusiso Mavuso (“Plentovo”).'],
    ['The Partner.', `${b.name}, email address ${b.email} (“the Partner”).`],
  ]);
  section(2, 'Background', [
    'Plentovo is a South African online shop that has been approved to sell on the Takealot marketplace. Plentovo sources a product only once a customer has placed and paid for an order.',
    'The Partner has accepted a personal invitation to place funds with Plentovo as a loan, so that Plentovo can source products for orders that customers have already placed and paid for.',
    'The parties record the terms of that loan in this agreement. It is a loan and not an investment in shares: the Partner does not become an owner of Plentovo.',
  ]);
  section(3, 'The loan', [
    ['Loan amount.', `The Partner lends ${formatRand(b.amount)} (“the Loan Amount”) to Plentovo, and Plentovo borrows it.`],
    ['Interest.', `Interest is fixed at ${opt.ratePct} of the Loan Amount, being ${formatRand(interest)}, for the whole term (${period}). No other interest, fee or charge applies.`],
    ['Amount repayable.', `Plentovo repays ${formatRand(total)} (“the Repayment Amount”), being the Loan Amount plus the interest, in one payment.`],
    ['Term and due date.', `The term starts on the day Plentovo receives the Loan Amount in full and confirms this in writing (“the Start Date”), and ends ${period} later (“the Due Date”).`],
    ['Unsecured.', 'The loan is unsecured. It is repaid from the daily operations of Plentovo, supported by the weekly settlements it receives from the marketplace.'],
  ]);
  section(4, 'The Partner’s commitment', [
    'The Partner will pay the Loan Amount in one payment, by electronic transfer, to the bank account that Plentovo confirms to the Partner personally by WhatsApp or telephone. The Partner will not pay to any other details, even if they appear to come from Plentovo.',
    'The Partner confirms that the Loan Amount is the Partner’s own money, lawfully obtained, and that the Partner is free to lend it.',
    'The Partner will give Plentovo the information reasonably needed to identify the Partner and keep proper records, and will keep this agreement and Plentovo’s way of working confidential.',
  ]);
  section(5, 'Plentovo’s commitment', [
    ['Use of funds.', 'Plentovo will use the Loan Amount only to source products for orders that customers have already placed and paid for. It will not use it to speculate, for personal spending, or for any other purpose.'],
    ['Repayment.', `Plentovo will pay the Repayment Amount in full, in one payment, by electronic transfer to the account the Loan Amount came from, on or before the Due Date. Nothing will be deducted from it.`],
    ['Early repayment.', 'Plentovo may repay earlier only if the Partner agrees in writing. The interest stays as agreed.'],
  ]);
  section(6, 'Transparency and integrity', [
    'Plentovo will keep a clear written record of the Loan Amount, the Start Date, the Due Date and the repayment, and will give the Partner a copy on request.',
    'Plentovo will tell the Partner the truth about how the Loan Amount has been used. On the Partner’s request, Plentovo will give a written account of how it was applied (the orders and purchases it supported) within seven days.',
    'If anything arises that could delay repayment, Plentovo will tell the Partner in writing as soon as it becomes aware, and in any event at least seven days before the Due Date, and will say why and when it will repay.',
    'If Plentovo cannot repay on the Due Date, the Loan Amount and the interest remain owed in full, no extra interest or charges are added, and Plentovo will agree a new repayment date with the Partner in writing and keep to it.',
    'Plentovo confirms that it is a registered company with the authority to enter into this agreement, and that what it has told the Partner about its business and about this loan is true.',
  ]);
  need(230);
  section(7, 'Service levels', [
    'Plentovo will meet the following times:',
  ]);
  row('Written confirmation of payment received', 'Within 2 business days of receiving the Loan Amount', 250);
  row('Reply to the Partner’s questions', 'Within 2 business days', 250);
  row('Written account of how the funds were used', 'Within 7 days of the Partner’s request', 250);
  row('Warning of any possible delay to repayment', 'At least 7 days before the Due Date', 250);
  row('Repayment', 'In full, on or before the Due Date', 250);
  row('Written confirmation of repayment', 'Within 2 business days of repaying', 250);
  y -= 8;
  section(8, 'General', [
    'This agreement is the whole agreement between the parties about the loan. A change is valid only if it is in writing and both parties agree to it.',
    'The parties will first try to resolve any disagreement by talking to each other in good faith. This agreement is governed by the law of South Africa.',
    'Notices may be given by email or WhatsApp to the details in this agreement. The parties agree that this agreement may be accepted and signed electronically.',
  ]);

  section(9, 'Acceptance', [
    `The Partner accepted a place on Plentovo’s personal invitation page on ${dateText}, choosing the Loan Amount and repayment option set out above, and by doing so agrees to this agreement.`,
    'Plentovo confirms this agreement by sending it to the Partner and by its written confirmation of receipt of the Loan Amount.',
  ]);
  y -= 10;
  need(150);
  const bw = (CW - 16) / 2;
  const sigBox = (x: number, title: string, name: string, note: string) => {
    page.drawRectangle({x, y: y - 120, width: bw, height: 132, borderColor: rgb(0.8, 0.8, 0.8), borderWidth: 0.8});
    page.drawRectangle({x, y: y + 2, width: bw, height: 10, color: RED});
    page.drawText(title.toUpperCase(), {x: x + 10, y: y - 14, size: 8, font: bold, color: RED});
    page.drawText(name, {x: x + 10, y: y - 30, size: 10, font: bold, color: INK});
    page.drawRectangle({x: x + 10, y: y - 72, width: bw - 20, height: 0.7, color: INK});
    page.drawText('Signature', {x: x + 10, y: y - 83, size: 7.5, font: reg, color: GREY});
    page.drawRectangle({x: x + 10, y: y - 106, width: (bw - 30) / 2, height: 0.7, color: INK});
    page.drawText('Date', {x: x + 10, y: y - 116, size: 7.5, font: reg, color: GREY});
    page.drawText(note, {x: x + 10, y: y - 20 - 24 + 0, size: 7.5, font: reg, color: GREY});
  };
  sigBox(M, 'Signed for Plentovo', 'Sibusiso Mavuso', 'Masaphokati Global Shelf (Pty) Ltd');
  sigBox(M + bw + 16, 'Accepted by the Partner', b.name, `Accepted online ${dateText}`);

  pages.forEach((p, i) => p.drawText(`Page ${i + 1} of ${pages.length}`, {x: W - M - 48, y: 26, size: 7.5, font: reg, color: GREY}));
  return Buffer.from(await doc.save());
}
