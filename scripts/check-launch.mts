import {mkdirSync,writeFileSync} from 'node:fs';
const results:{name:string;passed:boolean;detail:string}[]=[];
function check(name:string,passed:boolean,detail:string){results.push({name,passed,detail});console.log(`${passed?'PASS':'BLOCKER'} ${name}: ${detail}`);}
const names=['DATABASE_URL','NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY','APP_URL','RESEND_API_KEY','EMAIL_FROM','ABLY_API_KEY','CRON_SECRET'];
for(const name of names)check(name,Boolean(process.env[name]),process.env[name]?'present (value hidden)':'not configured');
let publicOrigin=false,hostedDb=false;
try{const url=new URL(process.env.APP_URL||'');publicOrigin=url.protocol==='https:'&&!['localhost','127.0.0.1'].includes(url.hostname);}catch{}
try{const url=new URL(process.env.DATABASE_URL||'');hostedDb=!['localhost','127.0.0.1'].includes(url.hostname)&&['require','verify-full','verify-ca'].includes(url.searchParams.get('sslmode')||'');}catch{}
check('Public HTTPS origin',publicOrigin,publicOrigin?'configured':'a public HTTPS APP_URL is required');
check('Hosted encrypted database',hostedDb,hostedDb?'configured':'use a separate hosted PostgreSQL database with TLS');
check('Supabase authentication configured',Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.startsWith('https://') && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),'real sign-in, verified email and administrator MFA must also be tested before release');
check('Protected scheduler secret',(process.env.CRON_SECRET?.length||0)>=32,'requires at least 32 characters');
check('Monitoring destination',Boolean(process.env.MONITORING_INGEST_URL),'configure and verify a monitoring destination');
check('No automatic payment activation',process.env.COMMERCE_ENABLED!=='true'&&process.env.PAYPAL_ME_LIVE_APPROVED!=='true','keep both gates false until eligibility and real transactions are verified');
if(process.env.DATABASE_URL){
 try{const {database}=await import('../src/lib/db');const db=database();
  const products=await db.product.count({where:{published:true,mediaVerified:true,variants:{some:{stock:{gt:0}}}}});
  check('Verified sellable inventory',products>0,`${products} published, media-verified products with stock`);
  const pages=await db.contentPage.count({where:{slug:{in:['privacy','terms','shipping-returns','contact']},published:true}});
  check('Published business policies',pages===4,`${pages}/4 required pages published`);
  const business=await db.storeSetting.findUnique({where:{key:'business'}});check('Verified business identity',Boolean((business?.value as {verified?:boolean})?.verified),'legal identity and contact information must be verified');
  await db.$disconnect();
 }catch{check('Database connectivity',false,'database query failed; details omitted');}
}
mkdirSync('docs/repair',{recursive:true});writeFileSync('docs/repair/launch-preflight.json',JSON.stringify({at:new Date().toISOString(),results,ready:results.every(r=>r.passed)},null,2));
if(results.some(r=>!r.passed))process.exitCode=1;
