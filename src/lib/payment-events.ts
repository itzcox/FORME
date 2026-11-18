import type Stripe from 'stripe';
import { database } from './db';
import { serializable } from './reservations';
type Db=ReturnType<typeof database>;
export async function applyStripeSession(db:Db,eventId:string,session:Stripe.Checkout.Session,type:string) {
  if(session.livemode)throw new Error('Live payment events are disabled');
  const id=session.metadata?.orderId;
  if(!id)throw new Error('Missing order reference');
  return serializable(db,async tx=>{
    if(await tx.webhookEvent.findUnique({where:{id:eventId}}))return 'DUPLICATE';
    await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id"=${id} FOR UPDATE`;
    const order=await tx.order.findUniqueOrThrow({where:{id},include:{items:true}});
    if(order.sessionId&&order.sessionId!==session.id)throw new Error('Checkout session does not match');
    if(session.client_reference_id!==order.id)throw new Error('Order reference does not match');
    if(order.paymentStatus==='PENDING'&&order.reservationStatus==='HELD') {
      if(['checkout.session.expired','checkout.session.async_payment_failed'].includes(type)) {
        // Only verified provider events, never a browser clock, release a provider reservation.
        await tx.order.update({where:{id},data:{paymentStatus:'FAILED',reservationStatus:'RELEASED',checkoutState:'FAILED',checkoutUrl:null}});
        for(const line of order.items)await tx.productVariant.update({where:{id:line.variantId},data:{stock:{increment:line.quantity}}});
        if(order.discountId)await tx.discount.update({where:{id:order.discountId},data:{uses:{decrement:1}}});
        await tx.auditLog.create({data:{actorId:'stripe',action:'RESERVATION_RELEASED',entityId:id,detail:{eventId,type}}});
      } else if(session.payment_status==='paid') {
        const discount=session.total_details?.amount_discount||0,shipping=session.total_details?.amount_shipping||0,tax=session.total_details?.amount_tax||0;
        if(session.currency!==order.currency||session.amount_subtotal!==order.subtotal||discount!==order.discountAmount||shipping!==order.shippingAmount||session.amount_total!==order.subtotal-discount+shipping+tax)throw new Error('Payment amount does not match');
        const delivery=session.collected_information?.shipping_details;
        if(!delivery?.address||!session.customer_details?.email)throw new Error('Verified shipping and contact details are missing');
        const paymentIntent=typeof session.payment_intent==='string'?session.payment_intent:session.payment_intent?.id;
        await tx.order.update({where:{id},data:{paymentStatus:'PAID',reservationStatus:'CONSUMED',checkoutState:'COMPLETE',sessionId:session.id,paymentIntentId:paymentIntent,email:session.customer_details.email,customerName:delivery.name,shippingAddress:JSON.parse(JSON.stringify(delivery.address)),billingAddress:session.customer_details.address?JSON.parse(JSON.stringify(session.customer_details.address)):undefined,total:session.amount_total,taxAmount:tax,invoiceNumber:`FORME-${order.createdAt.getUTCFullYear()}-${order.id.toUpperCase()}`,invoiceUrl:typeof session.invoice==='string'?null:session.invoice?.hosted_invoice_url,events:{create:{status:'PAYMENT_CONFIRMED',actorId:'stripe',reference:eventId}}}});
        await tx.paymentRecord.upsert({where:{reference:`stripe:payment:${paymentIntent||session.id}`},create:{orderId:id,provider:'stripe',reference:`stripe:payment:${paymentIntent||session.id}`,kind:'PAYMENT',status:'SUCCEEDED',amount:session.amount_total!,currency:order.currency,detail:{sessionId:session.id,discount,shipping,tax}},update:{}});
        const business=await tx.storeSetting.findUnique({where:{key:'business'}});
        await tx.outbox.upsert({where:{key:`confirmation:${id}`},create:{key:`confirmation:${id}`,kind:'ORDER_CONFIRMATION',payload:{orderId:id,email:session.customer_details.email,merchant:business?.value||{name:'FORME.'}}},update:{}});
        await tx.reminder.createMany({data:[2,3,5,6].map(day=>({orderId:id,kind:`DAY_${day}_REVIEW`,dueAt:new Date(Date.now()+day*86400000)})),skipDuplicates:true});
      }
    } else if(session.payment_status==='paid'&&order.reservationStatus==='RELEASED') {
      await tx.order.update({where:{id},data:{paymentStatus:'REVIEW',checkoutState:'NEEDS_REVIEW'}});
      await tx.auditLog.create({data:{actorId:'stripe',action:'LATE_PAYMENT_REQUIRES_REVIEW',entityId:id,detail:{eventId}}});
    }
    await tx.webhookEvent.create({data:{id:eventId}});
    return 'APPLIED';
  });
}
export async function applyStripeRefund(db:Db,eventId:string,refund:Stripe.Refund) {
  if(refund.status!=='succeeded')return;
  return serializable(db,async tx=>{
    if(await tx.webhookEvent.findUnique({where:{id:eventId}}))return;
    const request=await tx.refundRequest.findFirst({where:{OR:[{providerReference:refund.id},{id:refund.metadata?.refundRequestId||'none'}]}});
    if(!request)throw new Error('Unknown refund; reconciliation required');
    await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id"=${request.orderId} FOR UPDATE`;
    const order=await tx.order.findUniqueOrThrow({where:{id:request.orderId}});
    if(request.amount!==refund.amount||refund.currency!==order.currency||refund.payment_intent!==order.paymentIntentId)throw new Error('Refund does not match');
    const recorded=await tx.paymentRecord.findUnique({where:{reference:`stripe:refund:${refund.id}`}});
    if(!recorded) {
      await tx.paymentRecord.create({data:{orderId:order.id,provider:'stripe',reference:`stripe:refund:${refund.id}`,kind:'REFUND',status:'SUCCEEDED',amount:refund.amount,currency:order.currency}});
      const refundedAmount=order.refundedAmount+refund.amount;
      if(refundedAmount>(order.total||0))throw new Error('Refund exceeds paid amount');
      await tx.order.update({where:{id:order.id},data:{refundedAmount,paymentStatus:refundedAmount===order.total?'REFUNDED':'PARTIALLY_REFUNDED'}});
    }
    await tx.refundRequest.update({where:{id:request.id},data:{status:'SUCCEEDED',providerReference:refund.id}});
    await tx.webhookEvent.create({data:{id:eventId}});
  });
}
