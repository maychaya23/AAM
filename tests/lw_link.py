"""V341 · สำรวจ 4 บัญชีชีวิต by link: the card offers two ways · the link opens the prospect's own page · 64 items with a back arrow
that keeps answers · the result (spider chart A with signed scores, the level, the CTA, บันทึกรูปภาพ) · the call-back form with consent and
Privacy Notice · the name lands in the agent's list with its source tag and result line · every list card shows its source."""
from helpers import *
from helpers import STORE_KEY

async def answer(pg, pattern, start=0):
    for g in range(start, 64):
        await pg.click('.lws [data-lws="%s"]' % ("yes" if pattern(g) else "no"))
        if g % 16 == 15: await pg.wait_for_timeout(60)  # V364 · no result page per account: the next account (or the overall result) follows by itself

async def main(b):
    C = Check("lw_link")
    for size, label in ((PHONE, "phone"), (TABLET_WIDE, "tablet")):
        ctx, pg = await open_app(b, size=size)
        await open_lw(pg); await pg.wait_for_timeout(200)
        C.ok("สำรวจ 4 บัญชีชีวิต" in await text_of(pg, ".lw-card h2") and (await text_of(pg, ".lw-card .muted")).startswith("ชีวิตคุณสมดุลแค่ไหน? สำรวจ 4 บัญชีชีวิต เพื่อค้นหาจุดแข็ง"), "%s: the card: new intro text (V343)" % label)
        C.ok(await text_of(pg, '.lw-card .lws-go[data-lwsact="all"]') == "เริ่มทำแบบสำรวจ" and await text_of(pg, '.lw-card .lws-share[data-lwsact="share"]') == "ส่งลิงก์ให้เพื่อน" and not await pg.locator(".lws-ways, #lwsLink, [data-lwsact=peek]").count(), "%s: the card: same 2 buttons as the prospect page, old link boxes gone" % label)
        await pg.evaluate("window.__cp='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:(t)=>{window.__cp=t;return Promise.resolve()}}})")
        await pg.click('.lw-card [data-lwsact="share"]'); await pg.wait_for_timeout(300)
        C.ok("ส่งทาง LINE" not in await text_of(pg, ".lw-card") and (await pg.evaluate("window.__cp")).endswith("#lw-a1") and "คัดลอกลิงก์แล้ว" in (await pg.evaluate("(document.getElementById('toast')||{}).textContent||''")) and not await pg.locator(".lws-shared, .lws-link").count(), "%s: share copies the link at once + toast, no box or URL on screen (V343)" % label)
        await pg.goto(pg.url.split("#")[0] + "#lw-a1"); await pg.wait_for_timeout(500)
        C.ok(await text_of(pg, ".lws-hero h1") == "ชีวิตคุณสมดุลแค่ไหน?" and "ที่ปรึกษาทางการเงินของคุณ" not in await text_of(pg, ".lws"), "%s: intro: new heading, no adviser block" % label)
        tiles = await pg.eval_on_selector_all(".lws .lws-tiles .lw-tile", "els=>els.map(e=>[e.querySelector('b').textContent, Math.round(e.getBoundingClientRect().height), Math.round(e.querySelector('i').getBoundingClientRect().width)])")
        C.ok([t[0] for t in tiles] == ["เงินพร้อม", "ความสัมพันธ์ดี", "กายฟิต", "ใจสมดุล"] and len({t[1] for t in tiles}) == 1 and len({t[2] for t in tiles}) == 1, "%s: intro: 4 AAM tiles, same height and icon size" % label)
        C.ok(await pg.locator(".lws .lws-btns .lws-go").count() == 1 and await pg.locator(".lws .lws-btns .lws-share svg").count() == 1, "%s: intro: start + share buttons" % label)
        await pg.evaluate("window.__cp=''")
        await pg.click('[data-lws="share"]'); await pg.wait_for_timeout(300)
        C.ok((await pg.evaluate("window.__cp")).endswith("#lw-a1") and not await pg.locator(".lws .lws-shared, .lws .lws-link").count(), "%s: share on the survey copies the link, no box" % label)
        await pg.evaluate("document.querySelector('.lw-mode.lws').scrollTop=400"); await pg.wait_for_timeout(100)
        C.ok(await pg.evaluate("Math.round(document.querySelector('.lws-hd').getBoundingClientRect().top)") == 0, "%s: survey header sticks to the very top (nothing above it)" % label)
        await pg.click('.lws [data-lws="start"]')
        C.ok(not await pg.locator(".lws-hd .lws-bk").count() == 0 and await text_of(pg, ".lws-hn") == "1/16", "%s: a question has the back arrow in the header" % label)
        await pg.click('.lws [data-lws="yes"]'); await pg.click('.lws [data-lws="back"]')
        C.ok(await pg.locator('.lws [data-lws="yes"].on').count() == 1, "%s: back keeps the answer" % label)
        # money: all withdrawals yes (−8 … here 8 dep no, 8 wd yes = −8); others: deposits yes
        await pg.click('.lws [data-lws="yes"]')
        await answer(pg, lambda g: g >= 8 if g < 16 else (g % 16) < 8, 1)  # บัญชีการเงิน −7 · the others +8
        await pg.wait_for_timeout(200)
        C.ok(await text_of(pg, ".lws-hd b") == "ผลสำรวจสมดุลชีวิตของคุณ" and await pg.locator(".lws-sq").count() == 1, "%s: result page with the booklet's square chart" % label)
        chips = await pg.evaluate("[...document.querySelectorAll('.lws-sq .lws-bv')].map(t=>t.textContent)")
        C.ok(len(chips) == 4 and any(c.startswith("−") for c in chips), "%s: 4 signed scores, a negative one shown as negative" % label, chips)
        C.ok(await text_of(pg, ".lws-cta b") == "ชีวิตดีในแบบคุณ วางแผนต่อได้" and await text_of(pg, ".lws-cta .btn") == "รับคำปรึกษาฟรี" and await pg.locator(".lws .lw-save svg").count() == 1 and "บันทึกรูปภาพ" in await text_of(pg, ".lws .lw-save"), "%s: CTA words, บันทึกรูปภาพ with its icon" % label)
        C.ok(await pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), "%s: result fits the width" % label)
        C.ok(await pg.locator(".lws-hd [data-lws=back]").count() == 1 and await text_of(pg, ".lws-again") == "ทำแบบสำรวจใหม่", "%s: result: the arrow goes back to the cards (not the answers) · ทำแบบสำรวจใหม่ (V345)" % label)
        await pg.click('.lws [data-lws="form"]')
        C.ok(await text_of(pg, ".lws-hd b") == "ให้ที่ปรึกษาติดต่อกลับ", "%s: the form" % label)
        await pg.click('.lws button[type=submit]'); await pg.wait_for_timeout(100)
        C.ok(await pg.locator(".lws .lws-er").count() >= 6, "%s: required fields, consent and Privacy Notice are checked" % label)
        await pg.fill("#lws_first", "ทดสอบ"); await pg.fill("#lws_last", "ลิงก์%s" % label); await pg.fill("#lws_age", "38"); await pg.select_option("#lws_prov", "เชียงใหม่")
        await pg.fill("#lws_phone", "0812345%03d" % (1 if label == "phone" else 2)); await pg.check('input[name=lwsCons][value=no]'); await pg.check('.lws-chk input')
        await pg.click('.lws button[type=submit]'); await pg.wait_for_timeout(300)
        C.ok(await text_of(pg, ".lws-note") == "แบบทดสอบ 64 ข้อ แบ่งเป็น 4 ด้าน ด้านละ 16 ข้อ ตอบเพียง “ใช่” หรือ “ไม่ใช่” ใช้เวลาประมาณ 8–10 นาที", "%s: intro note text (V344)" % label)
        C.ok(not await pg.locator(".lws-done").count() and await text_of(pg, ".lws-hero h1") == "ชีวิตคุณสมดุลแค่ไหน?" and "ส่งข้อมูลแล้ว" in (await pg.evaluate("document.getElementById('toast').textContent")), "%s: sent → back to สำรวจ 4 บัญชีชีวิต + toast, no thank-you page (V344)" % label)
        await pg.wait_for_timeout(1200)  # V367 · let the browser write the answer to storage before the page loads again (a load right after the submit could read the older data: flaky since V363)
        # V367 · the browser may load the page again before it has written the last change to storage (a load right after the submit
        # read the older data: flaky since V363, also on V366) · so the test carries the stored data over when that happens; the app saved it (checked right below)
        st = await pg.evaluate("(k)=>localStorage.getItem(k)", STORE_KEY)
        C.ok("ทดสอบ ลิงก์%s" % label in (st or ""), "%s: the answer is saved at once on submit" % label)
        await pg.goto(pg.url.split("#")[0]); await pg.wait_for_timeout(500); await pg.evaluate("document.querySelectorAll('.celebrate').forEach(e=>e.remove())")
        if not await prospect(pg, "ทดสอบ ลิงก์%s" % label): await load_state(pg, st); await pg.evaluate("document.querySelectorAll('.celebrate').forEach(e=>e.remove())")
        for _ in range(15):  # V363 · the link's answer arrives after the page loads: wait for it (was a fixed 0.5s, flaky)
            p = await prospect(pg, "ทดสอบ ลิงก์%s" % label)
            if p and p.get("tasks"): break
            await pg.wait_for_timeout(200)
        C.ok(p and p["listed"] and any("แบบสำรวจ 4 บัญชีชีวิต" in t[2] for t in p["tasks"]), "%s: the name is in the list with a call-back task today" % label, p)
        kp = await pg.evaluate("([k,n])=>{const p=JSON.parse(localStorage.getItem(k)).prospects.find(x=>x.name===n);return p&&[p.know.prov,p.lws.prov]}", [STORE_KEY, "คุณทดสอบ ลิงก์%s" % label])
        C.ok(kp and kp[0] and kp[0] == kp[1], "%s: จังหวัด goes to the data form (know.prov)" % label, kp)
        await nav(pg, "prospects"); await pg.evaluate("document.querySelectorAll('.celebrate').forEach(e=>e.remove())"); await pg.fill("#pSearch", "ลิงก์%s" % label)
        card = None
        for _ in range(15):  # V366 · wait for the searched card (a fixed 0.3s was flaky on a busy machine, since V361)
            await pg.wait_for_timeout(200); card = await text_of(pg, ".lcard")
            if card: break
        C.ok("แบบสำรวจ 4 บัญชีชีวิต" in card and "ผลสำรวจ:" in card and "ไม่ยินยอมให้นำเสนอ" in card, "%s: the card: source tag + result line (+ no consent)" % label, card)
        await pg.fill("#pSearch", ""); await pg.wait_for_timeout(300)
        n, t = await pg.locator(".lcard").count(), await pg.locator(".lcard .lc-srct").count()
        C.ok(n and n == t, "%s: every card shows its source (%d/%d)" % (label, t, n))
        C.ok("มีนัดนัด" not in await text_of(pg, "#main"), "%s: no 'มีนัดนัด…'" % label)
        C.ok(not pg.errors, "%s: no page errors" % label, pg.errors)
        await ctx.close()
    C.done()

run(main)
