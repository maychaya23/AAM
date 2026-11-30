"""V367 · ข้อมูลผู้มุ่งหวัง: no numbers on the part titles · การศึกษา, บันทึกเพิ่มเติม (part 1), ผู้อยู่ในอุปการะ and รายได้ครอบครัวต่อปี left the form
(answers already saved stay) · the customer group comes from รายได้ต่อปี · a saved e-mail gets the Privacy Notice too · options in 2 equal columns ·
บัญชีชีวิตดี 4 ด้าน is one card to tap · ขั้น 4 แผนที่นำเสนอ on one page (เลือกแผนนี้ · sheet) and ขั้น 4–6 with the same cards and bar ย้อนกลับ / บันทึก."""
import json
from helpers import *

async def raw(pg, nm):
    S = json.loads(await get_state(pg)); return [x for x in S["prospects"] if x["name"].startswith(nm)][0], S

async def card(pg, nm):
    await nav(pg, "prospects"); await pg.fill("#pSearch", nm); await pg.wait_for_timeout(300)
    t = await pg.evaluate("()=>{const b=document.querySelector('#plist .lcard .lc-btn');const t=b?b.innerText:'';b&&b.click();return t}")
    await pg.wait_for_timeout(600); await clean(pg); return t

async def wide(pg):
    return await pg.evaluate("document.documentElement.scrollWidth - innerWidth")

LABELS = "()=>[...document.querySelectorAll('#sfKnSec .kn-f > label, #sfKnSec .kn-f > .lbl')].map(l=>l.firstChild.textContent.trim())"

