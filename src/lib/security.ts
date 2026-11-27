import {serverAuth} from './supabase/server';
import {authConfigured} from './supabase/config';
import {factorAges} from './auth-factors';
import { headers } from "next/headers";
export async function identity() {
  if(!authConfigured())return null;
  try{
    const client=await serverAuth();
    const {data,error}=await client.auth.getClaims();
    if(error||!data?.claims.sub)return null;
    const {data:{user},error:userError}=await client.auth.getUser();
    if(userError||!user||user.id!==data.claims.sub||!user.email_confirmed_at||user.is_anonymous)return null;
    return {userId:user.id,email:user.email,role:user.app_metadata.role,sessionClaims:{fva:factorAges(data.claims)}};
  }catch{return null;}
}
export async function administrator() {
  const session = await identity();
  if (!session) return null;
  const factorAge=(session.sessionClaims as {fva?:number[]}).fva?.[1];
  if(typeof factorAge!=='number'||factorAge<0||factorAge>10)return null;
  // Fresh provider app_metadata is authoritative; user_metadata is never trusted.
  return session.role==='admin'?session:null;
}
export async function sameOrigin() {
  const h = await headers(),
    origin = h.get("origin");
  const configured = new URL(process.env.APP_URL || "http://127.0.0.1:3000")
    .origin;
  return origin === configured;
}
