export type Subj='P'|'C'|'M'|'B'
export const OFFICIAL=365,ALLOCATED=296,UNASSIGNED=69
export const SN:Record<Subj,string>={P:'Physics',C:'Chemistry',M:'Mathematics',B:'Biology'}
export const STATUSES=['Not Started','Backlog','Learning','Concepts Completed','Practising','Revision','Test Ready','Completed'] as const
export type Status=typeof STATUSES[number]
export const CHK=['Notes','DPP','Module','NCERT','IAT PYQs','Active recall','Revision','Chapter test']
export interface Chapter{id:string;s:Subj;n:string;total:number;done:number;status:Status;nv?:boolean;conf:number;chk:Record<string,boolean>;ov?:boolean;reported?:number}
export interface Task{id:string;date:string;kind:'lecture'|'practice'|'live';ch?:string;lec:number;min:number;state:'todo'|'done'|'cancelled';pinned?:boolean;actual?:number;title?:string;orig?:string;carried?:number;why?:string}
export interface XpTx{key:string;t:number;day:string;amount:number;reason:string}
export interface Reward{id:string;title:string;desc:string;dur:number;why:string;xp:number;state:'unlocked'|'claimed';at:number;claimedAt?:number;seen?:boolean}
export type Cat='study'|'sleep'|'meal'|'body'|'family'|'coach'|'travel'|'distraction'|'creative'|'other'|'unconfirmed'
export interface Act{id:string;name:string;cat:Cat;start:number;end:number;plannedEnd:number;state:'running'|'paused'|'done';pausedAt?:number;paused:number;ch?:string;taskId?:string}
export interface Settings{hours:number;lecMin:number;live:boolean;liveMin:number;bed:string;interval:number;qFrom:string;qTo:string;level:'min'|'target'|'stretch';low:boolean;exam:string;deadline:string}
export interface AppState{v:1;settings:Settings;chapters:Chapter[];unassigned:number;tasks:Task[];acts:Act[];nextCheckIn:number|null;notifiedFor:number|null;plannedOn:string;log:{t:number;msg:string}[];tests:unknown[];screen:Record<string,unknown>;xp:XpTx[];rewards:Reward[];share:Record<string,boolean>;legacy?:unknown}
/* [subject,id,name,officialBacklogLectures,legacyName] — total 0 = Needs Verification / not in official backlog */
export const SEED:[Subj,string,string,number,string?][]=[
['P','mt','Mathematical Tools',9],['P','k1','Kinematics 1D',7],['P','k2','Kinematics 2D',6],['P','nlm','Newton\'s Laws of Motion (NLM)',11,'Newton\'s Laws of Motion'],['P','wpe','Work, Power & Energy',9],['P','col','Collision',3,'Collision & System of Particles'],['P','rot','Rotational Motion',15],['P','gra','Gravitation',8],['P','ela','Elasticity',3,'Elasticity of Solids'],
['C','sbc','Stoichiometry / SBC',15,'Basic Concepts & Stoichiometry'],['C','red','Redox',14,'Redox Reactions'],['C','pcl','Periodic Classification',29],['C','cb','Chemical Bonding',22],['C','as','Atomic Structure',11],
['M','bm','Basic Mathematics',10],['M','rf','Relations & Functions',7],['M','tr','Trigonometry',13],['M','qe','Quadratic Equations',7],['M','bi','Binomial Theorem',6,'Binomial Theorem'],['M','pc','P&C',10,'Permutation & Combination'],['M','ss','Sequences & Series',10,'Sequence & Series'],['M','sl','Straight Lines',10],['M','ci','Circle',7],
['B','br','Breathing & Exchange of Gases',5],['B','bf','Body Fluids & Circulation',5],['B','ex','Excretory Products',5,'Excretion'],['B','lo','Locomotion & Movement',5],['B','nc','Neural Control & Coordination',5],['B','cc','Chemical Coordination',6],['B','cd','Cell Cycle & Cell Division',5,'Cell Cycle & Division'],['B','bm2','Biomolecules',6],['B','mo','Morphology',6,'Morphology of Flowering Plants'],['B','fr','Frog',1],['B','an','Anatomy',3,'Anatomy of Flowering Plants'],['B','ph','Photosynthesis',2],
['B','cell','Cell',0],
['P','ud','Units and Dimensions',0],['P','rm','Relative Motion',0],['P','pm','Projectile Motion',0],['C','pp','Periodic Properties',0],['M','se','Sets',0],['M','lr','Location of Roots',0],
['B','rhp','Remaining Human Physiology',0],['B','pl','Plant Physiology',0],['B','ge','Genetics',0],['B','eco','Ecology',0],['B','evo','Evolution',0]]
export const uid=()=>Math.random().toString(36).slice(2,10)
export const dk=(d:Date)=>new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)
export const addD=(k:string,n:number)=>{const d=new Date(k+'T12:00:00');d.setDate(d.getDate()+n);return dk(d)}
export const hm=(s:string)=>{const[a,b]=s.split(':').map(Number);return a*60+b}
const mod=(d:Date)=>d.getHours()*60+d.getMinutes()
export const dayStart=(k:string)=>new Date(k+'T00:00:00').getTime()
export function freshState():AppState{return{v:1,settings:{hours:9,lecMin:90,live:false,liveMin:120,bed:'23:00',interval:60,qFrom:'23:00',qTo:'06:00',level:'target',low:false,exam:'',deadline:'2027-01-31'},
 chapters:SEED.map(([s,id,n,total])=>({id,s,n,total,done:0,status:(total>0?'Backlog':'Not Started') as Status,nv:total===0,conf:0,chk:{}})),unassigned:UNASSIGNED,tasks:[],acts:[],nextCheckIn:null,notifiedFor:null,plannedOn:'',log:[],tests:[],screen:{},xp:[],rewards:[],share:{}}}
