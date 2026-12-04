import {gzipSync} from 'node:zlib';

// The CDN will not cache a function response over 10 MB, and the full feeds are about 11 MB uncompressed.
// Sent gzipped they are far below that, so one build serves every fetch for the cache period.
export function feedResponse(request:Request,body:string,skipped:number,headers:Record<string,string>) {
 // A feed missing products (a supplier check failed) is only held briefly, so the full one returns quickly.
 const cacheControl=skipped?'public, max-age=0, s-maxage=300':'public, max-age=0, s-maxage=3600, stale-while-revalidate=3600';
 const all={...headers,'Cache-Control':cacheControl,'Vary':'Accept-Encoding','X-Robots-Tag':'noindex','X-Products-Skipped-Unverified':String(skipped)};
 if(!/\bgzip\b/.test(request.headers.get('accept-encoding')??''))return new Response(body,{headers:all});
 return new Response(new Uint8Array(gzipSync(body)),{headers:{...all,'Content-Encoding':'gzip'}});
}
