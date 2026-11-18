import {describe,expect,it} from 'vitest';
import {isLoopbackSelfRewrite} from './loopback-rewrite';
describe('local authentication rewrite handling',()=>{
 it('recognizes a same-path, same-port loopback rewrite regardless of build mode',()=>{expect(isLoopbackSelfRewrite('http://127.0.0.1:3003/admin','http://localhost:3003/admin')).toBe(true);});
 it('preserves genuine cross-origin, changed-path and authentication-query rewrites',()=>{for(const target of ['http://localhost:3000/admin','https://localhost:3003/admin','http://localhost:3003/account','http://localhost:3003/admin?token=x','https://clerk.example.invalid/admin','invalid'])expect(isLoopbackSelfRewrite('http://127.0.0.1:3003/admin',target)).toBe(false);expect(isLoopbackSelfRewrite('https://forme.example.invalid/admin','http://localhost:3003/admin')).toBe(false);});
});
