import {createHash,timingSafeEqual} from 'node:crypto';
import {database} from './db';
export class HttpError extends Error {constructor(public status:number,message:string){super(message);}}
export async function boundedBody(req:Request,max=16384) {
  const length=Number(req.headers.get('content-length')||0);
  if(length>max)throw new HttpError(413,'Request is too large');
  const reader=req.body?.getReader();if(!reader)return new Uint8Array();
  const parts:Uint8Array[]=[];let size=0;
  try {for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();throw new HttpError(413,'Request is too large');}parts.push(value);}}
  finally{reader.releaseLock();}
  const result=new Uint8Array(size);let offset=0;for(const part of parts){result.set(part,offset);offset+=part.length;}return result;
}
export async function jsonBody(req:Request,max=16384):Promise<unknown> {
  if(!req.headers.get('content-type')?.includes('application/json'))throw new HttpError(415,'Use a JSON request');
  try{return JSON.parse(new TextDecoder().decode(await boundedBody(req,max)));}
  catch(error){if(error instanceof HttpError)throw error;throw new HttpError(400,'Invalid JSON request');}
}
export async function rateLimit(req:Request,scope:string,limit=30,seconds=60,identity='') {
  if(!process.env.DATABASE_URL)throw new HttpError(503,'Service is not configured');
  const ip=process.env.VERCEL?req.headers.get('x-vercel-forwarded-for')||'unknown':process.env.TRUST_PROXY==='true'?req.headers.get('x-forwarded-for')?.split(',')[0]||'unknown':'unconfigured-ingress';
  const key=createHash('sha256').update(`${scope}:${ip}:${identity}`).digest('hex');
  const until=new Date(Date.now()+seconds*1000);
  const rows=await database().$queryRaw<{count:number}[]>`INSERT INTO "RateLimit" ("key","count","expiresAt") VALUES (${key},1,${until}) ON CONFLICT ("key") DO UPDATE SET "count"=CASE WHEN "RateLimit"."expiresAt"<=NOW() THEN 1 ELSE "RateLimit"."count"+1 END,"expiresAt"=CASE WHEN "RateLimit"."expiresAt"<=NOW() THEN ${until} ELSE "RateLimit"."expiresAt" END RETURNING "count"`;
  if(rows[0].count>limit)throw new HttpError(429,'Too many requests. Please try again later.');
}
export function jobAuthorized(req:Request) {
  const expected=process.env.CRON_SECRET,actual=req.headers.get('authorization')?.replace(/^Bearer /,'');
  return Boolean(expected&&actual&&expected.length>=32&&Buffer.byteLength(expected)===Buffer.byteLength(actual)&&timingSafeEqual(Buffer.from(expected),Buffer.from(actual)));
}
export function api<A extends unknown[]>(handler:(req:Request,...args:A)=>Promise<Response>) {
  return async(req:Request,...args:A)=>{
    try{return await handler(req,...args);}
    catch(error){
      const status=error instanceof HttpError?error.status:500;
      if(status===500)console.error('API operation failed',{path:new URL(req.url).pathname,errorType:error instanceof Error?error.name:'unknown'});
      return Response.json({error:error instanceof HttpError?error.message:'Unable to complete this request. Please try again later.'},{status,headers:status===429?{'Retry-After':'60'}:{}});
    }
  };
}
