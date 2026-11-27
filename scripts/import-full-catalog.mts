import {readFile,stat} from 'node:fs/promises';
import {z} from 'zod';
import {database} from '../src/lib/db';
if(process.env.COMMERCE_ENABLED!=='false'||process.env.PAYPAL_ME_LIVE_APPROVED==='true')throw new Error('Catalog import requires disabled checkout.');
const url=new URL(process.env.DATABASE_URL||'');
if(['localhost','127.0.0.1'].includes(url.hostname)&&!(process.argv.includes('--test')&&url.hostname==='127.0.0.1'&&url.port==='55432'&&url.pathname==='/forme_test'))throw new Error('Only the isolated local test database is allowed.');
const schema=z.array(z.object({id:z.string().regex(/^asos-reference-\d+$/),slug:z.string().regex(/^[a-z0-9-]+$/),name:z.string().min(1),description:z.string(),category:z.string().min(1),department:z.string().min(1),section:z.enum(['women','men','shoes','bags','accessories']),price:z.number().int().positive(),currency:z.enum(['USD','GBP']),material:z.string(),colors:z.array(z.string().min(1)).min(1),sizes:z.array(z.string().min(1)).min(1),images:z.array(z.string().regex(/^\/media\/catalog\/(?:\d+\.jpg|photo-unavailable\.svg)$/)).length(1)})).length(1056);
const items=schema.parse(JSON.parse(await readFile('src/data/hosted-products.json','utf8')));
if(new Set(items.map(p=>p.id)).size!==1056||new Set(items.map(p=>p.slug)).size!==1056)throw new Error('Duplicate catalog identifiers.');
for(const item of items)if(!(await stat('public'+item.images[0])).isFile())throw new Error('A controlled catalog photo is missing.');
const db=database();
try{
 const result=await db.$transaction(async tx=>{
  const previous=await tx.product.findMany({where:{OR:[{id:{in:items.map(p=>p.id)}},{slug:{in:items.map(p=>p.slug)}}]},select:{id:true,slug:true}});
  const ids=new Map(previous.map(p=>[p.id,p.slug]));
  for(const p of previous)if(!items.some(item=>item.id===p.id&&item.slug===p.slug))throw new Error('An existing product conflicts with an imported item.');
  const fresh=items.filter(p=>!ids.has(p.id));
  await tx.product.createMany({data:fresh.map(({id,slug,name,description,category,department,section,price,currency,material,images})=>({id,slug,name,description,category,department,section,price,currency,material,images,published:true,mediaVerified:true}))});
  const variants=fresh.flatMap(p=>p.sizes.flatMap((size,si)=>p.colors.map((color,ci)=>({id:p.id+'-'+si+'-'+ci,productId:p.id,sku:p.id+'-'+si+'-'+ci,size,color,stock:0}))));
  for(let i=0;i<variants.length;i+=1000)await tx.productVariant.createMany({data:variants.slice(i,i+1000)});
  await tx.auditLog.create({data:{actorId:'owner-authorized-catalog-import',action:'OWNER_CONFIRMED_CATALOG_IMPORTED',entityId:'full-catalog',detail:{created:fresh.length,existing:previous.length,source:'src/data/hosted-products.json',stockQuantitiesProvided:false,preservedCurrencies:true}}});
  return {created:fresh.length,existing:previous.length};
 },{timeout:120000});
 const persisted=await db.product.count({where:{id:{in:items.map(p=>p.id)}}});
 if(persisted!==1056)throw new Error('Catalog persistence verification failed.');
 console.log(JSON.stringify({...result,verifiedProducts:persisted,checkoutEnabled:false,stockInvented:false}));
}finally{await db.$disconnect();}
