// Only pass claims returned by the provider's signature verification.
export function factorAges(claims:{aal?:unknown;amr?:unknown},now=Date.now()){
  const methods=Array.isArray(claims.amr)?claims.amr:[];
  const age=(names:string[])=>{
    const timestamps=methods.filter(item=>item&&names.includes(item.method)&&typeof item.timestamp==='number'&&Number.isFinite(item.timestamp)&&item.timestamp>0&&item.timestamp*1000<=now).map(item=>item.timestamp as number);
    return timestamps.length?(now/1000-Math.max(...timestamps))/60:-1;
  };
  return [age(['password','oauth','otp','magiclink','sso/saml']),claims.aal==='aal2'?age(['totp']):-1];
}
