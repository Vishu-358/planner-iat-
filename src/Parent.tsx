import {useAuth} from './AuthContext'
import {useEffect,useState} from 'react'
import * as C from './core'
import {sb} from './cloud'
export function Parent({st,apply,now}:{st:C.AppState;apply:(f:(s:C.AppState)=>C.AppState)=>void;now:Date}){
const sbx=sb!
const {session:sess}=useAuth()
const [role,setRole]=useState<string|null>(null),[em,setEm]=useState(''),[pw,setPw]=useState(''),[links,setLinks]=useState<any[]>([]),[rows,setRows]=useState<any[]>([]),[code,setCode]=useState(''),[inv,setInv]=useState(''),[note,setNote]=useState('')
 const uid:string|undefined=sess?.user?.id,all=C.buildShare(st,now),preview=C.filterShare(all,st.share)
 const err=(e:any)=>setNote(e?.message||String(e))
 const reload=async()=>{if(!sb||!uid)return;const p:any=await sbx.from('profiles').select('role').eq('id',uid).maybeSingle();const r=p.data?.role||'';setRole(r)
  if(r==='student'){const l:any=await sbx.from('parent_links').select('*').eq('student_id',uid);setLinks(l.data||[])}
  if(r==='parent'){const l:any=await sbx.from('parent_links').select('*').eq('parent_id',uid);setLinks(l.data||[]);const d:any=await sbx.from('shared_summaries').select('*');setRows(d.data||[])}}

 useEffect(()=>{reload()},[uid])
 const toggle=(k:string,v:boolean)=>{const ns={...st.share,[k]:v};apply(s=>({...s,share:ns}));if(sb&&role==='student'&&uid)sbx.from('parent_links').update({share:ns}).eq('student_id',uid).then(r=>r.error&&err(r.error))}
 const publish=async()=>{if(!sb||!uid)return;try{for(const[k]of C.SHARE_KINDS){if(st.share[k]){const r=await sbx.from('shared_summaries').upsert({student_id:uid,kind:k,data:all[k]});if(r.error)throw r.error}else await sbx.from('shared_summaries').delete().eq('student_id',uid).eq('kind',k)};setNote('Published exactly the categories switched on.')}catch(e){err(e)}}
 const Top=<div className="card sm">Privacy: nothing is shared unless you switch a category on <i>and</i> approve a parent link. No private notes, no activity names, no passwords, ever. Parents can read only; they cannot edit anything. The database enforces this (Row Level Security).</div>
 const Share=<><h2>What is shared</h2><div className="card">{C.SHARE_KINDS.map(([k,l])=><label key={k} className="sm" style={{display:'block'}}><input type="checkbox" checked={!!st.share[k]} onChange={e=>toggle(k,e.target.checked)}/> {l}</label>)}</div>
  <h2>Preview of exactly what a parent can see</h2><pre className="card sm" style={{overflow:'auto'}}>{Object.keys(preview).length?JSON.stringify(preview,null,1):'Nothing — all categories are off.'}</pre></>
 if(!sb)return<><h2>Parent Dashboard</h2>{Top}<div className="card banner">Not connected: Supabase is not configured, so parent accounts, linking and sharing are unavailable. Nothing is being shared with anyone. Setup steps are in the README (Supabase section).</div>{Share}</>
 return<><h2>Parent Dashboard</h2>{Top}{note&&<div className="banner">{note}</div>}
  {!sess?<div className="card"><div className="row" style={{justifyContent:'flex-start'}}><input placeholder="Email" value={em} onChange={e=>setEm(e.target.value)}/><input type="password" placeholder="Password" value={pw} onChange={e=>setPw(e.target.value)}/>
   <button className="p" onClick={()=>sbx.auth.signInWithPassword({email:em,password:pw}).then(r=>r.error&&err(r.error))}>Sign in</button><button onClick={()=>sbx.auth.signUp({email:em,password:pw}).then(r=>setNote(r.error?r.error.message:'Account created. Confirm your email if asked, then sign in.'))}>Create account</button></div><div className="mu sm" style={{marginTop:6}}>Student and parent each use their own separate account.</div></div>
  :<><div className="card row"><span className="sm">Signed in: {sess.user.email}</span><button onClick={()=>sbx.auth.signOut()}>Sign out</button></div>
   {role===''&&<div className="card">Who is this account? <button onClick={()=>sbx.from('profiles').insert({id:uid,role:'student'}).then(reload)}>Student</button> <button onClick={()=>sbx.from('profiles').upsert({id:uid,role:'parent'}).then(reload)}>Parent</button></div>}
   {role==='student'&&<><div className="card"><b>Link a parent</b><div className="row" style={{justifyContent:'flex-start',marginTop:8}}><button className="p" onClick={async()=>{const c=Math.random().toString(36).slice(2,10).toUpperCase(),r=await sbx.from('parent_invites').insert({code:c,student_id:uid});r.error?err(r.error):setInv(c)}}>Create invite code</button>{inv&&<b>{inv}</b>}</div><div className="mu sm">Give the code to your parent (valid 7 days). They create a parent account and enter it; you then approve below.</div></div>
    <h2>Parent access</h2>{links.map(l=><div key={l.parent_id} className="card row"><span className="sm">Parent …{String(l.parent_id).slice(-6)} · {l.accepted?'approved':'waiting for your approval'}</span><span>{!l.accepted&&<button className="p" onClick={()=>sbx.from('parent_links').update({accepted:true}).eq('student_id',uid).eq('parent_id',l.parent_id).then(reload)}>Approve</button>} <button onClick={()=>sbx.from('parent_links').delete().eq('student_id',uid).eq('parent_id',l.parent_id).then(reload)}>Revoke</button></span></div>)}{!links.length&&<div className="card mu sm">No parent linked.</div>}
    {Share}<button className="p" onClick={publish}>Publish to parent now</button></>}
   {role==='parent'&&<><div className="card"><b>Enter your child's invite code</b><div className="row" style={{justifyContent:'flex-start',marginTop:8}}><input value={code} onChange={e=>setCode(e.target.value.toUpperCase())}/><button className="p" onClick={()=>sbx.rpc('claim_invite',{p_code:code}).then(r=>{r.error?err(r.error):setNote('Requested. The student must approve.');reload()})}>Link</button></div></div>
    <h2>Student progress</h2>{links.map(l=><div key={l.student_id} className="mu sm">Link …{String(l.student_id).slice(-6)}: {l.accepted?'approved':'waiting for student approval'}</div>)}
    {rows.map(r=><div key={r.student_id+r.kind} className="card"><b>{r.kind}</b> <span className="mu sm">updated {new Date(r.updated_at).toLocaleString()}</span><pre className="sm" style={{overflow:'auto'}}>{JSON.stringify(r.data,null,1)}</pre></div>)}{!rows.length&&<div className="card mu sm">Nothing shared yet.</div>}</>}</>}</>}
