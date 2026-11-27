'use client';
import {browserAuth} from '@/lib/supabase/browser';
import {useState} from 'react';
export function AccountSignOut(){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 return <div><button className="link" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{const {error}=await browserAuth().auth.signOut();if(error)throw error;window.location.assign('/account');}catch{setError('Unable to sign out. Please try again.');setBusy(false);}}}>{busy?'Signing out…':'Sign out'}</button>{error&&<p role="alert">{error}</p>}</div>;
}
