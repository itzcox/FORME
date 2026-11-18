'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
type Field={key:string;label:string;type?:'text'|'textarea'|'number'|'checkbox'|'date'|'email'|'select';options?:string[]};
const fields:Record<string,Field[]>={
  collections:[{key:'name',label:'Collection name'},{key:'slug',label:'URL name'},{key:'description',label:'Description',type:'textarea'},{key:'published',label:'Published',type:'checkbox'}],
  discounts:[{key:'code',label:'Discount code'},{key:'kind',label:'Discount type',type:'select',options:['PERCENT','FIXED']},{key:'value',label:'Value (whole percentage or cents)',type:'number'},{key:'minimum',label:'Minimum subtotal in cents',type:'number'},{key:'maxUses',label:'Maximum uses (blank for unlimited)',type:'number'},{key:'startsAt',label:'Starts on',type:'date'},{key:'expiresAt',label:'Expires on (optional)',type:'date'},{key:'active',label:'Active',type:'checkbox'}],
  content:[{key:'slug',label:'Page',type:'select',options:['about','contact','shipping-returns','privacy','terms','journal']},{key:'title',label:'Page title'},{key:'body',label:'Page text',type:'textarea'},{key:'published',label:'Published',type:'checkbox'}],
  support:[{key:'status',label:'Request status',type:'select',options:['OPEN','IN_PROGRESS','RESOLVED']},{key:'response',label:'Reply (queued for email delivery)',type:'textarea'}],
  customers:[{key:'userId',label:'Customer account ID'},{key:'blocked',label:'Block new checkout',type:'checkbox'},{key:'marketingConsent',label:'Recorded marketing consent',type:'checkbox'}],
  shipping:[{key:'name',label:'Shipping method'},{key:'amount',label:'Shipping charge in cents',type:'number'},{key:'country',label:'Destination',type:'select',options:['US']},{key:'minDays',label:'Minimum business days',type:'number'},{key:'maxDays',label:'Maximum business days',type:'number'},{key:'active',label:'Available at checkout',type:'checkbox'}],
  settings:[{key:'name',label:'Store display name'},{key:'legalName',label:'Legal business name'},{key:'country',label:'Merchant country (two-letter code)'},{key:'address',label:'Business address',type:'textarea'},{key:'supportEmail',label:'Customer support email',type:'email'},{key:'verified',label:'I have verified these business details',type:'checkbox'},{key:'manualCheckEnabled',label:'Accept manual checks (requires verified details)',type:'checkbox'},{key:'checkPayee',label:'Check payee'},{key:'checkAddress',label:'Check mailing address',type:'textarea'}],
};
export function OperationForm({module,id,initial={},products=[]}:{module:string;id?:string;initial?:Record<string,unknown>;products?:{id:string;name:string}[]}) {
  const [message,setMessage]=useState(''),[busy,setBusy]=useState(false);const router=useRouter();
  return <form onSubmit={async event=>{
    event.preventDefault();setBusy(true);setMessage('');
    const form=new FormData(event.currentTarget),data:Record<string,unknown>={};
    for(const field of fields[module]) {
      const value=String(form.get(field.key)||'');
      data[field.key]=field.type==='checkbox'?form.has(field.key):field.type==='number'?(value===''&&field.key==='maxUses'?null:Number(value)):value;
    }
    if(module==='collections')data.productIds=form.getAll('productIds');
    try {const response=await fetch(`/api/admin/operations/${module}`,{method:id?'PATCH':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,data})});const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to save');setMessage('Saved.');router.refresh();}
    catch(error){setMessage(error instanceof Error?error.message:'Unable to connect.');}finally{setBusy(false);}
  }}>
    {fields[module].map(field=>{
      let value=initial[field.key];if(field.type==='date'&&value)value=String(value).slice(0,10);
      return <label className="field" key={field.key}>{field.label}{field.type==='textarea'?<textarea name={field.key} defaultValue={String(value||'')} rows={5}/>:field.type==='select'?<select className="input" name={field.key} defaultValue={String(value||field.options?.[0])}>{field.options?.map(option=><option key={option}>{option}</option>)}</select>:field.type==='checkbox'?<input type="checkbox" name={field.key} defaultChecked={Boolean(value)}/>:<input className="input" name={field.key} type={field.type||'text'} defaultValue={value===null?'':String(value??(field.type==='number'?'0':''))} min={field.type==='number'?0:undefined}/> }</label>;
    })}
    {module==='collections'&&<label className="field">Products<select className="input" name="productIds" multiple size={8} defaultValue={(initial.productIds||[]) as string[]}>{products.map(product=><option key={product.id} value={product.id}>{product.name}</option>)}</select></label>}
    <button className="button" disabled={busy}>{busy?'Saving…':'Save changes'}</button><p role="status" className="small">{message}</p>
  </form>;
}
export function ArchiveOperation({module,id}:{module:string;id:string}) {
  const [message,setMessage]=useState(''),[busy,setBusy]=useState(false);const router=useRouter();
  return <><button className="link" disabled={busy} onClick={async()=>{setBusy(true);try{const r=await fetch(`/api/admin/operations/${module}`,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})});const result=await r.json();if(!r.ok)throw new Error(result.error);setMessage('Archived');router.refresh();}catch(e){setMessage(e instanceof Error?e.message:'Unable to connect');}finally{setBusy(false);}}}>Archive</button><span role="status">{message}</span></>;
}
