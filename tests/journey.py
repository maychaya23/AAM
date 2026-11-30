"""The whole sales path for one new name, the way an agent does it on a phone, over three days.

Day 1 (2 Nov): add "หมิว" → ต้องการ → เพิ่มเป็นผู้มุ่งหวัง → book a meeting for tomorrow from the calendar
Day 2 (3 Nov): at the meeting the name opens on ข้อมูลผู้มุ่งหวัง (V330): parts 1 → 2 → 3 → ถัดไป (วิเคราะห์ข้อมูล, the meeting counts as met)
               → ดูผลการแนะนำ → ถัดไป → บันทึกผลการเสนอขาย (asks to think, moves to เสนอขาย)
Day 3 (4 Nov): agreed → บันทึกการเสนอขาย → leave → back → เลขที่ใบเสนอขาย + เลขที่ใบคำขอ → ปิดการขาย
Then the side paths of the contact page, and editing the name and contact channels.

Run: python3 tests/journey.py [path/to/index.html]
"""
from helpers import *

C = Check("journey")
NAME = "หมิว"


async def day1(b):
    ctx, pg = await open_app(b, "2026-11-02")
    await add_name(pg, NAME)
    C.ok(await pg.locator(".sf-q").count() == 3 and "ขั้น 1 จาก 6" in (await text_of(pg, ".sf-path-cap") or ""), "new name opens on the รายชื่อ form")
    C.ok(await pg.locator("[data-sf=save]").count() == 0 and await pg.locator(".sf-go[disabled]").count() == 1, "the button cannot be pressed before the last question is answered")
    await pg.click('[data-sf="want"][data-v="การออมเงิน"]'); await pg.click('[data-sf="chance"][data-v="high"]'); await pg.click('[data-sf="ans"][data-v="yes"]')
    C.ok(await text_of(pg, ".sf-go") == "เพิ่มผู้มุ่งหวัง" and "ถัดไป: ผู้มุ่งหวัง" in (await text_of(pg, ".sf-path-cap") or ""), "ต้องการ: the button says เพิ่มเป็นผู้มุ่งหวัง and the path shows the next step")
    await pg.click('[data-sf="save"]'); await pg.wait_for_timeout(500)
    C.ok((await text_of(pg, "#sfKnSec h2") or "") == "ข้อมูลทั่วไป" and "เพิ่มเป็นผู้มุ่งหวังแล้ว" in (await text_of(pg, ".sf-ok") or ""), "the data form opens at once on part 1, with no page in between")
    await book_meeting(pg, NAME, "2026-11-03")
    p = await prospect(pg, NAME)
    C.ok(p and not p["listed"] and p["stage"] == 0, "saved as a prospect (stage 0)", p)
    C.ok(["meet", "2026-11-03", "10:00"] in p["events"], "meeting booked for 3 Nov 10:00", p["events"])
    C.ok(not pg.errors, "no page errors (day 1)", pg.errors)
    st = await get_state(pg); await ctx.close(); return st