export const allocatedTotal=(st:AppState)=>st.chapters.reduce((a,c)=>a+c.total,0)
export const checkTotals=(st:AppState)=>allocatedTotal(st)+st.unassigned===OFFICIAL
export function allocate(st:AppState,chId:string,n:number,confirmed:boolean,now=new Date()):AppState{
 if(!confirmed)throw new Error('Allocation needs your explicit confirmation')
 if(!Number.isInteger(n)||n<1||n>st.unassigned)throw new Error(`Choose 1–${st.unassigned} lectures`)
 const c=st.chapters.find(x=>x.id===chId);if(!c)throw new Error('Unknown chapter')
 return{...st,unassigned:st.unassigned-n,chapters:st.chapters.map(x=>x.id===chId?{...x,total:x.total+n,nv:false,status:x.status==='Not Started'?'Backlog':x.status}:x),log:[...st.log,{t:now.getTime(),msg:`You allocated ${n} unassigned lectures to ${c.n}. Official total still ${OFFICIAL}.`}]}}
export function backlogStats(st:AppState,now:Date){
 const done=st.chapters.reduce((a,c)=>a+Math.min(c.done,c.total),0),allocated=allocatedTotal(st),today=dk(now)
 const past=[...Array(14)].map((_,i)=>addD(today,-i-1)),days=past.filter(d=>st.tasks.some(t=>t.state==='done'&&t.date===d)).length
 const lec=past.reduce((a,d)=>a+st.tasks.filter(t=>t.state==='done'&&t.date===d).reduce((x,t)=>x+t.lec,0),0),pace=days>=3?lec/14:null
 const remaining=allocated-done
 return{official:OFFICIAL,allocated,unassigned:st.unassigned,done,remaining,pace,etaDate:pace&&pace>0?addD(today,Math.ceil(remaining/pace)):null}}
