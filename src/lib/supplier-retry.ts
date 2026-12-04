// The supplier answers 429 when asked too quickly. Wait, as long as it asks (within reason), and try again.
export async function retryWhenBusy(request:()=>Promise<Response>,attempts=5,sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms))) {
 for(let attempt=1;;attempt++) {
  const response=await request();
  if((response.status!==429&&response.status!==503)||attempt>=attempts)return response;
  const asked=Number(response.headers.get('retry-after'))*1000;
  await sleep(Math.min(asked>0?asked:1000*2**(attempt-1),10000));
 }
}
