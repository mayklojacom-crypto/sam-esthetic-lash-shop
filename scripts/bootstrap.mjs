// Assemble only the existing schema for an empty database. Never replay historical seeds.
import {readFileSync as read, readdirSync as ls} from 'node:fs';
export function schema(){
 const chunks=['BEGIN;', "DO $$ BEGIN IF EXISTS(SELECT FROM pg_tables WHERE schemaname='public') OR EXISTS(SELECT FROM storage.buckets) THEN RAISE EXCEPTION 'Expected a new empty project'; END IF; END $$;"];
 for(const dir of ['archive/supabase-sql','drizzle/migrations']){
  for(const file of ls(dir).filter(n=>n.endsWith('.sql')).sort()){
   if(file.startsWith('20260329_')||file.startsWith('20260331200443')||file.startsWith('0000_'))continue;
   let sql=read(dir+'/'+file,'utf8');
   if(file.startsWith('20260330001745'))sql=sql.split('-- Storage bucket')[0];
   if(file.startsWith('20260330233309'))continue;
   if(file.startsWith('20260330233813'))sql=sql.split('CREATE OR REPLACE FUNCTION')[0];
   sql=sql.split('INSERT INTO public.banners')[0].split('INSERT INTO public.coupons')[0];
   // The checkout trigger is activated separately, after historical data is reconciled.
   sql=sql.replace(/^CREATE TRIGGER paid_order_into_pos .*$/m,'');
   chunks.push('-- '+file,sql);
  }
 }
 chunks.push(`
 INSERT INTO storage.buckets(id,name,public) VALUES ('product-images','product-images',true),('order-pdfs','order-pdfs',false);
 REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC,anon,authenticated;
 GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
 REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC,anon,authenticated;
 GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;
 GRANT SELECT ON public.products,public.banners,public.blog_posts,public.coupons TO anon,authenticated;
 GRANT SELECT (id,post_id,author_name,content,created_at,approved) ON public.blog_comments TO anon,authenticated;
 GRANT INSERT (post_id,author_name,content) ON public.blog_comments TO anon,authenticated;
 COMMIT;`);
 return chunks.join('\n');
}
if(process.argv[2]==='--print')console.log(schema());