/* ---------- rolling 8-day planner (pure) ---------- */
export function plan8(st:AppState,now:Date,o:{reason?:string;recovery?:boolean;freeze?:boolean}={}):AppState{
 const S=st.settings,today=dk(now),dl=S.deadline?Math.round((new Date(S.deadline+'T12:00').getTime()-new Date(today+'T12:00').getTime())/864e5):0,N=Math.min(120,Math.max(8,dl+1)),days=[...Array(N)].map((_,i)=>addD(today,i))
 const frozen=(t:Task)=>!!t.pinned||(!!o.freeze&&t.date===today)
 const keep:Task[]=[],over:Task[]=[];let liveDrop=0
 for(const t of st.tasks){if(t.state!=='todo')keep.push(t);else if(frozen(t))keep.push(t.date<today?{...t,date:today}:t);else if(t.kind==='live')liveDrop++;else if(t.date<today)over.push(t)}
 const unf=st.tasks.filter(t=>t.state==='todo'&&!frozen(t)&&t.kind!=='live').sort((a,b)=>a.date.localeCompare(b.date)),q=new Map<string,Task[]>(),pq=unf.filter(t=>t.kind==='practice')
 for(const t of unf)if(t.kind==='lecture')(q.get(t.ch!)||q.set(t.ch!,[]).get(t.ch!)!).push(t)
 const car=(o:Task):Partial<Task>=>({orig:o.orig||o.date,carried:(o.carried||0)+(o.date<today?1:0),why:o.date<today?`Carried forward from ${o.date}: unfinished, rescheduled by priority and capacity.`:'Replanned for pace and prerequisites.'})
 const rem=new Map<string,number>(),sim=new Map<string,number>()
 for(const c of st.chapters){const r=keep.filter(t=>t.state==='todo'&&t.ch===c.id).reduce((a,t)=>a+t.lec,0);rem.set(c.id,Math.max(0,c.total-c.done-r));sim.set(c.id,c.done+r)}
 const R0=[...rem.values()].reduce((a,b)=>a+b,0)
 const sm=Math.min(Math.max(S.hours,1),10)*60;let bed=hm(S.bed);if(bed<720)bed+=1440
 const f=S.low?.5:{min:.5,target:1,stretch:1.3}[S.level]
 const past=[...Array(7)].map((_,i)=>addD(today,-i-1)),act=past.filter(d=>st.tasks.some(t=>t.state==='done'&&t.date===d)).length
 const pace=act>=3?past.reduce((a,d)=>a+st.tasks.filter(t=>t.state==='done'&&t.date===d).reduce((x,t)=>x+t.lec,0),0)/7:null
 const dLeft=S.deadline?Math.max(1,Math.round((new Date(S.deadline+'T12:00').getTime()-new Date(today+'T12:00').getTime())/864e5)):0
 const subs:Subj[]=['P','M','C','B'],out:Task[]=[]
 const blocked=(c:Chapter)=>{if(c.ov||c.id==='ela')return false;const L=st.chapters.filter(x=>x.s===c.s&&x.total>0),p=L[L.indexOf(c)-1];return !!p&&sim.get(p.id)!<p.total*.7}
 let planned=0
 days.forEach((d,i)=>{
  const used=keep.filter(t=>t.date===d&&t.state!=='cancelled').reduce((a,t)=>a+(t.actual??t.min),0)
  let avail=sm-used-45;if(i===0)avail=Math.min(avail,bed-mod(now)-90-used)
  let slots=Math.floor(Math.max(0,avail)/(S.lecMin+20));slots=Math.floor(slots*(o.recovery&&i===0?.6*f:f))
  if(pace!==null&&pace<slots*.6)slots=Math.min(slots,Math.max(2,Math.round((slots+pace)/2)))
  if(dLeft)slots=Math.min(slots,Math.max(2,Math.ceil(R0/dLeft)))
  let left=slots,r=i,miss=0,first:string|undefined,n=0
  while(left>0&&miss<4){const s=subs[r++%4],L=st.chapters.filter(c=>c.s===s&&(rem.get(c.id)||0)>0),c=L.find(x=>!blocked(x))||L[0]
   if(!c){miss++;continue}miss=0;const m=Math.min(rem.get(c.id)!,s==='B'?1:2,left)
   {const o2=q.get(c.id)?.shift();out.push(o2?{...o2,...car(o2),date:d,lec:m,min:m*S.lecMin}:{id:uid(),date:d,kind:'lecture',ch:c.id,lec:m,min:m*S.lecMin,state:'todo',orig:d,why:'Planned by pace, prerequisites and sleep protection.'})};rem.set(c.id,rem.get(c.id)!-m);sim.set(c.id,sim.get(c.id)!+m);left-=m;n+=m;planned+=m;first=first||c.id}
  if(first&&n>0){const o2=pq.shift();out.push(o2?{...o2,...car(o2),date:d}:{id:uid(),date:d,kind:'practice',ch:first,lec:0,min:45,state:'todo',title:['DPP','IAT PYQ set','Active recall','Revision'][i%4],orig:d,why:'Daily practice rotation.'})}})
 for(const o2 of pq)out.push({...o2,...car(o2),date:today,why:'Carried forward: kept on today so nothing is dropped.'})
 const merged=[...q.values()].reduce((a,x)=>a+x.length,0)
 const log=[...st.log],L=(msg:string)=>log.push({t:now.getTime(),msg})
 if(o.reason)L(`${o.reason}: planned ${planned} lectures over the next 8 days; ${[...rem.values()].reduce((a,b)=>a+b,0)} allocated lectures remain beyond the plan range.`)
 if(over.length)L(`${over.length} unfinished task(s) from ${[...new Set(over.map(t=>t.date))].sort().join(', ')} (${over.reduce((a,t)=>a+t.lec,0)} lectures) were carried forward and rescheduled with their original IDs${merged?` (${merged} were merged into larger blocks; their lectures were kept)`:''}. Nothing was dropped.`)
 if(liveDrop)L(`Removed ${liveDrop} automatically scheduled live-lecture placeholder(s). Live lectures are no longer auto-planned; completed records were kept. Add live lectures manually if you want them.`)
 return{...st,tasks:[...keep,...out],plannedOn:today,log:log.slice(-300)}}
export const resetDay=(st:AppState,now:Date)=>plan8(st,now,{reason:'Reset My Day (recovery plan, sleep protected)',recovery:true})
export function completeTask(st:AppState,id:string,now:Date,actual?:number):AppState{
 const t=st.tasks.find(x=>x.id===id);if(!t||t.state==='done')return st
 let hit=false as boolean
 const chapters=st.chapters.map(c=>{if(c.id!==t.ch||t.kind!=='lecture')return c;const d=Math.min(c.total,c.done+t.lec);hit=d>=c.total&&c.done<c.total;return{...c,done:d,status:((c.status==='Backlog'||c.status==='Not Started')?'Learning':(d>=c.total&&c.status==='Learning'?'Concepts Completed':c.status)) as Status}})
 let s:AppState={...st,chapters,tasks:st.tasks.map(x=>x.id===id?{...x,state:'done' as const,date:dk(now),actual:actual??x.min}:x)}
 const ti=t.title||'',label=t.kind==='live'?(ti||'Live lecture'):t.kind==='practice'?(ti||'DPP'):`${t.lec} lecture(s)`
 s=awardXP(s,'task:'+id,t.kind==='lecture'?10*t.lec:/pyq/i.test(ti)?20:/dpp/i.test(ti)?15:10,`${label} completed`,now)
 if(hit)s=awardXP(s,'ch:'+t.ch,50,`Chapter completed: ${chapters.find(c=>c.id===t.ch)!.n}`,now)
 return s}
