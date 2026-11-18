import type Stripe from 'stripe';
import {testStripe} from '@/lib/reconciliation';
import {database} from '@/lib/db';
import {applyStripeSession,applyStripeRefund} from '@/lib/payment-events';
import {api,boundedBody,HttpError} from '@/lib/requests';
export const POST=api(async(req)=>{
  if(!process.env.STRIPE_SECRET_KEY?.startsWith('sk_test_')||!process.env.STRIPE_WEBHOOK_SECRET||!process.env.DATABASE_URL)throw new HttpError(503,'Not configured');
  let event:Stripe.Event;
  try{event=testStripe().webhooks.constructEvent(Buffer.from(await boundedBody(req,1048576)),req.headers.get('stripe-signature')||'',process.env.STRIPE_WEBHOOK_SECRET);}
  catch(error){if(error instanceof HttpError)throw error;throw new HttpError(400,'Invalid signature');}
  if(event.livemode)throw new HttpError(400,'Live payment events are disabled');
  const db=database();
  if(['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.expired','checkout.session.async_payment_failed'].includes(event.type))await applyStripeSession(db,event.id,event.data.object as Stripe.Checkout.Session,event.type);
  else if(['refund.created','refund.updated'].includes(event.type))await applyStripeRefund(db,event.id,event.data.object as Stripe.Refund);
  else if(event.type==='charge.dispute.created') {
    const dispute=event.data.object as Stripe.Dispute,paymentIntent=typeof dispute.payment_intent==='string'?dispute.payment_intent:dispute.payment_intent?.id;
    await db.order.updateMany({where:{paymentIntentId:paymentIntent||'none'},data:{paymentStatus:'DISPUTED'}});
    await db.auditLog.upsert({where:{id:`stripe:${event.id}`},create:{id:`stripe:${event.id}`,actorId:'stripe',action:'DISPUTE_OPENED',entityId:paymentIntent||dispute.id,detail:{reference:dispute.id}},update:{}});
  }
  return Response.json({received:true});
});
