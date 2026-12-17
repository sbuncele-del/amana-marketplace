import {FEES} from './config';

export type Category = 'small_kitchen' | 'large' | 'other';

export function categoryFor(name: string): Category {
  if (/air ?fryer|kettle|blender|juicer|toaster|sandwich|waffle|cooker|coffee|espresso|mixer|food processor|frother|popcorn|steamer(?!.*garment)/i.test(name)) return 'small_kitchen';
  if (/washing machine|fridge|freezer|dishwasher|geyser|hob\b/i.test(name)) return 'large';
  return 'other';
}

export function fulfilmentFee(kg?: number) {
  if (kg == null || kg <= 7) return FEES.fulfilment.upTo7kg;
  if (kg <= 25) return FEES.fulfilment.upTo25kg;
  return FEES.fulfilment.over25kg;
}

/** Profit for ONE unit sold at sellPrice (VAT included), bought at supplierPrice. */
export function unitProfit(opts: {sellPrice: number; supplierPrice: number; category: Category; kg?: number; parcel?: number}) {
  const successFee = opts.sellPrice * FEES.success[opts.category] * (1 + FEES.vat);
  const fulfil = fulfilmentFee(opts.kg) * (1 + FEES.vat);
  const parcel = opts.parcel ?? FEES.parcelToTakealot;
  const profit = opts.sellPrice - successFee - fulfil - parcel - opts.supplierPrice;
  return {profit, margin: opts.sellPrice > 0 ? profit / opts.sellPrice : 0, successFee, fulfil, parcel};
}

/** Add business days (Mon-Fri). South African public holidays are not modelled. */
export function addBusinessDays(from: Date, days: number) {
  const d = new Date(from);
  let left = days;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    const wd = d.getDay();
    if (wd !== 0 && wd !== 6) left--;
  }
  return d;
}
