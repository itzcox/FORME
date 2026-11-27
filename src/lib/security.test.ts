import {beforeEach,describe,expect,it,vi} from 'vitest';
const mock=vi.hoisted(()=>({claims:vi.fn(),user:vi.fn()}));
vi.mock('./supabase/config',()=>({authConfigured:()=>true}));
vi.mock('./supabase/server',()=>({serverAuth:async()=>({auth:{getClaims:mock.claims,getUser:mock.user}})}));
import {identity,administrator} from './security';
beforeEach(()=>{vi.resetAllMocks();mock.claims.mockResolvedValue({data:{claims:{sub:'verified-id',aal:'aal2',amr:[{method:'password',timestamp:Date.now()/1000-1},{method:'totp',timestamp:Date.now()/1000-1}]}},error:null});mock.user.mockResolvedValue({data:{user:{id:'verified-id',email_confirmed_at:'2026-11-18',app_metadata:{role:'admin'}}},error:null});});
describe('Supabase server authorization',()=>{
 it('accepts a confirmed admin after verified claims and fresh user lookup',async()=>{expect((await administrator())?.userId).toBe('verified-id');expect(mock.user).toHaveBeenCalled();});
 it('rejects invalid signatures and revoked sessions',async()=>{mock.claims.mockResolvedValue({data:null,error:new Error('invalid')});expect(await identity()).toBeNull();mock.claims.mockResolvedValue({data:{claims:{sub:'verified-id'}}});mock.user.mockResolvedValue({data:{user:null},error:new Error('revoked')});expect(await identity()).toBeNull();});
 it('never trusts user-editable roles or a stale admin token',async()=>{mock.user.mockResolvedValue({data:{user:{id:'verified-id',email_confirmed_at:'yes',app_metadata:{},user_metadata:{role:'admin'}}}});expect(await administrator()).toBeNull();});
 it('rejects mismatched, unconfirmed and anonymous users',async()=>{for(const fields of [{id:'someone-else',email_confirmed_at:'yes'},{id:'verified-id'},{id:'verified-id',email_confirmed_at:'yes',is_anonymous:true}]){mock.user.mockResolvedValue({data:{user:{...fields,app_metadata:{role:'admin'}}}});expect(await identity()).toBeNull();}});
 it('requires recent aal2 authenticator verification',async()=>{mock.claims.mockResolvedValue({data:{claims:{sub:'verified-id',aal:'aal1',amr:[{method:'totp',timestamp:Date.now()/1000-1}]}}});expect(await administrator()).toBeNull();});
});
