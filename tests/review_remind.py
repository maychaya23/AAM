"""V305 · แหล่งที่มาของผู้มุ่งหวัง = view only · ลูกค้า: no "บันทึกการติดต่อลูกค้า" on the card (button only when the review is within 30 days)
· ปฏิทิน: การ์ดเตือนครบรอบ 30 วันก่อน (not a meeting) · ส่งมอบกรมธรรม์: "ใส่เตือนครบรอบในปฏิทิน" ticked by default."""
import json
from helpers import *

async def main(b):
    C = Check("review_remind")
    ctx, pg = await open_app(b, size=PHONE)
    await nav(pg, "prospects")
    C.ok(await pg.locator(".src-panel .src-row").count() == 5 and not await pg.locator(".src-panel button, .src-panel [data-act]").count(), "แหล่งที่มา: 5 rows, nothing to tap")
    C.ok(await pg.locator("#pSrc").count() == 1, "filter by source stays in the box beside the search")
    await pg.click('[data-lstage="all"]') if await pg.locator('[data-lstage="all"]').count() else None
    body = await text_of(pg, "#plist")
    C.ok("บันทึกการติดต่อลูกค้า" not in body, "no บันทึกการติดต่อลูกค้า button on the list")
    await pg.fill("#pSearch", "คุณมาลี"); await pg.wait_for_timeout(500)
    card = await text_of(pg, "article.lcard")
    C.ok("ครบรอบทบทวน" in card and not await pg.locator("article.lcard .lc-btn").count(), "review ~45 days away: no button, a line ครบรอบทบทวน …", card)
    await pg.fill("#pSearch", "คุณสมพร"); await pg.wait_for_timeout(500)
    C.ok("นัดทบทวนกรมธรรม์" in await text_of(pg, "article.lcard .lc-btn"), "review ~20 days away: green นัดทบทวนกรมธรรม์")
    await pg.fill("#pSearch", ""); await pg.wait_for_timeout(500); await nav(pg, "calendar")
    td = await text_of(pg, ".td-box")
    C.ok("คุณสมพร ร้านทอง" in td and "เตือน · ครบรอบทบทวน" in td and await pg.locator(".td-box .tk-card.rv .lc-review").count() >= 1, "ปฏิทิน · วันนี้: การ์ดเตือนครบรอบ with นัดทบทวน", td[:200])
    C.ok("พี่หมี" not in td, "already booked: no reminder (the meeting is there instead)")
    C.ok("เตือนครบรอบ" in await text_of(pg, ".cal-legend") and await pg.locator(".cal .ev.t-remind, .cal .ev-dots i.t-remind").count() >= 1, "month: reminder marks + legend เตือนครบรอบ")
    st0 = json.loads(await get_state(pg)); ev0 = len(st0["events"])
    await pg.locator('.td-box .tk-card.rv [data-k="review"]').first.click(); await pg.wait_for_timeout(400)
    C.ok(await pg.locator('dialog[open] input[name="purpose"][value="review"]:checked').count() == 1, "นัดทบทวน → the booking page with ทบทวนกรมธรรม์ประจำปี")
    await close_dialog(pg)
    C.ok(len(json.loads(await get_state(pg))["events"]) == ev0, "reminders are never stored as meetings")
    # hand-over: the reminder option
    await person(pg, "คุณอ้อย ร้านยา")
    await pg.evaluate("(()=>{const b=document.querySelector('#nowCard [data-k=\"care\"]')||[...document.querySelectorAll('#nowCard a,#nowCard button')].find(x=>x.textContent.includes('บันทึกการติดต่อ'));b&&b.click()})()"); await pg.wait_for_timeout(400)
    if await pg.locator('dialog[open] [data-af="talked"]').count():
        await pg.click('dialog[open] [data-af="talked"]'); await pg.wait_for_timeout(300)
        if await pg.locator('dialog[open] [data-aft="deliver"]').count():
            if await pg.locator('dialog[open] [data-aft="deliver"][aria-pressed="true"]').count() == 0: await pg.click('dialog[open] [data-aft="deliver"]'); await pg.wait_for_timeout(300)
            C.ok(await pg.locator("dialog[open] #afRemind:checked").count() == 1, "ส่งมอบกรมธรรม์แล้ว: ใส่เตือนครบรอบในปฏิทิน ticked by default")
            await pg.click("dialog[open] .rv-opt"); await pg.click('dialog[open] [data-aft="greet"]'); await pg.wait_for_timeout(300)
            C.ok(await pg.locator("dialog[open] #afRemind:checked").count() == 0, "unticking it stays unticked when other topics are picked")
            await pg.click('dialog[open] [data-af="save"]'); await pg.wait_for_timeout(500)
            oy = [x for x in json.loads(await get_state(pg))["prospects"] if x["name"] == "คุณอ้อย ร้านยา"][0]
            C.ok(oy.get("remind") is False and oy["policies"][-1].get("delivered"), "saved: handed over, reminder off (one flag only)")
        else: C.ok(False, "deliver topic missing")
    else: C.ok(False, "care page did not open")
    # V307 · ผู้มุ่งหวังห่างหาย / รายชื่อที่จะถูกลบ: not on the home page; quick filters on the list page
    await close_dialog(pg) if await pg.locator("dialog[open]").count() else None
    await nav(pg, "home")
    C.ok(not await pg.locator(".al-bars, .al-bar, .stall-card, .purge-soon").count() and "ห่างหาย" not in await text_of(pg, "#main"), "home: nothing about ห่างหาย / จะถูกลบ")
    await nav(pg, "prospects")
    await pg.fill("#pSearch", ""); await pg.wait_for_timeout(300)  # person() may have searched for the name; the search box keeps its text
    C.ok(await pg.locator('[data-act="pflag"][data-v="stall"]').count() == 1 and await pg.locator('[data-act="pflag"][data-v="purge"]').count() == 1, "list: chips ห่างหาย and จะถูกลบ beside วันเกิดเดือนนี้")
    await pg.click('[data-act="pflag"][data-v="stall"]'); await pg.wait_for_timeout(400)
    tx = await text_of(pg, "#plist")
    C.ok(await pg.locator("#plist article.lcard").count() == 1 and "คุณโต้ง" in tx and "ไม่ได้ติดต่อ 20 วัน" in tx, "ห่างหาย: only the quiet prospect, days without contact", tx[:160])
    await pg.click('[data-act="pflag"][data-v="purge"]'); await pg.wait_for_timeout(400)
    tx = await text_of(pg, "#plist")
    C.ok("พี่จุ๋ม" in tx and "จะถูกลบใน" in tx and not await pg.locator("#plist article.lcard .lc-btn").count(), "จะถูกลบ: days left and date, no button", tx[:160])
    await pg.click('[data-act="pflag"][data-v="purge"]'); await pg.wait_for_timeout(400)
    C.ok(await pg.locator("#plist article.lcard").count() > 2, "tap again: the whole list is back")
    C.ok("ลูกค้าขอให้ติดต่อกลับ" not in await text_of(pg, "#plist"), "no ลูกค้า on a new name's call-back line")
    # ten quiet prospects: the chip counts them all
    st = json.loads(await get_state(pg)); src = [x for x in st["prospects"] if x["name"] == "คุณโต้ง บริษัทขนส่ง"][0]
    for i in range(9):
        c = json.loads(json.dumps(src)); c["id"] = "zz" + str(i); c["name"] = "คุณทดสอบ" + str(i) + " ร้าน"; st["prospects"].append(c)
    await load_state(pg, json.dumps(st)); await nav(pg, "prospects")
    C.ok("10" in await text_of(pg, '[data-act="pflag"][data-v="stall"]'), "10 quiet prospects: the chip says 10")
    await pg.click('[data-act="pflag"][data-v="stall"]'); await pg.wait_for_timeout(400)
    C.ok(await pg.locator("#plist article.lcard").count() == 10, "and lists all 10")
    await ctx.close(); return C
run(main)
