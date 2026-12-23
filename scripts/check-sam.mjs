import {createClient} from '@supabase/supabase-js';
import {loadEnv} from 'vite';
const env=loadEnv('production',process.cwd());
if(env.VITE_SUPABASE_URL!=='https://rluwmwgaipaigfdjxqdw.supabase.co'||!env.VITE_SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_'))throw Error('Check the Sam project configuration');
const db=createClient(env.VITE_SUPABASE_URL,env.VITE_SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false}});
for(const table of ['products','banners','blog_posts','blog_comments','coupons']){
 const {count,error}=await db.from(table).select('id',{count:'exact',head:true});
 console.log(table,count,error?.code||'OK');
 if(error||table==='products'&&!count)process.exitCode=1;
}
const {data:products}=await db.from('products').select('image,images');
const urls=[...new Set((products||[]).flatMap(row=>[row.image,...(row.images||[])]).filter(x=>x?.startsWith('https://')))];
let verified=0;
for(const url of urls){
 if(!url.startsWith(env.VITE_SUPABASE_URL+'/storage/v1/object/public/product-images/')){process.exitCode=1;continue}
 const r=await fetch(url,{method:'HEAD',redirect:'error'});
 if(r.ok && r.headers.get('content-type')?.startsWith('image/'))verified++;
}
console.log('Remote catalog images',verified,'/',urls.length);
if(verified!==urls.length)process.exitCode=1;
for(const [fn,body,statuses] of [
 ['live-visitors-count',{},[200]],['order-lookup',{lookup:'order_sam_test_missing'},[200]],
 ['admin-products',{},[401]],['admin-orders',{},[401]],['admin-image',{},[401]],['admin-pos',{},[401]],
 ['local-route-freight',{cep:'invalid'},[400]],['local-route-freight',{cep:'01001000',number:'1'},[422]],
 ['confirm-stripe-payment',{external_reference:''},[400]],
 ['create-stripe-checkout',{},[400,500,503]]
]){
 const {error,data}=await db.functions.invoke(fn,{body});
 const status=error?.context?.status??(error?0:200);
 const msg=error?await error.context?.json().catch(()=>null):null;
 const config=String(msg?.error||'').match(/não configurad[oa]/i);
 console.log(fn,status,config?'needs key':'',Array.isArray(data)?data.length+' rows':'');
 if(!statuses.includes(status)||status>=500&&!config)process.exitCode=1;
}
for(const [cep, number] of [['74963580','S/N'],['74805020','100']]){
 const {data:q,error}=await db.functions.invoke('local-route-freight',{body:{cep,number}});
 const ok=!error && Number.isFinite(q?.distanceKm) && q.distanceKm>=0 &&
   q.price===(q.distanceKm<5?7:Math.round((q.distanceKm*1.2+Number.EPSILON)*100)/100) &&
   q.expiresAt>Date.now() && typeof q.quoteToken==='string' && q.quoteToken.split('.').length===2;
 console.log('freight',cep,ok?'OK':'failed');
 if(!ok)process.exitCode=1;
}
