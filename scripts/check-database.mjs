import {schema} from './bootstrap.mjs';
// Local verification only. No network, remote credentials or production changes.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const db = new PGlite();
const expected = 'admin_users banners blog_comments blog_posts coupons daily_visits leads live_visitors orders pos_expenses pos_sales products visitor_peaks'.split(' ');
let stage='init';
try {
  // Stand-ins for managed Supabase objects. This is not an integration test of Storage.
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
    CREATE SCHEMA storage;
    CREATE TABLE storage.buckets(id text PRIMARY KEY, name text, public boolean);
    CREATE TABLE storage.objects(id uuid, bucket_id text, name text);
    ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
  `);
  stage='bootstrap';await db.exec(schema());
  stage='activation';await db.exec(readFileSync('scripts/activate.sql','utf8'));
  stage='inventory';
  const {rows}=await db.query("select relname,relrowsecurity from pg_class where relnamespace='public'::regnamespace and relkind='r' order by relname");
  assert.deepEqual(rows.map(x=>x.relname), expected);
  assert(rows.every(x=>x.relrowsecurity));
  console.log('OK: 13 tables, RLS enabled. Supabase roles and storage simulated.');
  if(process.argv[2]){
    // Clear historical fixtures strictly in the isolated in-memory test database.
    await db.exec('TRUNCATE '+expected.join(','));
    const catalog=JSON.parse(readFileSync(process.argv[2],'utf8'));
    for (const name of ['products','blog_posts','banners']) {
      stage=name;
      const data=catalog[name];
      assert(data.length);
      const {rows:cols}=await db.query('select column_name from information_schema.columns where table_schema=\'public\' and table_name=$1',[name]);
      const allowed=new Set(cols.map(c=>c.column_name));
      const extra=Object.keys(data[0]).filter(k=>!allowed.has(k));
      if(extra.length)throw Error('Unexpected columns '+extra.join(','));
      await db.query('insert into public.'+name+' select * from jsonb_populate_recordset(null::public.'+name+', $1::jsonb)',[JSON.stringify(data)]);
      const n=Number((await db.query('select count(*) from public.'+name)).rows[0].count);
      assert.equal(n,data.length);
      console.log('Imported and verified',name,n);
    }
    const q=await db.query('select count(*) from products where active');
    assert.equal(Number(q.rows[0].count),catalog.products.filter(p=>p.active).length);
    console.log('Active products',q.rows[0].count);
  }
} catch(err) {
  console.error(stage,err.message.slice(0,220));
  process.exitCode=1;
} finally {await db.close()}
