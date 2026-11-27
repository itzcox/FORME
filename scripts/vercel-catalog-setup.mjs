import {spawnSync} from 'node:child_process';
if(process.env.FORME_IMPORT_USER_BAGS==='true'){
  if(process.env.VERCEL!=='1'||process.env.VERCEL_PROJECT_ID!=='prj_kKI5zDVFMMKasJoFHY5bb3W1ATmp')throw new Error('Catalog setup is restricted to the FORME Vercel project.');
  if(process.env.COMMERCE_ENABLED!=='false')throw new Error('Checkout must remain disabled.');
  for(const args of [['node_modules/prisma/build/index.js','migrate','deploy'],['node_modules/tsx/dist/cli.mjs','scripts/import-user-bags.mts']]){
    const result=spawnSync(process.execPath,args,{stdio:'inherit',env:process.env});
    if(result.error||result.status!==0)process.exit(result.status||1);
  }
}
