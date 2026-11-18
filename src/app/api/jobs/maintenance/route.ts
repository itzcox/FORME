import {api,HttpError,jobAuthorized} from '@/lib/requests';
import {expireActivity} from '@/lib/activity';
import {database} from '@/lib/db';
import {deliverInvoice} from '@/lib/invoices';
export const maxDuration=60;
export const GET=api(async req=>{
 if(!jobAuthorized(req))throw new HttpError(403,'Not authorized.');
 const activity=await expireActivity();
 const jobs=await database().outbox.findMany({where:{kind:'PAID_INVOICE',status:{in:['PENDING','SENDING']},dueAt:{lte:new Date()}},take:5});
 const invoices=[];for(const job of jobs)invoices.push(await deliverInvoice((job.payload as {orderId:string}).orderId));
 await database().rateLimit.deleteMany({where:{expiresAt:{lt:new Date()}}});
 await database().checkoutQuote.deleteMany({where:{orderId:null,expiresAt:{lt:new Date(Date.now()-86400000)}}});
 return Response.json({activity,invoices});
});
