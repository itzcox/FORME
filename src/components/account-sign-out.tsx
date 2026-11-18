'use client';
import {useClerk} from '@clerk/nextjs';
import {useState} from 'react';
export function AccountSignOut(){
 const {signOut}=useClerk();const [busy,setBusy]=useState(false),[error,setError]=useState('');
 return <div><button className="link" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{await signOut({redirectUrl:'/account'});}catch{setError('Unable to sign out. Please try again.');setBusy(false);}}}>{busy?'Signing out…':'Sign out'}</button>{error&&<p role="alert">{error}</p>}</div>;
}
