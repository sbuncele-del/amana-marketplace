import assert from 'node:assert/strict';
import {test} from 'node:test';
import {compare} from '../../src/lib/sourcing/match';
import {addBusinessDays, unitProfit} from '../../src/lib/sourcing/profit';
import {parseCsv} from '../../src/lib/sourcing/search';
import {quoteLine} from '../../src/lib/sourcing/quote';
import {sourcingEmail} from '../../src/lib/sourcing/email';
import {SUPPLIERS} from '../../src/lib/sourcing/config';

test('same product: same brand, capacity and power is Exact', () => {
  const m = compare({name: 'Milex 6L Digital Air Fryer 1400W'}, {title: 'Milex 6L Digital Air Fryer – 1400W LED Touch'});
  assert.equal(m?.level, 'EXACT');
});
test('different capacity is never Exact', () => {
  const m = compare({name: '6L Air Fryer 1400W'}, {title: '10L Digital Air Fryer 1400W'});
  assert.equal(m?.level, 'SIMILAR');
});
test('different brand is not Exact', () => {
  const m = compare({name: 'Milex 6L Air Fryer'}, {title: 'Defy 6L Air Fryer'});
  assert.notEqual(m?.level, 'EXACT');
});
test('different kind of product, or a spare part, does not match', () => {
  assert.equal(compare({name: '6L Air Fryer'}, {title: 'Electric Kettle 1.7L'}), null);
  assert.equal(compare({name: '6L Air Fryer'}, {title: 'Air Fryer replacement basket 6L'}), null);
});
test('same SKU is Exact', () => {
  assert.equal(compare({name: 'Air fryer', sku: 'ABC-1'}, {title: 'Some Air Fryer', sku: 'abc-1'})?.level, 'EXACT');
});
test('profit applies fees and VAT on fees', () => {
  const p = unitProfit({sellPrice: 1000, supplierPrice: 500, category: 'small_kitchen'});
  // 1000 - 1000*10%*1.15 - 60*1.15 - 80 - 500
  assert.equal(Math.round(p.profit * 100) / 100, 1000 - 115 - 69 - 80 - 500);
  assert.ok(Math.abs(p.margin - 0.236) < 0.001);
});
test('business days skip weekends', () => {
  assert.equal(addBusinessDays(new Date('2026-12-17T10:00:00Z'), 3).toISOString().slice(0, 10), '2026-12-22'); // Thu + 3 = Tue
});
test('csv parser handles quoted commas and quotes', () => {
  assert.deepEqual(parseCsv('a,b\n"x, y","say ""hi"""\n'), [['a', 'b'], ['x, y', 'say "hi"']]);
});

const json = (data: unknown) => Promise.resolve(new Response(JSON.stringify(data), {status: 200}));
test('recommends the highest-margin EXACT offer, ranks it first, and leaves Perfect Dealz out when alternatives exist', async () => {
  const fetcher = (url: string) => {
    if (url.includes('milex.co.za')) return json({resources: {results: {products: [{title: 'Milex 6L Digital Air Fryer 1400W', price: '400', url: '/products/milex-6l', available: true}]}}});
    if (url.includes('alva.co.za')) return json({resources: {results: {products: [{title: 'Milex 6L Digital Air Fryer 1400W', price: '350', url: '/products/alva-copy', available: true}]}}});
    if (url.includes('perfectdealz')) return json({resources: {results: {products: [{title: 'Milex 6L Digital Air Fryer 1400W', price: '300', url: '/products/pd', available: true}]}}});
    if (url.includes('lvb.co.za') || url.includes('lanienterprise')) return json({resources: {results: {products: []}}});
    if (url.includes('answholesalers')) return json([]);
    return Promise.reject(new Error('no network in tests'));
  };
  const q = await quoteLine({name: 'Milex 6L Digital Air Fryer 1400W', quantity: 2, sellPrice: 900}, {fetcher: fetcher as never, now: new Date('2026-12-17T10:00:00Z')});
  assert.equal(q.recommended?.supplier, 'Perfect Dealz', 'our own supplier is cheapest here');
  assert.ok(q.offers.some((o) => o.supplier === 'Perfect Dealz' && o.ours), 'our own supplier is always shown and tagged');
  const q2 = await quoteLine({name: 'Milex 6L Digital Air Fryer 1400W', quantity: 2, sellPrice: 900, ourSupplier: 'milex'}, {fetcher: fetcher as never});
  assert.ok(!q2.offers.some((o) => o.supplier === 'Perfect Dealz'), 'Perfect Dealz is left out when it is not ours');
  assert.ok(q2.offers.find((o) => o.supplier === 'Milex')?.ours);
  assert.equal(q2.recommended?.supplier, 'ALVA');
  assert.ok(q.offers[0].marginPct >= q.offers[1].marginPct);
  assert.equal(q.offers[0].level, 'EXACT');
  assert.ok(q.failures.some((f) => f.supplier.startsWith('Gadgetgyz')));
  const mail = sourcingEmail({orderRef: 'TEST-1', quotes: [q]});
  assert.match(mail.html, /Recommended: buy at Perfect Dealz/);
  assert.match(mail.html, /OUR SUPPLIER/);
  assert.match(mail.html, /Is it the same product\?/);
  assert.match(mail.subject, /TEST-1/);
  assert.equal(SUPPLIERS.filter((s) => s.fallbackOnly).length, 1);
});
test('hides Similar products and anything priced at or above the Takealot price', async () => {
  const fetcher = (url: string) => url.includes('milex.co.za')
    ? json({resources: {results: {products: [{title: 'Milex 6L Digital Air Fryer 1400W', price: '950', url: '/dear', available: true}, {title: '10L Digital Air Fryer 1800W', price: '400', url: '/other', available: true}]}}})
    : json({resources: {results: {products: []}}, length: 0});
  const q = await quoteLine({name: 'Milex 6L Digital Air Fryer 1400W', quantity: 1, sellPrice: 900}, {fetcher: fetcher as never});
  assert.equal(q.offers.length, 0);
  assert.equal(q.recommended, undefined);
});
test('does not recommend anything when only non-exact products exist', async () => {
  const fetcher = (url: string) => url.includes('milex.co.za')
    ? json({resources: {results: {products: [{title: '10L Digital Air Fryer 1800W', price: '400', url: '/p', available: true}]}}})
    : json({resources: {results: {products: []}}, length: 0});
  const q = await quoteLine({name: 'Milex 6L Digital Air Fryer 1400W', quantity: 1, sellPrice: 900}, {fetcher: fetcher as never});
  assert.equal(q.recommended, undefined);
  assert.ok(q.warning);
});
