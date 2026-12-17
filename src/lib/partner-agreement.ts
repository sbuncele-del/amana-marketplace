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

async function logoBytes() {
  try {
    const base = process.env.NEXT_PUBLIC_APP_URL || 'https://plentovo.com';
    const res = await fetch(`${base}/brand/plentovo-email.png`);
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
    if (logo) {
      const lh = 30;
      page.drawImage(logo, {x: M, y: H - M - lh + 8, width: lh * (logo.width / logo.height), height: lh});
    }
    page.drawRectangle({x: M, y: H - M - 28, width: CW, height: 1.2, color: RED});
    page.drawRectangle({x: 0, y: 0, width: W, height: 14, color: RED});
    page.drawText('Masaphokati Global Shelf (Pty) Ltd, trading as Plentovo  |  Reg. 2026/850096/07  |  plentovo.com', {x: M, y: 28, size: 7.5, font: reg, color: GREY});
    y = H - M - 56;
  };
  const need = (h: number) => {
    if (y - h < 56) newPage();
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
  const row = (label: string, value: string) => {
    const lines = wrap(value, reg, 10, CW - 170);
    const h = Math.max(24, lines.length * 14 + 10);
    need(h);
    page.drawRectangle({x: M, y: y - h + 14, width: 150, height: h, color: LIGHT});
    page.drawText(label, {x: M + 8, y: y - 2, size: 10, font: bold, color: INK});
    lines.forEach((l, i) => page.drawText(l, {x: M + 162, y: y - 2 - i * 14, size: 10, font: reg, color: INK}));
    page.drawRectangle({x: M, y: y - h + 13, width: CW, height: 0.6, color: rgb(0.87, 0.87, 0.87)});
    y -= h;
  };

  newPage();
  page.drawText('Partner Agreement', {x: M, y, size: 26, font: bold, color: INK});
  y -= 22;
  page.drawText('Our commitment and promise to you', {x: M, y, size: 12, font: reg, color: RED});
  y -= 18;
  page.drawText(`Reference ${ref}   |   ${dateText}   |   Private and confidential`, {x: M, y, size: 8.5, font: reg, color: GREY});
  y -= 14;

  heading('Our message');
  para('It is an honour to extend this invitation to you personally. Plentovo, our growing South African online shop, has been approved to sell on Takealot, one of the country’s largest online marketplaces, with over 4.4 million customers. We are opening a limited number of places for trusted people to stand alongside us as this growth takes shape.');
  para('This agreement sets out, in plain terms, what you are placing with us, what we commit to do with it, and what you receive in return. It is debt, not equity: your capital is repaid to you in full, with interest.');

  heading('The agreement at a glance');
  row('Partner', b.name);
  row('Email', b.email);
  row('Amount placed', formatRand(b.amount));
  row('Repayment option', `${opt.label}, ${opt.ratePct} interest`);
  row('Interest', formatRand(interest));
  row('Total repayable to you', formatRand(total));
  row('Repayment due', `${period.charAt(0).toUpperCase()}${period.slice(1)} after the date we confirm in writing that your payment has been received`);
  row('Nature of the agreement', 'Debt, repaid with interest. No ownership of Plentovo is created.');
  y -= 8;

  heading('Our commitment and promise');
  para('Plentovo commits to the following:', {gap: 3});
  item('•', 'Purpose.', 'Your capital is used only to source products for orders that customers have already placed and paid for. We do not speculate with it.');
  item('•', 'Repayment in full.', 'We repay your capital together with the agreed interest, in one payment, on the due date.');
  item('•', 'Source of repayment.', 'Repayment is made from the daily operations of the business, supported by the weekly settlements we receive from the marketplace.');
  item('•', 'Fixed return.', 'The interest is fixed by the option you chose. It does not change and nothing is deducted from it.');
  item('•', 'Written confirmation.', 'We confirm in writing when your payment is received, and again when you have been repaid in full.');
  item('•', 'Open communication.', 'You can ask us about your placement at any time and we will respond promptly.');

  heading('Conditions');
  item('1.', 'Debt, not equity.', 'You do not become an owner of Plentovo or Masaphokati Global Shelf (Pty) Ltd, and you do not share in its profits or decisions. Your return is the fixed interest only.');
  item('2.', 'Amount.', 'The amount placed is between R3,500 and R30,000, as set out above.');
  item('3.', 'Choice of option.', 'You chose to be repaid within 1 month with 7% interest, or in 6 months with 20% interest, as set out above. The choice is fixed once your payment is confirmed.');
  item('4.', 'Start date.', 'The period begins on the date we confirm in writing that your payment has been received. Accepting a place on the invitation page is an intention only and is not a payment.');
  item('5.', 'Payment details.', 'Payment details are supplied by Plentovo directly, in the confirmation conversation. Please pay only to details we give you personally.');
  item('6.', 'Single payment.', 'Capital and interest are repaid together, in one payment, to the account from which your placement came, unless you ask us in writing to pay elsewhere.');
  item('7.', 'Confidentiality.', 'This agreement and the way Plentovo operates are shared with you in confidence and are not to be passed on without our consent.');
  item('8.', 'Further partnership.', 'If you would like to explore a different or larger partnership, please speak to us. It will be agreed separately.');

  heading('How it is confirmed');
  item('1.', 'You accept your place', 'on your personal invitation page, choosing your amount and repayment option.');
  item('2.', 'We contact you personally', 'on WhatsApp to confirm the details and share the payment details.');
  item('3.', 'You make your payment', 'and we confirm in writing that it has been received. The period starts on that date.');
  item('4.', 'We repay you', 'in full, with the agreed interest, on the due date, and confirm in writing once settled.');

  heading('Confirmation');
  para('By confirming below, each party confirms that it has read and agrees to this agreement.');
  y -= 10;
  need(120);
  page.drawText('For Plentovo (Masaphokati Global Shelf (Pty) Ltd)', {x: M, y, size: 10, font: bold, color: INK});
  y -= 34;
  page.drawText('Name: Sibusiso Mavuso        Signature: ______________________        Date: ____________', {x: M, y, size: 10, font: reg, color: INK});
  y -= 36;
  page.drawText(`Partner: ${b.name}`, {x: M, y, size: 10, font: bold, color: INK});
  y -= 34;
  page.drawText('Signature: ______________________        Date: ____________', {x: M, y, size: 10, font: reg, color: INK});

  pages.forEach((p, i) => p.drawText(`Page ${i + 1} of ${pages.length}`, {x: W - M - 50, y: 28, size: 7.5, font: reg, color: GREY}));
  return Buffer.from(await doc.save());
}
