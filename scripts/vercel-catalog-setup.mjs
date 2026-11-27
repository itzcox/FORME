import {spawnSync} from 'node:child_process';
if(process.env.FORME_IMPORT_USER_BAGS==='true'||process.env.FORME_IMPORT_FULL_CATALOG==='true'){
  if(process.env.VERCEL!=='1'||process.env.VERCEL_PROJECT_ID!=='prj_kKI5zDVFMMKasJoFHY5bb3W1ATmp')throw new Error('Catalog setup is restricted to the FORME Vercel project.');
  if(process.env.COMMERCE_ENABLED!=='false')throw new Error('Checkout must remain disabled.');
  const tasks=[['node_modules/prisma/build/index.js','migrate','deploy']];
  if(process.env.FORME_IMPORT_USER_BAGS==='true')tasks.push(['node_modules/tsx/dist/cli.mjs','scripts/import-user-bags.mts']);
  if(process.env.FORME_IMPORT_FULL_CATALOG==='true')tasks.push(['node_modules/tsx/dist/cli.mjs','scripts/import-full-catalog.mts']);
  for(const args of tasks){
    const result=spawnSync(process.execPath,args,{stdio:'inherit',env:process.env});
    if(result.error||result.status!==0)process.exit(result.status||1);
  }
}
