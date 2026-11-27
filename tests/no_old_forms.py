"""V330 · V332 · รายชื่อ · ผู้มุ่งหวัง · วิเคราะห์ข้อมูล · เสนอขาย never open the old record forms.

Every way into a name at those stages in the sample data is tried: the list card, every task (today, overdue, later),
every calendar meeting ("บันทึกผล"), on a phone and an iPad. Each one must land on the new page of its stage
(#sfBox: บันทึกผลการคุย / ข้อมูลผู้มุ่งหวัง / วิเคราะห์ข้อมูล / บันทึกผลการเสนอขาย), never on #tcPage or #cfPage.

Run: python3 tests/no_old_forms.py [path/to/index.html]
"""
from helpers import *

C = Check("no_old_forms")

PEOPLE = """()=>{const A=window.__aam,S=A.S;return S.prospects.filter(p=>p.agentId===A.me().id&&!A.masked(p)&&!A.isEnded(p)&&!A.isClient(p)&&A.statusOf(p)!=='no'&&(p.listed||p.stage<=A.STG.PRESENT))
  .map(p=>({id:p.id,name:p.name,kind:p.listed?'list':p.stage===A.STG.PROSPECT?'kn':p.stage===A.STG.ANALYZE?'an':'pr'}))}"""
WHERE = """()=>({sf:(document.querySelector('#sfBox')||{}).dataset?document.querySelector('#sfBox').dataset.sfk:'',
  old:!!document.querySelector('#tcPage, #cfPage'), dlg:!!document.querySelector('dialog[open]'), view:window.__aam.current})"""


async def reset(pg):
    await pg.evaluate("()=>window.__aam.home()")
    await pg.wait_for_timeout(120)


async def sweep(b, size, label):
    ctx, pg = await open_app(b, size=size)
    await pg.goto(URL + "?aamtest#home"); await pg.wait_for_timeout(400)  # the test hook (window.__aam), as in rules.py
    people = await pg.evaluate(PEOPLE)
    C.ok(len(people) >= 5, "%s: the sample data has names at รายชื่อ · ผู้มุ่งหวัง · วิเคราะห์ข้อมูล" % label, len(people))
    kinds = {p["id"]: p["kind"] for p in people}
    bad = []
    # 1 · the list card
    for p in people:
        await reset(pg)
        await pg.evaluate("(id)=>window.__aam.openPerson(id)", p["id"]); await pg.wait_for_timeout(150)
        w = await pg.evaluate(WHERE)
        if w["old"] or w["sf"] != p["kind"]: bad.append(("list", p["name"], w))
    C.ok(not bad, "%s: every name opens on the new page of its stage from the list (%d names)" % (label, len(people)), bad[:3])
    # 2 · every task of those names
    bad = []
    tasks = await pg.evaluate("(ids)=>window.__aam.S.tasks.filter(t=>ids.includes(t.prospectId)&&t.status!=='done').map(t=>({id:t.id,kind:t.kind,pid:t.prospectId}))", list(kinds))
    for t in tasks:
        await reset(pg)
        await pg.evaluate("(id)=>{const b=document.createElement('button');b.dataset.act='doTask';b.dataset.id=id;document.body.appendChild(b);b.click();b.remove()}", t["id"]); await pg.wait_for_timeout(150)
        w = await pg.evaluate(WHERE)
        if w["old"] or (w["sf"] and w["sf"] != kinds[t["pid"]]): bad.append(("task " + t["kind"], t["pid"], w))
    C.ok(not bad, "%s: no task opens an old form (%d tasks)" % (label, len(tasks)), bad[:3])
    # 3 · every calendar meeting of those names that can be recorded
    bad = []
    evs = await pg.evaluate("(ids)=>{const A=window.__aam;return A.S.events.filter(e=>ids.includes(e.prospectId)&&e.date<=A.todayISO&&!A.evDone(e)).map(e=>({id:e.id,pid:e.prospectId}))}", list(kinds))
    for e in evs:
        await reset(pg)
        await pg.evaluate("(id)=>{const b=document.createElement('button');b.dataset.evres=id;document.body.appendChild(b);b.click();b.remove()}", e["id"]); await pg.wait_for_timeout(150)
        w = await pg.evaluate(WHERE)
        if w["old"] or w["sf"] != kinds[e["pid"]]: bad.append(("event", e["pid"], w))
    C.ok(not bad, "%s: no calendar meeting opens an old form (%d meetings)" % (label, len(evs)), bad[:3])
    # 4 · the home missions as shown: tap each card of those names
    await reset(pg)
    ids = await pg.evaluate("(ids)=>[...document.querySelectorAll('[data-act=doTask]')].map(b=>b.dataset.id).filter(id=>{const t=window.__aam.S.tasks.find(x=>x.id===id);return t&&ids.includes(t.prospectId)})", list(kinds))
    bad = []
    for i in ids:
        await reset(pg); await clean(pg)  # V363 · pages are no longer modal, so the reset really runs and its celebration shows: close it
        btn = pg.locator('[data-act="doTask"][data-id="%s"]' % i).first
        if not await btn.count(): continue
        await btn.scroll_into_view_if_needed(); await btn.click(); await pg.wait_for_timeout(200)
        w = await pg.evaluate(WHERE)
        if w["old"]: bad.append(i)
    C.ok(not bad, "%s: no card in ภารกิจวันนี้ opens an old form (%d cards)" % (label, len(ids)), bad[:3])
    C.ok(not pg.errors, "%s: no page errors" % label, pg.errors[:3])
    await ctx.close()


async def main(b):
    await sweep(b, PHONE, "phone")
    await sweep(b, (820, 1180), "ipad portrait")
    await sweep(b, TABLET_WIDE, "ipad landscape")

run(main)
C.done()
