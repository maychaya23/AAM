"""V370 · หน้าแรก: the orange birthday box is the button (no "อวยพรวันเกิด") · ปฏิทิน: เดือน / สัปดาห์, แนะนำนัดหมาย under the calendar
(การ์ด by default, ตาราง on request) · UM/TM team calendar: coloured bars only, no names / times / kinds, nothing opens (also when called
directly) · 4 บัญชีชีวิต: no ย้อนกลับ · สำรวจความคิดเห็น: start at once, a name is optional, an anonymous result can be given to a name later."""
import json
from helpers import *

ST = "()=>JSON.parse(localStorage.getItem('aam-state-v32'))"

async def main(b):
    C = Check("v370")
    for size in (PHONE, TABLET, TABLET_WIDE, (1440, 900)):
        tag = "%dx%d" % size
        ctx, pg = await open_app(b, size=size); await clean(pg)
        # ---- 1 · home: birthday box
        await nav(pg, "home")
        C.ok(await pg.locator(".bd-go").count() == 0 and "อวยพรวันเกิด" not in await pg.evaluate("[...document.querySelectorAll('#main button')].map(b=>b.innerText).join('|')"), "%s: no separate อวยพรวันเกิด button" % tag)
        bar = pg.locator("button.bd-bar.bd-tap[data-act=bdayPage]")
        C.ok(await bar.count() == 1 and "วันเกิดวันนี้ 3 คน" in await bar.inner_text(), "%s: the orange box is one button" % tag)
        h = await bar.evaluate("e=>e.getBoundingClientRect().height")
        C.ok(h >= 44, "%s: the box is at least 44px high" % tag, h)
        await bar.click(); await pg.wait_for_timeout(400)
        C.ok(await text_of(pg, "dialog[open] h2") == "อวยพรวันเกิดวันนี้", "%s: tapping the box opens อวยพรวันเกิดวันนี้" % tag)
        await close_dialog(pg)
        # ---- 3 · agent calendar
        await nav(pg, "calendar")
        C.ok(await pg.locator('[data-act=calMode][data-v=month][aria-pressed="true"]').count() == 1 and await pg.locator(".cal .dow").count() == 7, "%s: opens on the month" % tag)
        order = await pg.evaluate("(()=>{const c=document.querySelector('.cal-panel'),s=document.querySelector('.sug-box');return !!(c&&s&&(c.compareDocumentPosition(s)&Node.DOCUMENT_POSITION_FOLLOWING)&&c.parentElement===s.parentElement)})()")
        C.ok(order, "%s: แนะนำนัดหมาย sits under the calendar (same column)" % tag)
        C.ok(await pg.locator(".sug-box .lcard").count() >= 1 and await pg.locator(".sug-box table").count() == 0 and await pg.locator('[data-act=sugView][data-v=card][aria-pressed="true"]').count() == 1, "%s: แนะนำนัดหมาย opens as cards" % tag)
        await pg.click("[data-act=sugView][data-v=table]"); await pg.wait_for_timeout(250)
        heads = await pg.evaluate("[...document.querySelectorAll('.sug-box thead th')].map(t=>t.innerText.trim())")
        C.ok(heads == ["ลำดับ", "ชื่อ", "สถานะ", "เหตุผลที่ควรนัด", "นัดหมาย"] and await pg.locator(".sug-box tbody [data-sugbook]").count() >= 1, "%s: ตาราง shows the same suggestions with the booking button" % tag, heads)
        await pg.locator(".sug-box tbody [data-sugbook]").first.click(); await pg.wait_for_timeout(400)
        C.ok(await pg.locator("dialog[open], .fp-page, .full-page, #evForm").count() >= 1 or "นัดหมาย" in await text_of(pg, "#main h1"), "%s: the table's button opens the appointment form" % tag)
        await close_dialog(pg); await nav(pg, "calendar")
        C.ok(await pg.locator(".sug-box table").count() == 1, "%s: ตาราง is remembered" % tag)
        await pg.click("[data-act=sugView][data-v=card]"); await pg.wait_for_timeout(200)
        await pg.click("[data-act=calMode][data-v=week]"); await pg.wait_for_timeout(250)
        C.ok(await pg.locator(".cal-week .wday").count() == 7, "%s: สัปดาห์ shows 7 days" % tag)
        t0 = await text_of(pg, ".cal-head h2")
        evs = await pg.locator(".cal-week [data-evid]").count()
        C.ok("–" in t0 and evs >= 1, "%s: the week title is a date range and shows the meetings" % tag, t0)
        await pg.click('[data-cal="1"]'); await pg.wait_for_timeout(200); t1 = await text_of(pg, ".cal-head h2")
        await pg.click('[data-cal="-1"]'); await pg.wait_for_timeout(200); t2 = await text_of(pg, ".cal-head h2")
        C.ok(t1 != t0 and t2 == t0, "%s: ‹ › move one week" % tag, [t0, t1, t2])
        await pg.locator(".cal-week [data-evid]").first.click(); await pg.wait_for_timeout(300)
        C.ok(await pg.locator("dialog[open]").count() == 1, "%s: a meeting in the week opens its details" % tag)
        await close_dialog(pg)
        await pg.wait_for_timeout(300); await pg.reload(); await pg.wait_for_timeout(900); await clean(pg); await nav(pg, "calendar")
        C.ok(await pg.locator(".cal.cal-week").count() == 1, "%s: สัปดาห์ is remembered" % tag, [await pg.evaluate("localStorage.getItem('aam-calview')"), await text_of(pg, "#main h1"), await pg.locator(".cal").count()])
        await pg.click("[data-act=calMode][data-v=month]"); await pg.wait_for_timeout(200)
        C.ok(await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), "%s: no sideways scroll" % tag)
        # ---- 2 · the team calendar (UM)
        await role(pg, "manager", "team"); await nav(pg, "calendar")
        st = await pg.evaluate(ST)
        names = [p["name"] for p in st["prospects"] if p.get("name")]
        html = await pg.evaluate("document.querySelector('#main').innerHTML")
        C.ok(not [n for n in names if n in html], "%s: team calendar: no prospect or customer name" % tag, [n for n in names if n in html][:3])
        C.ok(await pg.locator("#main [data-evid], #main [data-evres], #main [data-wish], #main [data-sugbook], #main .ev, #main .sug-box, #main .td-box, #main [data-act=addEvent]").count() == 0, "%s: team calendar: nothing to open, no times, no adding" % tag)
        C.ok(await pg.locator("#main .bz").count() >= 1 and "มีนัดหมาย" in await text_of(pg, ".cal-legend") and "มีงาน" in await text_of(pg, ".cal-legend"), "%s: team calendar: coloured bars + legend" % tag)
        day = pg.locator(".bz-day:has(.bz)").first
        await day.click(); await pg.wait_for_timeout(300)
        C.ok(await pg.locator("dialog[open]").count() == 0, "%s: tapping a busy day opens nothing" % tag)
        side = await text_of(pg, ".bz-side")
        C.ok(not [n for n in names if n in side] and ("นัดหมาย" in side or "งาน" in side), "%s: the day panel shows counts per agent only" % tag, side[:120])
        await pg.click("[data-act=calMode][data-v=week]"); await pg.wait_for_timeout(250)
        html = await pg.evaluate("document.querySelector('#main').innerHTML")
        C.ok(await pg.locator(".bz-cal .wday").count() == 7 and not [n for n in names if n in html], "%s: team week: 7 days, still no names" % tag)
        # direct calls cannot open an agent's meeting either (access check in the code, not only in the page)
        ag = [e for e in st["events"] if e["agentId"] == "a1"]
        if ag:
            await pg.evaluate("(id)=>{const b=document.createElement('button');b.dataset.evid=id;document.querySelector('#main').appendChild(b);b.click()}", ag[0]["id"]); await pg.wait_for_timeout(300)
            C.ok(await pg.locator("dialog[open]").count() == 0, "%s: a crafted button with an agent's meeting opens nothing" % tag)
        await pg.click("[data-act=calMode][data-v=month]"); await pg.wait_for_timeout(200)
        await role(pg, "manager", "me"); await nav(pg, "calendar")
        C.ok(await pg.locator("#main .bz-cal").count() == 0 and await pg.locator("[data-act=addEvent]").count() == 1, "%s: UM กิจกรรมของฉัน: the normal calendar" % tag)
        await role(pg, "agent")
        C.ok(not pg.errors, "%s: no page errors %s" % (tag, pg.errors[:2]))
        await ctx.close()

    # ---- 4 · 5 · tools (phone)
    ctx, pg = await open_app(b, size=PHONE); await clean(pg)
    await nav(pg, "script"); await pg.click('[data-sc="lw"]'); await pg.wait_for_timeout(250)
    C.ok(await pg.locator(".lw-card").count() == 1 and await pg.locator('#main .sj-back, #main [data-sc="hub"]').count() == 0, "4 บัญชีชีวิต: no ย้อนกลับ")
    await nav(pg, "script"); C.ok(await pg.locator(".sc-hub").count() == 1, "the menu goes back to the tools hub")
    await pg.click('[data-sc="opin"]'); await pg.wait_for_timeout(250)
    C.ok(await pg.locator("#svSel").count() == 1 and await pg.locator("#svQ").count() == 1 and await pg.locator('[data-sv="go"]:not([disabled])').count() == 1, "สำรวจความคิดเห็น: questionnaire, optional name and a ready start button on the first page")
    C.ok(await pg.locator('[data-sv="start"]').count() == 0, "no separate เริ่มสำรวจ step")
    n0 = len((await pg.evaluate(ST))["surveyRes"])
    await pg.click('[data-sv="go"]'); await pg.wait_for_timeout(250)
    C.ok(await text_of(pg, ".sv-prog") == "ข้อ 1 จาก 10" and "ไม่ระบุชื่อ" in await text_of(pg, ".page-head"), "start without a name → question 1 at once")
    for i in range(10):
        await pg.locator('[data-sv="ans"]').first.click(); await pg.wait_for_timeout(80)
        await pg.click('[data-sv="next"]'); await pg.wait_for_timeout(120)
    C.ok(await text_of(pg, "#main h1") == "ผลสรุปการสำรวจ" and await pg.locator(".sv-attach").count() == 1, "an anonymous result offers to give it to a name")
    r = (await pg.evaluate(ST))["surveyRes"][-1]
    C.ok(len((await pg.evaluate(ST))["surveyRes"]) == n0 + 1 and r["prospectId"] is None and r["status"] == "done", "the anonymous result is saved with no name")
    await pg.fill("#svAt", "บอส"); await pg.wait_for_timeout(200)
    await pg.locator('#svAtList [data-sv="attach"]').first.click(); await pg.wait_for_timeout(300)
    r = (await pg.evaluate(ST))["surveyRes"][-1]
    C.ok(r["prospectId"] == "d14" and "คุณบอส" in await text_of(pg, ".page-head") and await pg.locator(".sv-attach").count() == 0, "บันทึกผลให้รายชื่อ gives it to คุณบอส", r["prospectId"])
    await nav(pg, "script"); await pg.click('[data-sc="opin"]'); await pg.wait_for_timeout(200)
    await pg.select_option("#svSel", "svshort"); await pg.wait_for_timeout(200)
    await pg.fill("#svQ", "นุ่น"); await pg.wait_for_timeout(200)
    await pg.locator('#svWho [data-sv="who"]').first.click(); await pg.wait_for_timeout(200)
    C.ok("คุณนุ่น" in await text_of(pg, ".sv-picked"), "a name can be picked before starting")
    await pg.click('[data-sv="go"]'); await pg.wait_for_timeout(200)
    C.ok("สำรวจสั้น 5 ข้อ" in await text_of(pg, ".page-head") and "คุณนุ่น" in await text_of(pg, ".page-head") and await text_of(pg, ".sv-prog") == "ข้อ 1 จาก 5", "starts the picked questionnaire with the picked name")
    await pg.click('[data-sv="later"]'); await pg.wait_for_timeout(200)
    C.ok(await pg.locator("#svSel").count() == 1 and await pg.evaluate("document.querySelector('#svSel').value") == "svshort", "the questionnaire choice is remembered")
    # rights: someone else's name cannot be used
    C.ok(await pg.locator(".sv-picked").count() == 0, "the picked name is for that survey only (the next start has no name)")
    other = [x["id"] for x in (await pg.evaluate(ST))["prospects"] if x["agentId"] != "a1"][0]
    await pg.evaluate("(id)=>{const b=document.createElement('button');b.dataset.sv='who';b.dataset.id=id;document.querySelector('#main').appendChild(b);b.click()}", other); await pg.wait_for_timeout(200)
    C.ok(await pg.locator(".sv-picked").count() == 0, "a name that is not the agent's own cannot be picked")
    C.ok(not pg.errors, "no page errors %s" % pg.errors[:2])
    await ctx.close()
    C.done()

run(main)
