export function isLoopbackSelfRewrite(requestUrl:string,rewriteUrl:string) {
  try {
    const request=new URL(requestUrl),target=new URL(rewriteUrl),local=['127.0.0.1','localhost'];
    return local.includes(request.hostname)&&local.includes(target.hostname)&&request.protocol===target.protocol&&request.port===target.port&&request.pathname===target.pathname&&request.search===target.search;
  }catch{return false;}
}
