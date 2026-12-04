import {test} from 'node:test';
import assert from 'node:assert/strict';
import {retryWhenBusy} from '../../src/lib/supplier-retry';

const answers=(...list:Response[])=>{let calls=0;return {request:async()=>list[Math.min(calls++,list.length-1)],calls:()=>calls};};
test('waits as asked after a 429, then succeeds',async()=>{
 const waits:number[]=[];const a=answers(new Response('',{status:429,headers:{'retry-after':'3'}}),new Response('',{status:429}),new Response('ok'));
 const r=await retryWhenBusy(a.request,5,async ms=>{waits.push(ms);});
 assert.equal(r.status,200);assert.deepEqual(waits,[3000,2000]);
});
test('gives up after the last attempt and caps long waits',async()=>{
 const waits:number[]=[];const a=answers(new Response('',{status:429,headers:{'retry-after':'600'}}));
 const r=await retryWhenBusy(a.request,3,async ms=>{waits.push(ms);});
 assert.equal(r.status,429);assert.equal(a.calls(),3);assert.deepEqual(waits,[10000,10000]);
});
test('does not retry other errors',async()=>{
 const a=answers(new Response('',{status:404}));assert.equal((await retryWhenBusy(a.request)).status,404);assert.equal(a.calls(),1);
});
