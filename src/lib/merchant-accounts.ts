import {z} from 'zod';
import {database} from './db';
import {serializable} from './reservations';
export const merchantChange=z.discriminatedUnion('action',[
 z.object({action:z.literal('add'),provider:z.enum(['paypal','stripe','paystack']),displayName:z.string().trim().max(100).optional()}).strict(),
 z.object({action:z.literal('rename'),id:z.string(),displayName:z.string().trim().min(1).max(100)}).strict(),
 z.object({action:z.enum(['disable','remove','default']),id:z.string()}).strict(),
]);
export async function changeMerchant(input:z.infer<typeof merchantChange>,actorId:string,db=database()) {
 return serializable(db,async tx=>{
  if(input.action==='add') {
   const count=await tx.merchantAccount.count({where:{provider:input.provider}});
   const suffix=String.fromCharCode(65+Math.floor(count/26)%26).repeat(Math.floor(count/26)) + String.fromCharCode(65+count%26);
   const label=`${input.provider==='paypal'?'PayPal':input.provider==='stripe'?'Stripe':'Paystack'} ${suffix}`;
   const account=await tx.merchantAccount.create({data:{provider:input.provider,label,displayName:input.displayName||label}});
   await tx.auditLog.create({data:{actorId,action:'MERCHANT_ACCOUNT_ADDED',entityId:account.id,detail:{provider:input.provider,label,state:account.state}}});
   return {id:account.id};
  }
  const old=await tx.merchantAccount.findUniqueOrThrow({where:{id:input.id}});
  if(old.removedAt)throw new Error('Account has been removed');
  if(input.action==='default') {
   if(!old.verifiedAt||!old.sandboxTestedAt||!old.merchantId||!old.credentialRef||!['ACTIVE','STANDBY'].includes(old.state))throw new Error('Official onboarding and a verified sandbox transaction are required');
   await tx.merchantAccount.updateMany({where:{provider:old.provider,environment:old.environment,isDefault:true},data:{isDefault:false,state:'STANDBY'}});
  }
  const data=input.action==='rename'?{displayName:input.displayName}:input.action==='default'?{isDefault:true,state:'ACTIVE'}:{isDefault:false,state:'DISABLED',...(input.action==='remove'?{removedAt:new Date()}:{})};
  await tx.merchantAccount.update({where:{id:old.id},data});
  await tx.auditLog.create({data:{actorId,action:`MERCHANT_ACCOUNT_${input.action.toUpperCase()}`,entityId:old.id,detail:{before:{displayName:old.displayName,state:old.state,isDefault:old.isDefault},after:JSON.parse(JSON.stringify(data))}}});
  return {id:old.id};
 });
}
