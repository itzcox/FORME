import {afterEach,describe,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({findMany:vi.fn()}));
vi.mock('./db',()=>({database:()=>({product:{findMany:mocks.findMany}})}));
import {products} from './products';
afterEach(()=>{vi.unstubAllEnvs();vi.clearAllMocks();});
describe('production catalog',()=>{
 it('returns an honest empty state without a database',async()=>{vi.stubEnv('NODE_ENV','production');vi.stubEnv('DATABASE_URL','');expect(await products()).toEqual([]);});
 it('never substitutes ASOS references when the database is empty',async()=>{vi.stubEnv('NODE_ENV','production');vi.stubEnv('DATABASE_URL','postgresql://fixture.invalid/test');mocks.findMany.mockResolvedValue([]);expect(await products()).toEqual([]);expect(mocks.findMany.mock.calls[0][0].where.mediaVerified).toBe(true);});
 it('does not serve uncontrolled product photos in production',async()=>{vi.stubEnv('NODE_ENV','production');vi.stubEnv('DATABASE_URL','postgresql://fixture.invalid/test');mocks.findMany.mockResolvedValue([{images:['https://images.asos-media.com/example.jpg']}]);expect(await products()).toEqual([]);});
});