export function addTask(st:AppState,p:{date:string;type:string;ch?:string;lec?:number;min:number;title?:string},now=new Date()):AppState{
 if(!/^\d{4}-\d\d-\d\d$/.test(p.date))throw new Error('Choose a date')
 if(!(p.min>=5&&p.min<=600))throw new Error('Minutes must be 5–600')
 let t:Task
 if(p.type==='lecture'){const c=st.chapters.find(x=>x.id===p.ch),lec=p.lec||1,pend=st.tasks.filter(x=>x.state==='todo'&&x.ch===p.ch&&x.kind==='lecture').reduce((a,x)=>a+x.lec,0)
  if(!c||c.total<1)throw new Error('Pick a chapter with allocated lectures')
  if(!Number.isInteger(lec)||lec<1||c.done+pend+lec>c.total)throw new Error('Not enough lectures left in that chapter')
  t={id:uid(),date:p.date,kind:'lecture',ch:c.id,lec,min:p.min,state:'todo',pinned:true}}
 else if(p.type==='live')t={id:uid(),date:p.date,kind:'live',lec:0,min:p.min,state:'todo',pinned:true,title:p.title?.trim()||'Live lecture'}
 else t={id:uid(),date:p.date,kind:'practice',ch:p.ch,lec:0,min:p.min,state:'todo',pinned:true,title:p.type}
 return{...st,tasks:[...st.tasks,t],log:[...st.log,{t:now.getTime(),msg:`You added a manual task (${t.title||'lecture'}) on ${p.date}.`}]}}
/* ---------- XP, levels, rewards ---------- */
export const totalXP=(st:AppState)=>st.xp.reduce((a,x)=>a+x.amount,0)
export const xpToday=(st:AppState,day:string)=>st.xp.filter(x=>x.day===day).reduce((a,x)=>a+x.amount,0)
export const levelOf=(xp:number)=>Math.floor(Math.sqrt(xp/50))+1
export const levelStart=(l:number)=>50*(l-1)**2
export const nextMilestone=(xp:number)=>Math.min(...[(Math.floor(xp/100)+1)*100,...(xp<560?[560]:[]),...(xp<1000?[1000]:[])])
export function awardXP(st:AppState,key:string,amount:number,reason:string,now:Date):AppState{
 if(!(amount>0)||st.xp.some(x=>x.key===key))return st
 const after=totalXP(st)+amount;let s:AppState={...st,xp:[...st.xp,{key,t:now.getTime(),day:dk(now),amount,reason}]}
 const add=(id:string,title:string,desc:string,dur:number,why:string,xp:number)=>{if(!s.rewards.some(r=>r.id===id))s={...s,rewards:[...s.rewards,{id,title,desc,dur,why,xp,state:'unlocked',at:now.getTime()}]}}
 for(let m=100;m<=after;m+=100)if(m!==1000)add(`cap-${m}`,'CapCut editing reward','Edit a personal video or reel idea in CapCut — your choice of clip.',30,`You reached ${m} XP through genuine completed work.`,m)
 if(after>=560)add('m560','Photo-frame memory reward','A special session to make a photo frame or memory piece you will love.',45,'Special milestone: 560 XP.',560)
 if(after>=1000)add('m1000','Milestone reward','A special block of your choice for reaching 1,000 XP.',90,'Special milestone: 1,000 XP.',1000)
 return s}
function actXP(st:AppState,a:Act,end:number,now:Date):AppState{const min=Math.round((end-a.start-a.paused)/6e4)
 if(a.cat==='study'&&min>=10)return awardXP(st,'act:'+a.id,Math.round(20*min/60),`Focused study ${min} min`,now)
 if(a.cat==='sleep'&&min>=420)return awardXP(st,'sleep:'+dk(new Date(end)),15,'Healthy sleep (7h+)',now)
 return st}
export function claimReward(st:AppState,id:string,now:Date):AppState{const r=st.rewards.find(x=>x.id===id)
 if(!r||r.state!=='unlocked')throw new Error('Reward not available to claim');return{...st,rewards:st.rewards.map(x=>x.id===id?{...x,state:'claimed' as const,claimedAt:now.getTime(),seen:true}:x)}}
export const dismissReward=(st:AppState,id:string):AppState=>({...st,rewards:st.rewards.map(x=>x.id===id?{...x,seen:true}:x)})
export function streak(st:AppState,today:string){const d=new Set(st.xp.map(x=>x.day));let k=d.has(today)?today:addD(today,-1),n=0;while(d.has(k)){n++;k=addD(k,-1)};return n}
export function achievements(st:AppState,now:Date){const x=totalXP(st),sk=streak(st,dk(now)),lec=st.chapters.reduce((a,c)=>a+Math.min(c.done,c.total),0)
 return[['First XP',x>0],['3-day streak',sk>=3],['7-day streak',sk>=7],['25 lectures done',lec>=25],['100 lectures done',lec>=100],['First reward claimed',st.rewards.some(r=>r.state==='claimed')],['Level 3',levelOf(x)>=3],['First chapter completed',st.chapters.some(c=>c.total>0&&c.done>=c.total)]].map(([name,ok])=>({name:name as string,ok:ok as boolean}))}
