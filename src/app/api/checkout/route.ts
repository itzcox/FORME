import {z} from 'zod';
import {database} from '@/lib/db';
import {cartSchema} from '@/lib/commerce';
import {identity,sameOrigin} from '@/lib/security';
import {reserveOrder,startStripeCheckout,hash} from '@/lib/reservations';
import {testStripe} from '@/lib/reconciliation';
import {api,HttpError,jsonBody,rateLimit} from '@/lib/requests';
const schema=cartSchema.extend({shippingMethodId:z.string().min(1).max(100),discountCode:z.string().trim().max(50).optional(),provider:z.enum(['stripe','crypto']).default('stripe')}).strict();
export const GET=api(async()=>{
  const enabled=process.env.COMMERCE_ENABLED==='true'&&Boolean(process.env.DATABASE_URL)&&Boolean(process.env.STRIPE_SECRET_KEY?.startsWith('sk_test_'));
  const shipping=enabled?await database().shippingMethod.findMany({where:{active:true,country:'US'},select:{id:true,name:true,amount:true},orderBy:{amount:'asc'}}):[];
  return Response.json({enabled,shipping},{headers:{'Cache-Control':'no-store'}});
});
export const POST=api(async(req)=>{
  if(!(await sameOrigin()))throw new HttpError(403,'Request origin is not allowed');
  if(process.env.COMMERCE_ENABLED!=='true'||!process.env.DATABASE_URL||!process.env.STRIPE_SECRET_KEY?.startsWith('sk_test_'))throw new HttpError(503,'Checkout is not configured for verified test payments.');
  const key=z.uuid().safeParse(req.headers.get('idempotency-key')),owner=z.uuid().safeParse(req.headers.get('x-checkout-token'));
  if(!key.success||!owner.success)throw new HttpError(400,'A checkout request key and owner token are required');
  const user=await identity();
  await rateLimit(req,'checkout',10,600);
  if(user)await rateLimit(req,'checkout-user',5,600,user.userId);
  const parsed=schema.safeParse(await jsonBody(req));if(!parsed.success)throw new HttpError(400,'Check selected products, shipping and quantities');
  if(parsed.data.provider==='crypto'&&(process.env.STRIPE_CRYPTO_ENABLED!=='true'||process.env.MERCHANT_COUNTRY!=='US'))throw new HttpError(503,'This payment method is not enabled for the merchant');
  try {
    const db=database(),order=await reserveOrder(db,{...parsed.data,requestKey:key.data,ownerHash:hash(`${user?.userId||'guest'}:${owner.data}`),userId:user?.userId});
    const session=await startStripeCheckout(db,testStripe(),order);
    return Response.json({url:session.url,orderId:order.id});
  } catch(error) {
    console.error('Checkout requires attention',{type:error instanceof Error?error.name:'unknown'});
    throw new HttpError(409,'Unable to prepare this checkout. Retry the same request or contact support.');
  }
});
