"""V358 · sample data and data consistency: every role sees sample data at once (no filter needed); the new fields are filled in
the sample set; adding, editing and removing show on every page that uses them; สร้างสื่อประชาสัมพันธ์ is gone."""
import json, re
from helpers import *

TOTAL = "()=>{const m=/ทั้งหมด\\s*([\\d,]+)\\s*ราย/.exec(document.querySelector('#main').innerText);return m?+m[1].replace(/,/g,''):-1}"
PIPE = "()=>{const b=document.querySelector('#main .list-pipe [data-hstage=\"names\"],#main .list-pipe [data-lstage=\"names\"]');return b?b.innerText.replace(/\\s+/g,' '):''}"

async def main(b):
    C = Check("v358")
    ctx, pg = await open_app(b, size=PHONE); await clean(pg)
    st = json.loads(await get_state(pg)); P = st["prospects"]
    kn = lambda x: x.get("know") or {}
    # ---- the sample set: many users, every step and status, the new fields
    C.ok(len({x["agentId"] for x in P}) >= 40 and len(P) >= 600, "sample names for most users (%d names, %d users)" % (len(P), len({x["agentId"] for x in P})))
    C.ok({x["status"] for x in P} >= {"new", "yes", "later", "no"} and {x.get("stage") for x in P if x["status"] == "yes"} >= {0, 1, 2, 3, 4}, "every status and every step of the sales path")
    C.ok(all(sum(1 for x in P if f(x)) >= 50 for f in [lambda x: kn(x).get("dob"), lambda x: kn(x).get("marital"), lambda x: kn(x).get("fam"), lambda x: kn(x).get("income"), lambda x: kn(x).get("want")]), "birthday, marital status, family, income and interests filled in on many names")
    C.ok({kn(x).get("marital") for x in P} >= {"โสด", "สมรส", "หย่าร้าง", "หม้าย"} and len({kn(x).get("income") for x in P if kn(x).get("income")}) == 6, "all marital options and all 6 income ranges appear")
    C.ok(all(kn(x)["dob"][5:] == x["care"]["bday"] for x in P if kn(x).get("dob") and (x.get("care") or {}).get("bday")), "one birthday per person (full date = the birthday reminder)")
    inc6 = ["ไม่เกิน 300,000", "300,001–500,000", "500,001–1,000,000", "1,000,001–3,000,000", "3,000,001–5,000,000", "มากกว่า 5,000,000"]
    C.ok(sum(1 for x in P if kn(x).get("famInc")) >= 50 and all(kn(x)["famInc"] in inc6 for x in P if kn(x).get("famInc")), "V359 · รายได้ครอบครัวต่อปี uses the same 6 ranges")
    C.ok(all(x.get("demo") for x in P), "every sample name is marked as sample data (can be told apart from real data)")
    C.ok(not any(t["kind"] == "social" for t in st["tasks"]), "no สร้างสื่อ tasks")
    # ---- every role sees data at once
    await nav(pg, "prospects"); n0 = await pg.evaluate(TOTAL)
    C.ok(n0 > 20 and await pg.locator("#plist .lcard").count() > 0, "agent: รายชื่อ shows names at once (%d)" % n0)
    C.ok("สร้างสื่อ" not in await text_of(pg, "body"), "agent: no สร้างสื่อ anywhere on the page")
    for r, tab in (("manager", "team"), ("tm", "team"), ("admin", None)):
        await role(pg, r, tab)
        body = await text_of(pg, "#main")
        C.ok(len(body) > 300 and "ยังไม่มี" not in body[:200] and "สร้างสื่อ" not in body, "%s: the first page shows data at once" % r)
    await role(pg, "manager", "team"); await nav(pg, "prospects"); t0 = await pg.evaluate(TOTAL)
    await role(pg, "agent")
    # ---- add: the list total, the sales path count and the UM's team list all go up by one
    pipe0 = await pg.evaluate(PIPE)
    await add_name(pg, "คุณทดสอบ ข้อมูลใหม่")
    await nav(pg, "prospects")
    C.ok(await pg.evaluate(TOTAL) == n0 + 1, "add a name: รายชื่อ total +1")
    C.ok(await pg.evaluate(PIPE) != pipe0, "add a name: the sales path count changes (%s → %s)" % (pipe0, await pg.evaluate(PIPE)))
    await role(pg, "manager", "team"); await nav(pg, "prospects")
    C.ok(await pg.evaluate(TOTAL) == t0 + 1, "add a name: the UM's team list +1")
    await role(pg, "agent")
    # ---- edit: a birthday → age in the table and on the person page; a child → table and filter count
    await nav(pg, "prospects"); await pg.click('[data-act="pfOpen"]'); await pg.wait_for_timeout(300)
    await pg.click('[data-pf="kids"][data-v="มีบุตร"]'); await pg.wait_for_timeout(200)
    k0 = int(re.sub(r"\D", "", await text_of(pg, "#pfGo")) or 0); await pg.click("#pfGo"); await pg.wait_for_timeout(300)
    await pg.click('[data-act="pfClear"]'); await pg.wait_for_timeout(200)
    await pg.fill("#pSearch", "คุณนุ่น"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('#plist .lcard .lc-btn, #plist .lcard button').click()"); await pg.wait_for_timeout(500)
    await pg.evaluate("[...document.querySelectorAll('#main button')].find(b=>/^2(\\s|$)/.test(b.innerText.trim())).click()"); await pg.wait_for_timeout(400)
    await pg.select_option('select[data-kdob="y"]', index=10); await pg.select_option('select[data-kdob="m"]', "03"); await pg.select_option('select[data-kdob="d"]', "15"); await pg.wait_for_timeout(300)
    s1 = json.loads(await get_state(pg)); nun = [x for x in s1["prospects"] if x["name"] == "คุณนุ่น ร้านขนม"][0]
    C.ok(nun["know"].get("dob") and nun["know"]["dob"][5:] == "03-15" and nun["care"]["bday"] == "03-15", "birthday saved, and the birthday reminder follows it")
    age = await pg.evaluate("()=>(document.querySelector('.kn-agecalc')||{}).innerText||''")
    C.ok(str(nun["age"]) in age, "age worked out from the birthday (%s)" % nun["age"])
    await pg.click('[data-kfam="new"]'); await pg.wait_for_timeout(400)
    C.ok(await pg.locator("dialog[open] #famAge").count() == 1, "add-member page opens", await pg.evaluate("document.querySelector('dialog[open]')?.innerText?.slice(0,200)"))
    await pg.evaluate("()=>{const r=[...document.querySelectorAll('dialog[open] input[type=radio]')].find(x=>x.value==='บุตร');r&&r.click()}")
    await pg.fill("dialog[open] input[name=name]", "น้องทดสอบ")
    await pg.fill("#famAge", "6")
    await pg.evaluate("()=>{const b=[...document.querySelectorAll('dialog[open] button')].find(x=>/บันทึก|เพิ่ม/.test(x.innerText));b&&b.click()}"); await pg.wait_for_timeout(400)
    s2 = json.loads(await get_state(pg)); nun = [x for x in s2["prospects"] if x["name"] == "คุณนุ่น ร้านขนม"][0]
    C.ok(any(m["rel"] == "บุตร" for m in nun["know"].get("fam", [])), "family member saved")
    await nav(pg, "prospects"); await pg.click('[data-act="pfOpen"]'); await pg.wait_for_timeout(300)
    await pg.click('[data-pf="kids"][data-v="มีบุตร"]'); await pg.wait_for_timeout(200)
    C.ok(int(re.sub(r"\D", "", await text_of(pg, "#pfGo")) or 0) == k0 + 1, "filter มีบุตร: one more name after adding a child (%d → +1)" % k0)
    await pg.click("#pfGo"); await pg.wait_for_timeout(300); await pg.click('[data-act="pView"][data-v="table"]'); await pg.wait_for_timeout(300)
    await pg.fill("#pSearch", "คุณนุ่น"); await pg.wait_for_timeout(300)
    row = await text_of(pg, "table.pt tbody tr")
    heads = await pg.evaluate("[...document.querySelectorAll('table.pt thead th')].map(t=>t.innerText.replace(/[↕↑↓]/g,'').trim())")
    C.ok("คุณนุ่น" in (row or "") and heads == ["ลำดับ", "ชื่อ", "สถานะปัจจุบัน", "ติดต่อล่าสุด", "ถัดไปที่ต้องทำ"], "table (V365): ลำดับ · ชื่อ · สถานะปัจจุบัน · ติดต่อล่าสุด · ถัดไปที่ต้องทำ", heads)
    ws = await pg.evaluate("[...new Set([...document.querySelectorAll('table.pt .pt-act .lc-btn')].map(b=>Math.round(b.getBoundingClientRect().width)))]")
    C.ok(len(ws) == 1, "table: every button the same width", ws)
    await pg.click('[data-act="pfClear"]'); await pg.click('[data-act="pView"][data-v="card"]'); await pg.wait_for_timeout(200)
    # ---- search finds a family member's name
    await pg.fill("#pSearch", "น้องมิว"); await pg.wait_for_timeout(300)
    C.ok("คุณบอส" in await text_of(pg, "#plist"), "search: a family member's name finds the person")
    # ---- remove: deleting the family member takes it off the filter count again
    await pg.fill("#pSearch", "คุณนุ่น"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('#plist .lcard .lc-btn, #plist .lcard button').click()"); await pg.wait_for_timeout(500)
    await pg.evaluate("[...document.querySelectorAll('#main button')].find(b=>/^2(\\s|$)/.test(b.innerText.trim())).click()"); await pg.wait_for_timeout(400)
    fid = [m for m in nun["know"]["fam"] if m["rel"] == "บุตร"][0]["id"]
    await pg.click('[data-kfam="%s"]' % fid); await pg.wait_for_timeout(300)
    await pg.click("[data-kfamdel]"); await pg.click("[data-kfamdel]"); await pg.wait_for_timeout(300)
    await nav(pg, "prospects"); await pg.click('[data-act="pfOpen"]'); await pg.wait_for_timeout(300)
    await pg.click('[data-pf="kids"][data-v="มีบุตร"]'); await pg.wait_for_timeout(200)
    C.ok(int(re.sub(r"\D", "", await text_of(pg, "#pfGo")) or 0) == k0, "remove the child: the filter count is back to %d" % k0)
    await pg.click("#pfGo"); await pg.wait_for_timeout(200); await pg.click('[data-act="pfClear"]')
    C.ok(not pg.errors, "no page errors %s" % pg.errors[:2])
    await ctx.close()
    C.done()

run(main)
