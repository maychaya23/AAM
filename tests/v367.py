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
        # ---------- ขั้น 4 on a tablet: 3 cards side by side, a card opens in place
        if size == TABLET:
            vs = await pg.evaluate("[...document.querySelectorAll('#sfRecs [data-sf=popick]')].map(b=>b.dataset.v)")
            for v in [vs[0], vs[4], vs[7]]: await pg.evaluate("(s)=>document.querySelector(s).click()", '[data-sf="popick"][data-v="%s"]' % v); await pg.wait_for_timeout(100)
            await pg.click('[data-sf="ango"]'); await pg.wait_for_timeout(500)
            tops = await pg.evaluate("[...document.querySelectorAll('.sf-plan')].map(c=>Math.round(c.getBoundingClientRect().top))")
            C.ok(len(tops) == 3 and len(set(tops)) == 1, "tablet: the 3 plan cards side by side", tops)
            blk = await pg.evaluate("[...document.querySelectorAll('.sf-plan')[0].querySelectorAll('.sf-blk-h')].map(x=>x.textContent)")
            C.ok(blk and blk[0] == "ผลิตภัณฑ์หลัก" and "บาท/ปี" in (await text_of(pg, ".sf-plan .sf-sum2") or ""), "V369 · a card: ผลิตภัณฑ์หลัก (with its cover) · ค่าเบี้ยประกันรวม บาท/ปี", blk)
            bw = await pg.evaluate("(()=>{const c=document.querySelector('.sf-plan');const bs=[...c.querySelectorAll('.sf-plan-b .btn')];const bin=c.querySelector('.sf-bin').getBoundingClientRect(),r=c.getBoundingClientRect();return [bs.map(b=>Math.round(b.getBoundingClientRect().width)),bs.map(b=>b.textContent),Math.round(r.right-bin.right),Math.round(bin.top-r.top),Math.round(bin.height)]})()")
            C.ok(len(bw[0]) == 2 and abs(bw[0][0] - bw[0][1]) <= 1 and bw[1] == ["แก้ไข", "เลือกแผนนี้"] and bw[2] < 20 and bw[3] < 20 and bw[4] >= 44, "V369 · แก้ไข and เลือกแผนนี้ side by side, the same width · the bin at the top right (44px)", bw)
            # the card opens in place, the whole row wide · riders · cover fields follow what is picked
            await pg.click('[data-sf="predit"][data-v="0"]'); await pg.wait_for_timeout(250)
            r = await pg.evaluate("(()=>{const c=document.querySelector('.sf-pcard.is-ed').getBoundingClientRect(),g=document.querySelector('.sf-plans').getBoundingClientRect();return Math.round(g.width-c.width)})()")
            C.ok(r <= 2, "tablet: the open card takes the whole row", r)
            await pg.select_option("#pe_cat", "life"); await pg.wait_for_timeout(100); await pg.select_option("#pe_sel", "it:ห่วงรัก พรีเมียร์ 99/20"); await pg.wait_for_timeout(150)
            covs = lambda: pg.evaluate("[...document.querySelectorAll('.sf-cf input[data-pe^=cov]')].map(i=>i.dataset.pe.slice(4))")
            C.ok(await covs() == ["life"], "a life product alone: only ทุนประกันชีวิต (+ ค่าเบี้ยประกันรวม)", await covs())
            await pg.click('.sf-rck[data-v="สัญญาเพิ่มเติม แฮปปี้ ซีไอ"]'); await pg.wait_for_timeout(100)
            await pg.click('.sf-rck[data-v="บีแอลเอ แฮปปี้ เฮลธ์ พรีเมียร์"]'); await pg.wait_for_timeout(100)
            C.ok(await covs() == ["life", "ci", "med", "daily"] and await pg.locator(".sf-rchip").count() == 2, "riders (more than 1): their cover fields come up · chips of the picked ones", await covs())
            await pg.fill("#pe_cci", "1000000"); await pg.fill("#pe_cmed", "5000000"); await pg.fill("#pe_cdaily", "1500")
            C.ok(await pg.input_value("#pe_cci") == "1,000,000", "numbers get commas as typed")
            await pg.click('.sf-rchip[data-v="บีแอลเอ แฮปปี้ เฮลธ์ พรีเมียร์"]'); await pg.wait_for_timeout(100)
            C.ok(await covs() == ["life", "ci"], "taking a rider out takes its fields away", await covs())
            await pg.fill("#pe_clife", "2000000"); await pg.fill("#pe_prem", "48000"); await pg.click('[data-sf="pedone"]'); await pg.wait_for_timeout(150)
            t = await text_of(pg, '.sf-plan[data-pi="0"]')
            C.ok("แฮปปี้ ซีไอ" in t and "1,000,000 บาท" in t and "2,000,000 บาท" in t and "48,000" in t and "5,000,000" not in t, "ตกลง: card A shows the plan, its rider and only the covers still picked", t)
            await pg.click('[data-sf="prdel"][data-v="2"]'); await pg.wait_for_timeout(150)
            C.ok(await pg.locator(".sf-plan").count() == 3 and "ลบแผน C ใช่ไหม" in (await text_of(pg, ".sf-delq") or ""), "V368 · the bin asks first, in the card")
            await pg.click('[data-sf="prdelok"]'); await pg.wait_for_timeout(150)
            C.ok(await pg.locator(".sf-plan").count() == 2 and await pg.locator('[data-sf="pradd"]').count() == 1, "ลบ removes plan C; + เพิ่มแผน C comes back")
            await pg.click('[data-sf="prsave"]'); await pg.wait_for_timeout(600); await clean(pg)
            p, S = await raw(pg, "คุณบอส")
            r = [(o.get("reply"), o.get("riders"), o.get("cov")) for o in p.get("offers", [])]
            C.ok(len(r) == 2 and all(x[0] == "think" for x in r) and r[0][1] == ["สัญญาเพิ่มเติม แฮปปี้ ซีไอ"] and r[0][2] == {"life": 2000000, "ci": 1000000} and p["stage"] == 2, "V369 · บันทึก with no plan picked: kept as presented (think), riders and covers kept, stage เสนอขาย", r)
            await card(pg, "คุณบอส")
            C.ok(await pg.locator(".sf-plan").count() == 2 and not await pg.locator(".sf-pcard.is-ed").count() and "แฮปปี้ ซีไอ" in (await text_of(pg, '.sf-plan[data-pi="0"]') or ""), "opening again: the 2 plans as saved, to change or pick later")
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
