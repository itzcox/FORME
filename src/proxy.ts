import {createServerClient} from '@supabase/ssr';
import {NextResponse,type NextRequest} from 'next/server';
import {authConfigured,authConfig} from '@/lib/supabase/config';
export default async function proxy(request:NextRequest){
 let response=NextResponse.next({request});
 if(!authConfigured())return response;
 const {url,key}=authConfig();
 const client=createServerClient(url,key,{cookies:{getAll:()=>request.cookies.getAll(),setAll(values){
  for(const {name,value} of values)request.cookies.set(name,value);
  response=NextResponse.next({request});
  for(const {name,value,options} of values)response.cookies.set(name,value,options);
  response.headers.set('Cache-Control','private, no-store');
 }}});
 // Provider outages must not take public browsing down; protected handlers fail closed.
 try{await client.auth.getClaims();}catch{}
 return response;
}
export const config={matcher:['/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico)).*)','/(api|trpc)(.*)']};
