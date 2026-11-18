import {readFileSync} from 'node:fs';
const fixture=JSON.parse(readFileSync('.local/paypal-browser-fixture.json','utf8'));
if(!fixture.databaseUrl.includes('@127.0.0.1:55432/forme_paypal_browser'))throw new Error('Isolated browser fixture database required');
process.env.DATABASE_URL=fixture.databaseUrl;
const {activityHistory}=await import('../src/lib/activity');const {database}=await import('../src/lib/db');
console.log(JSON.stringify(await activityHistory({q:process.argv[2]})));
await database().$disconnect();