async def main(b):
    C = Check("v367")
    for size in (PHONE, TABLET):
        tag = "phone" if size == PHONE else "tablet"
        ctx, pg = await open_app(b, size=size); await clean(pg)
        p0, S0 = await raw(pg, "คุณบอส")
        await card(pg, "คุณบอส"); await pg.click('.sf-path [data-sfstep="1"]'); await pg.wait_for_timeout(400)
        # ---------- part 1
        C.ok(await text_of(pg, "#sfKnSec h2") == "ข้อมูลทั่วไป" and "ส่วนที่ 1" in (await text_of(pg, ".sf-tab") or ""), "%s: part titles without 1. 2. 3. (the tabs still say ส่วนที่ 1–3)" % tag)
        l1 = await pg.evaluate(LABELS)
        C.ok("การศึกษา" not in l1 and "บันทึกเพิ่มเติม" not in l1 and not await pg.locator("#kn_pnote").count() and "รายได้ต่อปี (บาท)" in l1 and "อีเมล" in l1, "%s: part 1 without การศึกษา and บันทึกเพิ่มเติม" % tag, l1)
        C.ok("Privacy Notice ทางอีเมล" in (await text_of(pg, "#kn_pm") or ""), "%s: under อีเมล: the Privacy Notice is sent by e-mail too" % tag)
        cols = await pg.evaluate("(()=>{const bs=[...document.querySelectorAll('.kn-2c.kn-num .pf-chip')].slice(0,6).map(b=>b.getBoundingClientRect());return [new Set(bs.map(r=>Math.round(r.left))).size,new Set(bs.map(r=>Math.round(r.width))).size,bs.every(r=>r.height<60)]})()")
        C.ok(cols == [2, 1, True], "%s: รายได้ต่อปี in 2 equal columns, each range on one line" % tag, cols)
        over = await pg.evaluate("[...document.querySelectorAll('.kn-2c .pf-chip')].filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.innerText)")
        C.ok(not over, "%s: no option text cut off" % tag, over)
        await pg.fill("#kn_email", "boss@example.com"); await pg.press("#kn_email", "Tab"); await pg.wait_for_timeout(300)
        p, S = await raw(pg, "คุณบอส")
        C.ok(p["know"].get("pmTo") == "boss@example.com" and any(a.get("kind") == "notice" and "อีเมล" in a.get("result", "") for a in S["acts"] if a.get("prospectId") == p["id"]) and "ส่ง Privacy Notice ทางอีเมลนี้แล้ว" in (await text_of(pg, "#kn_pm") or ""), "%s: saving the e-mail sends the notice once (simulated) and says so" % tag)
        await pg.press("#kn_email", "Tab"); await pg.fill("#kn_email", "boss@example.com"); await pg.press("#kn_email", "Tab"); await pg.wait_for_timeout(200)
        p, S = await raw(pg, "คุณบอส")
        C.ok(sum(1 for a in S["acts"] if a.get("prospectId") == p["id"] and a.get("kind") == "notice" and "อีเมล" in a.get("result", "")) == 1, "%s: the same address is not sent again" % tag)
        await pg.fill("#kn_email", "boss@"); await pg.wait_for_timeout(100)
        C.ok("ใส่อีเมลให้ครบ" in (await text_of(pg, "#kn_pm") or ""), "%s: an unfinished address says how to write it" % tag)
        await pg.fill("#kn_email", "boss@example.com"); await pg.press("#kn_email", "Tab"); await pg.wait_for_timeout(150)
        # ---------- part 2
        await pg.click('#main [data-sf="tab"][data-v="1"]'); await pg.wait_for_timeout(300)
        l2 = await pg.evaluate(LABELS)
        C.ok(await text_of(pg, "#sfKnSec h2") == "เข้าใจความต้องการ" and "ผู้อยู่ในอุปการะ" not in l2 and "รายได้ครอบครัวต่อปี (บาท)" not in " ".join(l2) and not any("รายได้ครอบครัว" in x for x in l2) and "บันทึกเพิ่มเติม" in l2, "%s: part 2 without ผู้อยู่ในอุปการะ and รายได้ครอบครัวต่อปี; บันทึกเพิ่มเติม stays here" % tag, l2)
        C.ok(await pg.locator("button.lw-fc-tap").count() == 1, "%s: บัญชีชีวิตดี 4 ด้าน: one card to tap" % tag)
        w2 = await pg.evaluate("(()=>{const bs=[...document.querySelectorAll('.kn-2c .pf-chip[data-kn=want]')].map(b=>Math.round(b.getBoundingClientRect().left));return new Set(bs).size})()")
        C.ok(w2 == 2, "%s: สิ่งที่สนใจ in 2 columns" % tag, w2)
        p, S = await raw(pg, "คุณบอส")
        C.ok(p["know"].get("famInc") == p0["know"].get("famInc") and p["know"].get("edu") == p0["know"].get("edu") and p["know"].get("deps") == p0["know"].get("deps"), "%s: answers already saved in the removed fields stay (nothing deleted)" % tag)
        # ---------- part 3
        await pg.click('#main [data-sf="tab"][data-v="2"]'); await pg.wait_for_timeout(300)
        n3 = await pg.evaluate("[...document.querySelectorAll('#sfKnSec .kn-f')].filter(f=>f.querySelector('.pf-chips')).map(f=>f.classList.contains('kn-2c'))")
        C.ok(await text_of(pg, "#sfKnSec h2") == "ข้อมูลประกอบการวางแผน" and n3 and all(n3), "%s: part 3: every option list in 2 columns" % tag, n3)
        C.ok(await wide(pg) <= 0, "%s: the data form fits the width" % tag, await wide(pg))
        # ---------- the customer group follows รายได้ต่อปี
        await pg.click('#main [data-sf="tab"][data-v="0"]'); await pg.wait_for_timeout(300)
        await pg.click('[data-kn="income"][data-v="มากกว่า 5,000,000"]'); await pg.wait_for_timeout(200)
        await card(pg, "คุณบอส")
        seg = await pg.evaluate("[...document.querySelectorAll('#sfRecs .rc-need')[0].querySelectorAll('.po-opt')].findIndex(o=>o.classList.contains('best'))")
        C.ok(seg == 2 and "จากรายได้ต่อปี" in (await text_of(pg, ".po-segl") or ""), "%s: รายได้ต่อปี มากกว่า 5,000,000 → HNW (Option 3), said as จากรายได้ต่อปี" % tag, seg)
        # ---------- ขั้น 4 on a tablet: 3 cards side by side, the sheet in the middle
        if size == TABLET:
            vs = await pg.evaluate("[...document.querySelectorAll('#sfRecs [data-sf=popick]')].map(b=>b.dataset.v)")
            for v in [vs[0], vs[4], vs[7]]: await pg.evaluate("(s)=>document.querySelector(s).click()", '[data-sf="popick"][data-v="%s"]' % v); await pg.wait_for_timeout(100)
            await pg.click('[data-sf="ango"]'); await pg.wait_for_timeout(500)
            tops = await pg.evaluate("[...document.querySelectorAll('.sf-plan')].map(c=>Math.round(c.getBoundingClientRect().top))")
            C.ok(len(tops) == 3 and len(set(tops)) == 1, "tablet: the 3 plan cards side by side", tops)
            rows = await pg.evaluate("[...document.querySelectorAll('.sf-plan')[0].querySelectorAll('.sf-rows li span')].map(x=>x.textContent)")
            C.ok(rows == ["ทางเลือก", "ความคุ้มครอง", "ทุนประกัน", "ค่าเบี้ยประกัน"] and "บาท/ปี" in (await text_of(pg, ".sf-plan .sf-prem b") or ""), "V368 · a card lists ทางเลือก · ความคุ้มครอง · ทุนประกัน · ค่าเบี้ยประกัน (บาท/ปี)", rows)
            bw = await pg.evaluate("(()=>{const c=document.querySelector('.sf-plan');const bs=[...c.querySelectorAll('.sf-plan-b .btn')].map(b=>Math.round(b.getBoundingClientRect().width));const bin=c.querySelector('.sf-bin').getBoundingClientRect(),r=c.getBoundingClientRect();return [bs,Math.round(r.right-bin.right),Math.round(bin.top-r.top),Math.round(bin.height)]})()")
            C.ok(len(bw[0]) == 2 and abs(bw[0][0] - bw[0][1]) <= 1 and bw[1] < 20 and bw[2] < 20 and bw[3] >= 44, "V368 · เลือกแผนนี้ and แก้ไข the same width · the bin at the top right (44px)", bw)
            await pg.click('[data-sf="predit"][data-v="1"]'); await pg.wait_for_timeout(250)
            r = await pg.evaluate("(()=>{const r=document.querySelector('.sf-sheet').getBoundingClientRect();return [Math.round(r.left+r.width/2),Math.round(innerWidth/2),Math.round(r.bottom)<innerHeight-10]})()")
            C.ok(abs(r[0] - r[1]) <= 2 and r[2], "tablet: the sheet is a dialog in the middle", r)
            await pg.click('.sf-sheet .sf-x'); await pg.wait_for_timeout(150)
            await pg.click('[data-sf="prdel"][data-v="2"]'); await pg.wait_for_timeout(150)
            C.ok(await pg.locator(".sf-plan").count() == 3 and "ลบแผน C ใช่ไหม" in (await text_of(pg, ".sf-delq") or ""), "V368 · the bin asks first, in the card")
            await pg.click('[data-sf="prdelok"]'); await pg.wait_for_timeout(150)
            C.ok(await pg.locator(".sf-plan").count() == 2 and await pg.locator('[data-sf="pradd"]').count() == 1, "ลบ removes plan C; + เพิ่มแผน C comes back")
            await pg.click('[data-sf="prout"][data-v="no"]'); await pg.wait_for_timeout(150)
            C.ok(await text_of(pg, ".sf-go") == "ยืนยันปฏิเสธ" and await pg.locator(".sf-go[disabled]").count() == 1 and await pg.locator('#sfWhy [data-sf="prdecl"]').count() >= 2, "ไม่เอาทั้งหมด: ยืนยันปฏิเสธ waits for a reason")
            await pg.click('[data-sf="pragree"][data-v="0"]'); await pg.wait_for_timeout(150)
            C.ok(not await pg.locator("#sfWhy").count() and await text_of(pg, ".sf-go") == "บันทึก", "picking a plan clears ไม่เอาทั้งหมด")
            await pg.click('[data-sf="prback"]'); await pg.wait_for_timeout(300)
        C.ok(not pg.errors, "%s: no page errors %s" % (tag, pg.errors[:2]))
        await ctx.close()

    # ---------- ขั้น 6 switches · dark theme reads
    ctx, pg = await open_app(b, size=PHONE); await clean(pg)
    await card(pg, "พี่แนน")
    await pg.click('.sf-ap [data-sf="apopen"]'); await pg.wait_for_timeout(150)
    C.ok(await pg.evaluate("getComputedStyle(document.body).overflow") == "hidden", "the page behind the sheet does not scroll")
    await pg.click('.sf-sheet [data-sf="apst"][data-v="issued"]'); await pg.click('.sf-sheet-f [data-sf="apclose"]'); await pg.wait_for_timeout(150)
    C.ok(await pg.evaluate("getComputedStyle(document.body).overflow") != "hidden", "closing the sheet lets the page scroll again")
    await pg.click('[data-sf="apsave"]'); await pg.wait_for_timeout(600); await clean(pg)
    C.ok(await pg.locator(".sf-is .sf-card .sf-ok-t").count() == 1 and "ออกแล้ว" in (await text_of(pg, ".sf-is .sf-ok-t") or ""), "step 6: the policy card says ออกแล้ว <date>")
    on = await pg.get_attribute('.sf-sw[data-sf="isrem"]', "aria-checked")
    await pg.click('.sf-sw[data-sf="isrem"]'); await pg.wait_for_timeout(150)
    C.ok(await pg.get_attribute('.sf-sw[data-sf="isrem"]', "aria-checked") != on, "a switch turns on / off")
    await pg.click('[data-sf="ishow"][data-v="co"]'); await pg.wait_for_timeout(150)
    C.ok("บริษัทส่งให้" in (await text_of(pg, "#sfBarL") or ""), "the line above the buttons says how it is handed over")
    C.ok(await wide(pg) <= 0, "step 6 fits the phone width", await wide(pg))
    C.ok(not pg.errors, "step 5–6: no page errors %s" % pg.errors[:2])
    await ctx.close()
    C.done()

run(main)
