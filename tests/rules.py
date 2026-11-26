"""Sales-path rules and Planner figures, called directly (no clicking).
Run: python3 rules.py [path/to/index.html]          → compare with rules_snapshot.json
     python3 rules.py [path] --update               → write the snapshot (only when a rule change is intended)
The page is opened with ?aamtest so it exposes window.__aam; the clock is fixed at 2 Nov 2026 10:00 (Bangkok)."""
import asyncio, sys, json, os
from playwright.async_api import async_playwright
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
PATH = ARGS[0] if ARGS else os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "dist", "index.html")
SNAP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "rules_snapshot.json")
FAKE = """(()=>{const T=new Date('2026-11-02T10:00:00+07:00').getTime();const R=Date;const off=T-R.now();class D extends R{constructor(...a){if(a.length)super(...a);else super(R.now()+off);}static now(){return R.now()+off;}}window.Date=D;})()"""

# every scenario starts from fresh sample data; it returns a plain picture of what the rule produced (no random ids)
JS_LIB = r"""
window.__pick = (f) => __aam.S.prospects.find((p) => p.agentId === __aam.S.me && f(p)) || __aam.S.prospects.find(f);
window.__pic = (p) => {
  const A = __aam, S = A.S, id = p.id;
  const tasks = S.tasks.filter((t) => t.prospectId === id && t.status !== "done").map((t) => [t.date, t.kind, t.reason || t.title || ""]).sort();
  const evs = S.events.filter((e) => e.prospectId === id && e.date >= A.todayISO).map((e) => [e.date, e.time, e.type]).sort();
  const last = S.acts.filter((a) => a.prospectId === id).slice(-1)[0] || {};
  return { listed: !!p.listed, stage: p.stage, ended: A.isEnded(p), status: p.status || "", hist: (p.history || []).map((h) => h.st), agreed: !!p.agreed,
    noAnswer: p.noAnswer || 0, later: p.laterCount || 0, offers: A.offersOf(p).map((o) => [o.round, o.reply]), tasks, evs,
    act: [last.kind || "", (last.result || "").replace(/\s+/g, " "), last.note || ""] };
};
"""
SCEN = {
 "listed_greet_interested": "p=__pick(x=>x.listed); r=__aam.recordContact(p,{reach:'talked',out:'yes',nx:'keep',picks:[],offers:[],note:'n1',date:'2026-11-03',time:'10:00'}); return [r,__pic(p)]",
 # V284 · "คุยเรื่องความต้องการแล้ว" is no longer a choice: a prospect reaches วิเคราะห์ข้อมูล by 3 answers in part 2 (เข้าใจความต้องการ)
 "prospect_needs_done": "p=__pick(x=>!x.listed&&!__aam.isEnded(x)&&x.stage===0); const opts=__aam.nextOpts(p).map(o=>o.k); const k=p.know||(p.know={}); k.hasLife='yes'; k.want=['เกษียณ']; k.special='วางแผนเกษียณ'; __aam.stageByNeeds(p); return [opts,__pic(p)]",
 "prospect_meet": "p=__pick(x=>!x.listed&&!__aam.isEnded(x)&&x.stage===0); r=__aam.recordContact(p,{reach:'talked',out:'yes',nx:'meet',picks:[],offers:[],note:'',date:'2026-11-05',time:'14:00'}); return [r,__pic(p)]",
 "analysis_present_think": "p=__pick(x=>!x.listed&&!__aam.isEnded(x)&&x.stage===1); r=__aam.recordContact(p,{reach:'talked',out:'yes',nx:'presented',picks:[],offers:[{cat:'health',plan:'A',premium:20000,reply:'think'}],note:'',date:'2026-11-03',time:'10:00',journey:true}); return [r,__pic(p)]",
 "analysis_present_yes_skips": "p=__pick(x=>!x.listed&&!__aam.isEnded(x)&&x.stage===1); r=__aam.recordContact(p,{reach:'talked',out:'yes',nx:'presented',picks:[],offers:[{cat:'health',plan:'A',premium:20000,reply:'yes'}],note:'',date:'2026-11-03',time:'10:00',journey:true}); return [r,__pic(p)]",
 "present_think": "p=__pick(x=>!x.listed&&!__aam.isEnded(x)&&x.stage===2); r=__aam.recordContact(p,{reach:'talked',out:'yes',nx:'think',picks:[],offers:[],note:'',date:'2026-11-06',time:'10:00'}); return [r,__pic(p)]",
 "present_again": "p=__pick(x=>!x.listed&&!__aam.isEnded(x)&&x.stage===2); r=__aam.recordContact(p,{reach:'talked',out:'yes',nx:'again',picks:[],offers:[],note:'',date:'2026-11-06',time:'15:00'}); return [r,__pic(p)]",
 "present_agree": "p=__pick(x=>!x.listed&&!__aam.isEnded(x)&&x.stage===2&&__aam.offersOf(x).length); o=__aam.offersOf(p).slice(-1)[0]; r=__aam.recordContact(p,{reach:'talked',out:'yes',nx:'agree',pick:o.id,picks:[],offers:[],note:'',date:'2026-11-03',time:'10:00'}); return [r,__pic(p)]",
 "busy": "p=__pick(x=>!x.listed&&!__aam.isEnded(x)&&x.stage===2); r=__aam.recordContact(p,{reach:'busy',picks:[],offers:[],note:'',date:'2026-11-04',time:'10:00'}); return [r,__pic(p)]",
 "noanswer": "p=__pick(x=>!x.listed&&!__aam.isEnded(x)&&x.stage===0); r=__aam.recordContact(p,{reach:'noanswer',picks:[],offers:[],note:'',date:'2026-11-04',time:'10:00'}); return [r,__pic(p)]",
 "later_three_times_ends": "p=__pick(x=>!x.listed&&!__aam.isEnded(x)&&x.stage===0); out=[]; for(let i=0;i<3;i++){ out.push(__aam.recordContact(p,{reach:'talked',out:'later',months:1,picks:[],offers:[],note:'',date:'2026-11-04',time:'10:00'})); } return [out,__pic(p)]",
 "refuse": "p=__pick(x=>!x.listed&&!__aam.isEnded(x)&&x.stage===1); r=__aam.recordContact(p,{reach:'talked',out:'no',picks:['ไม่มีงบ'],offers:[],note:'',date:'2026-11-04',time:'10:00'}); return [r,__pic(p)]",
 "one_followup_per_person": "p=__pick(x=>!x.listed&&!__aam.isEnded(x)&&x.stage===0); __aam.upsertFollow(p,'2026-11-05','','a'); __aam.upsertFollow(p,'2026-11-09','','b'); return __pic(p).tasks.filter(t=>t[0]>'2026-11-02')",
 "purge_declined_after_30_days": "p=__pick(x=>!x.listed&&!__aam.isEnded(x)&&x.stage===1); __aam.recordContact(p,{reach:'talked',out:'no',picks:[],offers:[],note:'',date:'',time:''}); p.history[p.history.length-1].start='2026-10-02'; const id=p.id, acts=__aam.S.acts.filter(a=>a.prospectId===id).length; __aam.purgeDeclined(); return {gone:!__aam.findP(id), actsKept:__aam.S.acts.filter(a=>a.prospectId===id).length===acts, tasks:__aam.S.tasks.filter(t=>t.prospectId===id).length, events:__aam.S.events.filter(e=>e.prospectId===id).length}",
 "purge_keeps_recent": "p=__pick(x=>!x.listed&&!__aam.isEnded(x)&&x.stage===1); __aam.recordContact(p,{reach:'talked',out:'no',picks:[],offers:[],note:'',date:'',time:''}); p.history[p.history.length-1].start='2026-10-10'; __aam.purgeDeclined(); return {kept:!!__aam.findP(p.id), purgeAt:__aam.purgeAt(p)}",
 "planner_chain": "const S=__aam.S; return Object.keys(S.plans).sort().map(id=>[id,__aam.chainOf(id,500000),__aam.chainOf(id,1200000)])",
 "planner_goals": "const S=__aam.S; return Object.keys(S.plans).sort().map(id=>[id,__aam.goalsOf(id).map(g=>{const r=__aam.goalPlan(id,g); return {g:g.id,have:r.have,gap:r.gap,total:r.total,wd:r.wd,perDay:r.perDay,level:r.level,months:r.months.map(m=>[m.mk,m.fyp,m.closes,m.presents,m.appts,m.contacts,m.newp])}})])",
}
async def main():
  out, errs = {}, []
  async with async_playwright() as pw:
    b = await pw.chromium.launch(); ctx = await b.new_context(viewport={"width": 390, "height": 844})
    await ctx.add_init_script(FAKE); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    for name, body in SCEN.items():
      await pg.goto("file://" + PATH + "?aamtest"); await pg.wait_for_timeout(300)
      await pg.evaluate("(()=>{const b=document.createElement('button');b.setAttribute('data-reset','');document.body.appendChild(b);b.click()})()"); await pg.wait_for_timeout(500)
      await pg.evaluate("(()=>{" + JS_LIB + "; return 1})()")
      try: out[name] = await pg.evaluate("() => { let p, o, r, out; " + body + " }")
      except Exception as e: out[name] = "ERROR " + str(e).split("\n")[0]
    await b.close()
  if "--update" in sys.argv:
    json.dump(out, open(SNAP, "w", encoding="utf-8"), ensure_ascii=False, indent=1); print("snapshot written:", len(out), "scenarios"); return
  ref = json.load(open(SNAP, encoding="utf-8")); bad = [k for k in SCEN if json.dumps(out.get(k), ensure_ascii=False, sort_keys=True) != json.dumps(ref.get(k), ensure_ascii=False, sort_keys=True)]
  for k in bad: print("CHANGED", k, "\n  was:", json.dumps(ref.get(k), ensure_ascii=False)[:600], "\n  now:", json.dumps(out.get(k), ensure_ascii=False)[:600])
  if errs: print("JS errors:", errs[:3])
  print("rules:", len(SCEN), "scenarios ·", "PASS" if not bad and not errs else "FAIL (%d changed)" % len(bad))
  sys.exit(1 if bad or errs else 0)
asyncio.run(main())
