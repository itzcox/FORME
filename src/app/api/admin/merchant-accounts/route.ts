import {administrator,sameOrigin} from '@/lib/security';
import {api,HttpError,jsonBody,rateLimit} from '@/lib/requests';
import {merchantChange,changeMerchant} from '@/lib/merchant-accounts';
export const POST=api(async req=>{
 const user=await administrator();
 const age=(user?.sessionClaims as {fva?:number[]}|undefined)?.fva;
 if(!user||!age||age[0]<0||age[0]>5||age[1]<0||age[1]>5||!(await sameOrigin()))throw new HttpError(403,'Recent sign-in and MFA within five minutes are required');
 await rateLimit(req,'merchant-account-change',15,60,user.userId);
 const input=merchantChange.safeParse(await jsonBody(req));if(!input.success)throw new HttpError(400,'Invalid account change');
 try{return Response.json(await changeMerchant(input.data,user.userId));}catch{throw new HttpError(409,'Account change was not applied. Verification and sandbox testing are required before activation.');}
});
