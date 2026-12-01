"""V361 · เครื่องมือชวนคุย: the hub of 3 tools · สำรวจความคิดเห็นด้านประกันชีวิต (run, save & carry on, analysis from the answers,
history per person, the agent's own questionnaires, copy, add / edit / delete / reorder questions, Admin's company questionnaires,
rights) · เทคนิคการขาย is disabled · back buttons and the logo. สำรวจ 4 บัญชีชีวิต is covered by life_check, lw_parts and lw_link."""
import json
from helpers import *

ST = "()=>JSON.parse(localStorage.getItem('aam-state-v32'))"
async def S(pg): return await pg.evaluate(ST)
async def sv(pg, k, v=None, i=0):
    sel = '[data-sv="%s"]' % k + ('[data-v="%s"]' % v if v is not None else "")
    await pg.locator(sel).nth(i).click(); await pg.wait_for_timeout(180)

async def main(b):
    C = Check("v361")
    for size in (PHONE, TABLET, TABLET_WIDE):
        tag = "%dx%d" % size
        ctx, pg = await open_app(b, size=size); await clean(pg)
        await nav(pg, "script")
        tools = await pg.evaluate("[...document.querySelectorAll('.sc-tool')].map(e=>[e.tagName,e.querySelector('b').innerText,e.getAttribute('aria-disabled')])")
        C.ok([t[1] for t in tools] == ["สำรวจความคิดเห็นด้านประกันชีวิต", "สำรวจ 4 บัญชีชีวิต", "เทคนิคการขาย"], "%s: the hub shows the 3 tools" % tag, tools)
        C.ok(tools[2][0] == "DIV" and tools[2][2] == "true" and "เร็ว ๆ นี้" in await text_of(pg, ".sc-tool.is-soon"), "%s: เทคนิคการขาย is disabled · เร็ว ๆ นี้" % tag)
        h0 = await pg.evaluate("document.querySelector('#main').innerHTML"); await pg.click(".sc-tool.is-soon", force=True); await pg.wait_for_timeout(200)
        C.ok(await pg.evaluate("document.querySelector('#main').innerHTML") == h0, "%s: tapping เทคนิคการขาย does nothing" % tag)
        C.ok(await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), "%s: no sideways scroll on the hub" % tag)
        # 4 accounts: in and back
        await pg.click('[data-sc="lw"]'); await pg.wait_for_timeout(200)
        C.ok(await pg.locator(".lw-card").count() == 1, "%s: สำรวจ 4 บัญชีชีวิต opens its card" % tag)
        C.ok(not await pg.locator(".sc-page .sj-back").count() and await pg.locator(".sc-page > .sc-back").count() == 1, "%s: V370 · no ย้อนกลับ button under the card · ‹ เครื่องมือชวนคุย on top" % tag)
        await pg.click('[data-sc="hub"]'); await pg.wait_for_timeout(200)
        C.ok(await pg.locator(".sc-hub").count() == 1, "%s: ‹ เครื่องมือชวนคุย from 4 accounts → the hub" % tag)
        if size != PHONE: await ctx.close(); continue
        # ---- V370 · the tool opens on question 1 · who is optional (chips + search) · drafts on a bar · the questionnaires one tap away
        await pg.click('[data-sc="opin"]'); await pg.wait_for_timeout(200)
        body = await text_of(pg, "#main")
        C.ok(await text_of(pg, ".sv-prog") == "ข้อ 1 จาก 10" and "คุยกับใคร" in body and "ไม่บังคับ" in body, "V370 · the tool opens on question 1 with คุยกับใคร (optional)", body[:200])
        C.ok("ผลสำรวจล่าสุด" not in body and "ทำค้างไว้ 1 รายการ" in body and not await pg.locator('[data-sv="start"]').count() and not await pg.locator(".sj-back", has_text="ย้อนกลับ").filter(has=pg.locator('[data-sv="hub"]')).count(), "V370 · no เริ่มสำรวจ / ผลสำรวจล่าสุด · the draft is a bar")
        C.ok(await pg.locator(".sv-chip").count() == 3 and await pg.locator("#svSid option").count() == 3 and await pg.locator('.sc-back[data-sc="hub"]').count() == 1, "V370 · 3 recent names · the questionnaire is a select · ‹ เครื่องมือชวนคุย on top")
        n0 = len((await S(pg))["surveyRes"])
        await sv(pg, "lib"); body = await text_of(pg, "#main")
        C.ok("แบบสำรวจของบริษัท" in body and "ครอบครัวมือใหม่" in body, "จัดการแบบสำรวจ: company and own questionnaires")
        C.ok(await pg.locator('.sv-srow [data-sv="edit"]').count() == 1 and await pg.locator('.sv-srow [data-sv="copy"]').count() == 2, "rights: company questionnaires have no แก้ไข (only ดูคำถาม / คัดลอก); the agent's own has แก้ไข")
        await pg.evaluate("()=>{const b=document.createElement('button');b.dataset.sv='edit';b.dataset.id='svstd';document.querySelector('#main').appendChild(b);b.click()}"); await pg.wait_for_timeout(200)
        C.ok(await pg.locator("#svTitle").count() == 0, "rights: a company questionnaire cannot be opened for editing by an agent")
        await sv(pg, "home"); C.ok(await text_of(pg, ".sv-prog") == "ข้อ 1 จาก 10", "‹ สำรวจความคิดเห็น → back to question 1")
        # ---- carry on the draft (คุณนุ่น stopped at 4)
        await sv(pg, "resume"); C.ok((await text_of(pg, ".sv-prog")) == "ข้อ 4 จาก 10" and "คุณนุ่น" in await text_of(pg, ".sv-picked"), "the draft bar carries on where it stopped, with its person")
        await sv(pg, "ans", "ยังไม่พร้อม"); await sv(pg, "next"); await sv(pg, "later")
        st = await S(pg); r = [x for x in st["surveyRes"] if x["status"] == "draft"][0]
        C.ok(r["ans"]["q4"] == "ยังไม่พร้อม" and r["cur"] == 4 and len(st["surveyRes"]) == n0, "บันทึกไว้ทำต่อ keeps the answers and the place · opening the tool saved nothing")
        # ---- a new survey: the agent's own questionnaire · a person found by search · one / multi / text → result
        await pg.select_option("#svSid", "svmine1"); await pg.wait_for_timeout(200)
        C.ok("ข้อ 1 จาก 6" == await text_of(pg, ".sv-prog"), "the agent's own questionnaire runs (6 questions)")
        await pg.fill("#svQ", "พี่ต้อม"); await pg.wait_for_timeout(200)
        await pg.click('#svWho [data-sv="pickWho"]'); await pg.wait_for_timeout(200)
        C.ok("พี่ต้อม" in await text_of(pg, ".sv-picked") and len((await S(pg))["surveyRes"]) == n0, "V370 · the picked person shows on top · still nothing saved")
        await sv(pg, "unwho"); C.ok(not await pg.locator(".sv-picked").count() and await pg.locator(".sv-chip").count() == 3, "V370 · × clears the person")
        await pg.fill("#svQ", "พี่ต้อม"); await pg.wait_for_timeout(200); await pg.click('#svWho [data-sv="pickWho"]'); await pg.wait_for_timeout(200)
        await sv(pg, "ans", "ไม่ค่อยเชื่อมั่น"); C.ok(len((await S(pg))["surveyRes"]) == n0 + 1, "V370 · the first answer saves it")
        await sv(pg, "next")
        await sv(pg, "ans", "ยังไม่มี"); await sv(pg, "next")
        await sv(pg, "ans", "บุตร"); await sv(pg, "ans", "หนี้บ้าน / คอนโด")
        C.ok(await pg.locator('[data-sv="ans"][aria-pressed="true"]').count() == 2, "เลือกได้หลายข้อ keeps 2 answers")
        await sv(pg, "next"); await sv(pg, "ans", "เพื่อการศึกษา"); await sv(pg, "next")
        await pg.fill("#svText", "ลูกชาย 6 ขวบ โทร 0812345678"); await sv(pg, "next")
        await sv(pg, "ans", "ทุนการศึกษา"); await sv(pg, "next")
        C.ok(await text_of(pg, "#main h1") == "ผลสรุปการสำรวจ", "the last ถัดไป shows the result")
        res = await text_of(pg, "#main")
        C.ok("คุ้มครองชีวิต" in res and "เพื่อการศึกษา" in res and "“ยังไม่มี”" in res and "“ทุนการศึกษา”" in res, "the result quotes the answers given")
        C.ok("ยังไม่เชื่อมั่น" in res and "หนี้บ้าน" in res, "topics to talk about come from the answers")
        st = await S(pg); r = [x for x in st["surveyRes"] if x["title"] == "ครอบครัวมือใหม่" and x["status"] == "done"][-1]
        C.ok("0812345678" not in json.dumps(r, ensure_ascii=False) and "ไม่บันทึก" in r["ans"]["mq5"], "a phone number typed in a text answer is not saved")
        # ---- V370 · no one picked: the last question asks whose result it is → one of the agent's names (too few answers → no recommendation)
        await sv(pg, "resBack"); await pg.select_option("#svSid", "svstd"); await pg.wait_for_timeout(200)
        await sv(pg, "ans", "จำเป็น ควรมีติดตัว")
        for i in range(9): await sv(pg, "next")
        C.ok(await text_of(pg, '[data-sv="next"]') == "บันทึกผล", "V370 · no person yet: the last button is บันทึกผล")
        await sv(pg, "next"); C.ok(await text_of(pg, "#main h1") == "บันทึกผลนี้ให้ใคร", "V370 · → บันทึกผลนี้ให้ใคร")
        st = await S(pg); C.ok([x for x in st["surveyRes"] if x["status"] == "draft" and not x["prospectId"]], "V370 · until then it is a draft without a person")
        await sv(pg, "savePrev"); C.ok(await text_of(pg, ".sv-prog") == "ข้อ 10 จาก 10", "V370 · ย้อนกลับ → the last question")
        await sv(pg, "next"); await pg.fill("#svQ", "คุณตาล"); await pg.wait_for_timeout(200); await pg.click('#svWho [data-sv="saveWho"]'); await pg.wait_for_timeout(300)
        C.ok("ข้อมูลยังไม่พอแนะนำประเภทประกัน" in await text_of(pg, "#main") and "คุณตาล" in await text_of(pg, "#main"), "saved to คุณตาล · too few answers → no product type is suggested")
        # ---- V370 · no one picked → เพิ่มรายชื่อใหม่ (the usual add-name form, the result attached) → the result, kept with the new name
        await sv(pg, "resBack"); await sv(pg, "ans", "จำเป็น ควรมีติดตัว")
        for i in range(10): await sv(pg, "next")
        await sv(pg, "saveNew"); await pg.wait_for_timeout(300)
        C.ok("แนบผลสำรวจความคิดเห็น" in await text_of(pg, "dialog[open]"), "V370 · เพิ่มรายชื่อใหม่ opens the add-name form with the result attached")
        await pg.fill("dialog[open] input[name=name]", "น้องสำรวจ"); await pg.evaluate("()=>document.querySelector('dialog[open] button[type=submit]').click()"); await pg.wait_for_timeout(700)
        st = await S(pg); np = [x for x in st["prospects"] if "น้องสำรวจ" in x["name"]]
        rr = [x for x in st["surveyRes"] if np and x["prospectId"] == np[0]["id"]]
        C.ok(np and np[0]["listed"] and rr and rr[0]["status"] == "done" and await text_of(pg, "#main h1") == "ผลสรุปการสำรวจ", "V370 · the new name is a รายชื่อ and the result is kept with it")
        C.ok(not [x for x in st["surveyRes"] if x["agentId"] == "a1" and not x["prospectId"]], "V370 · no survey left without a person")
        # different answers give different results (sample: คุณบอส vs คุณโต้ง)
        st = await S(pg)
        def recs(name):
            return [x for x in st["surveyRes"] if x["status"] == "done" and any(p["id"] == x["prospectId"] and p["name"].startswith(name) for p in st["prospects"])]
        C.ok(recs("คุณบอส") and recs("คุณโต้ง"), "sample: completed surveys for different people")
        # ---- history on the person: the sales-path page line → list → result → back to the person's page
        await nav(pg, "prospects"); await pg.fill("#pSearch", "คุณบอส"); await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('#plist .lcard .lc-name').click()"); await pg.wait_for_timeout(500); await clean(pg)
        line = await text_of(pg, ".sv-link"); C.ok("ทำแล้ว 2 ครั้ง" in line, "the person's page shows the survey history line (%s)" % line)
        cap0 = await text_of(pg, ".sf-path-cap")
        await pg.click(".sv-link"); await pg.wait_for_timeout(300)
        C.ok(await pg.locator(".sv-pcard .sv-row").count() == 2, "history: 2 surveys of คุณบอส")
        await pg.locator('.sv-pcard [data-svp="res"]').first.click(); await pg.wait_for_timeout(300)
        C.ok(await text_of(pg, "#main h1") == "ผลสรุปการสำรวจ", "a past result opens from the history")
        await sv(pg, "resBack"); C.ok(await pg.locator(".sv-pcard").count() == 1, "ย้อนกลับ → the person's survey list")
        await sv(pg, "resBack"); C.ok(await text_of(pg, ".sf-path-cap") == cap0, "ย้อนกลับ → back to the page it was opened from")
        # a customer: the card on the person page
        await nav(pg, "prospects"); await pg.fill("#pSearch", "ป้าหน่อย"); await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('#plist .lcard .lc-name').click()"); await pg.wait_for_timeout(500); await clean(pg)
        C.ok(await pg.locator(".sv-pcard").count() == 1, "a customer's page has the survey card")
        await pg.click('.sv-pcard [data-svp="new"]'); await pg.wait_for_timeout(200); await sv(pg, "svpick", "svshort"); await sv(pg, "pickGo")
        C.ok(await text_of(pg, ".sv-prog") == "ข้อ 1 จาก 5", "เริ่มสำรวจ from the person goes straight to the questions")
        await sv(pg, "prev"); await sv(pg, "pickBack") if await pg.locator('[data-sv="pickBack"]').count() else None
        C.ok(await pg.locator(".sv-pcard").count() == 1, "ย้อนกลับ from the first question → the person's page")
        # ---- own questionnaire: copy, add / edit / reorder / delete questions, save, delete
        await nav(pg, "script"); await pg.click('[data-sc="opin"]'); await pg.wait_for_timeout(200); await sv(pg, "lib")
        await sv(pg, "copy", None, 1); await pg.wait_for_timeout(200)
        C.ok((await pg.input_value("#svTitle")).startswith("สำเนา · ") and await pg.locator(".sv-qrow").count() == 5, "คัดลอกไปปรับใช้ opens a copy (5 questions)")
        first = await text_of(pg, ".sv-qrow .sv-qt b")
        await sv(pg, "down", "0"); C.ok((await pg.locator(".sv-qrow .sv-qt b").nth(1).inner_text()).endswith(first.split(". ", 1)[1]), "เลื่อนลง moves the question")
        await sv(pg, "qdel", "4"); await sv(pg, "qdel", "4"); C.ok(await pg.locator(".sv-qrow").count() == 4, "ลบ (tap twice) removes a question")
        await sv(pg, "qnew"); C.ok(await pg.locator('[data-sv="qok"][disabled]').count() == 1, "a new question needs its text and 2 options")
        await pg.fill("#svQText", "คุณออกกำลังกายบ่อยแค่ไหน")
        await pg.locator('.sv-orow [data-svo="t"]').nth(0).fill("ทุกวัน"); await pg.locator('.sv-orow [data-svo="t"]').nth(1).fill("แทบไม่เคย")
        await pg.locator('.sv-orow [data-svo="need"]').nth(1).select_option("คุ้มครองสุขภาพ")
        await sv(pg, "qtype", "multi"); await sv(pg, "qok")
        C.ok(await pg.locator(".sv-qrow").count() == 5, "เพิ่มคำถาม adds it")
        await sv(pg, "qedit", "4"); await pg.fill("#svQText", "คุณออกกำลังกายบ่อยแค่ไหนต่อสัปดาห์"); await sv(pg, "qok")
        await pg.fill("#svTitle", "ของฉัน · ทดสอบ"); await pg.wait_for_timeout(100); await sv(pg, "esave")
        st = await S(pg); mine = [x for x in st["surveys"] if x["title"] == "ของฉัน · ทดสอบ"]
        C.ok(mine and mine[0]["owner"] == "a1" and mine[0]["from"] == "svshort" and mine[0]["qs"][4]["text"] == "คุณออกกำลังกายบ่อยแค่ไหนต่อสัปดาห์" and mine[0]["qs"][4]["opts"][1]["need"] == ["คุ้มครองสุขภาพ"] and mine[0]["qs"][4]["type"] == "multi", "saved: owner, source, edited question, its type and need")
        C.ok([x for x in st["surveys"] if x["id"] == "svshort"][0]["qs"][0]["id"] == "sq2", "the company original is unchanged")
        await pg.locator('.sv-srow:has-text("ของฉัน · ทดสอบ") [data-sv="edit"]').click(); await pg.wait_for_timeout(200)
        await sv(pg, "sdel"); await sv(pg, "sdel")
        st = await S(pg); C.ok(not [x for x in st["surveys"] if x["title"] == "ของฉัน · ทดสอบ"], "ลบแบบสำรวจ removes the agent's own")
        # ---- Admin: company questionnaires (edit → agents see it)
        await role(pg, "admin"); await nav(pg, "surveys")
        C.ok(await pg.locator(".sv-srow").count() == 2 and not await pg.locator('[data-act="xlsx"]').count(), "Admin: แบบสำรวจมาตรฐาน lists the company's 2")
        await sv(pg, "edit", None, 1); await sv(pg, "up", "1"); await sv(pg, "qnew")
        await pg.fill("#svQText", "คุณรู้จักการลดหย่อนภาษีด้วยเบี้ยประกันไหม"); await sv(pg, "qtype", "text"); await sv(pg, "qok"); await sv(pg, "esave")
        st = await S(pg); short = [x for x in st["surveys"] if x["id"] == "svshort"][0]
        C.ok(short["qs"][0]["id"] == "sq3" and short["qs"][-1]["type"] == "text" and len(short["qs"]) == 6, "Admin: reorder + add a text question saved")
        old = [x for x in st["surveyRes"] if x["surveyId"] == "svshort" and x["status"] == "done"][0]
        C.ok(len(old["qs"]) == 5, "earlier results keep the questions they were answered with")
        await role(pg, "agent"); await nav(pg, "script"); await pg.click('[data-sc="opin"]'); await pg.wait_for_timeout(200); await sv(pg, "lib")
        C.ok("6 ข้อ" in await pg.locator('.sv-srow', has_text='สำรวจสั้น').inner_text(), "agents see Admin's change")
        # ---- navigation: menu → hub, logo → home
        await sv(pg, "home"); await nav(pg, "script"); C.ok(await pg.locator(".sc-hub").count() == 1, "the menu always opens the hub")
        await pg.click('[data-sc="opin"]'); await pg.wait_for_timeout(150); await pg.click('.sc-back[data-sc="hub"]'); await pg.wait_for_timeout(150); C.ok(await pg.locator(".sc-hub").count() == 1, "‹ เครื่องมือชวนคุย from the tool → the hub")
        await pg.click('[data-sc="opin"]'); await pg.click("button.brand"); await pg.wait_for_timeout(300)
        C.ok(await pg.evaluate("localStorage.getItem('aam-view2')") == "home", "the AAM logo goes home from the tool")
        await role(pg, "manager"); C.ok(not await pg.locator('[data-view="script"]').count(), "UM: no เครื่องมือชวนคุย menu (agents only)")
        C.ok(not pg.errors, "no page errors %s" % pg.errors[:2])
        await ctx.close()
    C.done()

run(main)
