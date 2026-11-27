'use client';
import {useRouter} from 'next/navigation';
import {useState} from 'react';
import Link from 'next/link';
export function AdminAccess(){
 const router=useRouter(),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 return <div><p><Link className="link" href="/account">Sign in and verify your authenticator</Link></p><button className="button" disabled={busy} onClick={async()=>{setBusy(true);setMessage('');try{const response=await fetch('/api/admin/verify',{method:'POST'}),result=await response.json();if(!response.ok)throw new Error(result.error||'Administrator verification is required.');router.refresh();}catch(error){setMessage(error instanceof Error?error.message:'Unable to verify access.');}finally{setBusy(false);}}}>{busy?'Verifying…':'Verify administrator access'}</button><p role="status">{message}</p></div>;
}
