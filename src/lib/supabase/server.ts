import 'server-only';
import {createServerClient} from '@supabase/ssr';
import {cookies} from 'next/headers';
import {authConfig} from './config';
export async function serverAuth(){
  const store=await cookies(),{url,key}=authConfig();
  return createServerClient(url,key,{cookies:{getAll:()=>store.getAll(),setAll(values){
    // Server Components cannot write cookies; Proxy refreshes them there.
    try{for(const {name,value,options} of values)store.set(name,value,options);}catch{}
  }}});
}
