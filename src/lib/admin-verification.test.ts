import {beforeEach,describe,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({identity:vi.fn(),origin:vi.fn(),limit:vi.fn()}));
vi.mock('./security',()=>({identity:mocks.identity,sameOrigin:mocks.origin}));
vi.mock('./requests',async original=>({...await original<typeof import('./requests')>(),rateLimit:mocks.limit}));
import {POST} from '@/app/api/admin/verify/route';
beforeEach(()=>{vi.resetAllMocks();mocks.origin.mockResolvedValue(true);mocks.identity.mockResolvedValue({userId:'admin',role:'admin',sessionClaims:{fva:[0,0]}});});
const request=()=>new Request('http://127.0.0.1:3000/api/admin/verify',{method:'POST'});
describe('administrator verification renewal',()=>{
 it('rejects signed-out users and foreign origins',async()=>{mocks.origin.mockResolvedValue(false);expect((await POST(request())).status).toBe(403);mocks.origin.mockResolvedValue(true);mocks.identity.mockResolvedValue(null);expect((await POST(request())).status).toBe(401);});
 it('rejects a non-administrator even with recent MFA',async()=>{mocks.identity.mockResolvedValue({userId:'customer',sessionClaims:{fva:[0,0]},role:'customer'});expect((await POST(request())).status).toBe(403);});
 it('requires both recent factors',async()=>{for(const fva of [[25,25],[0,-1],[undefined,0],[0,NaN]]){mocks.identity.mockResolvedValue({userId:'admin',role:'admin',sessionClaims:{fva}});const response=await POST(request());expect(response.status).toBe(403);expect((await response.json()).needsVerification).toBe(true);}});
 it('accepts a recently verified administrator',async()=>{expect((await POST(request())).status).toBe(200);});
});