/* ---------- parent sharing (only what the student switches on) ---------- */
export const SHARE_KINDS=[['study','Study summary'],['backlog','Backlog progress'],['syllabus','Syllabus progress'],['tests','Test performance'],['sleep','Sleep summary'],['screen','Screen-time reports'],['achievements','Achievements & XP']] as const
export function buildShare(st:AppState,now:Date):Record<string,unknown>{
 const today=dk(now),wk=[...Array(7)].map((_,i)=>addD(today,-i)),n=now.getTime(),b=backlogStats(st,now)
 const sub=(['P','C','M','B'] as Subj[]).map(s=>{const L=st.chapters.filter(c=>c.s===s);return{subject:SN[s],done:L.reduce((a,c)=>a+Math.min(c.done,c.total),0),total:L.reduce((a,c)=>a+c.total,0)}})
 const tt=(st.tests as any[]).filter(t=>Number.isFinite(t?.m)&&t.t>0)
 const dist=(o:any)=>['insta','reels','game','yt','other'].reduce((a,k)=>a+(+o?.[k]||0),0)
 return{study:{todayMin:studyMin(st,today,n),weekMin:wk.reduce((a,d)=>a+studyMin(st,d,n),0),weekLectures:wk.reduce((a,d)=>a+st.tasks.filter(t=>t.state==='done'&&t.date===d).reduce((q,t)=>q+t.lec,0),0)},
  backlog:{official:OFFICIAL,allocated:b.allocated,unassigned:b.unassigned,done:b.done,etaDate:b.etaDate},syllabus:sub,
  tests:{count:tt.length,averagePct:tt.length?Math.round(tt.reduce((a,t)=>a+t.m/t.t*100,0)/tt.length):null},
  sleep:wk.map(d=>({day:d,min:sleepMin(st,d,n)})),screen:wk.filter(d=>st.screen[d]).map(d=>({day:d,minutes:dist(st.screen[d])})),
  achievements:{xp:totalXP(st),level:levelOf(totalXP(st)),unlocked:achievements(st,now).filter(a=>a.ok).map(a=>a.name)}}}
export const filterShare=(d:Record<string,unknown>,share:Record<string,boolean>)=>Object.fromEntries(Object.entries(d).filter(([k])=>share[k]===true))
/* ---------- local insights (no AI) and AI context ---------- */
export function insights(st:AppState,now:Date):string[]{
 const today=dk(now),n=now.getTime(),out:string[]=[],subs=(['P','C','M','B'] as Subj[]).map(s=>{const L=st.chapters.filter(c=>c.s===s&&c.total>0),t=L.reduce((a,c)=>a+c.total,0);return{s,t,p:t?L.reduce((a,c)=>a+c.done,0)/t:1}}).sort((a,b)=>a.p-b.p)
 out.push(`Least-covered subject: ${SN[subs[0].s]} (${Math.round(subs[0].p*100)}% of its lectures done).`)
 const big=[...st.chapters].sort((a,b)=>(b.total-b.done)-(a.total-a.done))[0];if(big&&big.total-big.done>0)out.push(`Largest pending chapter: ${big.n} (${big.total-big.done} lectures).`)
 const d0=dayStart(today),d1=d0+864e5,u=minutesIn(st,d0,d1,'unconfirmed',n),ds=minutesIn(st,d0,d1,'distraction',n)
 out.push(`Today: ${studyMin(st,today,n)} min study logged${ds?`, ${ds} min of Reels/YouTube/gaming you logged`:''}${u?`, ${u} min unconfirmed (not counted as anything)`:''}.`)
 const od=st.tasks.filter(t=>t.state==='todo'&&t.date<today).length;if(od)out.push(`${od} task(s) from earlier days are waiting to be rescheduled — Reset My Day will do it.`)
 return out}
export function aiContext(st:AppState,now:Date){const today=dk(now),n=now.getTime(),b=backlogStats(st,now)
 return{date:today,backlog:{official:OFFICIAL,allocated:b.allocated,unassigned:b.unassigned,done:b.done,remaining:b.remaining,etaDate:b.etaDate},studyHoursPerDay:st.settings.hours,
  subjects:(['P','C','M','B'] as Subj[]).map(s=>{const L=st.chapters.filter(c=>c.s===s&&c.total>0);return{subject:SN[s],done:L.reduce((a,c)=>a+c.done,0),total:L.reduce((a,c)=>a+c.total,0),lowConfidence:L.filter(c=>c.conf>0&&c.conf<50).map(c=>c.n)}}),
  today:{studyMin:studyMin(st,today,n),sleepMin:sleepMin(st,today,n),tasks:st.tasks.filter(t=>t.date===today).map(t=>({kind:t.kind,title:t.title||st.chapters.find(c=>c.id===t.ch)?.n,lec:t.lec,min:t.min,state:t.state}))},
  last7Lectures:[...Array(7)].map((_,i)=>st.tasks.filter(t=>t.state==='done'&&t.date===addD(today,-i)).reduce((a,t)=>a+t.lec,0)),
  next8Days:[...Array(8)].map((_,i)=>{const d=addD(today,i);return{d,lec:st.tasks.filter(t=>t.date===d).reduce((a,t)=>a+t.lec,0)}}),xp:{total:totalXP(st),level:levelOf(totalXP(st)),streak:streak(st,today)}}}