async def day2(b, st):
    ctx, pg = await open_app(b, "2026-11-03", state=st)
    await person(pg, NAME)
    C.ok(await pg.locator(".sf-tab").count() == 3 and not await pg.locator("#cfPage, #tcPage").count(), "on the day of the meeting the name opens on ข้อมูลผู้มุ่งหวัง, not the old meeting form")
    await pg.fill("#kn_page", "36"); await pg.click('[data-sf="next"]'); await pg.wait_for_timeout(200)
    for k, v in [("hasLife", "ไม่มี"), ("want", "สะสมทรัพย์"), ("head", "ใช่")]:
        await pg.click('[data-kn="%s"][data-v="%s"]' % (k, v)); await pg.wait_for_timeout(120)
    await pg.click('[data-sf="next"]'); await pg.wait_for_timeout(200); await pg.click('[data-sf="done"]'); await pg.wait_for_timeout(500)
    p = await prospect(pg, NAME)
    C.ok(p["stage"] == 1, "part 3 ถัดไป → stage 1 วิเคราะห์ข้อมูล", p["stage"])
    st2 = await get_state(pg)
    import json as _j
    S = _j.loads(st2); pid = [x for x in S["prospects"] if x["name"] in (NAME, "คุณ" + NAME)][0]["id"]
    C.ok(any(a["kind"] == "meet" and a["prospectId"] == pid and a["date"] == "2026-11-03" for a in S["acts"]), "the meeting of the day is recorded as met (one นัดพบ in the plan)")
    C.ok(await pg.locator("#sfRecs").count() == 1 and not await pg.locator('[data-sf="anshow"]').count(), "the analysis page shows the results straight away (V334)")
    C.ok(await pg.locator('[data-sfstep="1"]').count() == 1 and await pg.locator('[data-sfstep="3"]').count() == 1, "the sales path: steps 2 and 4 can be tapped from วิเคราะห์ข้อมูล")
    await pg.click('[data-sfstep="1"]'); await pg.wait_for_timeout(300)
    C.ok(await pg.locator(".sf-tab").count() == 3, "tap 2 on the path: the data form opens again")
    p = await prospect(pg, NAME)
    C.ok(p["stage"] == 1, "looking back does not change the stage", p["stage"])
    await pg.click('[data-sfstep="2"]'); await pg.wait_for_timeout(300)
    await pg.click('[data-sf="ango"]'); await pg.wait_for_timeout(400)
    C.ok(await pg.locator('#sfBox[data-sfk="pr"] .sf-plan').count() == 1, "ถัดไป opens แผนที่นำเสนอ (one plan card)")
    C.ok(await pg.locator('.sf-bar [data-sf="prdraft"]').count() == 1 and "ร่าง" in (await text_of(pg, "#sfBarL") or ""), "V367 · nothing picked: บันทึก keeps a draft, the line says so")
    await pg.click('[data-sf="predit"][data-v="0"]'); await pg.wait_for_timeout(200)
    C.ok(await pg.locator('.sf-sheet [data-sf="pecat"]').count() == 8, "V367 · the plan opens in a sheet: the 8 categories of the company wheel (V336)")
    C.ok(await pg.locator('.sf-sheet [data-sf="pepick"]').count() == 0 and await pg.locator('.sf-sheet [data-sf="pesave"][disabled]').count() == 1, "the product list waits for a category")
    rads = lambda: pg.evaluate("()=>[...document.querySelectorAll('.sf-sheet .sf-rad b')].map(o=>o.textContent)")
    await pg.click('[data-sf="pecat"][data-v="save"]'); await pg.wait_for_timeout(120)
    opts = await rads()
    C.ok("บีแอลเอ เซฟวิ่ง 168" in opts and "บีแอลเอ เพนชั่น 888" not in opts and opts[-1] == "แบบอื่น · พิมพ์ชื่อเอง", "แบบประกัน lists the products of สะสมทรัพย์ only", opts)
    await pg.click('[data-sf="pecat"][data-v="retire"]'); await pg.wait_for_timeout(120)
    opts = await rads()
    C.ok("บีแอลเอ เพนชั่น 888" in opts and "บีแอลเอ เซฟวิ่ง 168" not in opts, "another category: its own products", opts)
    await pg.click('[data-sf="pecat"][data-v="save"]'); await pg.wait_for_timeout(120)
    await pg.locator('.sf-sheet .sf-rad', has_text="บีแอลเอ เซฟวิ่ง 168").first.click(); await pg.wait_for_timeout(120)
    await pg.fill("#pe_prem", "20000"); await pg.click('[data-sf="pesave"]'); await pg.wait_for_timeout(200)
    C.ok(not await pg.locator(".sf-sheet").count() and "บีแอลเอ เซฟวิ่ง 168" in (await text_of(pg, ".sf-plan") or "") and "20,000" in (await text_of(pg, ".sf-plan") or ""), "บันทึกแผน A closes the sheet; the card shows the plan and premium")
    await pg.click('[data-sf="prout"][data-v="think"]'); await pg.wait_for_timeout(150)
    C.ok(await text_of(pg, ".sf-go") == "บันทึก" and await pg.locator('.sf-go[data-sf="prsave"]').count() == 1, "ขอคิดก่อน: the button says บันทึก (V336)")
    C.ok("ติดตามให้ใน 3 วัน" in (await text_of(pg, "#sfBarL") or ""), "the line above the buttons says the follow-up in 3 days")
    C.ok("ลูกค้า" not in (await text_of(pg, "#sfBox") or ""), "the form says ผู้มุ่งหวัง, never ลูกค้า")
    await pg.click('[data-sf="prwhy"] >> nth=0'); await pg.click('[data-sf="prsave"]'); await pg.wait_for_timeout(400)
    p = await prospect(pg, NAME)
    C.ok(p["stage"] == 2, "stage 2 เสนอขาย", p["stage"])
    C.ok(any(t[0] == "callback" and t[2] == "ติดตามคำตอบหลังเสนอขาย" for t in p["tasks"]), "a follow-up for the answer is set", p["tasks"])
    C.ok(not p["events"] or len(p["events"]) == 1, "no extra meeting is booked by the form", p["events"])
    C.ok(not pg.errors, "no page errors (day 2)", pg.errors)
    st = await get_state(pg); await ctx.close(); return st


