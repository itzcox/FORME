'use client';
import {useState,useRef} from 'react';
import {useRouter} from 'next/navigation';
export function OrderActions({id,refundable}:{id:string;refundable:number}) {
  const [message,setMessage]=useState(''),[busy,setBusy]=useState(false);const refundKey=useRef('');const router=useRouter();
  async function submit(event:React.FormEvent<HTMLFormElement>,action:string) {
    event.preventDefault();setBusy(true);setMessage('');const form=new FormData(event.currentTarget);
    if(!refundKey.current)refundKey.current=crypto.randomUUID();
    const data=action==='refund'?{action,amount:Math.round(Number(form.get('amount'))*100),reason:form.get('reason'),requestKey:refundKey.current}:{action,body:form.get('body')};
    try{const r=await fetch(`/api/admin/orders/${id}/actions`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const result=await r.json();if(!r.ok)throw new Error(result.error);setMessage(result.status?`Refund: ${result.status}`:'Recorded.');if(action==='refund'&&result.status==='SUCCEEDED')refundKey.current='';router.refresh();}catch(e){setMessage(e instanceof Error?e.message:'Unable to connect');}finally{setBusy(false);}
  }
  return <><h2>Internal notes</h2><form onSubmit={e=>submit(e,'note')}><label className="field">Processing note<textarea name="body" required maxLength={5000}/></label><button className="button secondary" disabled={busy}>Save internal note</button></form><h2>Delivery exception</h2><form onSubmit={e=>submit(e,'exception')}><label className="field">Verified shipment exception<textarea name="body" required maxLength={2000}/></label><button className="button secondary" disabled={busy}>Record exception</button></form>{refundable>0&&<><h2>Refund payment</h2><form onSubmit={e=>submit(e,'refund')}><label className="field">Amount in USD<input className="input" type="number" name="amount" min="0.01" step="0.01" max={refundable/100} required/></label><label className="field">Reason<input className="input" name="reason" minLength={3} maxLength={500} required/></label><button className="button secondary" disabled={busy}>Request test refund</button></form></>}<p role="status">{message}</p></>;
}
