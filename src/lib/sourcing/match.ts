export type MatchLevel = 'EXACT' | 'CLOSE' | 'SIMILAR';

const NOUNS: [string, RegExp][] = [
  ['air fryer', /air ?fryer|airfryer/i], ['kettle', /kettle(?!bell)/i], ['blender', /blender/i], ['juicer', /juicer|juice extractor/i],
  ['food processor', /food processor|chopper/i], ['mixer', /mixer/i], ['toaster', /toaster/i], ['sandwich maker', /sandwich|panini|snackwich/i],
  ['waffle maker', /waffle/i], ['rice cooker', /rice cooker/i], ['pressure cooker', /pressure cooker|multi.?cooker|slow cooker/i],
  ['stove', /stove|\bhob\b|hot ?plate|cooktop|burner|gas cooker/i], ['coffee', /coffee|espresso/i], ['steamer', /steamer/i], ['iron', /\biron\b/i],
  ['vacuum', /vacuum/i], ['heater', /heater|fireplace/i], ['fan', /\bfan\b/i], ['humidifier', /humidifier|dehumidifier|purifier/i],
  ['hair dryer', /hair ?dryer|blow ?dryer/i], ['straightener', /straightener|curler|hair styl/i], ['shaver', /shaver|trimmer|clipper/i],
  ['water dispenser', /water dispenser/i], ['washing machine', /washing machine/i], ['fridge', /fridge|freezer/i], ['oven', /\boven\b/i],
];
const PARTS = /filter|spare|cover|replacement|bag\b|brush|remote|part\b|cleaner|accessor|stand\b|\bcable|knob|pusher|\blid\b|\bjug\b|\bjar\b|blade|mesh|\bbowl\b|handle|element|thermostat|\bseal|gasket|\bdoor\b|\bpan\b|\btray\b|\bbasket\b|\bpot\b|\bhose|regulator|\bgrid\b|paddle|whisk|refill|liner|glove/i;
const STOP = new Set('the a an and or with for of in to by on electric portable mini home use kitchen high power digital smart multi multifunction function functional large capacity stainless steel black white new pro set pc pcs piece'.split(' '));
const BRANDS = ['xiaomi', 'milex', 'alva', 'kenwood', 'defy', 'russell', 'hobbs', 'goldair', 'pineware', 'blaupunkt', 'univa', 'salton', 'mellerware', 'bosch', 'samsung', 'lg', 'hisense', 'condere', 'igia', 'winx', 'homemax', 'elektra', 'philips', 'tefal', 'sunbeam', 'taurus', 'nutribullet', 'ninja', 'cosori', 'midea'];

export const noun = (t: string) => NOUNS.find(([, p]) => p.test(t))?.[0];
export const isPart = (t: string) => PARTS.test(t);
export function litres(t: string) {
  const m = t.match(/(\d+(?:[.,]\d+)?)\s?(?:l|ltr|litre|liter)s?\b/i);
  return m ? Number(m[1].replace(',', '.')) : undefined;
}
export function watts(t: string) {
  const m = t.match(/(\d{3,5})\s?w\b/i);
  return m ? Number(m[1]) : undefined;
}
export function brand(t: string) {
  const l = t.toLowerCase();
  return BRANDS.find((b) => new RegExp(`\\b${b}\\b`).test(l));
}
export function tokens(t: string) {
  return new Set((t.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => w.length > 1 && !STOP.has(w)));
}
/** A model code looks like H125BC, DAF6386DBD, MOA26.600SS: letters and digits mixed. */
export function modelCodes(t: string) {
  return new Set((t.match(/\b(?=[A-Za-z0-9.\-]*\d)(?=[A-Za-z0-9.\-]*[A-Za-z])[A-Za-z0-9][A-Za-z0-9.\-]{3,}\b/g) ?? []).map((m) => m.toLowerCase()).filter((m) => !/^\d+(w|l|ml|kg|cm|mm)$/.test(m)));
}

export type Match = {level: MatchLevel; score: number; why: string[]};

/** Compare the product ordered with a supplier listing. Returns null when they are not the same kind of thing. */
export function compare(ordered: {name: string; sku?: string}, listing: {title: string; sku?: string}): Match | null {
  if (isPart(listing.title) && !isPart(ordered.name)) return null;
  const n0 = noun(ordered.name);
  const n1 = noun(listing.title);
  if (!n0 || n0 !== n1) return null;
  const why: string[] = [];
  if (ordered.sku && listing.sku && ordered.sku.trim().toLowerCase() === listing.sku.trim().toLowerCase()) {
    return {level: 'EXACT', score: 1, why: ['Same SKU']};
  }
  const c0 = litres(ordered.name), c1 = litres(listing.title);
  const w0 = watts(ordered.name), w1 = watts(listing.title);
  let conflict = false;
  if (c0 && c1) { if (Math.abs(c0 - c1) <= 0.05 * c0) why.push(`Same capacity ${c0}L`); else conflict = true; }
  if (w0 && w1) { if (Math.abs(w0 - w1) <= 0.1 * w0) why.push(`Same power ${w0}W`); else conflict = true; }
  const b0 = brand(ordered.name), b1 = brand(listing.title);
  let brandOk = true;
  if (b0 && b1) { if (b0 === b1) why.push(`Same brand (${b0})`); else { brandOk = false; why.push(`Different brand (${b0} vs ${b1})`); } }
  else if (b0 !== b1) { brandOk = false; why.push(b0 ? 'Brand not shown on supplier listing' : 'Supplier lists a brand, order does not'); }
  const m0 = modelCodes(ordered.name), m1 = modelCodes(listing.title);
  const sharedModel = [...m0].some((m) => m1.has(m));
  const modelClash = m0.size > 0 && m1.size > 0 && !sharedModel;
  if (sharedModel) why.push('Same model code');
  if (modelClash) why.push('Different model code');
  const t0 = tokens(ordered.name), t1 = tokens(listing.title);
  const inter = [...t0].filter((x) => t1.has(x)).length;
  const jac = inter / Math.max(1, new Set([...t0, ...t1]).size);
  let score = 0.5 * jac + (c0 && c1 && !conflict ? 0.3 : 0) + (w0 && w1 && !conflict ? 0.2 : 0) + (sharedModel ? 0.3 : 0);
  score = Math.max(0, Math.min(1, score));
  if (conflict) return {level: 'SIMILAR', score: Math.min(score, 0.34), why: [...why, 'Size or power differs from the order']};
  if (score < 0.3) return null;
  if (!modelClash && brandOk && (sharedModel || jac >= 0.7)) return {level: 'EXACT', score, why: why.length ? why : ['Same name']};
  if (!modelClash && jac >= 0.45 && (b0 === b1 || !b0)) return {level: 'CLOSE', score, why};
  return {level: 'SIMILAR', score, why};
}
