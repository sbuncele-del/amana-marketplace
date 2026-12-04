import 'server-only';
import {demandPriority} from './marketing/demand-priority-store';
import {applyPriority} from './marketing/demand-priority.mjs';
import {cache} from 'react';
import {cleanSupplierText,cleanImages} from './catalogue-quality';
import {applyEditorial} from '@/lib/cms/editorial';
import departments from '@/data/departments.json';
import {liveCms,liveCmsCached} from '@/lib/cms/store';
import {catalogueSearch} from './catalogue-search';
import {retryWhenBusy} from './supplier-retry';
import {catalogueMarket} from './commerce/selection';
import {unstable_cache} from 'next/cache';
import {isRetailProduct} from './catalogue-eligibility';
import additional from '@/data/additional-catalogue';
import gadgetgyz from '@/data/gadgetgyz-catalogue';
import supplierRefresh from '@/data/supplier-refresh-catalogue';
import type snapshot from '@/data/catalogue.json';
import packed0 from '@/data/catalogue-packed-0.json';
import packed1 from '@/data/catalogue-packed-1.json';
import packed2 from '@/data/catalogue-packed-2.json';
import packed3 from '@/data/catalogue-packed-3.json';
import packed4 from '@/data/catalogue-packed-4.json';
import packed5 from '@/data/catalogue-packed-5.json';
import packed6 from '@/data/catalogue-packed-6.json';
import packed7 from '@/data/catalogue-packed-7.json';
import {gunzipSync} from 'node:zlib';
import safety from '@/data/personal-safety.json';
import kidsPacked0 from '@/data/kids-packed-0.json';
import kidsPacked1 from '@/data/kids-packed-1.json';
import kidsPacked2 from '@/data/kids-packed-2.json';
import kidsPacked3 from '@/data/kids-packed-3.json';
const baseCatalogue=JSON.parse(gunzipSync(Buffer.from([packed0,packed1,packed2,packed3,packed4,packed5,packed6,packed7].join(''),'base64')).toString('utf8')) as typeof snapshot;
const kids=JSON.parse(gunzipSync(Buffer.from([kidsPacked0,kidsPacked1,kidsPacked2,kidsPacked3].join(''),'base64')).toString('utf8')) as typeof snapshot;
const catalogue=[...new Map([...baseCatalogue,...safety,...kids,...additional,...gadgetgyz,...supplierRefresh].filter(p=>isRetailProduct(p.name)).map(p=>[p.slug,p])).values()] as typeof snapshot;
export function getSupplierSnapshot(){return catalogue;}
// Merging and cleaning the whole catalogue costs real CPU, so the result is reused until the published CMS products change.
let lastSnapshot:{key:string;products:CatalogueProduct[]}|undefined;
const buildSnapshot=async(cms:typeof liveCms):Promise<CatalogueProduct[]>=>{
 const {products}=await cms();
 const key=JSON.stringify(products);
 if(lastSnapshot?.key!==key)lastSnapshot={key,products:mergeSnapshot(products)};
 // Callers get their own array, so sorting or filtering in place cannot disturb the shared copy.
 return lastSnapshot.products.slice();
};
const mergeSnapshot=(products:Awaited<ReturnType<typeof liveCms>>['products']):CatalogueProduct[]=>{
 return applyEditorial<CatalogueProduct>(catalogue,products,p=>({
  id:p.slug,slug:p.slug,name:p.name,description:p.description,details:p.details,images:p.images,
  category:{slug:p.category,name:departments.find(d=>d.slug===p.category)?.name||p.category},collections:p.collections,
  originCountry:'South Africa',seller:{name:'Plentovo',country:'South Africa',sellerProfile:{storeName:'Plentovo',storeSlug:'plentovo',trustScore:0,isVerified:false}},stock:p.variants.reduce((n,v)=>n+v.stock,0),avgRating:0,reviewCount:0,totalSold:0,fulfilmentStatus:'Managed by Plentovo',deliveryNote:'See delivery information.',sourceCheckedAt:'',sourceUrl:'',sku:p.sku,currency:'ZAR',price:Math.min(...p.variants.map(v=>v.price)),priceOnRequest:false,
  colours:p.variants.map(v=>v.title),specifications:[],supplierAvailable:p.variants.some(v=>v.stock>0),
  variants:p.variants.map(v=>({...v,supplierAvailable:v.stock>0,managedStock:v.stock})),
 })).map(p=>({...p,name:cleanSupplierText(p.name),description:cleanSupplierText(p.description),details:cleanSupplierText(p.details||''),images:cleanImages(p.images),category:{slug:p.category.slug,name:departments.find(d=>d.slug===p.category.slug)?.name||p.category.name}}));
};
export const getCatalogueSnapshot=cache(()=>buildSnapshot(liveCms));
// For pages that may be cached for a few minutes (product pages, sitemaps); see liveCmsCached.
export const getCatalogueSnapshotCached=cache(()=>buildSnapshot(liveCmsCached));
type SnapshotProduct=(typeof catalogue)[number];
export type CatalogueProduct=Omit<SnapshotProduct,'variants'>&{variants:(SnapshotProduct['variants'][number]&{image?:string;weightGrams?:number;managedStock?:number})[]};
type SupplierProduct = {handle:string;variants:{id:number;title:string;price:string;available:boolean;weight?:number;image?:string;featured_image?:{src?:string}}[]};
const source='https://perfectdealz.co.za';
function retail(cost:number,slug:string) {
 const target=slug==='8l-air-fryer-with-digital-led-display'?cost+380:slug==='8l-digital-touch-panel-air-fryer'?cost+400:Math.max(cost*1.35,cost+50);
 return Math.ceil((target-9)/10)*10+9;
}
async function readSource(path:string,fresh=false,timeoutMs=15000,attempts=1) {
 // A cached fetch must not carry an AbortSignal (Next skips the data cache and renders the page dynamically), so the timeout is a race.
 const request=fresh?retryWhenBusy(()=>fetch(source+path,{cache:'no-store',signal:AbortSignal.timeout(timeoutMs)}),attempts):Promise.race([fetch(source+path,{next:{revalidate:300}}),new Promise<never>((_,reject)=>setTimeout(()=>reject(new Error('Catalogue source timed out')),timeoutMs).unref?.())]);
 const response=await request;
 if(!response.ok)throw new Error(`Catalogue source unavailable (${response.status})`);
 return response.json();
}
function update(product:CatalogueProduct,supplier?:SupplierProduct):CatalogueProduct {
 if(product.variants.some(v=>v.managedStock!==undefined))return product;
 const variants=product.variants.map(v=>{
  const current=supplier?.variants.find(s=>String(s.id)===v.id || s.title===v.title || (s.title==='Default Title' && v.title==='Standard'));
  const cost=Number(current?.price);
  const launchImage=['8l-air-fryer-with-digital-led-display','8l-digital-touch-panel-air-fryer'].includes(product.slug)?product.images[v.title==='Black'?1:v.title==='White'?0:0]:undefined;
  const namedImage=product.images.find(image=>new RegExp('(?:^|[\\/_-])'+v.title.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?:[\\/_-]|\\.)','i').test(image));
  return {...v,weightGrams:typeof current?.weight==='number'&&current.weight>0?current.weight:undefined,image:launchImage||current?.image||v.image||namedImage,price:current&&Number.isFinite(cost)&&cost>0?retail(cost,product.slug):v.price,supplierAvailable:!!current?.available&&Number.isFinite(cost)&&cost>0};
 });
 return {...product,variants,price:Math.min(...variants.map(v=>v.price)),supplierAvailable:variants.some(v=>v.supplierAvailable)};
}
const listedHandles=new Set<string>(catalogue.map(p=>p.slug));
async function collectionSourceRaw(collection:string) {
 const result:SupplierProduct[]=[];
 // One page at a time: parallel bursts are what the supplier refuses.
 for(let page=1;page<=100;page++) {
   const data=await readSource(`/collections/${collection}/products.json?limit=250&page=${page}`,true,15000,5);
   if(!Array.isArray(data.products))throw new Error('Invalid catalogue source');
   // Keep only products Plentovo lists: a smaller result stays within the data cache's size limit.
   result.push(...data.products.filter((p:SupplierProduct)=>listedHandles.has(p.handle)).map((p:SupplierProduct)=>({handle:p.handle,variants:p.variants.map(v=>({id:v.id,title:v.title,price:v.price,available:v.available}))})));
   if(data.products.length<250)return result;
 }
 throw new Error('Catalogue pagination limit exceeded');
}
const collectionSource=unstable_cache(collectionSourceRaw,['perfect-dealz-live-v1'],{revalidate:300});
export async function getCatalogueProduct(slug:string,fresh=false,strictRefresh=false,market?:string,timeoutMs=(fresh||strictRefresh?15000:5000),cacheable=false) {
 if(market ? market!=='ZA' : !(await catalogueMarket()))return null;
 const product=(await (cacheable?getCatalogueSnapshotCached:getCatalogueSnapshot)()).find(p=>p.slug===slug);if(!product)return null;
 return refreshCatalogueProduct(product,fresh,strictRefresh,timeoutMs);
}
async function refreshCatalogueProduct(product:CatalogueProduct,fresh=false,strictRefresh=false,timeoutMs=5000){
 const slug=product.slug;
 if(product.variants.some(v=>v.managedStock!==undefined))return product;
 try {const data=await readSource(`/products/${encodeURIComponent(slug)}.js`,fresh,timeoutMs);return update(product,{handle:slug,variants:data.variants.map((v:SupplierProduct['variants'][number])=>({...v,price:String(Number(v.price)/100),image:v.featured_image?.src}))});}
 catch(error) {if(strictRefresh)throw error;return update(product);}
}
export async function getCatalogueProducts(search='',category='',sort='newest',availableOnly=false,strictRefresh=false) {
 if(!(await catalogueMarket()))return [];
 const term=search.trim().toLowerCase();
 const selected=catalogueSearch((await getCatalogueSnapshot()).filter(p=>!category||p.collections.includes(category)),term);
 const collections=category?[category]:[...new Set(selected.map(p=>p.category.slug))];
 const sources:SupplierProduct[][]=[];
 for(let first=0;first<collections.length;first+=3){
  sources.push(...await Promise.all(collections.slice(first,first+3).map(async c=>{try{return await collectionSource(c);}catch(error){if(strictRefresh)throw error;return [] as SupplierProduct[];}})));
 }
 const live=new Map(sources.flat().map(p=>[p.handle,p]));
 let products=selected.map(p=>update(p,live.get(p.slug)));
 // A retained launch item may sit outside the collection; check its product feed.
 products=await Promise.all(products.map(p=>!live.has(p.slug)&&p.slug.includes('air-fryer')?getCatalogueProduct(p.slug,false,strictRefresh).then(v=>v??p):p));
 return products.filter(p=>!availableOnly||p.supplierAvailable).sort((a,b)=>sort==='price-low'?a.price-b.price:sort==='price-high'?b.price-a.price:0);
}

// Product feeds (Google, Meta, Pinterest) must only state availability that was checked against the supplier just now.
// A collection whose live check fails is left out of the feed, never assumed in stock from the static snapshot.
export async function getVerifiedFeedProducts(){
 if(!(await catalogueMarket()))return {products:[] as CatalogueProduct[],skipped:0};
 const snapshot=await getCatalogueSnapshot();
 const collections=[...new Set(snapshot.map(p=>p.category.slug))];
 const live=new Map<string,SupplierProduct>();const failed=new Set<string>();
 for(const c of collections){
  try{for(const p of await collectionSource(c))live.set(p.handle,p);}
  catch(error){failed.add(c);console.error('Feed collection check failed',c,error instanceof Error?error.message:'Unknown error');}
 }
 const verified=snapshot.filter(p=>!failed.has(p.category.slug));
 // A badly short feed would make ad platforms drop listings. Fail instead, so they keep their last copy and retry.
 if(snapshot.length-verified.length>snapshot.length*0.05)throw new Error(`Too many products unverified (${snapshot.length-verified.length} of ${snapshot.length})`);
 return {products:verified.map(p=>update(p,live.get(p.slug))),skipped:snapshot.length-verified.length};
}

// Shared, short-lived selection. A supplier failure removes a candidate from promotion.
export const getDemandOpening=unstable_cache(async()=>{
 const snapshot=await getCatalogueSnapshotCached();
 const report=await demandPriority(snapshot);
 const candidates=report.entries.slice(0,100);
 const checked=new Map<string,CatalogueProduct>();
 for(let offset=0;offset<candidates.length&&checked.size<60;offset+=12){
  const batch=await Promise.all(candidates.slice(offset,offset+12).map(async(entry)=>{
   const p=snapshot.find(p=>p.slug===entry.slug);return p?refreshCatalogueProduct(p,false,false,2500):null;
  }));
  for(const p of batch)if(p?.supplierAvailable&&p.price>0&&p.images.length&&!p.priceOnRequest)checked.set(p.slug,p);
 }
 const entries=report.entries.filter(p=>checked.has(p.slug)).slice(0,54).map((p,i)=>({...p,rank:i+1,price:checked.get(p.slug)!.price,subscores:{...p.subscores,supply:18},knownScore:p.knownScore+18,knownMaximum:80,availabilityCheckedAt:new Date().toISOString()}));
 return {...report,entries,qualifiedCount:entries.length,requestedCount:54,products:entries.map(p=>checked.get(p.slug)!)};
},['za-demand-opening-v1'],{revalidate:300});

// Reuse recently checked stock when the homepage demand list is short.
export const getHomepageStockFallback=unstable_cache(async()=>{
 const snapshot=await getCatalogueSnapshotCached();
 const candidates=snapshot.filter(p=>p.images.length&&p.price>0&&!p.priceOnRequest);
 const products:CatalogueProduct[]=[];
 for(let offset=0;offset<Math.min(48,candidates.length)&&products.length<12;offset+=12){
  const batch=await Promise.all(candidates.slice(offset,offset+12).map(async product=>{
   try{return await refreshCatalogueProduct(product,false,true,2500);}
   catch{return null;}
  }));
  products.push(...batch.filter((p):p is CatalogueProduct=>Boolean(p?.supplierAvailable&&p.price>0&&!p.priceOnRequest)));
 }
 return products;
},['za-homepage-stock-fallback-v1'],{revalidate:300});

// Normal browsing validates only the visible page instead of refreshing every department.
export async function getCataloguePage(search='',category='',page=1,limit=25,market?:string,sort='featured') {
 if(market ? market!=='ZA' : !(await catalogueMarket()))return {products:[],total:0,page,totalPages:0,hasNextPage:false};
 const term=search.trim().toLowerCase();
 const opening=sort==='featured'?await getDemandOpening():null;
 const pool=catalogueSearch((await getCatalogueSnapshot()).filter(p=>!category||p.collections.includes(category)),term);
 const selected:CatalogueProduct[]=opening?.entries.length?applyPriority(pool,opening.entries.map(p=>p.slug)):pool;
 const validated=new Map<string,CatalogueProduct>(opening?.products.map((p:CatalogueProduct)=>[p.slug,p] as [string,CatalogueProduct])||[]);
 const products=await Promise.all(selected.slice((page-1)*limit,page*limit).map(p=>validated.get(p.slug)||refreshCatalogueProduct(p))); 
 return {products:products.filter((p):p is CatalogueProduct=>p!==null),ordering:opening?.entries.length?'demand-priority':'catalogue',demandQualifiedCount:opening?.qualifiedCount||0,total:selected.length,page,totalPages:Math.ceil(selected.length/limit),hasNextPage:page*limit<selected.length};
}
