'use client';
import {useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import {browserAuth} from '@/lib/supabase/browser';

export function AccountAuth({signedIn=false,email='',reset=false}:{signedIn?:boolean;email?:string;reset?:boolean}){
 const router=useRouter(); const [ready,setReady]=useState(false); useEffect(()=>setReady(true),[]);
 const [mode,setMode]=useState<'signin'|'signup'|'forgot'>( 'signin');
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [factor,setFactor]=useState(''),[qr,setQr]=useState('');
 async function run(action:()=>Promise<void>){setBusy(true);setMessage('');try{await action();}catch(error){setMessage(error instanceof Error?error.message:'Unable to complete sign-in. Please try again.');}finally{setBusy(false);}}
 const refresh=()=>{setQr('');setFactor('');router.refresh();};
 return <section className="auth-card" aria-label="Account and security">
  <h1 className="page-title">{signedIn?'Account & security':mode==='signup'?'Create your FORME.':mode==='forgot'?'Reset your password':'Welcome to FORME.'}</h1>
  {signedIn?<><p>{email}</p><p>Use your authenticator to protect your account. Administrator access requires recent password and authenticator verification.</p>
   <form method="post" onSubmit={e=>{e.preventDefault();const password=String(new FormData(e.currentTarget).get('password')||'');void run(async()=>{const {error}=await browserAuth().auth.signInWithPassword({email,password});if(error)throw error;setMessage('Password verified. Verify your authenticator below.');});}}>
    <label className="field">Current password<input className="input" name="password" type="password" autoComplete="current-password" required/></label>
    <button className="button" disabled={busy||!ready}>Verify password</button>
   </form>
   <button className="link" disabled={busy||!ready} onClick={()=>void run(async()=>{
    const client=browserAuth();const {data,error}=await client.auth.mfa.listFactors();if(error)throw error;
    const existing=data.totp.find(f=>f.status==='verified');
    if(existing){setFactor(existing.id);setQr('');setMessage('Enter the code from your authenticator.');return;}
    // Clear abandoned enrollments belonging to this user before starting again.
    for(const abandoned of data.all.filter(f=>f.factor_type==='totp'&&f.status==='unverified')){const {error}=await client.auth.mfa.unenroll({factorId:abandoned.id});if(error)throw error;}
    const enrolled=await client.auth.mfa.enroll({factorType:'totp',friendlyName:'FORME. authenticator',issuer:'FORME.'});if(enrolled.error)throw enrolled.error;
    setFactor(enrolled.data.id);setQr(enrolled.data.totp.qr_code);setMessage('Scan this code with your authenticator, then enter its six-digit code.');
   })}>Set up or verify authenticator</button>
  </>:<form method="post" onSubmit={e=>{e.preventDefault();const form=new FormData(e.currentTarget),email=String(form.get('email')),password=String(form.get('password')||'');void run(async()=>{
   const client=browserAuth(),redirect=window.location.origin+'/account/callback';
   if(mode==='forgot'){const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:redirect+'?next=/account/reset'});if(error)throw error;setMessage('If this account exists, a password-reset email will be sent.');return;}
   if(mode==='signup'){const {data,error}=await client.auth.signUp({email,password,options:{emailRedirectTo:redirect}});if(error)throw error;if(data.session)refresh();else setMessage('Check your email to confirm your account before signing in.');return;}
   const {error}=await client.auth.signInWithPassword({email,password});if(error)throw error;refresh();
  });}}>
   <label className="field">Email address<input className="input" name="email" type="email" autoComplete="email" required maxLength={254}/></label>
   {mode!=='forgot'&&<label className="field">Password<input className="input" name="password" type="password" minLength={mode==='signup'?12:undefined} maxLength={128} autoComplete={mode==='signup'?'new-password':'current-password'} required/></label>}
   <button className="button" disabled={busy||!ready}>{busy?'Please wait…':mode==='signup'?'Create account':mode==='forgot'?'Send reset email':'Sign in'}</button>
  </form>}
  {qr&&<img className="auth-qr" src={qr} alt="Authenticator setup QR code" width={220} height={220}/>}
  {factor&&<form method="post" onSubmit={e=>{e.preventDefault();const code=String(new FormData(e.currentTarget).get('code'));void run(async()=>{const {error}=await browserAuth().auth.mfa.challengeAndVerify({factorId:factor,code});if(error)throw error;refresh();setMessage('Authenticator verified. You can return to administration.');});}}>
   <label className="field">Authenticator code<input className="input" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required/></label><button className="button" disabled={busy||!ready}>Verify authenticator</button>
  </form>}
  {signedIn&&reset&&<form method="post" onSubmit={e=>{e.preventDefault();const password=String(new FormData(e.currentTarget).get('password'));void run(async()=>{const {error}=await browserAuth().auth.updateUser({password});if(error)throw error;setMessage('Password updated.');});}}><label className="field">New password<input className="input" name="password" type="password" minLength={12} maxLength={128} autoComplete="new-password" required/></label><button className="button" disabled={busy||!ready}>Save new password</button></form>}
  {!signedIn&&<nav className="auth-options" aria-label="Sign-in options">{(['signin','signup','forgot'] as const).filter(m=>m!==mode).map(m=><button type="button" className="link" disabled={busy||!ready} key={m} onClick={()=>{setMode(m);setMessage('');}}>{m==='signin'?'Sign in':m==='signup'?'Create account':'Forgot password?'}</button>)}</nav>}
  <p role="status" aria-live="polite">{message}</p>
 </section>;
}


