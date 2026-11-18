import type Stripe from 'stripe';
import {database} from './db';
import {serializable,definiteProviderRejection} from './reservations';
import {applyStripeRefund} from './payment-events';
export async function requestRefund(db:ReturnType<typeof database>,stripe:Stripe,input:{orderId:string;amount:number;requestKey:string;actorId:string;reason:string}) {
  const request=await serializable(db,async tx=>{
    const previous=await tx.refundRequest.findUnique({where:{requestKey:input.requestKey}});
    if(previous){if(previous.orderId!==input.orderId||previous.amount!==input.amount||previous.actorId!==input.actorId)throw new Error('Refund request does not match');return previous;}
    await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id"=${input.orderId} FOR UPDATE`;
    const order=await tx.order.findUniqueOrThrow({where:{id:input.orderId}});
    if(!['PAID','PARTIALLY_REFUNDED'].includes(order.paymentStatus)||order.provider!=='stripe'||!order.paymentIntentId)throw new Error('A verified Stripe payment is required');
    const pending=await tx.refundRequest.aggregate({where:{orderId:order.id,status:{in:['PENDING','REVIEW']}},_sum:{amount:true}});
    if(input.amount<=0||!Number.isSafeInteger(input.amount)||input.amount+(pending._sum.amount||0)+order.refundedAmount>(order.total||0))throw new Error('Refund exceeds the remaining paid amount');
    const created=await tx.refundRequest.create({data:input});
    await tx.auditLog.create({data:{actorId:input.actorId,action:'REFUND_REQUESTED',entityId:order.id,detail:{refundId:created.id,amount:input.amount,reason:input.reason}}});
    return created;
  });
  if(request.status==='SUCCEEDED'||request.status==='FAILED')return request;
  const order=await db.order.findUniqueOrThrow({where:{id:request.orderId}});
  try {
    const refund=await stripe.refunds.create({payment_intent:order.paymentIntentId!,amount:request.amount,metadata:{refundRequestId:request.id,orderId:order.id}},{idempotencyKey:`refund-${request.id}`});
    await db.refundRequest.update({where:{id:request.id},data:{providerReference:refund.id}});
    if(refund.status==='succeeded')await applyStripeRefund(db,`refund-response:${refund.id}`,refund);
    return await db.refundRequest.findUniqueOrThrow({where:{id:request.id}});
  }catch(error){
    await db.refundRequest.updateMany({where:{id:request.id,status:{not:'SUCCEEDED'}},data:{status:definiteProviderRejection(error)?'FAILED':'REVIEW'}});
    throw error;
  }
}
