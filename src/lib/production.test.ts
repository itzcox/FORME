import {afterEach,describe,expect,it,vi} from 'vitest';
import {controlledProductImage,developmentCatalogAllowed,siteIndexable} from './production';
import {safeActivityPath,activityInput} from './activity-schema';
afterEach(()=>vi.unstubAllEnvs());
describe('production boundaries',()=>{
 it('never allows the reference catalog in production',()=>{vi.stubEnv('NODE_ENV','production');vi.stubEnv('COMMERCE_ENABLED','false');expect(developmentCatalogAllowed()).toBe(false);});
 it('allows only local controlled media or the configured HTTPS host',()=>{vi.stubEnv('PRODUCT_MEDIA_HOST','media.example.invalid');expect(controlledProductImage('/media/user-bags/bag-01.jpg')).toBe(true);expect(controlledProductImage('https://media.example.invalid/bag.jpg')).toBe(true);for(const path of ['//evil.test/photo.jpg','/media/../secret.jpg','https://images.asos-media.com/bag.jpg','http://media.example.invalid/bag.jpg','https://user@media.example.invalid/bag.jpg'])expect(controlledProductImage(path)).toBe(false);});
 it('does not index local or unapproved sites',()=>{vi.stubEnv('SITE_INDEXABLE','true');vi.stubEnv('APP_URL','http://127.0.0.1:3000');expect(siteIndexable()).toBe(false);vi.stubEnv('APP_URL','https://forme.example.invalid');expect(siteIndexable()).toBe(true);});
 it('never accepts private routes or freeform query contents in analytics',()=>{for(const path of ['/admin/payments','/account','/orders/private-id','/api/paypal-me','/track-order?id=secret'])expect(safeActivityPath(path)).toBeNull();expect(safeActivityPath('/bags?q=private')).toBe('/bags');expect(safeActivityPath('/products/the-orchid-charm-bag')).toBeTruthy();expect(activityInput.safeParse({events:[{name:'PAYMENT_VERIFIED'}]}).success).toBe(false);});
});
