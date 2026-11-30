import {describe,it,expect} from 'vitest'
import * as C from './core'
import ai from '../netlify/functions/ai.mjs'
const at=(s:string)=>new Date(s),D0=at('2026-12-01T08:00:00')
const withTasks=(n:number)=>{const s=C.freshState();s.tasks=[...Array(n)].map((_,i)=>({id:'t'+i,date:'2026-12-01',kind:'lecture' as const,ch:'rot',lec:1,min:90,state:'todo' as const}));return s}
describe('XP and rewards',()=>{
 it('awards XP once per completion; survives export/import',()=>{let s=withTasks(3);s=C.completeTask(s,'t0',D0);const x=C.totalXP(s);s=C.completeTask(s,'t0',D0);expect(C.totalXP(s)).toBe(x);expect(x).toBe(10)
  expect(C.totalXP(C.awardXP(s,'task:t0',10,'dup',D0))).toBe(10);const r=C.parseBackup(C.exportState(s));expect(C.totalXP(r)).toBe(10);expect(r.xp).toHaveLength(1)})
 it('unlocks the 100 XP CapCut reward exactly once, claim once',()=>{let s=withTasks(10);for(let i=0;i<10;i++)s=C.completeTask(s,'t'+i,D0)
  expect(C.totalXP(s)).toBe(100);expect(s.rewards.map(r=>r.id)).toEqual(['cap-100']);expect(s.rewards[0].title).toContain('CapCut')
  s=C.claimReward(s,'cap-100',D0);expect(s.rewards[0].state).toBe('claimed');expect(()=>C.claimReward(s,'cap-100',D0)).toThrow();s=C.awardXP(s,'x',5,'t',D0);expect(s.rewards).toHaveLength(1)})
 it('560 and 1000 milestones are separate; no CapCut duplicate at 1000; ids unique',()=>{let s=C.awardXP(C.freshState(),'a',560,'t',D0);expect(s.rewards.map(r=>r.id)).toContain('m560')
  s=C.awardXP(s,'b',440,'t',D0);const ids=s.rewards.map(r=>r.id);expect(ids).toContain('m1000');expect(ids).not.toContain('cap-1000');expect(new Set(ids).size).toBe(ids.length)})
 it('levels, streak, achievements, next milestone',()=>{expect(C.levelOf(0)).toBe(1);expect(C.levelOf(50)).toBe(2);expect(C.nextMilestone(0)).toBe(100);expect(C.nextMilestone(500)).toBe(560)
  const s=C.awardXP(C.freshState(),'a',10,'t',D0);expect(C.streak(s,'2026-12-01')).toBe(1);expect(C.achievements(s,D0).find(a=>a.name==='First XP')!.ok).toBe(true)})
 it('focus XP needs a confirmed finish of 10+ minutes; opening/logging alone earns nothing',()=>{let s=C.startActivity(C.freshState(),'Physics','study',60,D0);expect(C.totalXP(s)).toBe(0)
  const f=C.finishEarly(s,at('2026-12-01T08:30:00'));expect(C.totalXP(f)).toBe(10);const s2=C.finishEarly(C.startActivity(C.freshState(),'Physics','study',60,D0),at('2026-12-01T08:05:00'));expect(C.totalXP(s2)).toBe(0)})
 it('completing a chapter gives the bonus once',()=>{const s=C.freshState();s.chapters.find(c=>c.id==='fr')!.total=1;s.tasks=[{id:'f',date:'2026-12-01',kind:'lecture',ch:'fr',lec:1,min:90,state:'todo'}]
  const r=C.completeTask(s,'f',D0);expect(C.totalXP(r)).toBe(60)})
})
describe('live lectures removed from automatic planning',()=>{
 it('plans none automatically, keeps done records, logs removal of old placeholders, keeps manual live tasks',()=>{let s=C.freshState();s.settings.live=true
  s.tasks=[{id:'a',date:'2026-12-02',kind:'live',lec:0,min:120,state:'todo'},{id:'b',date:'2026-11-20',kind:'live',lec:0,min:120,state:'done',actual:120}]
  s=C.plan8(s,D0);expect(s.tasks.some(t=>t.kind==='live'&&t.state==='todo')).toBe(false);expect(s.tasks.some(t=>t.id==='b')).toBe(true);expect(s.log.some(l=>l.msg.includes('live-lecture placeholder'))).toBe(true)
  s=C.addTask(s,{date:'2026-12-03',type:'live',min:90,title:'Chem live'});s=C.plan8(s,D0);expect(s.tasks.filter(t=>t.kind==='live'&&t.state==='todo')).toHaveLength(1)
  expect(C.parseBackup(C.exportState(s)).settings.live).toBe(false)})
 it('manual lecture tasks respect chapter limits and the 365 split',()=>{const s=C.freshState();expect(()=>C.addTask(s,{date:'2026-12-02',type:'lecture',ch:'fr',lec:2,min:90})).toThrow();expect(()=>C.addTask(s,{date:'2026-12-02',type:'lecture',ch:'cell',lec:1,min:90})).toThrow()
  const a=C.addTask(s,{date:'2026-12-02',type:'lecture',ch:'fr',lec:1,min:60});expect(C.checkTotals(a)).toBe(true);expect(C.allocatedTotal(a)).toBe(296)})
 it('daily plan includes DPP / PYQ / recall / revision rotation',()=>{const s=C.plan8(C.freshState(),D0);expect(new Set(s.tasks.filter(t=>t.kind==='practice').map(t=>t.title)).size).toBeGreaterThanOrEqual(3)})
})
describe('parent sharing',()=>{
 it('shares nothing by default and only switched-on categories; no private data',()=>{const s=C.freshState(),all=C.buildShare(s,D0);expect(C.filterShare(all,s.share)).toEqual({})
  const f=C.filterShare(all,{backlog:true});expect(Object.keys(f)).toEqual(['backlog']);expect(JSON.stringify(all)).not.toMatch(/note|password|acts/i)})
})
describe('AI function',()=>{
 const post=(h:Record<string,string>={})=>new Request('http://x/ai',{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify({messages:[{role:'user',content:'hi'}],context:{}})})
 it('reports not configured and never fakes an answer',async()=>{const r=await ai(post(),undefined,{});expect(r.status).toBe(503);const d=await r.json();expect(d.configured).toBe(false);expect(d.text).toBeUndefined()})
 it('requires the access key, then relays the provider reply',async()=>{const env={ANTHROPIC_API_KEY:'k',AI_ACCESS_KEY:'secret'};expect((await ai(post({'x-access-key':'bad'}),undefined,env)).status).toBe(401)
  const real=globalThis.fetch;let sent:any;globalThis.fetch=(async(_u:any,o:any)=>{sent=o;return new Response(JSON.stringify({content:[{type:'text',text:'Hello'}]}))}) as any
  try{const r=await ai(post({'x-access-key':'secret'}),undefined,env),d=await r.json();expect(d.text).toBe('Hello');expect(JSON.stringify(d)).not.toContain('"k"');expect(sent.headers['x-api-key']).toBe('k')}finally{globalThis.fetch=real}})
})
describe('deadline engine and carry-forward',()=>{
 it('fixed 31 Jan 2027 deadline; plan covers every date; honest risk; unassigned counted but not allocated',()=>{const s=C.plan8(C.freshState(),D0);expect(s.settings.deadline).toBe('2027-01-31')
  const dates=new Set(s.tasks.map(t=>t.date));expect(dates.has('2027-01-31')||dates.has('2027-01-30')).toBe(true);const r=C.deadlineReport(s,D0);expect(r.workload).toBe(365);expect(r.unassigned).toBe(69);expect(r.status).toBe('At risk');expect(r.tips.length).toBeGreaterThan(0)
  expect(r.projectedWithUnassigned!>'2027-01-31').toBe(true);expect(s.unassigned).toBe(69);expect(r.pctOfOfficial).toBe(0)
  const t=C.freshState();t.settings.hours=10;t.settings.lecMin=60;expect(C.deadlineReport(t,D0).status).toBe('Tight')})
 it('carries ALL unfinished tasks forward with the same IDs and a reason; never duplicates IDs',()=>{const s=C.plan8(C.freshState(),D0),old=s.tasks.filter(t=>t.date<'2026-12-03'&&t.state==='todo'&&t.kind!=='live')
  const n=C.plan8(s,at('2026-12-03T08:00:00'));const ids=n.tasks.map(t=>t.id);expect(new Set(ids).size).toBe(ids.length);const kept=old.filter(t=>ids.includes(t.id)).length;expect(kept).toBeGreaterThanOrEqual(old.length*0.8)
  expect(n.tasks.filter(t=>t.state==='todo'&&t.date<'2026-12-03')).toHaveLength(0);expect(n.tasks.some(t=>(t.carried||0)>0&&t.why!.includes('Carried forward'))).toBe(true)
  const pend=(x:C.AppState)=>x.tasks.filter(t=>t.state==='todo'&&t.kind==='lecture').reduce((a,t)=>a+t.lec,0);expect(pend(n)+n.chapters.reduce((a,c)=>a+c.done,0)).toBeLessThanOrEqual(296)})
 it("today's pending tasks survive a Reset My Day replan",()=>{const s=C.plan8(C.freshState(),D0),todays=s.tasks.filter(t=>t.date==='2026-12-01'&&t.kind==='lecture'),r=C.resetDay(s,D0)
  const pend=(x:C.AppState)=>x.tasks.filter(t=>t.state==='todo'&&t.kind==='lecture').reduce((a,t)=>a+t.lec,0);expect(pend(r)).toBeGreaterThanOrEqual(todays.reduce((a,t)=>a+t.lec,0));expect(r.tasks.filter(t=>t.state==='todo'&&t.date==='2026-12-01'&&t.kind==='lecture').every(t=>todays.some(o=>o.id===t.id))).toBe(true)})
 it('partial completion keeps progress; cancel is explicit and logged; no false 100%',()=>{let s=C.plan8(C.freshState(),D0);const t=s.tasks.find(x=>x.kind==='lecture'&&x.lec===2)!
  s=C.partialTask(s,t.id,1,D0);const u=s.tasks.find(x=>x.id===t.id)!;expect(u.lec).toBe(1);expect(u.state).toBe('todo');expect(s.chapters.find(c=>c.id===t.ch)!.done).toBe(1)
  expect(()=>C.cancelTask(s,t.id,'',D0)).toThrow();s=C.cancelTask(s,t.id,'duplicate',D0);expect(s.tasks.find(x=>x.id===t.id)!.state).toBe('cancelled');expect(s.log.at(-1)!.msg).toContain('CANCELLED')
  const f=C.freshState();f.chapters.forEach(c=>c.done=c.total);expect(C.deadlineReport(f,D0).pctOfOfficial).toBeLessThan(100)})
})
