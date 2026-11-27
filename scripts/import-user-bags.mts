import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {z} from 'zod';
import {database} from '../src/lib/db';

if(process.env.COMMERCE_ENABLED!=='false'||process.env.PAYPAL_ME_LIVE_APPROVED==='true')throw new Error('Catalog import requires checkout to remain disabled.');
if(!process.env.DATABASE_URL)throw new Error('The hosted store database is not connected.');
const target=new URL(process.env.DATABASE_URL);
const local=['localhost','127.0.0.1'].includes(target.hostname);
if(local&&!(process.argv.includes('--test')&&target.hostname==='127.0.0.1'&&target.port==='55432'&&target.pathname==='/forme_test'))throw new Error('Local imports are restricted to the isolated test database.');
const schema=z.array(z.object({id:z.string().regex(/^forme-bag-\d{2}$/),slug:z.string().regex(/^[a-z0-9-]+$/),name:z.string().min(1),description:z.string(),category:z.literal('Handbags'),department:z.literal('Women'),price:z.number().int().min(15000).max(20000),material:z.string(),images:z.array(z.string().regex(/^\/media\/user-bags\/bag-\d{2}\.jpg$/)).length(1),sizes:z.array(z.literal('One size')).length(1),colors:z.array(z.string().min(1)).length(1)})).length(12);
const bags=schema.parse(JSON.parse(await readFile('src/data/user-bags.json','utf8')));
if(new Set(bags.map(b=>b.id)).size!==12||new Set(bags.map(b=>b.slug)).size!==12)throw new Error('Duplicate bag records.');
for(const bag of bags){const file=path.resolve('public',bag.images[0].slice(1));if(!(await stat(file)).isFile()||(await readFile(file)).subarray(0,3).toString('hex')!=='ffd8ff')throw new Error('An uploaded bag image is missing or invalid.');}
const db=database();
try{
 const result=await db.$transaction(async tx=>{
  let created=0,existing=0;
  for(const bag of bags){
   const previous=await tx.product.findFirst({where:{OR:[{id:bag.id},{slug:bag.slug}]},select:{id:true,slug:true}});
   if(previous){if(previous.id!==bag.id||previous.slug!==bag.slug)throw new Error('An existing product conflicts with an imported bag.');existing++;continue;}
   const {id,slug,name,description,category,department,price,material,images}=bag;
   await tx.product.create({data:{id,slug,name,description:description+' Availability is awaiting confirmation. Purchases are currently unavailable.',category,department,price,material,images,published:true,mediaVerified:true,variants:{create:{sku:id+'-one-size',size:bag.sizes[0],color:bag.colors[0],stock:0}}}});
   await tx.auditLog.create({data:{actorId:'owner-authorized-catalog-import',action:'UPLOADED_BAG_IMPORTED',entityId:id,detail:{source:'src/data/user-bags.json',image:images[0],price,currency:'USD',sellableStock:0}}});
   created++;
  }
  return {created,existing};
 },{timeout:30000});
 const records=await db.product.findMany({where:{id:{in:bags.map(b=>b.id)}},include:{variants:true}});
 if(records.length!==12)throw new Error('Catalog persistence verification failed.');
 console.log(JSON.stringify({...result,verifiedProducts:records.length,checkoutEnabled:false,stockInvented:false}));
}finally{await db.$disconnect();}