async def day3(b, st):
    ctx, pg = await open_app(b, "2026-11-04", state=st)
    await person(pg, NAME)
    C.ok(await pg.locator('#sfBox[data-sfk="pr"] .sf-plan').count() == 1, "a name at เสนอขาย opens on แผนที่นำเสนอ, last plan filled in")
    C.ok("บีแอลเอ เซฟวิ่ง 168" in (await text_of(pg, ".sf-plan") or "") and await text_of(pg, ".sf-plan .sf-pcat") == "สะสมทรัพย์", "the product and category of the last round are carried over")
    await pg.click('[data-sf="pragree"][data-v="0"]'); await pg.wait_for_timeout(150) # V367 · เลือกแผนนี้ = agreed
    C.ok(await text_of(pg, ".sf-go") == "บันทึก" and "เลือก A" in (await text_of(pg, "#sfBarL") or "") and await text_of(pg, '[data-sf="pragree"]') == "✓ เลือกแล้ว", "เลือกแผนนี้: ✓ เลือกแล้ว, the line says เลือก A")
    await pg.click('[data-sf="prsave"]'); await pg.wait_for_timeout(400)
    p = await prospect(pg, NAME)
    C.ok(p["stage"] == 2, "after บันทึกการเสนอขาย the name stays at เสนอขาย", p["stage"])
    C.ok(await text_of(pg, ".sf-quote .sf-qt") == "เลขที่ใบเสนอขายและใบคำขอ", "the next page is headed เลขที่ใบเสนอขายและใบคำขอ (V367 · no number)")
    C.ok(await pg.locator('[data-qk="q"]').count() == 1 and await pg.locator('[data-qk="a"]').count() == 1 and await pg.locator('[data-act="bla"]').count() == 1, "it asks เลขที่ใบเสนอขาย and เลขที่ใบคำขอ, and links to the company system")
    C.ok(await text_of(pg, '[data-sf="qtsave"]') == "บันทึก" and "กรอกแล้ว 0 จาก 1 แผน" in (await text_of(pg, "#sfBarL") or ""), "V367 · the button says บันทึก, the line กรอกแล้ว 0 จาก 1 แผน")
    C.ok(await pg.locator('[data-sf="qtsave"][disabled]').count() == 1, "บันทึก waits for the number")
    await pg.click('[data-sf="qtback"]'); await pg.wait_for_timeout(400)
    p = await prospect(pg, NAME)
    C.ok(p["stage"] == 2 and any(t[2] == "ใส่เลขที่ใบเสนอขายและใบคำขอ" for t in p["tasks"]), "leaving without the numbers: still เสนอขาย, with a task ใส่เลขที่ใบเสนอขายและใบคำขอ", p["tasks"])
    await person(pg, NAME)
    C.ok(await pg.locator('[data-qk="q"]').count() == 1, "opening the name again goes straight to บันทึกการเสนอขาย")
    await pg.fill('[data-qk="q"]', "Q-2569-0001"); await pg.wait_for_timeout(100)
    C.ok(await pg.locator('[data-sf="qtsave"][disabled]').count() == 1, "ปิดการขาย waits for เลขที่ใบคำขอ too")
    await pg.fill('[data-qk="a"]', "A-2569-0001"); await pg.wait_for_timeout(100)
    await pg.click('[data-sf="qtsave"]'); await pg.wait_for_timeout(500)
    p = await prospect(pg, NAME)
    C.ok(p["stage"] == 3, "both numbers + ปิดการขาย: stage 3 ปิดการขาย", p["stage"])
    C.ok(not any(t[2] == "ใส่เลขที่ใบเสนอขายและใบคำขอ" for t in p["tasks"]), "the task is done", p["tasks"])
    import json as _j
    S = _j.loads(await get_state(pg)); pid = [x for x in S["prospects"] if x["name"] in (NAME, "คุณ" + NAME)][0]["id"]
    C.ok(any(o.get("quoteNo") == "Q-2569-0001" for o in S.get("offers", {}).get(pid, []) or [o for o in S.get("offers", []) if isinstance(o, dict)]) or "Q-2569-0001" in _j.dumps(S) and "A-2569-0001" in _j.dumps(S), "both numbers are stored with the agreed plan")
    o = [x for x in S["prospects"] if x["id"] == pid][0]["offers"][-1]
    C.ok(o.get("pcat") == "save" and o.get("cat") == "save" and o.get("plan") == "บีแอลเอ เซฟวิ่ง 168", "the offer keeps the product category, the old group and the product name", o)
    ap = ([x for x in S["prospects"] if x["id"] == pid][0].get("apps") or [{}])[-1]
    C.ok(ap.get("quote") == "Q-2569-0001" and ap.get("appNo") == "A-2569-0001" and ap.get("status") == "received", "the numbers show in ใบคำขอและกรมธรรม์ of ปิดการขาย (V337)", ap)
    C.ok(not pg.errors, "no page errors (day 3)", pg.errors)
    await ctx.close()


