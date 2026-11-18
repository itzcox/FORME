import EmbeddedPostgres from 'embedded-postgres';
import {randomBytes} from 'node:crypto';
import {mkdir,readFile,writeFile,access} from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve('.local');
await mkdir(root,{recursive:true});
const configPath=path.join(root,'postgres.json');
let config;
try {config=JSON.parse(await readFile(configPath,'utf8'));}
catch {config={user:'forme_test',password:randomBytes(32).toString('hex'),port:55432};await writeFile(configPath,JSON.stringify(config),{mode:0o600});}
const pg=new EmbeddedPostgres({...config,databaseDir:path.join(root,'postgres'),persistent:true,authMethod:'scram-sha-256',autoRehydrateSymlinks:true,postgresFlags:['-h','127.0.0.1'],onLog:()=>{},onError:message=>console.error(String(message).replaceAll(config.password,'[redacted]'))});
try {await access(path.join(root,'postgres','PG_VERSION'));}catch {await pg.initialise();}
await pg.start();
const client=pg.getPgClient('postgres','127.0.0.1');await client.connect();
for(const name of ['forme_test','forme_restore']) {const found=await client.query('SELECT 1 FROM pg_database WHERE datname=$1',[name]);if(!found.rowCount)await client.query(`CREATE DATABASE ${name}`);}
await client.end();
await writeFile(path.join(root,'test.env'),`DATABASE_URL=postgresql://${config.user}:${config.password}@127.0.0.1:${config.port}/forme_test\nCOMMERCE_ENABLED=false\n`,{mode:0o600});
console.log(`Isolated PostgreSQL is running on 127.0.0.1:${config.port}. Credentials are in ignored .local/test.env; commerce stays disabled.`);
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{await pg.stop();process.exit(0);});
await new Promise(()=>{});
