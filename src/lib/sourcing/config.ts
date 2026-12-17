/**
 * Internal sourcing configuration. Everything here is a setting, not a fact about Takealot:
 * fee numbers come from third-party seller guides and must be confirmed in the Seller Portal.
 */
export type SupplierKind = 'shopify' | 'woo' | 'gadgetgyz' | 'perfectdealz';

export type Supplier = {
  id: string;
  name: string;
  kind: SupplierKind;
  base: string;
  /** Business days from ordering until we hold the goods (order online and courier to us). */
  leadDays: number;
  /** Shown beside the date, so you know how to buy. */
  how: string;
  /** Used only when there are fewer than two good alternatives (the user wants it left out otherwise). */
  fallbackOnly?: boolean;
};

export const SUPPLIERS: Supplier[] = [
  {id: 'gadgetgyz', name: 'Gadgetgyz (wholesale)', kind: 'gadgetgyz', base: 'https://gadgetgyz.com', leadDays: 4, how: 'Dropshipper account, courier 3-4 business days'},
  {id: 'milex', name: 'Milex', kind: 'shopify', base: 'https://milex.co.za', leadDays: 3, how: 'Online order, courier'},
  {id: 'alva', name: 'ALVA', kind: 'shopify', base: 'https://alva.co.za', leadDays: 3, how: 'Online order, courier'},
  {id: 'lvb', name: 'LVB', kind: 'shopify', base: 'https://www.lvb.co.za', leadDays: 3, how: 'Online order, courier'},
  {id: 'lani', name: 'Lani Enterprise', kind: 'shopify', base: 'https://lanienterprise.com', leadDays: 3, how: 'Online order, courier'},
  {id: 'as', name: 'A&S Wholesalers', kind: 'woo', base: 'https://www.answholesalers.co.za', leadDays: 1, how: 'Centurion wholesaler: buy in person or order online'},
  {id: 'perfectdealz', name: 'Perfect Dealz', kind: 'perfectdealz', base: 'https://perfectdealz.co.za', leadDays: 4, how: 'Online order, courier 3-7 business days', fallbackOnly: true},
];

export const FEES = {
  vat: 0.15,
  /** Success fee by category, % of selling price incl VAT, before VAT on the fee. */
  success: {small_kitchen: 0.10, large: 0.08, other: 0.15} as Record<string, number>,
  /** Fulfilment fee per unit excl VAT by weight band. */
  fulfilment: {upTo7kg: 60, upTo25kg: 65, over25kg: 130},
  /** Our cost to get one parcel to the Takealot warehouse (placeholder until a courier quote exists). */
  parcelToTakealot: Number(process.env.SOURCING_PARCEL_COST ?? 80),
};
