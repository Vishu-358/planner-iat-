import {AuthProvider} from './AuthContext'
import {CloudSyncPanel} from './CloudSyncPanel'
import React,{useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import * as C from './core'
import './style.css'
import {XpPanel,Popup,AddTask,AiPanel} from './Extras'
import {Parent} from './Parent'
import {sb} from './cloud'
const KEY='air1.state'
function load():{st:C.AppState;note:string}{
 try{const r=localStorage.getItem(KEY);if(r)return{st:C.validateState(JSON.parse(r)),note:''}}catch{const raw=localStorage.getItem(KEY);if(raw)localStorage.setItem('air1.corrupt.'+Date.now(),raw);}
 const old=localStorage.getItem('iat28')
 if(old){try{return{st:C.fromLegacy(JSON.parse(old)),note:'Imported your earlier Rank 1 Mission data (the original was left untouched).'}}catch{}}
 return{st:C.freshState(),note:''}}
function save(st:C.AppState){try{localStorage.setItem(KEY,JSON.stringify(st));const k='air1.bak.'+C.dk(new Date());if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(st))
 Object.keys(localStorage).filter(x=>x.startsWith('air1.bak.')).sort().slice(0,-7).forEach(x=>localStorage.removeItem(x));return true}catch{return false}}
function backupBeforeCloudReplace(st:C.AppState):string|null{
 try{
  const k='air1.cloud-restore.'+Date.now()
  localStorage.setItem(k,JSON.stringify(st))
  return k
 }catch{
  return null
 }
}

