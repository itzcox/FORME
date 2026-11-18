import {z} from 'zod';
import {administrator,sameOrigin} from '@/lib/security';
import {database} from '@/lib/db';
import {api,HttpError,jsonBody,rateLimit} from '@/lib/requests';
import {requestRefund} from '@/lib/refunds';
import {testStripe} from '@/lib/reconciliation';
const schema=z.discriminatedUnion('action',[
  z.object({action:z.literal('note'),body:z.string().trim().min(1).max(5000)}),
  z.object({action:z.literal('exception'),body:z.string().trim().min(1).max(2000)}),
  z.object({action:z.literal('reminder'),reminderId:z.string().min(1)}),
  z.object({action:z.literal('refund'),amount:z.number().int().positive(),reason:z.string().trim().min(3).max(500),requestKey:z.uuid()}),
]);
export const POST=api(async(req,context:{params:Promise<{id:string}>})=>{
  const user=await administrator();if(!user||!(await sameOrigin()))throw new HttpError(403,'Administrator access with recent MFA is required');
  await rateLimit(req,'admin-order-action',30,60,user.userId);
  const input=schema.safeParse(await jsonBody(req));if(!input.success)throw new HttpError(400,'Invalid order action');
  const {id}=await context.params,db=database();
  if(input.data.action==='refund') {
    try {const refund=await requestRefund(db,testStripe(),{orderId:id,amount:input.data.amount,reason:input.data.reason,requestKey:input.data.requestKey,actorId:user.userId});return Response.json({status:refund.status});}
    catch {throw new HttpError(409,'Refund was not confirmed. Review the payment record before retrying the same request.');}
  }
  await db.$transaction(async tx=>{
    const order=await tx.order.findUniqueOrThrow({where:{id}});
    if(input.data.action==='note')await tx.orderNote.create({data:{orderId:id,actorId:user.userId,body:input.data.body}});
    if(input.data.action==='exception') {
      if(order.fulfilmentStatus!=='SHIPPED'||order.deliveryStatus==='DELIVERED')throw new HttpError(409,'Only an active shipment can receive a delivery exception');
      await tx.order.update({where:{id},data:{deliveryStatus:'EXCEPTION',events:{create:{status:'DELIVERY_EXCEPTION',actorId:user.userId,reference:input.data.body}}}});
    }
    if(input.data.action==='reminder') {
      const changed=await tx.reminder.updateMany({where:{id:input.data.reminderId,orderId:id},data:{completedAt:new Date()}});if(!changed.count)throw new HttpError(404,'Reminder not found');
    }
    await tx.auditLog.create({data:{actorId:user.userId,action:input.data.action.toUpperCase(),entityId:id,detail:{action:input.data.action}}});
  });
  return Response.json({ok:true});
});
