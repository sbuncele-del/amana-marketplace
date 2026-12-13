'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {canInviteShopping} from './shopping-invitation';
import {chatLabels} from './chat-labels';
import {contacts} from './contacts';
import {usePathname} from 'next/navigation';
import {MessageCircle,X,Send} from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
type Message={role:'user'|'assistant';content:string;intake?:boolean;products?:{name:string;href:string;price:number;hasOptions:boolean;image?:string}[]};
export function SharedCustomerChat({locale='en',market='South Africa',basePath='',currency='ZAR',collectContact=false}:{locale?:'en'|'fr'|'ar';market?:string;basePath?:string;currency?:string;collectContact?:boolean}){
 const labels=chatLabels[locale]; const local=(path:string)=>path;

 const pathname=usePathname();
 const [step,setStep]=useState<'question'|'name'|'phone'|'email'>('question');
 const [name,setName]=useState('');
 const [phone,setPhone]=useState('');
 const [original,setOriginal]=useState('');
 const requestKey=useRef('');
 const [contactSaved,setContactSaved]=useState(false);
 const firstName=name.split(/\s+/)[0];
 const visitorKey='plentovo:chat-visitor';
 const [welcomeBack,setWelcomeBack]=useState(false);
 useEffect(()=>{if(!collectContact)return;try{const saved=JSON.parse(localStorage.getItem(visitorKey)||'null');if(saved&&typeof saved.name==='string'&&saved.name.trim().length>=2){setName(saved.name);setPhone(typeof saved.phone==='string'?saved.phone:'');setContactSaved(true);setWelcomeBack(true);}}catch{}},[collectContact]);
 function forgetMe(){try{localStorage.removeItem(visitorKey);}catch{}setName('');setPhone('');setContactSaved(false);setWelcomeBack(false);setMessages([]);}
 const emailLabel={en:'Email customer care',fr:'Écrire au service client',ar:'راسل خدمة العملاء'}[locale];
 function emailCare(event: React.MouseEvent<HTMLAnchorElement>) {
  const page = window.location.origin + window.location.pathname;
  const subject = '[Plentovo ' + market + '] ' + emailLabel;
  const lastQuestion = messages.filter(message => message.role === 'user').at(-1)?.content ?? '';
  const body = [market + ' (' + locale.toUpperCase() + ')', page, '', ((step==='question' && question.trim()) || lastQuestion).slice(0, 500)].join('\n');
  event.currentTarget.href = 'mailto:' + contacts.support + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
 }
 const [open,setOpen]=useState(false),[messages,setMessages]=useState<Message[]>([]),[question,setQuestion]=useState(''),[pending,setPending]=useState(false),[error,setError]=useState(''),[mode,setMode]=useState('guide');
 const [invitation,setInvitation]=useState(false);
 const invitationKey='plentovo:shopping-invitation:'+(basePath||'rsa');
 function rememberInvitation(){try{sessionStorage.setItem(invitationKey,'seen');}catch{}setInvitation(false);}
 function changeOpen(value:boolean){if(value)rememberInvitation();setOpen(value);}
 const end=useRef<HTMLDivElement>(null);
 useEffect(()=>{const openHelp=()=>changeOpen(true);window.addEventListener('plentovo:open-help',openHelp);return()=>window.removeEventListener('plentovo:open-help',openHelp);},[]);
 useEffect(()=>{
  let seen=false;try{seen=sessionStorage.getItem(invitationKey)==='seen';}catch{}
  if(open||seen||window.matchMedia('(max-width: 639px)').matches)return;
  const started=Date.now(),startY=window.scrollY;let distance=0;
  const check=()=>{distance=Math.max(distance,Math.abs(window.scrollY-startY));
   if(seen||document.visibilityState!=='visible'||document.querySelector('[role="dialog"][data-state="open"]'))return;
   if(canInviteShopping(pathname,basePath,Date.now()-started,distance,window.innerHeight)){seen=true;setInvitation(true);try{sessionStorage.setItem(invitationKey,'seen');}catch{}}
  };
  const timer=window.setInterval(check,1500);window.addEventListener('scroll',check,{passive:true});
  return()=>{clearInterval(timer);window.removeEventListener('scroll',check);setInvitation(false);};
 },[pathname,basePath,open,invitationKey]);
 useEffect(()=>{if(open)end.current?.scrollIntoView({block:'nearest'});},[messages,pending,open]);
 async function answer(next:Message[], shopperName:string){
  setPending(true);
  setError('');
  try{
   const response=await fetch(basePath+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
    messages:next.filter(message=>!message.intake).slice(-23).map(({role,content})=>({role,content})),
    pathname:basePath&&!pathname.startsWith(basePath+'/')?basePath+pathname:pathname,
    locale,pageSearch:new URLSearchParams(window.location.search).get('q')?.slice(0,240)||''
   })});
   const data=await response.json();
   if(!response.ok)throw new Error(data.error||labels.retry);
   setMode(data.mode);
   setMessages([...next,{role:'assistant',content:shopperName?`Thanks, ${shopperName}. ${data.reply}`:data.reply,products:data.products}]);
  }catch(e){setError(e instanceof Error?e.message:labels.retry);}
  finally{setPending(false);}
 }
 async function send(text:string){
  const value=text.trim();
  if(!value||pending)return;
  setError('');
  if(step==='question'){
   const next:Message[]=[...messages,{role:'user',content:value}];
   if(collectContact&&!contactSaved){
    if(value.length<3){setError('Please tell me a little more about what you need.');return;}
    setOriginal(value);
    requestKey.current=crypto.randomUUID();
    setMessages([...next,{role:'assistant',intake:true,content:'Happy to help. What name should I call you?'}]);
    setStep('name');
   }else{
    setMessages(next);
    void answer(next,firstName);
   }
   setQuestion('');
   return;
  }

  if(step==='name'){
   if(value.length<2){setError('Please enter at least two characters for your name.');return;}
   setName(value);
   setMessages([...messages,{role:'user',content:value,intake:true},{role:'assistant',intake:true,
    content:`Nice to meet you, ${value.split(/\s+/)[0]}! What’s your phone number in case our team needs to follow up?`}]);
   setStep('phone');
   setQuestion('');
   return;
  }

  if(step==='phone'){
   const digits=value.replace(/\D/g,'').length;
   if(!/^\+?[0-9 ()-]{8,22}$/.test(value)||digits<8||digits>15){
    setError('Please enter a valid phone number, for example 082 123 4567.');
    return;
   }
   setPhone(value);
   setMessages([...messages,{role:'user',intake:true,content:'Phone number provided'},{role:'assistant',intake:true,content:`Thanks, ${firstName}. What’s your email address?`}]);
   setStep('email');
   setQuestion('');
   return;
  }

  setPending(true);
  try{
   const res=await fetch('/api/experience/support',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
    name,phone,email:value,reference:'',subject:'Product enquiry',message:original,contactPreference:'EMAIL',requestKey:requestKey.current
   })});
   if(!res.ok)throw new Error('I couldn’t save your details. Please check your email address and try again.');
   try{localStorage.setItem(visitorKey,JSON.stringify({name,phone}));}catch{}
   setContactSaved(true);
   setStep('question');
   setQuestion('');
   const next:Message[]=[...messages,{role:'user',intake:true,content:'Email address provided'}];
   setMessages(next);
   await answer(next,firstName);
  }catch(e){
   setError(e instanceof Error?e.message:labels.retry);
   setPending(false);
  }
 }
 const inputLabel={question:labels.question,name:'Your name',phone:'Your phone number',email:'Your email address'}[step];
 return <Dialog.Root modal={false} open={open} onOpenChange={changeOpen}>{invitation&&!open&&<aside dir={locale==='ar'?'rtl':'ltr'} aria-label={labels.care} className="fixed bottom-24 right-3 z-40 w-[calc(100vw-24px)] max-w-[320px] rounded-2xl border border-red-100 bg-white p-4 shadow-xl sm:bottom-24 sm:right-5"><p className="text-sm font-semibold leading-6">{labels.invite}</p><div className="mt-3 flex flex-wrap gap-2"><button onClick={()=>changeOpen(true)} className="min-h-11 rounded-lg bg-[#DA292B] px-4 text-sm font-bold text-white">{labels.accept}</button><button onClick={rememberInvitation} className="min-h-11 rounded-lg px-3 text-sm text-gray-600">{labels.dismiss}</button></div></aside>}<Dialog.Trigger asChild><button className="fixed bottom-5 right-5 z-40 hidden sm:flex items-center gap-2 rounded-full bg-[#DA292B] px-5 py-3 font-bold text-white shadow-lg hover:bg-[#B91F25]" aria-label={labels.open}><MessageCircle size={21}/>{labels.help}</button></Dialog.Trigger><Dialog.Portal><Dialog.Content dir={locale==='ar'?'rtl':'ltr'} onInteractOutside={e=>e.preventDefault()} className="fixed bottom-3 right-3 z-[76] flex max-h-[calc(100dvh-24px)] w-[calc(100vw-24px)] max-w-[400px] flex-col overflow-hidden rounded-2xl border bg-white shadow-2xl"><div className="flex items-start justify-between bg-[#171B20] p-5 text-white"><div><Dialog.Title className="font-bold">{labels.care} · {market}</Dialog.Title><Dialog.Description className="mt-1 text-xs text-white/75">{labels.subtitle}</Dialog.Description></div><Dialog.Close aria-label={labels.close} className="rounded p-1 hover:bg-white/10"><X size={20}/></Dialog.Close></div><><div className="max-h-[45dvh] space-y-3 overflow-y-auto p-4"><p className="rounded-xl bg-[#F7F6F3] p-3 text-sm leading-6">{welcomeBack&&firstName?`Welcome back, ${firstName}! What can I help you find today?`:labels.welcome}</p>{welcomeBack&&firstName&&<button type="button" onClick={forgetMe} className="text-xs text-gray-500 underline">Not {firstName}?</button>}<p className="text-xs leading-5 text-gray-500">{mode==='ai'?labels.ai:labels.guide} {labels.privacy}</p><div className="flex flex-wrap gap-2">{messages.length===0&&labels.suggestions.map(text=><button key={text} disabled={pending} onClick={()=>send(text)} className="rounded-full border px-3 py-2 text-xs font-semibold hover:bg-red-50 disabled:opacity-50">{text}</button>)}</div><div role="log" aria-live="polite" aria-relevant="additions" className="space-y-3">{messages.map((m,i)=><div key={i}><p className={'whitespace-pre-wrap rounded-xl p-3 text-sm leading-6 '+(m.role==='user'?'ml-7 bg-red-50':'mr-4 bg-gray-100')}><span className="mb-1 block text-[10px] font-bold uppercase text-gray-500">{m.role==='user'?labels.you:labels.care}</span>{m.content}</p>{m.products?.length? <div className="mt-2 space-y-2">{m.products.map(p=><Link key={p.href} href={p.href} onClick={()=>setOpen(false)} className="block rounded-xl border border-red-100 bg-white p-3 text-sm hover:border-red-400">{p.image&&/^https:\/\//.test(p.image)&&<img src={p.image} alt="" loading="lazy" className="mb-2 h-28 w-full rounded-lg object-contain"/>}<span className="block font-semibold">{p.name}</span><span className="mt-1 block text-xs text-red-700">{p.hasOptions?labels.from:''}{new Intl.NumberFormat(locale==='ar'?'ar':locale==='fr'?'fr':'en',{style:'currency',currency,minimumFractionDigits:currency==='TND'?0:2,maximumFractionDigits:currency==='TND'?3:2}).format(p.price)} · {labels.view} →</span></Link>)}</div>:null}</div>)}</div>{pending&&<p role="status" className="text-xs text-gray-500">{labels.pending}</p>}{error&&<p role="alert" className="text-sm text-red-700">{error}</p>}{error&&contactSaved&&messages.at(-1)?.role==='user'&&<button type="button" className="text-sm font-semibold text-red-700 underline" onClick={()=>void answer(messages,firstName)}>Try again</button>}<div ref={end}/></div><div className="border-t px-4 py-3"><div className="mb-3 flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-red-700"><Link href={local(basePath?'/'+locale+'/help#contact':'/contact')} onClick={()=>setOpen(false)}>{labels.contact}</Link><a href={'mailto:'+contacts.support} onClick={emailCare}>{emailLabel}</a><Link href={local(basePath?'/'+locale+'/help#delivery':'/shipping-faq')} onClick={()=>setOpen(false)}>{labels.delivery}</Link><Link href={local(basePath?'/'+locale+'/help#returns':'/returns')} onClick={()=>setOpen(false)}>{labels.returns}</Link></div><form onSubmit={e=>{e.preventDefault();void send(question);}} className="flex gap-2"><label htmlFor="care-question" className="sr-only">{inputLabel}</label><input id="care-question" type={step==='email'?'email':step==='phone'?'tel':'text'} autoComplete={{question:'off',name:'name',phone:'tel',email:'email'}[step]} maxLength={{question:2000,name:100,phone:22,email:254}[step]} disabled={pending}  value={question} onChange={e=>setQuestion(e.target.value)} placeholder={inputLabel} className="min-w-0 flex-1 rounded-lg border px-3 py-3 text-sm" required/><button aria-label={labels.send} disabled={pending||!question.trim()} className="rounded-lg bg-[#DA292B] p-3 text-white disabled:opacity-40"><Send size={18}/></button></form><p className="mt-2 text-[10px] text-gray-500">{step==='question'?labels.powered:'We use your details to help with your enquiry.'}</p></div></></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
