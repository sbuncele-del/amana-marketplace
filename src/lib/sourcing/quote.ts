import {SUPPLIERS, type Supplier} from './config';
import {compare, type MatchLevel} from './match';
import {addBusinessDays, categoryFor, unitProfit, type Category} from './profit';
import {queriesFor, search, type Fetcher} from './search';

export type OrderLine = {name: string; sku?: string; quantity: number; sellPrice: number; category?: Category; weightKg?: number};
export type Offer = {
  supplier: string; how: string; title: string; url: string; price: number; inStock: boolean | null;
  level: MatchLevel; why: string[]; score: number; readyBy: Date; profitEach: number; marginPct: number; profitTotal: number; total: number;
};
export type LineQuote = {line: OrderLine; offers: Offer[]; recommended?: Offer; failures: {supplier: string; error: string}[]; warning?: string};

const LEVEL_ORDER: Record<MatchLevel, number> = {EXACT: 0, CLOSE: 1, SIMILAR: 2};

export async function quoteLine(line: OrderLine, opts: {fetcher?: Fetcher; suppliers?: Supplier[]; now?: Date} = {}): Promise<LineQuote> {
  const fetcher = opts.fetcher ?? fetch;
  const now = opts.now ?? new Date();
  const category = line.category ?? categoryFor(line.name);
  const queries = queriesFor(line.name);
  const failures: LineQuote['failures'] = [];
  const all: Offer[] = [];
  await Promise.all((opts.suppliers ?? SUPPLIERS).map(async (s) => {
    try {
      const seen = new Map<string, Awaited<ReturnType<typeof search>>[number]>();
      for (const q of queries) for (const l of await search(s, q, fetcher)) seen.set(l.url, l);
      for (const l of seen.values()) {
        const m = compare({name: line.name, sku: line.sku}, {title: l.title, sku: l.sku});
        if (!m) continue;
        const {profit, margin} = unitProfit({sellPrice: line.sellPrice, supplierPrice: l.price, category, kg: line.weightKg});
        all.push({supplier: s.name, how: s.how, title: l.title, url: l.url, price: l.price, inStock: l.inStock, level: m.level, why: m.why, score: m.score,
          readyBy: addBusinessDays(now, s.leadDays), profitEach: profit, marginPct: margin, profitTotal: profit * line.quantity, total: l.price * line.quantity});
      }
    } catch (e) { failures.push({supplier: s.name, error: e instanceof Error ? e.message : String(e)}); }
  }));
  // Best listing per supplier and per match level: the cheapest in-stock one.
  const best = new Map<string, Offer>();
  for (const o of all) {
    const key = `${o.supplier}|${o.level}`;
    const cur = best.get(key);
    if (!cur || (cur.inStock === false && o.inStock !== false) || (o.inStock !== false && o.price < cur.price)) best.set(key, o);
  }
  let offers = [...best.values()];
  // Perfect Dealz is left out when there is a real range of alternatives.
  const fallbackNames = new Set((opts.suppliers ?? SUPPLIERS).filter((s) => s.fallbackOnly).map((s) => s.name));
  const good = offers.filter((o) => !fallbackNames.has(o.supplier) && o.level !== 'SIMILAR' && o.inStock !== false);
  if (new Set(good.map((o) => o.supplier)).size >= 2) offers = offers.filter((o) => !fallbackNames.has(o.supplier));
  offers.sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || b.marginPct - a.marginPct);
  const recommended = offers.filter((o) => o.level === 'EXACT' && o.inStock !== false).sort((a, b) => b.marginPct - a.marginPct)[0];
  let warning: string | undefined;
  if (!recommended) {
    warning = offers.some((o) => o.level === 'CLOSE' && o.inStock !== false)
      ? 'No exact match found. The closest listings need your eyes before you buy.'
      : 'No exact or close match found at any supplier searched.';
  }
  return {line, offers, recommended, failures, warning};
}
