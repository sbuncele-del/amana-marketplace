import type {Supplier} from './config';

export type Listing = {title: string; price: number; url: string; inStock: boolean | null; sku?: string};
export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

const UA = {'User-Agent': 'Mozilla/5.0'};
const TIMEOUT_MS = 12_000;

async function get(fetcher: Fetcher, url: string, timeout = TIMEOUT_MS) {
  const res = await fetcher(url, {headers: UA, signal: AbortSignal.timeout(timeout), cache: 'no-store'});
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
  return res;
}

export async function shopifySearch(s: Supplier, query: string, fetcher: Fetcher): Promise<Listing[]> {
  const url = `${s.base}/search/suggest.json?q=${encodeURIComponent(query)}&resources%5Btype%5D=product&resources%5Blimit%5D=10`;
  const json = await (await get(fetcher, url)).json();
  const products: {title: string; price: string; url: string; available: boolean}[] = json?.resources?.results?.products ?? [];
  return products.map((p) => ({title: p.title, price: Number(p.price), url: s.base + p.url.split('?')[0], inStock: p.available})).filter((p) => p.price > 0);
}

export async function wooSearch(s: Supplier, query: string, fetcher: Fetcher): Promise<Listing[]> {
  const url = `${s.base}/wp-json/wc/store/v1/products?search=${encodeURIComponent(query)}&per_page=20`;
  const list: {name: string; permalink: string; sku?: string; is_in_stock?: boolean; prices: {price: string; currency_minor_unit?: number}}[] = await (await get(fetcher, url)).json();
  return list.map((p) => ({
    title: p.name.replace(/&amp;/g, '&').replace(/&#8211;/g, '-'),
    price: Number(p.prices.price) / 10 ** (p.prices.currency_minor_unit ?? 2),
    url: p.permalink, inStock: p.is_in_stock ?? null, sku: p.sku || undefined,
  })).filter((p) => p.price > 0);
}

export function parseCsv(text: string) {
  const rows: string[][] = [];
  let field = '', row: string[] = [], quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false; } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

let feedCache: {at: number; items: Listing[]} | undefined;
const FEED_TTL_MS = 15 * 60_000;

/** Reads the private Gadgetgyz dropshipper feed (wholesale prices). The URL is a secret and lives only in the environment. */
export async function gadgetgyzFeed(fetcher: Fetcher): Promise<Listing[]> {
  if (feedCache && Date.now() - feedCache.at < FEED_TTL_MS) return feedCache.items;
  const url = process.env.GADGETGYZ_FEED_URL;
  if (!url) throw new Error('GADGETGYZ_FEED_URL is not set');
  // Their server is intermittently unavailable (500/503), so retry a few times and fall back to the last good copy.
  let res: Response | undefined;
  let status = 0;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      res = await fetcher(url, {headers: UA, signal: AbortSignal.timeout(40_000), cache: 'no-store'});
      status = res.status;
      if (res.ok) break;
    } catch { status = 0; }
    res = undefined;
    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
  }
  if (!res) {
    if (feedCache) return feedCache.items;
    throw new Error(`Gadgetgyz feed unavailable (last answer ${status})`);
  }
  const rows = parseCsv(await res.text());
  const h = Object.fromEntries(rows[0].map((n, i) => [n.trim(), i]));
  const items = rows.slice(1).filter((r) => r.length > h.permalink).map((r) => ({
    title: r[h.name].replace(/&#x2013;|&#8211;/g, '-').replace(/&amp;/g, '&'),
    price: Number(r[h.price]), url: r[h.permalink], inStock: r[h.stock_status] === 'instock', sku: r[h.sku] || undefined,
  })).filter((p) => p.price > 0);
  feedCache = {at: Date.now(), items};
  return items;
}
export function resetFeedCache() { feedCache = undefined; }

export async function search(s: Supplier, query: string, fetcher: Fetcher): Promise<Listing[]> {
  if (s.kind === 'woo') return wooSearch(s, query, fetcher);
  if (s.kind === 'gadgetgyz') {
    const words = query.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
    return (await gadgetgyzFeed(fetcher)).filter((p) => { const t = p.title.toLowerCase(); return words.filter((w) => t.includes(w)).length >= Math.min(2, words.length); });
  }
  return shopifySearch(s, query, fetcher);
}

/** Search words for an order line: brand/model/size words first, capped so suppliers' search boxes still match. */
export function queriesFor(name: string) {
  const words = name.replace(/[^\w\s.\-]/g, ' ').split(/\s+/).filter(Boolean);
  const full = words.slice(0, 7).join(' ');
  const short = words.filter((w) => !/^(the|and|with|for|a|an|of|in)$/i.test(w)).slice(0, 4).join(' ');
  return [...new Set([full, short])].filter(Boolean);
}