export function moveTask(st:AppState,id:string,date:string,now=new Date()):AppState{
 const t=st.tasks.find(x=>x.id===id);if(!t||t.state==='done')throw new Error('Only pending tasks can be moved')
 if(!/^\d{4}-\d\d-\d\d$/.test(date))throw new Error('Invalid date')
 return{...st,tasks:st.tasks.map(x=>x.id===id?{...x,date,pinned:true}:x),log:[...st.log,{t:now.getTime(),msg:`You moved a task to ${date} (kept as manual).`}]}}
/* ---------- hourly check-ins ---------- */
export const inQuiet=(ts:number,S:Settings)=>{const m=mod(new Date(ts)),a=hm(S.qFrom),b=hm(S.qTo);return a<=b?m>=a&&m<b:m>=a||m<b}
const afterQuiet=(ts:number,S:Settings)=>{let x=ts;while(inQuiet(x,S)&&x<ts+864e5)x+=3e5;return x}
export const activeAct=(st:AppState)=>st.acts.find(a=>a.state!=='done')
export function startActivity(st:AppState,name:string,cat:Cat,min:number,now:Date,x:{ch?:string;taskId?:string}={}):AppState{
 if(!name.trim())throw new Error('Activity name required')
 if(!(min>=1&&min<=1440))throw new Error('Duration must be 1–1440 minutes')
 const t=now.getTime(),acts=st.acts.map(a=>({...a})),cur=acts.find(a=>a.state!=='done')
 if(cur){cur.end=cur.state==='paused'?cur.pausedAt!:Math.min(t,cur.plannedEnd);cur.state='done'}
 const lastEnd=Math.max(0,...acts.map(a=>a.end))
 if(lastEnd&&t-lastEnd>=6e4)acts.push({id:uid(),name:'Unconfirmed',cat:'unconfirmed',start:lastEnd,end:t,plannedEnd:t,state:'done',paused:0})
 const plannedEnd=t+min*6e4
 acts.push({id:uid(),name:name.trim(),cat,start:t,end:0,plannedEnd,state:'running',paused:0,...x})
 const r:AppState={...st,acts,nextCheckIn:cat==='sleep'?plannedEnd:afterQuiet(plannedEnd,st.settings),notifiedFor:null}
 return cur&&cur.cat==='sleep'?actXP(r,cur,cur.end,now):r}
export function pauseAct(st:AppState,now:Date):AppState{const a=activeAct(st);if(!a||a.state!=='running')return st
 return{...st,acts:st.acts.map(x=>x===a?{...x,state:'paused' as const,pausedAt:now.getTime()}:x),nextCheckIn:null}}
export function resumeAct(st:AppState,now:Date):AppState{const a=activeAct(st);if(!a||a.state!=='paused')return st
 const gap=now.getTime()-a.pausedAt!,pe=a.plannedEnd+gap
 return{...st,acts:st.acts.map(x=>x===a?{...x,state:'running' as const,pausedAt:undefined,paused:x.paused+gap,plannedEnd:pe}:x),nextCheckIn:a.cat==='sleep'?pe:afterQuiet(pe,st.settings),notifiedFor:null}}
/* Finish early: the user confirms the end, so end = now (never later than the planned end). Next check-in is immediate. */
export function finishEarly(st:AppState,now:Date):AppState{const a=activeAct(st);if(!a)return st
 const end=a.state==='paused'?a.pausedAt!:Math.min(now.getTime(),a.plannedEnd)
 return actXP({...st,acts:st.acts.map(x=>x===a?{...x,end,state:'done' as const}:x),nextCheckIn:now.getTime(),notifiedFor:null},a,end,now)}
export function tick(st:AppState,now:Date):{state:AppState;due:boolean;notify:boolean}{
 const t=now.getTime(),n=st.nextCheckIn;if(n===null||t<n)return{state:st,due:false,notify:false}
 const notify=st.notifiedFor!==n&&!inQuiet(t,st.settings)
 return{state:notify?{...st,notifiedFor:n}:st,due:true,notify}}
export const effEnd=(a:Act,now:number)=>a.state==='done'?a.end:a.state==='paused'?a.pausedAt!:Math.min(now,a.plannedEnd)
export function editAct(st:AppState,id:string,p:{start?:number;end?:number;name?:string;cat?:Cat}):AppState{
 const a=st.acts.find(x=>x.id===id);if(!a||a.state!=='done')throw new Error('Only finished entries can be edited')
 const s=p.start??a.start,e=p.end??a.end;if(!(e>s))throw new Error('End must be after start')
 if(st.acts.some(x=>x.id!==id&&s<(x.state==='done'?x.end:x.plannedEnd)&&e>x.start))throw new Error('That overlaps another entry')
 return{...st,acts:st.acts.map(x=>x.id===id?{...x,start:s,end:e,name:p.name??x.name,cat:p.cat??x.cat}:x)}}
