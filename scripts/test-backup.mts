import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createCipheriv,createDecipheriv,createHash,randomBytes,randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {parse} from 'dotenv';
import pg from 'pg';
const env=parse(readFileSync('.local/test.env')),url=new URL(env.DATABASE_URL);
if(url.hostname!=='127.0.0.1'||url.port!=='55432'||url.pathname!=='/forme_test')throw new Error('Only the isolated test cluster is allowed');
const source=new pg.Client({connectionString:url.toString()});await source.connect();
const quote=(value:string)=>'"'+value.replaceAll('"','""')+'"';
await source.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
const tables=(await source.query("SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename<>'_prisma_migrations' ORDER BY tablename")).rows.map(r=>r.tablename as string);
const edges=(await source.query("SELECT a.relname AS child,b.relname AS parent FROM pg_constraint c JOIN pg_class a ON a.oid=c.conrelid JOIN pg_class b ON b.oid=c.confrelid WHERE c.contype='f'")).rows as {child:string;parent:string}[];
const ordered:string[]=[];while(ordered.length<tables.length){const candidates=tables.filter(t=>!ordered.includes(t)&&edges.filter(e=>e.child===t&&tables.includes(e.parent)).every(e=>ordered.includes(e.parent)));if(!candidates.length)throw new Error('Cyclic schema requires a reviewed restore strategy');ordered.push(...candidates);}
const snapshot:{table:string;jsonColumns:string[];rows:Record<string,unknown>[]}[]=[];
for(const table of ordered){const jsonColumns=(await source.query("SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name=$1 AND data_type IN ('json','jsonb')",[table])).rows.map(r=>r.column_name);snapshot.push({table,jsonColumns,rows:(await source.query(`SELECT * FROM ${quote(table)}`)).rows});}
await source.query('COMMIT');await source.end();
mkdirSync('backups',{recursive:true});mkdirSync('.local',{recursive:true});
const keyFile='.local/test-backup.key';if(!existsSync(keyFile))writeFileSync(keyFile,randomBytes(32),{mode:0o600});const key=readFileSync(keyFile),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv),plain=Buffer.from(JSON.stringify(snapshot)),encrypted=Buffer.concat([cipher.update(plain),cipher.final()]);
const backup=Buffer.concat([iv,cipher.getAuthTag(),encrypted]);writeFileSync('backups/isolated-test-snapshot.enc',backup,{mode:0o600});
const decipher=createDecipheriv('aes-256-gcm',key,backup.subarray(0,12));decipher.setAuthTag(backup.subarray(12,28));const restoredPlain=Buffer.concat([decipher.update(backup.subarray(28)),decipher.final()]);
if(createHash('sha256').update(restoredPlain).digest('hex')!==createHash('sha256').update(plain).digest('hex'))throw new Error('Backup checksum mismatch');
const target=`forme_backup_verify_${randomUUID().replaceAll('-','').slice(0,12)}`;
const admin=new pg.Client({connectionString:url.toString()});await admin.connect();await admin.query(`CREATE DATABASE ${quote(target)}`);await admin.end();url.pathname='/'+target;
const migration=spawnSync(process.execPath,['node_modules/prisma/build/index.js','migrate','deploy'],{env:{...process.env,DATABASE_URL:url.toString()},stdio:'ignore'});if(migration.status!==0)throw new Error('Restore schema migration failed');
const destination=new pg.Client({connectionString:url.toString()});await destination.connect();await destination.query('BEGIN');
for(const item of JSON.parse(restoredPlain.toString()) as typeof snapshot){if(Number((await destination.query(`SELECT COUNT(*) AS n FROM ${quote(item.table)}`)).rows[0].n)!==0)throw new Error('Restore target must be empty');for(const row of item.rows){const columns=Object.keys(row);await destination.query(`INSERT INTO ${quote(item.table)} (${columns.map(quote).join(',')}) VALUES (${columns.map((_,i)=>'$'+(i+1)).join(',')})`,columns.map(column=>row[column]!==null&&item.jsonColumns.includes(column)?JSON.stringify(row[column]):row[column]));}}
await destination.query('COMMIT');
for(const item of snapshot)if(Number((await destination.query(`SELECT COUNT(*) AS n FROM ${quote(item.table)}`)).rows[0].n)!==item.rows.length)throw new Error('Restore row count mismatch');
await destination.end();mkdirSync('docs/repair',{recursive:true});writeFileSync('docs/repair/backup-restore-test.json',JSON.stringify({at:new Date().toISOString(),source:'isolated local test database',target,encrypted:true,checksumVerified:true,foreignKeysEnforced:true,tables:snapshot.length,rows:snapshot.reduce((n,t)=>n+t.rows.length,0),passed:true,productionBackups:'not configured or verified'},null,2));
console.log(`PASS encrypted backup and isolated restore: ${snapshot.length} tables, ${snapshot.reduce((n,t)=>n+t.rows.length,0)} rows; foreign keys enforced. Production backups remain unconfigured.`);