async def side_paths(b):
    ctx, pg = await open_app(b, "2026-11-02")
    await add_name(pg, "ทดสอบ ก"); await pg.click('[data-sf="ans"][data-v="later"]')
    C.ok(await text_of(pg, ".sf-go") == "บันทึก" and await text_of(pg, "#sfState") == "พักไว้ 1 เดือน", "ยังไม่ใช่ตอนนี้: the button says บันทึก, the line says พักไว้ 1 เดือน (V336)")
    await pg.click('[data-sf="save"]'); await pg.wait_for_timeout(400)
    p = await prospect(pg, "ทดสอบ ก")
    C.ok(p["listed"] and p["status"] == "later" and any(t[2] == "ครบกำหนดติดต่อใหม่" for t in p["tasks"]), "ยังไม่ใช่ตอนนี้: stays a name, parked with a reminder in a month", p)

    await add_name(pg, "ทดสอบ ข"); await pg.click('[data-sf="ans"][data-v="no"]')
    C.ok(await text_of(pg, ".sf-go") == "ยืนยันปฏิเสธ" and await pg.locator(".sf-go[disabled]").count() == 1, "ไม่ต้องการ: ยืนยันปฏิเสธ waits for a reason")
    C.ok(await text_of(pg, "#sfState") == "ปิดโอกาสขาย · ระบบลบรายชื่อเองหลัง 30 วัน" and "ติ๊กเหตุผลก่อน" not in (await text_of(pg, "#sfBox") or ""), "ไม่ต้องการ: the same line says ปิดโอกาสขาย …, no 'ติ๊กเหตุผลก่อน' (V336)")
    await pg.click('#sfWhy [data-sf="why"] >> nth=1'); await pg.click('[data-sf="save"]'); await pg.wait_for_timeout(400)
    p = await prospect(pg, "ทดสอบ ข")
    C.ok(p["status"] == "no" and not await pg.locator("dialog[open]").count(), "ไม่ต้องการ + reason: declined, confirmed on the same page (no window)", p)

    await add_name(pg, "ทดสอบ ค"); await pg.click('[data-sf="ans"][data-v="yes"]'); await pg.click('[data-sf="save"]'); await pg.wait_for_timeout(400)
    p = await prospect(pg, "ทดสอบ ค")
    C.ok(not p["listed"] and p["stage"] == 0 and not p["tasks"], "ต้องการ: a prospect, and the system sets no reminder by itself", p)

    await add_name(pg, "ทดสอบ ง"); await pg.click('[data-sf="ans"][data-v="yes"]'); await pg.click('[data-sf="save"]'); await pg.wait_for_timeout(400)
    await book_meeting(pg, "ทดสอบ ง", "2026-11-02")
    p = await prospect(pg, "ทดสอบ ง")
    C.ok(len(p["events"]) == 1, "a meeting booked from the calendar", p["events"])
    await person(pg, "ทดสอบ ง")
    C.ok(await pg.locator(".sf-tab").count() == 3 and not await pg.locator("#cfPage, #tcPage, #main .pp-hist").count(), "with a meeting due today a prospect still opens on its data form (V330)")

    C.ok(not await pg.locator('[data-sf="out"]').count(), "no line under ย้อนกลับ / ถัดไป (V334)")
    # name and contact channels: a channel is marked only after the agent confirms it was done
    await person(pg, "ทดสอบ ค")
    await pg.click("[data-act=hdEdit]"); await pg.fill("#hdName", "ทดสอบ ค ร้านกาแฟ")
    await pg.click("[data-act=hdGo][data-k=cSaved]"); await pg.wait_for_timeout(200)
    p = await prospect(pg, "ทดสอบ ค")
    C.ok(not p["cSaved"], "tapping บันทึกเบอร์ในเครื่อง alone does not mark the number as saved")
    await pg.click("[data-act=hdAsk][data-k=yes]"); await pg.click("[data-act=hdSave]"); await pg.wait_for_timeout(300)
    p = await prospect(pg, "ทดสอบ ค ร้านกาแฟ")
    C.ok(p and p["cSaved"], "after บันทึกแล้ว + บันทึก the number is marked and the name changed", p)
    C.ok(not pg.errors, "no page errors (side paths)", pg.errors)
    await ctx.close()


async def main(b):
    st = await day1(b)
    st = await day2(b, st)
    await day3(b, st)
    await side_paths(b)

run(main)
C.done()
