import {z} from 'zod';
import {database} from './db';
import {serializable} from './reservations';
const text=(n=150)=>z.string().trim().min(1).max(n);
const slug=z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(150);
const nullableDate=z.preprocess(v=>v===''||v===undefined?null:v,z.coerce.date().nullable());
export const operationSchemas={
  collections:z.object({name:text(),slug,description:text(5000),published:z.boolean(),productIds:z.array(text(100)).max(1000).default([])}).strict(),
  discounts:z.object({code:z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{3,40}$/),kind:z.enum(['PERCENT','FIXED']),value:z.number().int().positive().max(10000000),minimum:z.number().int().min(0),maxUses:z.number().int().positive().nullable(),startsAt:z.coerce.date(),expiresAt:nullableDate,active:z.boolean()}).strict().refine(v=>v.kind!=='PERCENT'||v.value<=100,'Percentage cannot exceed 100').refine(v=>!v.expiresAt||v.expiresAt>v.startsAt,'End date must follow start date'),
  content:z.object({slug:z.enum(['about','contact','shipping-returns','privacy','terms','journal']),title:text(),body:text(20000),published:z.boolean()}).strict(),
  support:z.object({status:z.enum(['OPEN','IN_PROGRESS','RESOLVED']),response:z.string().trim().max(10000)}).strict(),
  customers:z.object({userId:text(100),blocked:z.boolean(),marketingConsent:z.boolean()}).strict(),
  settings:z.object({name:text(),legalName:z.string().trim().max(200),country:z.string().regex(/^$|^[A-Z]{2}$/),address:z.string().trim().max(1000),supportEmail:z.union([z.literal(''),z.email().max(254)]),verified:z.boolean(),manualCheckEnabled:z.boolean(),checkPayee:z.string().trim().max(200),checkAddress:z.string().trim().max(1000)}).strict().refine(v=>!v.verified||Boolean(v.legalName&&v.country&&v.address&&v.supportEmail),'Verified business details must be complete').refine(v=>!v.manualCheckEnabled||(v.verified&&v.checkPayee&&v.checkAddress),'Manual checks require verified merchant and payment instructions'),
  shipping:z.object({name:text(),amount:z.number().int().min(0).max(1000000),country:z.literal('US'),minDays:z.number().int().min(1).max(365),maxDays:z.number().int().min(1).max(365),active:z.boolean()}).strict().refine(v=>v.maxDays>=v.minDays,'Maximum days must follow minimum days'),
} as const;
export type Operation=keyof typeof operationSchemas;
export async function saveOperation(module:Operation,input:unknown,actorId:string,id?:string,db=database()) {
  const data=operationSchemas[module].parse(input);
  return serializable(db,async tx=>{
    let row:{id?:string;key?:string;userId?:string|null};
    switch(module) {
      case 'collections': {
        const v=data as z.infer<typeof operationSchemas.collections>,{productIds,...fields}=v;
        if(new Set(productIds).size!==productIds.length)throw new Error('Duplicate product selection');
        if(await tx.product.count({where:{id:{in:productIds}}})!==productIds.length)throw new Error('A selected product does not exist');
        row=id?await tx.collection.update({where:{id},data:fields}):await tx.collection.create({data:fields});
        await tx.product.updateMany({where:{collectionId:row.id},data:{collectionId:null}});
        await tx.product.updateMany({where:{id:{in:productIds}},data:{collectionId:row.id}});break;
      }
      case 'discounts':row=id?await tx.discount.update({where:{id},data:data as z.infer<typeof operationSchemas.discounts>}):await tx.discount.create({data:data as z.infer<typeof operationSchemas.discounts>});break;
      case 'content': {const v=data as z.infer<typeof operationSchemas.content>;row=await tx.contentPage.upsert({where:{slug:v.slug},create:v,update:v});break;}
      case 'shipping':row=id?await tx.shippingMethod.update({where:{id},data:data as z.infer<typeof operationSchemas.shipping>}):await tx.shippingMethod.create({data:data as z.infer<typeof operationSchemas.shipping>});break;
      case 'settings':row=await tx.storeSetting.upsert({where:{key:'business'},create:{key:'business',value:JSON.parse(JSON.stringify(data))},update:{value:JSON.parse(JSON.stringify(data))}});break;
      case 'customers': {const v=data as z.infer<typeof operationSchemas.customers>;row=await tx.customerProfile.upsert({where:{userId:v.userId},create:v,update:v});break;}
      case 'support': {
        if(!id)throw new Error('Choose a support request');
        const v=data as z.infer<typeof operationSchemas.support>;
        const ticket=await tx.supportTicket.update({where:{id},data:v});row=ticket;
        if(v.response)await tx.outbox.create({data:{key:`support:${id}:${ticket.updatedAt.getTime()}`,kind:'SUPPORT_RESPONSE',payload:{email:ticket.email,subject:ticket.subject,response:v.response}}});break;
      }
    }
    const entityId=row!.id||row!.key||row!.userId||module;
    await tx.auditLog.create({data:{actorId,action:`${module.toUpperCase()}_SAVED`,entityId,detail:{fields:Object.keys(data)}}});
    return {id:entityId};
  });
}
export async function archiveOperation(module:Operation,id:string,actorId:string,db=database()) {
  return serializable(db,async tx=>{
    if(module==='collections')await tx.collection.update({where:{id},data:{published:false}});
    else if(module==='discounts')await tx.discount.update({where:{id},data:{active:false}});
    else if(module==='content')await tx.contentPage.update({where:{id},data:{published:false}});
    else if(module==='shipping')await tx.shippingMethod.update({where:{id},data:{active:false}});
    else throw new Error('This record cannot be archived');
    await tx.auditLog.create({data:{actorId,action:`${module.toUpperCase()}_ARCHIVED`,entityId:id,detail:{}}});
  });
}
