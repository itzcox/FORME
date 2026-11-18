import {beforeEach,afterEach,describe,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({admin:vi.fn(),origin:vi.fn(),limit:vi.fn(),ingest:vi.fn(),history:vi.fn(),after:vi.fn()}));
vi.mock('./security',()=>({administrator:mocks.admin,sameOrigin:mocks.origin}));
vi.mock('./requests',async original=>({...await original<typeof import('./requests')>(),rateLimit:mocks.limit}));
vi.mock('./activity',()=>({ingestActivity:mocks.ingest,activityHistory:mocks.history,publishActivity:vi.fn()}));
vi.mock('next/server',()=>({after:mocks.after}));
import {POST} from '@/app/api/activity/route';
import {GET} from '@/app/api/admin/activity/route';
beforeEach(()=>{vi.resetAllMocks();vi.stubEnv('DATABASE_URL','postgresql://fixture.invalid/test');mocks.origin.mockResolvedValue(true);});
afterEach(()=>vi.unstubAllEnvs());
const request=(body:unknown,consent=true)=>new Request('http://127.0.0.1:3000/api/activity',{method:'POST',headers:{'Content-Type':'application/json',...(consent?{cookie:'forme-analytics=accepted'}:{})},body:JSON.stringify(body)});
describe('private visitor activity',()=>{
 it('denies public monitor reads',async()=>{expect((await GET(new Request('http://127.0.0.1:3000/api/admin/activity'))).status).toBe(403);expect(mocks.history).not.toHaveBeenCalled();});
 it('requires consent and same-origin writes',async()=>{expect((await POST(request({},false))).status).toBe(403);mocks.origin.mockResolvedValue(false);expect((await POST(request({}))).status).toBe(403);expect(mocks.ingest).not.toHaveBeenCalled();});
 it('rejects sensitive form fields, fabricated payment events and oversized requests',async()=>{const base={sessionId:crypto.randomUUID(),token:crypto.randomUUID(),device:'desktop',events:[]};expect((await POST(request({...base,email:'private@example.invalid'}))).status).toBe(400);expect((await POST(request({...base,events:[{id:crypto.randomUUID(),name:'PAYMENT_VERIFIED',path:'/checkout'}]}))).status).toBe(400);expect((await POST(request({extra:'x'.repeat(9000)}))).status).toBe(413);});
 it('does not expose arbitrary filters to the database',async()=>{mocks.admin.mockResolvedValue({userId:'admin'});expect((await GET(new Request('http://127.0.0.1:3000/api/admin/activity?name=UNKNOWN'))).status).toBe(400);expect(mocks.history).not.toHaveBeenCalled();});
});
