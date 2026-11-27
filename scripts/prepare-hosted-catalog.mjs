import {readFile,writeFile,mkdir,stat} from 'node:fs/promises';
const products=JSON.parse(await readFile('src/data/asos-products.json','utf8'));
await mkdir('public/media/catalog',{recursive:true});
await writeFile('public/media/catalog/photo-unavailable.svg','<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800"><rect width="600" height="800" fill="#f8f7f4"/><text x="300" y="400" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#6c6c66">Product photo pending</text></svg>');
let index=0,downloaded=0,missing=0;
await Promise.all(Array.from({length:12},async()=>{
 while(index<products.length){const p=products[index++],id=p.id.replace('asos-reference-','');
  const filename=`public/media/catalog/${id}.jpg`,publicPath=`/media/catalog/${id}.jpg`;
  try{try{if((await stat(filename)).size>1000){p.images=[publicPath];continue;}}catch{}
   const url=new URL(p.images[0]);if(url.protocol!=='https:'||url.hostname!=='images.asos-media.com')throw new Error('Unexpected media host');
   const r=await fetch(url,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw new Error('Photo unavailable');
   const bytes=Buffer.from(await r.arrayBuffer());if(bytes.length>2000000||bytes.length<1000||bytes.subarray(0,3).toString('hex')!=='ffd8ff')throw new Error('Invalid JPEG');
   await writeFile(filename,bytes);p.images=[publicPath];downloaded++;
  }catch{p.images=['/media/catalog/photo-unavailable.svg'];missing++;}
 }
}));
await writeFile('src/data/hosted-products.json',JSON.stringify(products,null,2)+'\n');
console.log(JSON.stringify({products:products.length,downloaded,missing}));
