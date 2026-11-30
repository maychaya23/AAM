"""V324 · one short form per stage, with the sales path on top.

รายชื่อ: "บันทึกผลการคุย" (3 questions; the button follows the last answer; nothing is recorded before a talk)
ผู้มุ่งหวัง: "ข้อมูลผู้มุ่งหวัง" (3 parts, the same fields as before; parts 1–2 "ถัดไป" save by themselves; part 3 moves the name on)

Run: python3 tests/stage_forms.py [path/to/index.html]
"""
from helpers import *

C = Check("stage_forms")
NAME = "ทดสอบ ฟอร์ม"


async def raw(pg, name):
    return await pg.evaluate("([k,n])=>{const S=JSON.parse(localStorage.getItem(k));const p=S.prospects.find(x=>x.name===n||x.name==='คุณ'+n);return p?{listed:!!p.listed,stage:p.stage,chance:p.chance||'',know:p.know||{},age:p.age,acts:S.acts.filter(a=>a.prospectId===p.id).map(a=>a.kind)}:null}", [STORE_KEY, name])


async def flow(b, size, label):
    ctx, pg = await open_app(b, "2026-11-02", size=size)
    await add_name(pg, NAME)
    # ---- รายชื่อ
    C.ok(await pg.locator(".sf-q").count() == 3 and not await pg.locator(".sf-panel h2").count(), "%s: 3 questions, no 'บันทึกผลการคุย' heading" % label)
    qs = await pg.evaluate("()=>[...document.querySelectorAll('.sf-q > .sf-qt')].map(x=>x.childNodes[0].textContent.trim())")
    C.ok(qs == ["1. เรื่องที่สนใจ", "2. โอกาสในการเข้าพบ", "3. ความสนใจคุยต่อ"], "%s: the 3 question titles" % label, qs)
    q1 = await pg.evaluate("()=>[...document.querySelectorAll('[data-sf=want]')].map(b=>b.dataset.v)")
    C.ok(len(q1) == 12 and q1[0] == "การลงทุน" and q1[-1] == "อื่น ๆ", "%s: question 1 has the 12 topics" % label, q1)
    C.ok(not await pg.locator(".sf-hd .chip, #main .pp-head .chips").count(), "%s: no status tag under the name" % label)
    p0 = await raw(pg, NAME)
    C.ok(p0["listed"] and not p0["acts"], "%s: nothing is recorded before a talk" % label, p0)
    C.ok(not await pg.locator(".sf-opt > i").count(), "%s: no radio circles in the option buttons" % label)
    hs = await pg.evaluate("()=>{const h=(q)=>[...document.querySelectorAll(q)].map(b=>Math.round(b.getBoundingClientRect().height));return [h('#sfBox .pf-chip'),h('#sfBox .sf-row3 .sf-opt')]}")
    C.ok(hs[1] and max(hs[1]) <= max(hs[0]) + 2 and min(hs[1]) >= min(hs[0]) - 2, "%s: buttons of questions 2–3 are the size of the chips of question 1 (V335)" % label, hs)
    tops = await pg.evaluate("()=>[...document.querySelectorAll('#sfAns .sf-opt')].map(b=>Math.round(b.getBoundingClientRect().top))")
    C.ok(len(tops) == 3 and len(set(tops)) == 1, "%s: question 3 is one row of 3 buttons" % label, tops)
    xs = await pg.evaluate("()=>[...document.querySelectorAll('.sf-q')].map(q=>Math.round(q.getBoundingClientRect().left))")
    C.ok(len(set(xs)) == 1, "%s: one column: the 3 questions start on the same line" % label, xs)
    await pg.click('[data-sf="want"][data-v="การออมเงิน"]'); await pg.click('[data-sf="want"][data-v="ลูกและการศึกษา"]')
    await pg.click('[data-sf="chance"][data-v="high"]')
    for v, txt in [("later", "บันทึก"), ("no", "ยืนยันปฏิเสธ"), ("yes", "เพิ่มผู้มุ่งหวัง")]:
        await pg.click('[data-sf="ans"][data-v="%s"]' % v)
        C.ok(await text_of(pg, ".sf-go") == txt, "%s: answer %s → button %s" % (label, v, txt), await text_of(pg, ".sf-go"))
    await pg.click('[data-sf="save"]'); await pg.wait_for_timeout(500)
    p1 = await raw(pg, NAME)
    C.ok(not p1["listed"] and p1["stage"] == 0 and p1["chance"] == "high" and p1["acts"].count("call") == 1, "%s: a prospect, chance kept, counted as 1 contact" % label, p1)
    # ---- ผู้มุ่งหวัง
    C.ok(await pg.locator(".sf-tab").count() == 3 and "ขั้น 2 จาก 6" in (await text_of(pg, ".sf-path-cap") or ""), "%s: ข้อมูลผู้มุ่งหวัง opens at once, path on step 2" % label)
    C.ok(not await pg.locator(".sf-hd .chip, #main .pp-head .chips").count(), "%s: no status tag under the name on the data form" % label)
    C.ok(await pg.get_attribute("#kn_page", "aria-required") == "true" and not await pg.locator('label[for="kn_page"] .req').count() and not await pg.get_attribute("#kn_page", "placeholder"), "%s: อายุ still required, no red * (V340), no 'ไม่บังคับ'" % label)
    C.ok([await pg.evaluate("(i)=>document.querySelectorAll('#sfBox .sf-fields > .field label')[i].innerText", i) for i in (2, 3)] == ["เบอร์โทรศัพท์", "อีเมล"] and not await pg.get_attribute("#kn_phone", "required") and not await pg.get_attribute("#kn_email", "required"), "%s: ส่วนที่ 1 has เบอร์โทรศัพท์ and อีเมล after อายุ, not required (V340)" % label)
    C.ok(await pg.evaluate("()=>document.querySelectorAll('#sfBox .sf-fields > .field label')[4].innerText") == "จังหวัด" and await pg.locator("#kn_prov option").count() == 78 and not await pg.get_attribute("#kn_prov", "required"), "%s: ส่วนที่ 1 has จังหวัด (77, not required) after อีเมล (V342)" % label)
    await pg.select_option("#kn_prov", "เชียงใหม่"); await pg.wait_for_timeout(200)
    C.ok((await raw(pg, NAME)).get("know", {}).get("prov") == "เชียงใหม่", "%s: จังหวัด is saved" % label)
    xs = await pg.evaluate("()=>[...document.querySelectorAll('#sfKnSec .kn-f')].slice(0,4).map(q=>Math.round(q.getBoundingClientRect().left))")
    wide = await pg.evaluate("innerWidth") >= 720  # V356 · fields by device: phone one column · tablet/computer two columns
    C.ok(len(set(xs)) == (2 if wide else 1), "%s: data form columns fit the device (%s)" % (label, "2 columns" if wide else "1 column"), xs)
    await pg.click('[data-sf="next"]'); await pg.wait_for_timeout(300)
    C.ok((await text_of(pg, "#sfKnSec h2") or "") == "ข้อมูลทั่วไป" and await pg.locator("#kn_page_err").count() == 1, "%s: no age → ถัดไป stays on part 1 and says why" % label, await text_of(pg, "#kn_page_err"))
    await pg.click('[data-sf="tab"][data-v="2"]'); await pg.wait_for_timeout(200)
    C.ok((await text_of(pg, "#sfKnSec h2") or "") == "ข้อมูลทั่วไป", "%s: no age → the tabs do not leave part 1 either" % label)
    await pg.fill("#kn_page", "45"); await pg.click('[data-kn="sex"][data-v="หญิง"]'); await pg.wait_for_timeout(200)
    C.ok(not await pg.locator("#kn_page_err").count(), "%s: the age message goes once the age is in" % label)
    C.ok(await text_of(pg, ".sf-go") == "ถัดไป" and await text_of(pg, "#sfKnFoot .sj-back") == "ย้อนกลับ", "%s: part 1: ย้อนกลับ left, ถัดไป right" % label)
    await pg.click('[data-sf="next"]'); await pg.wait_for_timeout(300)
    p2 = await raw(pg, NAME)
    C.ok(p2["age"] == 45 and p2["know"].get("sex") == "หญิง" and (await text_of(pg, "#sfKnSec h2") or "") == "เข้าใจความต้องการ", "%s: ถัดไป saved part 1 and opened part 2" % label, p2)
    C.ok("การออมเงิน · ลูกและการศึกษา" in (await text_of(pg, ".sf-topics") or ""), "%s: part 2 shows the interests from the talk" % label, await text_of(pg, ".sf-topics"))
    C.ok(await text_of(pg, 'label[for="kn_special"]') == "บันทึกเพิ่มเติม", "%s: เรื่องที่สนใจเป็นพิเศษ is now บันทึกเพิ่มเติม" % label, await text_of(pg, 'label[for="kn_special"]'))
    await pg.click('[data-sf="back"]'); await pg.wait_for_timeout(200)
    C.ok((await text_of(pg, "#sfKnSec h2") or "") == "ข้อมูลทั่วไป", "%s: ย้อนกลับ on part 2 opens part 1" % label)
    await pg.click('[data-sf="next"]'); await pg.wait_for_timeout(200)
    # no policy → nothing to fill in part 3
    await pg.click('[data-kn="hasLife"][data-v="ไม่มี"]'); await pg.wait_for_timeout(150)
    await pg.click('[data-sf="next"]'); await pg.wait_for_timeout(300)
    C.ok((await text_of(pg, "#sfKnSec h2") or "") == "ข้อมูลประกอบการวางแผน" and not await pg.locator(".sf-pols").count(), "%s: part 2 'ไม่มี' → no policy rows in part 3" % label)
    C.ok("ไม่บังคับ" not in (await text_of(pg, "#sfKnSec") or ""), "%s: part 3 has no 'ไม่บังคับ' line" % label)
    # has a policy → typed in on the page, more than one
    await pg.click('[data-sf="tab"][data-v="1"]'); await pg.click('[data-kn="hasLife"][data-v="มี"]'); await pg.click('[data-sf="tab"][data-v="2"]'); await pg.wait_for_timeout(300)
    labels = await pg.evaluate("()=>[...document.querySelectorAll('.sf-pol label')].map(x=>x.textContent.trim())")
    C.ok(labels == ["บริษัทประกัน", "ประเภทประกัน", "ทุนประกัน (บาท)", "เบี้ยประกันต่อปี (บาท)"], "%s: part 2 'มี' → a policy row with 4 boxes, on the page" % label, labels)
    C.ok(not await pg.locator("dialog[open]").count(), "%s: no other form opens" % label)
    await pg.fill("#pol_co0", "บริษัท ก"); await pg.select_option("#pol_type0", "สุขภาพ"); await pg.fill("#pol_sum0", "500000"); await pg.fill("#pol_prem0", "18000")
    C.ok((await text_of(pg, '[data-sfc="2"]') or "").startswith("1/"), "%s: the part-3 count goes up as a policy is typed in" % label, await text_of(pg, '[data-sfc="2"]'))
    await pg.click('[data-sf="poladd"]'); await pg.wait_for_timeout(200)
    await pg.fill("#pol_prem1", "6000"); await pg.click('[data-sf="poladd"]'); await pg.wait_for_timeout(200)
    C.ok(await pg.locator(".sf-pol").count() == 3, "%s: + เพิ่มกรมธรรม์อีก adds a row" % label)
    cols = await pg.evaluate("()=>{const g=document.querySelector('.sf-pol-g');return [...g.children].map(c=>Math.round(c.getBoundingClientRect().left))}")
    wide = size[0] >= 700
    C.ok((len(set(cols)) == 2 and cols[0] == cols[2] and cols[1] == cols[3]) if wide else len(set(cols)) == 1, "%s: policy boxes in %s" % (label, "2 columns: บริษัท | ประเภท · ทุน | เบี้ย" if wide else "1 column"), cols)
    hs = await pg.evaluate("()=>[...document.querySelectorAll('.sf-pol')][0].querySelectorAll('input,select').length&&[...[...document.querySelectorAll('.sf-pol')][0].querySelectorAll('input,select')].map(x=>Math.round(x.getBoundingClientRect().height))")
    C.ok(len(set(hs)) == 1, "%s: the 4 boxes are the same height" % label, hs)
    C.ok(await pg.locator(".sf-pol-del").count() == 3, "%s: each policy can be deleted once there is more than one" % label)
    C.ok(await pg.input_value("#pol_sum0") == "500,000", "%s: amounts get thousand separators" % label, await pg.input_value("#pol_sum0"))
    C.ok(await text_of(pg, ".sf-go") == "ถัดไป", "%s: part 3 button is ถัดไป" % label, await text_of(pg, ".sf-go"))
    await pg.click('[data-sf="done"]'); await pg.wait_for_timeout(500)
    p3 = await raw(pg, NAME)
    pols = p3["know"].get("pols") or []
    C.ok(len(pols) == 2 and pols[0]["co"] == "บริษัท ก" and pols[0]["type"] == "สุขภาพ" and pols[0]["sum"] == 500000 and pols[0]["prem"] == 18000 and pols[1]["prem"] == 6000, "%s: 2 filled policies saved, the empty row is not" % label, pols)
    C.ok(p3["stage"] == 1, "%s: part 3 ถัดไป moves the name to วิเคราะห์ข้อมูล" % label, p3["stage"])
    # ---- วิเคราะห์ข้อมูล
    C.ok("ขั้น 3 จาก 6" in (await text_of(pg, ".sf-path-cap") or "") and await pg.locator('#sfRecs').count() == 1 and not await pg.locator('[data-sf="anshow"]').count(), "%s: analysis page: the results show straight away (V334)" % label)
    C.ok(await pg.locator("#sfRecs").count() == 1 and not await pg.locator("#nowCard").count(), "%s: ดูผลการแนะนำ shows the results on the same page" % label)
    C.ok(await text_of(pg, ".sf-an .sf-go") == "ถัดไป", "%s: analysis page: ย้อนกลับ / ถัดไป" % label)
    await pg.click('[data-sf="ango"]'); await pg.wait_for_timeout(400)
    C.ok(await pg.locator('#sfBox[data-sfk="pr"] .sf-plan').count() >= 1, "%s: ถัดไป opens บันทึกผลการเสนอขาย (ขั้นเสนอขาย)" % label)
    C.ok((await text_of(pg, ".sf-pr .sf-qt") or "") == "แผนที่นำเสนอ" and "A" in (await text_of(pg, ".sf-plan .sf-pl") or ""), "%s: แผนที่นำเสนอ · แผน A (V367 · no number)" % label)
    C.ok(await pg.evaluate("()=>{const b=document.querySelector('[data-sf=pradd]'),c=document.querySelector('.sf-plans');return !b||(c.contains(b)&&b===c.lastElementChild)}"), "%s: + เพิ่มแผน is the last tile of the list of plans" % label)
    C.ok(await pg.locator(".sf-wait .sf-opt").count() == 3 and not await pg.locator('[data-sf="prrep"], .sf-out').count(), "%s: V367 · no result buttons: เลือกแผนนี้ on the cards + 3 buttons when not picked" % label)
    while await pg.locator(".sf-plan").count() < 2:
        await pg.click('[data-sf="pradd"]'); await pg.wait_for_timeout(150)
        await pg.click('.sf-sheet [data-sf="pecat"][data-v="health"]'); await pg.wait_for_timeout(100)
        await pg.locator('.sf-sheet [data-sf="pepick"]').first.click(); await pg.click('[data-sf="pesave"]'); await pg.wait_for_timeout(150)
    C.ok(await pg.locator(".sf-plan").count() >= 2 and await pg.locator('[data-sf="prdel"]').count() >= 2 and await pg.locator('[data-sf="pragree"]').count() >= 2, "%s: + เพิ่มแผน adds a plan without answering the first, each with เลือกแผนนี้ and deletable" % label)
    await pg.click('[data-sf="prout"][data-v="no"]'); await pg.wait_for_timeout(150)
    C.ok(await text_of(pg, ".sf-go") == "ยืนยันปฏิเสธ" and await pg.locator(".sf-go[disabled]").count() == 1, "%s: all ไม่เอา: ยืนยันปฏิเสธ waits for a reason" % label)
    w = await pg.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1")
    C.ok(w, "%s: presentation form fits the width" % label)
    await pg.click('[data-sf="prback"]'); await pg.wait_for_timeout(300)
    # a prospect opens on its data form from the list, and from a task
    await add_name(pg, "ทดสอบ สอง"); await pg.click('[data-sf="ans"][data-v="yes"]'); await pg.click('[data-sf="save"]'); await pg.wait_for_timeout(400)
    await person(pg, "ทดสอบ สอง")
    C.ok(await pg.locator(".sf-tab").count() == 3 and not await pg.locator(".sf-ok").count(), "%s: from the list a prospect opens on the data form" % label)
    C.ok(not await pg.locator("#main .pp-top, #main .pp-hist, [data-sf=page]").count(), "%s: data form: nothing on top" % label)
    await pg.click('[data-sf="back"]'); await pg.wait_for_timeout(400)
    C.ok(await pg.locator("#plist").count() == 1, "%s: ย้อนกลับ on part 1 goes back to the list" % label)
    # V325 · a declined name's card is view only
    await add_name(pg, "ทดสอบ สาม")
    C.ok(await text_of(pg, ".pp-name") == "คุณทดสอบ สาม", "%s: a new name is saved with คุณ in front" % label, await text_of(pg, ".pp-name"))
    await pg.click('[data-sf="ans"][data-v="no"]'); await pg.click('#sfWhy [data-sf="why"] >> nth=0'); await pg.click('[data-sf="save"]'); await pg.wait_for_timeout(400)
    await nav(pg, "prospects"); await pg.fill("#pSearch", "ทดสอบ สาม"); await pg.wait_for_timeout(400)
    await pg.click(".lcard.is-no"); await pg.wait_for_timeout(300)
    C.ok(await pg.locator(".lcard.is-no").count() == 1 and not await pg.locator(".lcard.is-no button, .lcard.is-no [data-open]").count() and not await pg.locator("#nowCard").count(), "%s: a declined card has nothing to tap and opens nothing" % label)
    C.ok(not pg.errors, "%s: no page errors" % label, pg.errors[:3])
    await ctx.close()


async def main(b):
    await flow(b, PHONE, "phone")
    await flow(b, TABLET_WIDE, "tablet")
    await flow(b, (820, 1180), "ipad portrait")

run(main)
C.done()