const ACTS:[string,C.Cat][]=[['Physics','study'],['Chemistry','study'],['Mathematics','study'],['Biology','study'],['Revision','study'],['DPP','study'],['PYQ','study'],['NCERT','study'],['Test','study'],['Sleep','sleep'],['Meal','meal'],['Bath','body'],['Gym','body'],['Walking','body'],['Coaching','coach'],['Travel','travel'],['Family time','family'],['Reels','distraction'],['YouTube','distraction'],['Gaming','distraction'],['FRAMEORA work','creative'],['Editing','creative'],['Photography','creative'],['Research','creative']]
const hh=(ms:number)=>new Date(ms).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})
const mmss=(s:number)=>String(Math.floor(Math.max(0,s)/60)).padStart(2,'0')+':'+String(Math.max(0,s)%60|0).padStart(2,'0')
function App(){
 const init=useRef(load()).current
 const [st,setSt]=useState(()=>{const s=init.st,n=new Date();return s.plannedOn!==C.dk(n)?C.plan8(s,n,{reason:'Daily refresh'}):s})
 const ref=useRef(st);const [tab,setTab]=useState('Home'),[msg,setMsg]=useState(init.note),[now,setNow]=useState(new Date())
 const [nm,setNm]=useState('Physics'),[custom,setCustom]=useState(''),[dur,setDur]=useState(st.settings.interval),[fch,setFch]=useState('k1')
 const apply=(f:(s:C.AppState)=>C.AppState)=>{try{const n=f(ref.current);ref.current=n;setSt(n);setMsg('')}catch(e){setMsg((e as Error).message)}}
 useEffect(()=>{ref.current=st;if(!save(st))setMsg('Could not save — storage full or blocked. Export a backup now.')},[st])
 useEffect(()=>{const i=setInterval(()=>{const n=new Date();setNow(n);const r=C.tick(ref.current,n);if(r.state!==ref.current){ref.current=r.state;setSt(r.state)}
  if(r.notify&&'Notification' in window&&Notification.permission==='granted')new Notification('AIR 1 check-in',{body:'What are you doing now?',tag:'air1-checkin'})},3000);return()=>clearInterval(i)},[])
 useEffect(()=>{if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})},[])
 const t=now.getTime(),today=C.dk(now),bs=C.backlogStats(st,now),cur=C.activeAct(st),due=st.nextCheckIn!==null&&t>=st.nextCheckIn,S=st.settings
 const chn=(id?:string)=>st.chapters.find(c=>c.id===id)?.n||''
 const todays=st.tasks.filter(x=>x.date===today).sort((a,b)=>(a.kind==='live'?-1:0)-(b.kind==='live'?-1:0))
 const plannedMin=todays.reduce((a,x)=>a+x.min,0),nb=C.nextBest(st,now)
 const start=(name:string,cat:C.Cat,min:number,x:{ch?:string}={})=>apply(s=>C.startActivity(s,name,cat,min,new Date(),x))
 const week=[...Array(7)].map((_,i)=>C.addD(today,-i)),wLec=week.reduce((a,d)=>a+st.tasks.filter(x=>x.state==='done'&&x.date===d).reduce((q,x)=>q+x.lec,0),0),wStudy=week.reduce((a,d)=>a+C.studyMin(st,d,t),0)
 const Task=({x}:{x:C.Task})=><div className={'card row '+(x.state==='done'?'done':'')}><div><b>{x.kind==='live'?(x.title||'Live lecture'):x.kind==='practice'?`${x.title||'DPP'} · ${chn(x.ch)}`:chn(x.ch)}</b> <span className="mu sm">{x.kind==='lecture'?`${x.lec} lecture${x.lec>1?'s':''}`:''} · {x.min} min{x.pinned?' · manual':''}{x.carried?` · carried forward ×${x.carried}`:''}</span>{x.why&&x.state==='todo'&&<div className="mu sm">{x.why}</div>}</div>
  {x.state==='todo'?<div className="row"><input type="date" value={x.date} onChange={e=>apply(s=>C.plan8(C.moveTask(s,x.id,e.target.value),new Date(),{freeze:true}))}/>{x.kind==='lecture'&&x.lec>1&&<button onClick={()=>{const n=+(window.prompt(`How many of the ${x.lec} lectures did you finish?`)||0);if(n)apply(s=>C.partialTask(s,x.id,n,new Date()))}}>Part done</button>}<button onClick={()=>{const r=window.prompt('Cancel this task? Give a reason (it is logged):');if(r)apply(s=>C.cancelTask(s,x.id,r))}}>✕</button><button className="p" onClick={()=>apply(s=>C.plan8(C.completeTask(s,x.id,new Date()),new Date(),{freeze:true}))}>Done</button></div>:<span className="mu sm">{x.state==='done'?'done':'cancelled'}</span>}</div>
 const dr=C.deadlineReport(st,now),sleep=C.sleepMin(st,today,t),xp=C.totalXP(st),lv=C.levelOf(xp),ls=C.levelStart(lv),ln=C.levelStart(lv+1),xpToday=C.xpToday(st,today),streak=C.streak(st,today),ach=C.achievements(st,now),avail=st.rewards.filter(r=>r.state==='unlocked'),nextM=C.nextMilestone(xp)
 const prevXp=useRef(st.xp.length),[toast,setToast]=useState('')
 useEffect(()=>{if(st.xp.length>prevXp.current){const l=st.xp[st.xp.length-1];const tot=C.totalXP(st),nm=C.nextMilestone(tot);setToast(`+${l.amount} XP — ${l.reason}\nTotal XP: ${tot-l.amount} → ${tot}\nNext reward: ${nm} XP (${nm-tot} to go)`);setTimeout(()=>setToast(''),7000)};prevXp.current=st.xp.length},[st.xp.length])
 const tabs=['Home','Plan','Check-in','Syllabus','Focus','XP','AI','Parent','More']
 return<main><div className="row"><h1>AIR 1 COMMAND CENTER</h1><span className="mu sm">{now.toLocaleDateString([],{weekday:'short',day:'numeric',month:'short'})} · {now.toLocaleTimeString()}</span></div>
 {msg&&<div className="banner">{msg}</div>}
 {due&&tab!=='Check-in'&&<div className="banner row"><span>{cur?'Check-in: still on '+cur.name+'?':'Check-in: what are you doing now?'}</span><button className="p" onClick={()=>setTab('Check-in')}>Answer</button></div>}
 {tab==='Home'&&<>
  <div className="card hero" onClick={()=>setTab('XP')} style={{cursor:'pointer'}}><div className="row"><div><div className="mu sm">Total XP · tap for history</div><div className="xp">{xp}</div></div><div style={{textAlign:'right'}}><b style={{fontSize:20}}>Level {lv}</b><div className="mu sm">+{xpToday} today · streak {streak} · {ach.filter(a=>a.ok).length} achievements</div></div></div>
   <div className="bar"><i style={{width:(xp-ls)/(ln-ls)*100+'%'}}/></div><div className="mu sm">{ln-xp} XP to level {lv+1}{st.xp.length>0&&' · latest: '+st.xp[st.xp.length-1].reason+' (+'+st.xp[st.xp.length-1].amount+')'}</div></div>
  <div className="grid"><div className="card stat" onClick={()=>setTab('XP')}><b>{avail.length}</b><span className="mu sm">rewards ready to claim · next mystery at {nextM} XP ({nextM-xp} to go)</span></div>
   <div className="card stat"><b>{(C.studyMin(st,today,t)/60).toFixed(1)}h</b><span className="mu sm">studied of {(plannedMin/60).toFixed(1)}h planned · {todays.filter(x=>x.state==='done').length}/{todays.length} tasks</span></div>
   <div className="card stat"><b>{bs.done}/{bs.allocated}</b><span className="mu sm">backlog done · {bs.official} = {bs.allocated} + {bs.unassigned} unassigned{bs.etaDate?' · ETA '+bs.etaDate:''}</span></div>
   <div className="card stat"><b>{S.exam?Math.max(0,Math.ceil((new Date(S.exam+'T00:00').getTime()-t)/864e5)):'—'}</b><span className="mu sm">{S.exam?'days to IAT 2028':'set IAT date in More'} · sleep {(sleep/60).toFixed(1)}h/8h</span></div></div>
  <div className="card"><div className="mu sm">Right now</div>{cur?<b>{cur.name} <span className="mu sm">{cur.state==='paused'?'paused':'until '+hh(cur.plannedEnd)}</span></b>:<b>Nothing logged</b>} <span className="mu sm">· next check-in {st.nextCheckIn?hh(st.nextCheckIn):'—'}</span>
   <div className="row" style={{marginTop:8,justifyContent:'flex-start'}}><button className="p" onClick={()=>setTab('Focus')}>Start Focus</button><button onClick={()=>setTab('Check-in')}>Log Activity</button><button onClick={()=>{apply(s=>C.resetDay(s,new Date()));setMsg('Day reset: a realistic plan is in place, and your sleep is protected.')}}>Reset My Day</button>
   <button onClick={()=>{apply(s=>C.plan8({...s,settings:{...s.settings,low:!s.settings.low}},new Date(),{reason:'Low-energy mode toggled'}))}}>{S.low?'Leave low-energy':'Low-energy day'}</button></div></div>
  <div className="card" onClick={()=>setTab('Plan')} style={{cursor:'pointer'}}><div className="row"><b>Deadline {dr.deadline}: {dr.status}</b><span className="mu sm">{dr.daysLeft} days left</span></div><div className="mu sm">Projected finish at your capacity: {dr.projectedWithUnassigned||'not reachable'} (incl. {dr.unassigned} unassigned) · need ~{dr.requiredPerDay} lectures/day, capacity {dr.slotsPerDay}/day · {dr.pctOfOfficial}% of the official 365 done</div></div>
  {nb&&<div className="card"><div className="mu sm">Next best task</div><b>{nb.t.kind==='live'?(nb.t.title||'Live lecture'):nb.t.kind==='practice'?`${nb.t.title||'DPP'} · ${chn(nb.t.ch)}`:chn(nb.t.ch)}</b><div className="mu sm">{nb.why.join(' ')}</div></div>}
  <div className="grid"><div className="card"><b>AI Study Assistant</b><div className="mu sm">Ask what to study, review your day, restart after a bad day.</div><button className="p" style={{marginTop:8}} onClick={()=>setTab('AI')}>Open</button></div>
   <div className="card"><b>Parent Dashboard</b><div className="mu sm">{sb?'Link a parent and choose exactly what is shared.':'Not connected — Supabase setup needed.'}</div><button className="p" style={{marginTop:8}} onClick={()=>setTab('Parent')}>Open</button></div></div>
  <h2>Next 8 days</h2><div className="grid">{[...Array(8)].map((_,i)=>{const d=C.addD(today,i),L=st.tasks.filter(x=>x.date===d);return<div key={d} className="card sm" style={{margin:0}}><b>{new Date(d+'T12:00').toLocaleDateString([],{weekday:'short',day:'numeric'})}</b><br/>{L.reduce((a,x)=>a+x.lec,0)} lectures · {(L.reduce((a,x)=>a+x.min,0)/60).toFixed(1)}h</div>})}</div>
  <h2>Today</h2>{todays.map(x=><Task key={x.id} x={x}/>)}{!todays.length&&<div className="card mu">Nothing planned — rest is a fine plan.</div>}
  <div className="card sm mu">Last 7 days: {wLec} lectures done · {(wStudy/60).toFixed(1)}h logged study.</div></>}
 {tab==='Plan'&&<><h2>Deadline plan: {dr.deadline}</h2><div className="card"><b>{dr.status}</b> — workload {dr.workload} lectures ({dr.remainingAllocated} allocated + {dr.unassigned} unassigned, not allocated) vs capacity {dr.capacity} over {dr.daysLeft} days. Needs ~{dr.requiredPerDay}/day; you can sustain {dr.slotsPerDay}/day. Finish at capacity: allocated {dr.projectedAllocated||'—'}, with unassigned {dr.projectedWithUnassigned||'—'}.{dr.paceFinish&&` Your real-pace finish: ${dr.paceFinish}.`}{dr.tips.map((x,i)=><div key={i} className="sm" style={{marginTop:4}}>• {x}</div>)}<div className="mu sm" style={{marginTop:6}}>By subject (lectures/day needed): {dr.bySubject.map(x=>`${x.subject} ${x.remaining} (${x.perDay})`).join(' · ')}</div></div><h2>Rolling 8-day plan</h2><AddTask st={st} apply={apply} today={today}/>{[...Array(8)].map((_,i)=>{const d=C.addD(today,i),L=st.tasks.filter(x=>x.date===d);return<div key={d}><div className="mu sm" style={{marginTop:10}}>{new Date(d+'T12:00').toLocaleDateString([],{weekday:'long',day:'numeric',month:'short'})} · {(L.reduce((a,x)=>a+x.min,0)/60).toFixed(1)}h</div>{L.map(x=><Task key={x.id} x={x}/>)}</div>})}
  <h2>Full plan to the deadline</h2>{[...Array(Math.ceil(Math.max(0,dr.daysLeft-8)/7))].map((_,w)=>{const ds=[...Array(7)].map((_,i)=>C.addD(today,8+w*7+i)).filter(d=>d<=S.deadline),L=st.tasks.filter(x=>ds.includes(x.date)&&x.state==='todo');return<details key={w} className="card"><summary>{ds[0]} → {ds[ds.length-1]} · {L.reduce((a,x)=>a+x.lec,0)} lectures · {(L.reduce((a,x)=>a+x.min,0)/60).toFixed(0)}h</summary>{ds.map(d=><div key={d}><div className="mu sm" style={{marginTop:8}}>{d}</div>{st.tasks.filter(x=>x.date===d).map(x=><Task key={x.id} x={x}/>)}</div>)}</details>})}<h2>Why the plan changed</h2>{[...st.log].reverse().slice(0,25).map((l,i)=><div key={i} className="card sm"><span className="mu">{new Date(l.t).toLocaleString()}</span><br/>{l.msg}</div>)}</>}
 {tab==='Check-in'&&<><h2>What are you doing?</h2>
  {cur&&<div className="card"><b>{cur.name}</b> <span className="mu sm">{cur.state==='paused'?'paused':'until '+hh(cur.plannedEnd)}</span><div className="row" style={{marginTop:8,justifyContent:'flex-start'}}>
   {cur.state==='running'?<button onClick={()=>apply(s=>C.pauseAct(s,new Date()))}>Pause</button>:<button onClick={()=>apply(s=>C.resumeAct(s,new Date()))}>Resume</button>}<button onClick={()=>apply(s=>C.finishEarly(s,new Date()))}>Finish early</button></div></div>}
  <div className="card"><div className="row" style={{justifyContent:'flex-start'}}><select value={nm} onChange={e=>setNm(e.target.value)}>{ACTS.map(([n])=><option key={n}>{n}</option>)}<option value="__c">Custom…</option></select>{nm==='__c'&&<input placeholder="Activity name" value={custom} onChange={e=>setCustom(e.target.value)} maxLength={60}/>}
   <label className="mu sm">for <input type="number" min={1} max={1440} value={dur} onChange={e=>setDur(+e.target.value)}/> min</label>
   <button className="p" onClick={()=>{const a=ACTS.find(x=>x[0]===nm);start(nm==='__c'?custom:nm,a?a[1]:'other',dur)}}>{cur?'Switch / continue':'Start'}</button></div>
   <div className="mu sm" style={{marginTop:6}}>Next check-in comes after your declared duration (sleep: only when it ends). Unanswered check-ins are recorded as Unconfirmed — never as a distraction.</div></div>
  <h2>Today's timeline</h2>{st.acts.filter(a=>a.start>=C.dayStart(today)).sort((a,b)=>a.start-b.start).map(a=><div key={a.id} className="card row"><span><b>{a.name}</b> <span className="mu sm">{a.cat}{a.cat==='unconfirmed'?' · not counted as anything':''}</span></span>
   {a.state==='done'?<span className="sm"><input type="time" value={hh(a.start).slice(0,5)} onChange={e=>apply(s=>C.editAct(s,a.id,{start:C.dayStart(C.dk(new Date(a.start)))+C.hm(e.target.value)*6e4}))}/> – <input type="time" value={hh(a.end).slice(0,5)} onChange={e=>apply(s=>C.editAct(s,a.id,{end:C.dayStart(C.dk(new Date(a.end)))+C.hm(e.target.value)*6e4}))}/></span>:<span className="mu sm">{hh(a.start)} – running</span>}</div>)}</>}
 {tab==='Syllabus'&&<>{(['P','C','M','B'] as C.Subj[]).map(s=>{const L=st.chapters.filter(c=>c.s===s);return<div key={s}><h2>{C.SN[s]}</h2>{L.map(c=><details key={c.id} className="card"><summary className="row" style={{display:'flex'}}><span>{c.n} {c.nv&&<span className="tag">Needs Verification{c.id==='cell'?' · not in official backlog':''}</span>}</span><span className="mu sm">{c.total?`${c.done}/${c.total}`:'—'} · {c.status}</span></summary>
   <div className="row" style={{marginTop:8,justifyContent:'flex-start'}}><select value={c.status} onChange={e=>apply(x=>({...x,chapters:x.chapters.map(y=>y.id===c.id?{...y,status:e.target.value as C.Status}:y)}))}>{C.STATUSES.map(z=><option key={z}>{z}</option>)}</select>
   <label className="mu sm">Confidence <input type="number" min={0} max={100} value={c.conf} onChange={e=>apply(x=>({...x,chapters:x.chapters.map(y=>y.id===c.id?{...y,conf:Math.min(100,Math.max(0,+e.target.value||0))}:y)}))}/>%</label>
   <label className="mu sm"><input type="checkbox" checked={!!c.ov} onChange={e=>apply(x=>({...x,chapters:x.chapters.map(y=>y.id===c.id?{...y,ov:e.target.checked}:y)}))}/> skip prerequisite gate</label></div>
   <div className="row" style={{marginTop:8,justifyContent:'flex-start'}}>{C.CHK.map(k=><label key={k} className="sm"><input type="checkbox" checked={!!c.chk[k]} onChange={e=>apply(x=>({...x,chapters:x.chapters.map(y=>y.id===c.id?{...y,chk:{...y.chk,[k]:e.target.checked}}:y)}))}/> {k}</label>)}</div></details>)}</div>})}
  <h2>Unassigned lectures: {st.unassigned}</h2><div className="card"><div className="mu sm">Moves lectures from the 69 unassigned into a chapter. Official total stays 365.</div><div className="row" style={{justifyContent:'flex-start',marginTop:8}}>
   <select id="al">{st.chapters.map(c=><option key={c.id} value={c.id}>{c.n}</option>)}</select><input id="an" type="number" min={1} max={st.unassigned} defaultValue={1}/>
   <button onClick={()=>{const id=(document.getElementById('al') as HTMLSelectElement).value,n=+(document.getElementById('an') as HTMLInputElement).value;if(window.confirm(`Allocate ${n} unassigned lectures to ${chn(id)}?`))apply(s=>C.plan8(C.allocate(s,id,n,true),new Date(),{reason:'Backlog allocation changed',freeze:true}))}}>Allocate…</button></div></div></>}
 {tab==='XP'&&<XpPanel st={st} now={now} apply={apply}/>}
 {tab==='AI'&&<AiPanel st={st} now={now}/>}
 {tab==='Parent'&&<Parent st={st} apply={apply} now={now}/>}
 {tab==='Focus'&&<><h2>Focus</h2>{cur&&cur.cat==='study'?<div className="card"><div className="mu sm" style={{textAlign:'center'}}>{cur.name}</div><div className="big">{mmss(Math.round((cur.state==='paused'?cur.plannedEnd-cur.pausedAt!:cur.plannedEnd-t)/1e3))}</div>
   <div className="row" style={{justifyContent:'center'}}>{cur.state==='running'?<button onClick={()=>apply(s=>C.pauseAct(s,new Date()))}>Pause</button>:<button onClick={()=>apply(s=>C.resumeAct(s,new Date()))}>Resume</button>}<button className="p" onClick={()=>apply(s=>C.finishEarly(s,new Date()))}>Finish</button></div></div>
   :<div className="card"><select value={fch} onChange={e=>setFch(e.target.value)}>{st.chapters.filter(c=>c.total>0).map(c=><option key={c.id} value={c.id}>{c.n}</option>)}</select>
   <div className="row" style={{justifyContent:'flex-start',marginTop:10}}>{[25,50,90].map(m=><button key={m} className={m===25?'p':''} onClick={()=>start(C.SN[st.chapters.find(c=>c.id===fch)!.s]+' · '+chn(fch),'study',m,{ch:fch})}>{m} min</button>)}
   <button onClick={()=>{const l=C.lowStarter(st,new Date());setMsg(l.text);if(l.ch)start(C.SN[l.ch.s]+' · '+l.ch.n,'study',10,{ch:l.ch.id})}}>Low motivation: 10-min starter</button></div></div>}
  <h2>History</h2>{st.acts.filter(a=>a.cat==='study'&&a.state==='done').slice(-8).reverse().map(a=><div key={a.id} className="card sm">{new Date(a.start).toLocaleDateString()} · {a.name} · {Math.round((a.end-a.start-a.paused)/6e4)} min</div>)}</>}
 {tab==='More'&&<><h2>Settings</h2><div className="card"><div className="row" style={{justifyContent:'flex-start'}}>
  {([['exam','IAT 2028 date','date'],['deadline','Syllabus deadline','date'],['hours','Study hours/day (max 10)','number'],['lecMin','Lecture minutes','number'],['interval','Default check-in minutes','number'],['bed','Bedtime','time'],['qFrom','Quiet from','time'],['qTo','Quiet to','time']] as [keyof C.Settings,string,string][]).map(([k,l,ty])=><label key={k} className="mu sm">{l}<br/><input type={ty} value={String(S[k])} onChange={e=>apply(s=>({...s,settings:{...s.settings,[k]:ty==='number'?+e.target.value:e.target.value}}))}/></label>)}</div>
  <div className="mu sm">Live lectures are not auto-planned; add them manually in Plan.</div>
  <div className="row" style={{justifyContent:'flex-start',marginTop:8}}>{(['min','target','stretch'] as const).map(l=><button key={l} className={S.level===l?'p':''} onClick={()=>apply(s=>({...s,settings:{...s.settings,level:l}}))}>{l}</button>)}<button className="p" onClick={()=>apply(s=>C.plan8(s,new Date(),{reason:'Settings applied'}))}>Apply & replan</button></div></div>
  <h2>Notifications</h2><div className="card sm">Status: {'Notification' in window?Notification.permission:'unsupported'}. Reminders work only while this app is open or backgrounded in the browser. True background push (app closed) needs a push server and is not set up yet. <button onClick={()=>'Notification' in window&&Notification.requestPermission().then(()=>setNow(new Date()))}>Enable</button></div>
  <h2>Account & Cloud Sync</h2>

<CloudSyncPanel
  st={st}
  onUseCloud={(cloudState) => {
    const backup = backupBeforeCloudReplace(ref.current)

    if (!backup) {
      setMsg('Could not create a local restore point. Cloud planner was not loaded.')
      return false
    }

    apply(() => cloudState)
    return true
  }}
/>
  <h2>Backup</h2><div className="card row" style={{justifyContent:'flex-start'}}><button onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([C.exportState(ref.current)],{type:'application/json'}));a.download='air1-backup-'+today+'.json';a.click()}}>Export JSON</button>
   <label className="mu sm">Import: <input type="file" accept=".json" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;try{const n=C.parseBackup(await f.text());localStorage.setItem('air1.bak.before-import-'+Date.now(),JSON.stringify(ref.current));apply(()=>C.plan8(n,new Date(),{reason:'Backup imported'}));setMsg('Backup validated and imported. Previous data saved as a restore point.')}catch(x){setMsg('Import rejected: '+(x as Error).message)}}}/></label></div>
  <div className="card sm mu">Tests and screen-time data from earlier versions are preserved inside your backup, but their screens are not in this build yet.</div></>}
 <Popup st={st} apply={apply}/>{toast&&<div className="toast" onClick={()=>setToast('')}>{toast.split('\n').map((x,i)=><div key={i} className={i?'sm mu':''}><b>{i?'':x}</b>{i?x:''}</div>)}<div className="sm mu">tap to dismiss</div></div>}
 <nav>{tabs.map(x=><button key={x} className={tab===x?'on':''} onClick={()=>setTab(x)}>{x}</button>)}</nav></main>}
createRoot(document.getElementById('root')!).render(
  <AuthProvider>
    <App/>
  </AuthProvider>
)