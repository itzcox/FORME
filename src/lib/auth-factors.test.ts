import {describe,expect,it} from 'vitest';
import {factorAges} from './auth-factors';
const now=1800000000000,timestamp=now/1000;
describe('verified provider factor ages',()=>{
 it('requires aal2 and a real TOTP method',()=>{expect(factorAges({aal:'aal1',amr:[{method:'totp',timestamp}]},now)[1]).toBe(-1);expect(factorAges({aal:'aal2',amr:[{method:'password',timestamp}]},now)).toEqual([0,-1]);});
 it('uses method timestamps rather than token issue or refresh time',()=>{expect(factorAges({aal:'aal2',amr:[{method:'password',timestamp:timestamp-600},{method:'totp',timestamp:timestamp-60},{method:'token_refresh',timestamp}]},now)).toEqual([10,1]);});
 it('rejects missing, future and nonfinite timestamps',()=>{for(const value of [null,{},[{method:'totp',timestamp:timestamp+1}],[{method:'totp',timestamp:NaN}],[{method:'totp',timestamp:'1800000000'}]])expect(factorAges({aal:'aal2',amr:value},now)).toEqual([-1,-1]);});
});
