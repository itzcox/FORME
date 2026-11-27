import { createHash } from 'node:crypto';
import type Stripe from 'stripe';
import { Prisma, type Order } from '../../generated/prisma/client';
import { database } from './db';
import { consolidate, type cartSchema } from './commerce';
import type { z } from 'zod';
import {controlledProductImage} from './production';
type Db=ReturnType<typeof database>;
type Tx=Prisma.TransactionClient;
export const hash=(value:string)=>createHash('sha256').update(value).digest('hex');
export async function serializable<T>(db:Db, work:(tx:Tx)=>Promise<T>):Promise<T> {
  for(let attempt=0;;attempt++) {
    try{return await db.$transaction(work,{isolationLevel:'Serializable',timeout:15000});}
    catch(error){
      const failure=error as {code?:string;meta?:{code?:string;driverAdapterError?:{cause?:{originalCode?:string}}}};
      const sqlCode=failure.meta?.code||failure.meta?.driverAdapterError?.cause?.originalCode;
      if(attempt>=4||(!['P2034','P2002'].includes(failure.code||'')&&!['40001','40P01'].includes(sqlCode||'')))throw error;
      await new Promise(resolve=>setTimeout(resolve,5*(attempt+1)+Math.floor(Math.random()*10)));
    }
  }
}
export type ReservationInput={requestKey:string;ownerHash:string;userId?:string;items:z.infer<typeof cartSchema>['items'];shippingMethodId:string;discountCode?:string;provider?:string};
export async function reserveOrder(db:Db,input:ReservationInput) {
  const items=consolidate(input.items).sort((a,b)=>JSON.stringify([a.productId,a.size,a.color]).localeCompare(JSON.stringify([b.productId,b.size,b.color])));
  const requestHash=hash(JSON.stringify({items,shippingMethodId:input.shippingMethodId,discountCode:input.discountCode?.toUpperCase()||'',provider:input.provider||'stripe'}));
  return serializable(db,async tx=>{
    const existing=await tx.order.findUnique({where:{requestKey:input.requestKey},include:{items:true}});
    if(existing){
      if(existing.ownerHash!==input.ownerHash||existing.requestHash!==requestHash)throw new Error('Checkout request does not match its original owner or selection');
      return existing;
    }
    const shipping=await tx.shippingMethod.findFirst({where:{id:input.shippingMethodId,active:true}});
    if(!shipping||shipping.country!=='US')throw new Error('Choose an available shipping method');
    const lines=[];
    for(const item of items) {
      const variant=await tx.productVariant.findUnique({where:{productId_size_color:{productId:item.productId,size:item.size,color:item.color}},include:{product:true}});
      if(!variant||!variant.product.published||!variant.product.mediaVerified||variant.product.price<10000||(variant.product.currency||'USD')!=='USD')throw new Error('A selected piece is unavailable');
      if(process.env.NODE_ENV==='production'&&(!variant.product.images.length||!variant.product.images.every(controlledProductImage)))throw new Error('Product media is not approved for sale');
      const updated=await tx.productVariant.updateMany({where:{id:variant.id,stock:{gte:item.quantity}},data:{stock:{decrement:item.quantity}}});
      if(updated.count!==1)throw new Error('A selected size is out of stock');
      lines.push({productId:variant.productId,variantId:variant.id,sku:variant.sku,name:variant.product.name,size:variant.size,color:variant.color,price:variant.product.price,quantity:item.quantity});
    }
    const subtotal=lines.reduce((n,x)=>n+x.price*x.quantity,0);
    let discountAmount=0,discountId:string|undefined;
    if(input.discountCode) {
      const code=input.discountCode.trim().toUpperCase();
      await tx.$queryRaw`SELECT "id" FROM "Discount" WHERE "code"=${code} FOR UPDATE`;
      const discount=await tx.discount.findUnique({where:{code}}),now=new Date();
      if(!discount||!discount.active||discount.startsAt>now||(discount.expiresAt&&discount.expiresAt<=now)||subtotal<discount.minimum||(discount.maxUses!==null&&discount.uses>=discount.maxUses))throw new Error('This discount is unavailable for this selection');
      discountAmount=Math.min(subtotal-1,discount.kind==='PERCENT'?Math.floor(subtotal*discount.value/100):discount.value);
      discountId=discount.id;
      await tx.discount.update({where:{id:discount.id},data:{uses:{increment:1}}});
    }
    const expiresAt=new Date(Date.now()+30*60*1000);
    const order=await tx.order.create({data:{requestKey:input.requestKey,requestHash,ownerHash:input.ownerHash,userId:input.userId,provider:input.provider||'stripe',subtotal,shippingMethod:shipping.name,shippingAmount:shipping.amount,discountId,discountAmount,expiresAt,checkoutState:'CREATING',items:{create:lines}},include:{items:true}});
    const base=process.env.APP_URL||'http://127.0.0.1:3000';
    const params:Stripe.Checkout.SessionCreateParams={mode:'payment',payment_method_types:[input.provider==='crypto'?'crypto':'card'],client_reference_id:order.id,metadata:{orderId:order.id},payment_intent_data:{metadata:{orderId:order.id}},line_items:lines.map(x=>({quantity:x.quantity,price_data:{currency:'usd',unit_amount:x.price,product_data:{name:x.name,description:`${x.color} / ${x.size}`},tax_behavior:'exclusive'}})),shipping_address_collection:{allowed_countries:['US']},shipping_options:[{shipping_rate_data:{display_name:shipping.name,type:'fixed_amount',fixed_amount:{amount:shipping.amount,currency:'usd'},tax_behavior:'exclusive',tax_code:'txcd_92010001',delivery_estimate:{minimum:{unit:'business_day',value:shipping.minDays},maximum:{unit:'business_day',value:shipping.maxDays}}}}],automatic_tax:{enabled:true},invoice_creation:{enabled:true},billing_address_collection:'required',success_url:`${base}/order-confirmation?session_id={CHECKOUT_SESSION_ID}`,cancel_url:`${base}/cart`,expires_at:Math.floor(expiresAt.getTime()/1000),...(discountAmount?{discounts:[{coupon:`forme-${order.id}`}]}:{})};
    await tx.order.update({where:{id:order.id},data:{checkoutParams:JSON.parse(JSON.stringify(params))}});
    await tx.auditLog.create({data:{actorId:input.userId||'guest',action:'STOCK_RESERVED',entityId:order.id,detail:{requestKey:input.requestKey,expiresAt:expiresAt.toISOString()}}});
    return {...order,checkoutParams:JSON.parse(JSON.stringify(params))};
  });
}
export async function releaseReservation(db:Db,id:string,reason:string) {
  return serializable(db,async tx=>{
    const changed=await tx.order.updateMany({where:{id,paymentStatus:'PENDING',reservationStatus:'HELD'},data:{paymentStatus:'FAILED',reservationStatus:'RELEASED',checkoutState:'FAILED',checkoutUrl:null}});
    if(changed.count!==1)return false;
    const order=await tx.order.findUniqueOrThrow({where:{id},include:{items:true}});
    for(const line of order.items)await tx.productVariant.update({where:{id:line.variantId},data:{stock:{increment:line.quantity}}});
    if(order.discountId)await tx.discount.update({where:{id:order.discountId},data:{uses:{decrement:1}}});
    await tx.auditLog.create({data:{actorId:'system',action:'RESERVATION_RELEASED',entityId:id,detail:{reason}}});
    return true;
  });
}
export function definiteProviderRejection(error:unknown) {
  const status=(error as {statusCode?:number})?.statusCode;
  return typeof status==='number'&&status>=400&&status<500&&![408,409,429].includes(status);
}
export async function startStripeCheckout(db:Db,stripe:Stripe,order:Order) {
  if(order.reservationStatus!=='HELD'||order.paymentStatus!=='PENDING')throw new Error('This checkout is no longer payable. Start a new checkout.');
  if(order.sessionId){const session=await stripe.checkout.sessions.retrieve(order.sessionId);if(session.status==='open'&&session.url)return session;throw new Error('This checkout is no longer open');}
  if(!order.checkoutParams)throw new Error('Checkout needs manual reconciliation');
  if(Date.now()-order.createdAt.getTime()>23*60*60*1000)throw new Error('Checkout needs manual reconciliation');
  let session:Stripe.Checkout.Session;
  try {
    if(order.discountAmount) {
      try {await stripe.coupons.create({id:`forme-${order.id}`,amount_off:order.discountAmount,currency:'usd',duration:'once'},{idempotencyKey:`coupon-${order.id}`});}
      catch(error){if((error as {code?:string}).code!=='resource_already_exists')throw error;}
    }
    session=await stripe.checkout.sessions.create(order.checkoutParams as Stripe.Checkout.SessionCreateParams,{idempotencyKey:`checkout-${order.id}`});
  } catch(error) {
    if(definiteProviderRejection(error))await releaseReservation(db,order.id,'Provider explicitly rejected session creation');
    else await db.order.updateMany({where:{id:order.id,paymentStatus:'PENDING',sessionId:null},data:{checkoutState:'RECONCILE'}});
    throw error;
  }
  // A failed write here must preserve the reservation: the provider session may be payable.
  await db.order.update({where:{id:order.id},data:{sessionId:session.id,checkoutUrl:session.url,checkoutState:'READY'}});
  return session;
}
