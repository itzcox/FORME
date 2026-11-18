import {administrator,sameOrigin} from '@/lib/security';
import {api,HttpError,jsonBody,rateLimit} from '@/lib/requests';
import {variantInput} from '@/lib/admin';
import {setInventory} from '@/lib/inventory';
export const POST=api(async req=>{
 const user=await administrator();if(!user||!(await sameOrigin()))throw new HttpError(403,'Not authorized.');
 await rateLimit(req,'admin-inventory',20,60,user.userId);
 const input=variantInput.safeParse(await jsonBody(req));if(!input.success)throw new HttpError(400,'Enter a product, unique SKU, size, color and a whole stock quantity.');
 try{await setInventory(input.data,user.userId);return Response.json({ok:true});}
 catch(error){if(error instanceof HttpError)throw error;throw new HttpError(409,'Inventory could not be saved. Check the SKU and retry.');}
});
