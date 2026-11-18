import Stripe from 'stripe';
import {database} from './db';
import {startStripeCheckout} from './reservations';
import {applyStripeSession} from './payment-events';
export function testStripe() {
  const key=process.env.STRIPE_SECRET_KEY;
  if(!key?.startsWith('sk_test_'))throw new Error('A Stripe test key is required; live payments are disabled');
  return new Stripe(key,{maxNetworkRetries:2,timeout:20000});
}
export async function reconcileReservations(db=database(),stripe=testStripe(),now=new Date()) {
  const orders=await db.order.findMany({where:{paymentStatus:'PENDING',reservationStatus:'HELD',provider:{in:['stripe','crypto']}},orderBy:{createdAt:'asc'},take:100});
  const results=[];
  for(const order of orders) {
    try {
      let session=order.sessionId?await stripe.checkout.sessions.retrieve(order.sessionId):await startStripeCheckout(db,stripe,order);
      if(session.status==='open'&&order.expiresAt&&order.expiresAt<=now) {
        try {session=await stripe.checkout.sessions.expire(session.id);}
        catch {session=await stripe.checkout.sessions.retrieve(session.id);}
      }
      if(session.payment_status==='paid')await applyStripeSession(db,`reconcile:${session.id}:paid`,session,'checkout.session.completed');
      else if(session.status==='expired')await applyStripeSession(db,`reconcile:${session.id}:expired`,session,'checkout.session.expired');
      // A completed asynchronous payment remains reserved until its verified final outcome.
      results.push({id:order.id,status:session.status});
    } catch(error) {
      await db.order.updateMany({where:{id:order.id,paymentStatus:'PENDING'},data:{checkoutState:'NEEDS_REVIEW'}});
      await db.auditLog.create({data:{actorId:'reconciler',action:'RECONCILIATION_REVIEW',entityId:order.id,detail:{message:error instanceof Error?error.message.slice(0,160):'Provider unavailable'}}});
      results.push({id:order.id,status:'NEEDS_REVIEW'});
    }
  }
  return results;
}