export function minutesIn(st:AppState,from:number,to:number,cat:Cat,now:number){
 return Math.round(st.acts.filter(a=>a.cat===cat).reduce((m,a)=>{const s=Math.max(a.start,from),e=Math.min(effEnd(a,now),to);return m+Math.max(0,e-s-(a.start>=from&&effEnd(a,now)<=to?a.paused:0))},0)/6e4)}
export const studyMin=(st:AppState,day:string,now:number)=>minutesIn(st,dayStart(day),dayStart(addD(day,1)),'study',now)
export const sleepMin=(st:AppState,day:string,now:number)=>minutesIn(st,dayStart(addD(day,-1))+18*36e5,dayStart(day)+18*36e5,'sleep',now)
export function nextBest(st:AppState,now:Date){
 const today=dk(now),t=st.tasks.filter(x=>x.state==='todo'&&x.date<=today).sort((a,b)=>(a.kind==='live'?-1:0)-(b.kind==='live'?-1:0)||a.date.localeCompare(b.date))[0]
 if(!t)return null;const c=st.chapters.find(x=>x.id===t.ch),why:string[]=[]
 if(t.date<today)why.push('Carried over from an earlier day.');if(t.kind==='live')why.push('Fixed live lecture.')
 if(c){const sub=st.chapters.filter(x=>x.s===c.s&&x.total>0),i=sub.indexOf(c);if(sub[i+1])why.push(`Prerequisite for ${sub[i+1].n}.`)}
 why.push(`About ${t.min} minutes.`);return{t,c,why}}
export function lowStarter(st:AppState,now:Date){const today=dk(now),t=st.tasks.filter(x=>x.state==='todo'&&x.date>=today&&x.kind!=='live').sort((a,b)=>a.min-b.min||a.date.localeCompare(b.date))[0]
 const c=st.chapters.find(x=>x.id===t?.ch);return{ch:c,text:c?`Just open ${c.n} and watch or read for 10 minutes. Stopping after 10 is a win.`:'Open your notes for 10 minutes. That is enough to start.'}}
/* ---------- backups & migration ---------- */
export function validateState(x:any):AppState{
 if(!x||x.v!==1||!Array.isArray(x.chapters)||!Array.isArray(x.tasks)||!Array.isArray(x.acts)||typeof x.settings!=='object'||!Number.isFinite(x.unassigned))throw new Error('Invalid AIR 1 data')
 for(const c of x.chapters)if(typeof c?.id!=='string'||!Number.isFinite(c.total)||!Number.isFinite(c.done)||c.total<0||c.done<0)throw new Error('Invalid chapter data')
 const f=freshState(),s:AppState={...f,...x,settings:{...f.settings,...x.settings,live:false,deadline:x.settings?.deadline||f.settings.deadline}}
 if(!checkTotals(s))throw new Error(`Backlog totals must satisfy ${OFFICIAL} = allocated + unassigned`)
 return s}
export function fromLegacy(o:any):AppState{
 if(!o||!Array.isArray(o.chs))throw new Error('Not a Rank 1 Mission backup')
 const st=freshState(),by=new Map<string,Chapter>(),idOf=new Map<string,string>()
 SEED.forEach(([,id,n,,lg])=>{const c=st.chapters.find(x=>x.id===id)!;by.set(n,c);if(lg)by.set(lg,c)})
 for(const l of o.chs){if(l?.s==='U')continue;const c=by.get(String(l?.n));if(!c)continue;const n=Math.max(0,Math.floor(+l.c||0));idOf.set(String(l.n),c.id)
  if(c.total>0){c.done=Math.min(n,c.total);if(c.done>0)c.status='Learning'}else if(n>0)c.reported=n}
 if(o.tasks&&typeof o.tasks==='object')for(const[date,L]of Object.entries<any>(o.tasks))if(Array.isArray(L))for(const t of L)if(t?.st==='done')
  st.tasks.push({id:uid(),date,kind:t.type==='Lecture'?'lecture':t.type==='Live lecture'?'live':'practice',ch:idOf.get(String(t.ch)),lec:Math.max(0,+t.lec||0),min:+t.min||0,actual:+t.actual||0,state:'done'})
 const n=(v:any,d:number)=>Number.isFinite(+v)&&+v>0?+v:d
 st.settings={...st.settings,hours:Math.min(10,n(o.hours,9)),lecMin:n(o.lecMin,90),live:false,exam:typeof o.exam==='string'?o.exam:'',deadline:typeof o.deadline==='string'&&o.deadline?o.deadline:'2027-01-31'}
 st.tests=Array.isArray(o.tests)?o.tests:[];st.screen=o.screen&&typeof o.screen==='object'?o.screen:{};st.legacy={sess:o.sess,log:o.log}
 st.log.push({t:Date.now(),msg:'Imported progress from Rank 1 Mission data. Official backlog totals kept at 365 / 296 / 69; legacy chapter totals ignored.'});return st}
