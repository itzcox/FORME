export async function reportFailure(path: string, errorType: string) {
  const payload={service:'forme',path:path.split('?')[0].replace(/\/(orders|products)\/[^/]+/g,'/$1/[id]'),errorType:errorType.replace(/[^a-zA-Z0-9_-]/g,'').slice(0,80),at:new Date().toISOString()};
  console.error('FORME request failed',payload);
  if(!process.env.MONITORING_INGEST_URL)return;
  try {
    const url=new URL(process.env.MONITORING_INGEST_URL);if(url.protocol!=='https:')return;
    await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...(process.env.MONITORING_TOKEN?{Authorization:`Bearer ${process.env.MONITORING_TOKEN}`}:{})},body:JSON.stringify(payload),signal:AbortSignal.timeout(3000)});
  }catch{console.error('Monitoring delivery failed');}
}
