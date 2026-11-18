import {administrator,sameOrigin} from '@/lib/security';
import {api,HttpError,jsonBody,rateLimit} from '@/lib/requests';
import {saveOperation,archiveOperation,operationSchemas,type Operation} from '@/lib/operations';
import {ZodError,z} from 'zod';
type Context={params:Promise<{module:string}>};
const mutate=api(async(req:Request,context:Context)=>{
  const user=await administrator();if(!user||!(await sameOrigin()))throw new HttpError(403,'Administrator access with recent MFA is required');
  await rateLimit(req,'admin-operations',60,60,user.userId);
  const {module}=await context.params;if(!(module in operationSchemas))throw new HttpError(404,'Module not found');
  const input=z.object({id:z.string().max(100).optional(),data:z.unknown().optional()}).strict().safeParse(await jsonBody(req,65536));
  if(!input.success)throw new HttpError(400,'Invalid record');
  try {
    if(req.method==='DELETE'){if(!input.data.id)throw new Error('Record is required');await archiveOperation(module as Operation,input.data.id,user.userId);return Response.json({ok:true});}
    return Response.json(await saveOperation(module as Operation,input.data.data,user.userId,input.data.id));
  }catch(error){throw new HttpError(400,error instanceof ZodError?error.issues.map(i=>`${i.path.join('.')}: ${i.message}`).join('; '):error instanceof Error&&!('code' in error)?error.message:'Unable to save this record. Check unique names and references.');}
});
export const POST=mutate;
export const PATCH=mutate;
export const DELETE=mutate;
