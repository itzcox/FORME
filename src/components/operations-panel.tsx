import Link from 'next/link';
import {database} from '@/lib/db';
import {money} from '@/lib/format';
import {OperationForm,ArchiveOperation} from './operation-form';
import type {ReactNode} from 'react';
import {MerchantAccounts} from './merchant-accounts';
import {PaypalMeSettings} from './paypal-me-settings';
import {paypalDefaults, paypalSettingsSchema} from '@/lib/paypal-me-config';
import {paypalLiveAllowed} from '@/lib/paypal-me';
import {ActivityMonitor} from './activity-monitor';
const serial=(row:unknown)=>JSON.parse(JSON.stringify(row)) as Record<string,unknown>;
function Table({headers,rows}:{headers:string[];rows:ReactNode[][]}) {return <div className="table-wrap"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.length?rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j}>{cell}</td>)}</tr>):<tr><td colSpan={headers.length}>No records yet.</td></tr>}</tbody></table></div>;}
function Pagination({module,page,count}:{module:string;page:number;count:number}) {return <nav aria-label="Records pages" className="between" style={{margin:'24px 0'}}><span>{count} records · Page {page}</span><span>{page>1&&<Link className="link" href={`/admin/${module}?page=${page-1}`}>Previous</Link>}{' '}{page*25<count&&<Link className="link" href={`/admin/${module}?page=${page+1}`}>Next</Link>}</span></nav>;}
export async function OperationsPanel({module,page=1}:{module:string;page?:number}) {
  const db=database(),slice={skip:(page-1)*25,take:25};
  if(module==='collections') {
    const [rows,count,products]=await Promise.all([db.collection.findMany({...slice,include:{products:{select:{id:true}}},orderBy:{createdAt:'desc'}}),db.collection.count(),db.product.findMany({select:{id:true,name:true},orderBy:{name:'asc'},take:1000})]);
    return <><Table headers={['Collection','Products','Visibility','Actions']} rows={rows.map(r=>[r.name,r.products.length,r.published?'Published':'Draft',<details key={r.id}><summary>Edit collection</summary><OperationForm module={module} id={r.id} initial={{...serial(r),productIds:r.products.map(p=>p.id)}} products={products}/><ArchiveOperation module={module} id={r.id}/></details>])}/><Pagination module={module} page={page} count={count}/><h2>Add a collection</h2><OperationForm module={module} products={products}/></>;
  }
  if(module==='discounts') {
    const [rows,count]=await Promise.all([db.discount.findMany({...slice,orderBy:{createdAt:'desc'}}),db.discount.count()]);
    return <><Table headers={['Code','Value','Uses / limit','Status','Actions']} rows={rows.map(r=>[r.code,r.kind==='PERCENT'?`${r.value}%`:money(r.value),`${r.uses} / ${r.maxUses??'unlimited'}`,r.active?'Active':'Inactive',<details key={r.id}><summary>Edit discount</summary><OperationForm module={module} id={r.id} initial={serial(r)}/><ArchiveOperation module={module} id={r.id}/></details>])}/><Pagination module={module} page={page} count={count}/><h2>Add a discount</h2><OperationForm module={module} initial={{startsAt:new Date().toISOString(),kind:'PERCENT',maxUses:null}}/></>;
  }
  if(module==='content') {
    const rows=await db.contentPage.findMany({orderBy:{slug:'asc'}});
    return <><p className="notice">Published text appears on its existing customer page. Text is rendered safely without HTML.</p>{rows.map(r=><details key={r.id}><summary>{r.title} · {r.published?'Published':'Draft'}</summary><OperationForm module={module} id={r.id} initial={serial(r)}/><ArchiveOperation module={module} id={r.id}/></details>)}<h2>Write a page</h2><OperationForm module={module}/></>;
  }
  if(module==='support') {
    const [rows,count]=await Promise.all([db.supportTicket.findMany({...slice,orderBy:{createdAt:'desc'}}),db.supportTicket.count()]);
    return <><Table headers={['Request','Customer','Order','Status','Response']} rows={rows.map(r=>[<><strong>{r.subject}</strong><p style={{whiteSpace:'pre-wrap'}}>{r.message}</p></>,r.email,r.orderId?<Link className="link" href={`/admin/orders/${r.orderId}`}>{r.orderId}</Link>:'General enquiry',r.status,<details key={r.id}><summary>Manage request</summary><OperationForm module={module} id={r.id} initial={serial(r)}/></details>])}/><Pagination module={module} page={page} count={count}/></>;
  }
  if(module==='customers') {
    const [rows,count]=await Promise.all([db.customerProfile.findMany({...slice,orderBy:{createdAt:'desc'}}),db.customerProfile.count()]);
    const guest=await db.order.count({where:{userId:null,paymentStatus:{in:['PAID','PARTIALLY_REFUNDED','REFUNDED']}}});
    return <><p className="small muted">{guest} paid guest orders. Account profiles are created from verified sign-in; no simulated customers.</p><Table headers={['Customer','Email','Account','Actions']} rows={rows.map(r=>[r.name||r.userId,r.email||'Not recorded',r.blocked?'Blocked':'Active',<details key={r.userId}><summary>Manage customer</summary><OperationForm module={module} id={r.userId} initial={serial(r)}/></details>])}/><Pagination module={module} page={page} count={count}/></>;
  }
  if(module==='settings') {
    const [business,shipping,queue]=await Promise.all([db.storeSetting.findUnique({where:{key:'business'}}),db.shippingMethod.findMany({orderBy:{name:'asc'}}),db.outbox.groupBy({by:['status'],_count:true})]);
    return <><p className="notice">Live commerce cannot be enabled here. Payment credentials, approved providers and scheduled jobs are configured outside this dashboard.</p><h2>Business details</h2><OperationForm module="settings" initial={business?business.value as Record<string,unknown>:{name:'FORME.',legalName:'',country:'',address:'',supportEmail:'',checkPayee:'',checkAddress:''}}/><h2>Shipping methods</h2>{shipping.map(r=><details key={r.id}><summary>{r.name} · {money(r.amount)} · {r.active?'Active':'Inactive'}</summary><OperationForm module="shipping" id={r.id} initial={serial(r)}/><ArchiveOperation module="shipping" id={r.id}/></details>)}<OperationForm module="shipping" initial={{country:'US',minDays:1,maxDays:1}}/><h2>Email queue</h2><Table headers={['State','Messages']} rows={queue.map(q=>[q.status,q._count])}/></>;
  }
  if(module==='analytics') {
    const paid={paymentStatus:{in:['PAID','PARTIALLY_REFUNDED','REFUNDED']}};
    const [totals,count,payments,stock]=await Promise.all([db.order.aggregate({where:paid,_sum:{total:true,refundedAmount:true}}),db.order.count({where:paid}),db.paymentRecord.groupBy({by:['provider','kind'],where:{status:'SUCCEEDED'},_sum:{amount:true},_count:true}),db.productVariant.aggregate({_sum:{stock:true}})]);
    return <><p className="small muted">All persisted orders and succeeded payment records; no sample metrics. USD only.</p><div className="stats"><div className="stat"><p>Net collected</p><strong>{money((totals._sum.total||0)-(totals._sum.refundedAmount||0))}</strong></div><div className="stat"><p>Paid orders</p><strong>{count}</strong></div><div className="stat"><p>Refunded</p><strong>{money(totals._sum.refundedAmount||0)}</strong></div><div className="stat"><p>Available units</p><strong>{stock._sum.stock||0}</strong></div></div><Table headers={['Provider','Record type','Count','Amount']} rows={payments.map(p=>[p.provider,p.kind,p._count,money(p._sum.amount||0)])}/><ActivityMonitor/></>;
  }
  if(module==='payments') {
    const savedPaypal=await db.storeSetting.findUnique({where:{key:'paypal-me'}});
    const parsedPaypal=paypalSettingsSchema.safeParse(savedPaypal?.value);
    const paypalSettings=<PaypalMeSettings initial={parsedPaypal.success?parsedPaypal.data:paypalDefaults} approved={paypalLiveAllowed()}/>;
    const accountRows=await db.merchantAccount.findMany({where:{removedAt:null},orderBy:{createdAt:'asc'},select:{id:true,provider:true,label:true,displayName:true,state:true,isDefault:true,verifiedAt:true,sandboxTestedAt:true}});
    const accountSettings=<MerchantAccounts accounts={accountRows.map(a=>({...a,verifiedAt:a.verifiedAt?.toISOString()||null,sandboxTestedAt:a.sandboxTestedAt?.toISOString()||null}))}/>;
    const [rows,count,pending]=await Promise.all([db.paymentRecord.findMany({...slice,orderBy:{createdAt:'desc'}}),db.paymentRecord.count(),db.order.findMany({where:{OR:[{checkoutState:{in:['RECONCILE','NEEDS_REVIEW','CANCEL_REQUESTED']}},{provider:'paypal-me',paymentStatus:'PAYMENT_PENDING'}]},select:{id:true,provider:true,createdAt:true},take:25})]);
    return <>{paypalSettings}{accountSettings}<Table headers={['Order','Provider / reference','Type / status','Amount','Recorded']} rows={rows.map(r=>[<Link className="link" href={`/admin/orders/${r.orderId}`}>{r.orderId}</Link>,`${r.provider} · ${r.reference}`,`${r.kind} · ${r.status}`,money(r.amount,r.currency.toUpperCase()),r.createdAt.toISOString()])}/><Pagination module={module} page={page} count={count}/><h2>Reconciliation review</h2><Table headers={['Order','Provider','Created']} rows={pending.map(r=>[<Link className="link" href={`/admin/orders/${r.id}`}>{r.id}</Link>,r.provider,r.createdAt.toISOString()])}/><p className="small muted">Refunds and payment evidence are managed from the order. Background reconciliation requires a configured, authenticated job runner.</p></>;
  }
  return null;
}