export const exportState=(st:AppState)=>JSON.stringify({app:'air1',exportedAt:Date.now(),state:st},null,1)
export function parseBackup(text:string):AppState{let o:any;try{o=JSON.parse(text)}catch{throw new Error('Not valid JSON')}
 if(o?.app==='air1'&&o.state)return validateState(o.state);if(Array.isArray(o?.chs))return fromLegacy(o);if(o?.v===1)return validateState(o);throw new Error('Unrecognised backup file')}

export function cancelTask(st:AppState,id:string,reason:string,now=new Date()):AppState{const t=st.tasks.find(x=>x.id===id)
 if(!t||t.state!=='todo')throw new Error('Only pending tasks can be cancelled');if(!reason.trim())throw new Error('Give a reason for cancelling')
 return{...st,tasks:st.tasks.map(x=>x.id===id?{...x,state:'cancelled' as const}:x),log:[...st.log,{t:now.getTime(),msg:`You CANCELLED a task (${t.title||t.ch||t.kind}, ${t.date}): ${reason.trim()}. Its lectures returned to the pending pool.`}]}}
export function partialTask(st:AppState,id:string,n:number,now:Date):AppState{const t=st.tasks.find(x=>x.id===id)
 if(!t||t.state!=='todo'||t.kind!=='lecture')throw new Error('Only pending lecture tasks can be part-completed');if(!Number.isInteger(n)||n<1||n>=t.lec)throw new Error(`Enter 1–${t.lec-1} lectures completed`)
 let s:AppState={...st,chapters:st.chapters.map(c=>c.id===t.ch?{...c,done:Math.min(c.total,c.done+n),status:(c.status==='Backlog'||c.status==='Not Started'?'Learning':c.status) as Status}:c),
  tasks:st.tasks.map(x=>x.id===id?{...x,lec:x.lec-n,min:Math.round(x.min*(x.lec-n)/x.lec),why:`Partly done (${n} lecture(s) completed); only the remainder is pending.`}:x)}
 return awardXP(s,`part:${id}:${t.lec}`,10*n,`${n} lecture(s) completed (part of a task)`,now)}
export function deadlineReport(st:AppState,now:Date){
 const S=st.settings,today=dk(now),b=backlogStats(st,now),f=S.low?.5:{min:.5,target:1,stretch:1.3}[S.level]
 const daysLeft=Math.max(0,Math.round((new Date(S.deadline+'T12:00').getTime()-new Date(today+'T12:00').getTime())/864e5)+1)
 const slots=Math.max(0,Math.floor(((Math.min(S.hours,10)*60-45)/(S.lecMin+20))*f)),R=b.remaining,U=b.unassigned,work=R+U,cap=slots*daysLeft
 const fin=(w:number)=>slots>0?addD(today,Math.max(0,Math.ceil(w/slots)-1)):null
 const need=daysLeft?Math.ceil(work/daysLeft):work,ratio=cap?work/cap:Infinity
 const status=work===0?'Complete':daysLeft===0?'Deadline passed':ratio>1?'At risk':ratio>.9?'Tight':'On track'
 const gap=Math.max(0,work-cap),tips:string[]=[]
 if(status==='At risk'||status==='Deadline passed'){tips.push(`Gap: about ${gap} lectures beyond current capacity (${slots}/day).`)
  const hrs=Math.ceil(((need/f)*(S.lecMin+20)+45)/60);tips.push(hrs<=10?`Option A: raise study hours to about ${hrs}h/day.`:`Option A is not realistic: it would need over 10h/day and would cost sleep.`)
  const lm=Math.floor((Math.min(S.hours,10)*60-45)/(need/f))-20;tips.push(lm>=30?`Option B: finish each lecture in about ${lm} min (e.g. faster playback) — only if you still absorb the content.`:`Option B (shorter lecture time) cannot close the gap alone.`)
  tips.push(`Option C: confirm whether all ${U} unassigned lectures are truly pending — each one removed lowers the requirement.`);tips.push(`Option D: current-capacity finish is ${fin(work)||'never'}; discuss moving the target if needed.`)}
 return{deadline:S.deadline,daysLeft,slotsPerDay:slots,capacity:cap,remainingAllocated:R,unassigned:U,workload:work,requiredPerDay:need,projectedAllocated:fin(R),projectedWithUnassigned:fin(work),paceFinish:b.etaDate,status,gap,tips,
  pctOfOfficial:Math.round(b.done/OFFICIAL*1000)/10,bySubject:(['P','C','M','B'] as Subj[]).map(x=>{const rm=st.chapters.filter(c=>c.s===x).reduce((a,c)=>a+Math.max(0,c.total-c.done),0);return{subject:SN[x],remaining:rm,perDay:daysLeft?Math.round(rm/daysLeft*10)/10:rm}})}}
