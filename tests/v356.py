"""V356 · prospect data by device: birthday (day/month/year) → age, family members, 6 income ranges,
list card/table view + multi-condition filter with a match count, logo → first page, survey buttons side by side."""
from helpers import *

async def main(b):
    C = Check("v356")
    for size in (PHONE, TABLET):
        ctx, pg = await open_app(b, size=size); await clean(pg)
        tag = "phone" if size == PHONE else "tablet"
        # logo → home
        await nav(pg, "prospects"); await pg.click("button.brand"); await pg.wait_for_timeout(300)
        C.ok(await pg.evaluate("localStorage.getItem('aam-view2')") == "home", "%s: tapping AAM goes to หน้าหลัก" % tag)
        # V357 · trophy button → รางวัลของฉัน page; the home page has no rewards card
        C.ok(await pg.locator("#main .rw-card").count() == 0 and await pg.locator("#prizeBtn:not([hidden])").count() == 1, "%s: no rewards card on หน้าหลัก · trophy button in the top bar" % tag)
        C.ok(await pg.locator("#prizeBtn .pz-dot").count() == 1, "%s: green dot when a spin is waiting" % tag)
        C.ok(await pg.locator("#userBox .av").count() == 0 and "ตัวแทน" in await text_of(pg, "#userBox"), "%s: no person icon · name and position stay (V358)" % tag)
        await pg.click("#prizeBtn"); await pg.wait_for_timeout(400)
        C.ok(await pg.locator(".celebrate .wheel-card").count() == 1 and await pg.locator(".wheel-legend .pz-emo").count() == 4, "%s: gift button opens the wheel · 4 prizes as emoji (V358)" % tag)
        await pg.click('[data-wh="spin"]'); await pg.wait_for_timeout(5500)
        await pg.evaluate("document.querySelectorAll('.celebrate').forEach(e=>e.remove())"); await nav(pg, "home")
        C.ok(await pg.locator("#prizeBtn .pz-dot").count() == 0, "%s: no dot once the spin is used" % tag)
        await pg.click("#prizeBtn"); await pg.wait_for_timeout(300)
        C.ok(await text_of(pg, "#main h1") == "รางวัลของฉัน" and await pg.locator("#main .rw-card .rw-road").count() == 1 and await pg.get_attribute("#prizeBtn", "aria-current") == "page", "%s: รางวัลของฉัน opens as its own page" % tag)
        # survey buttons: share left, start right, same row
        await nav(pg, "script"); await pg.wait_for_timeout(200)
        bx = await pg.evaluate("[...document.querySelectorAll('.lw-card .lws-btns button')].map(b=>{const r=b.getBoundingClientRect();return [b.dataset.lwsact,Math.round(r.left),Math.round(r.top)]})")
        C.ok(len(bx) == 2 and bx[0][0] == "share" and bx[1][0] == "all" and bx[0][1] < bx[1][1] and bx[0][2] == bx[1][2], "%s: ส่งลิงก์ให้เพื่อน left · เริ่มทำแบบสำรวจ right, one row" % tag, bx)
        # filter page + count
        await nav(pg, "prospects"); await pg.click('[data-act="pfOpen"]'); await pg.wait_for_timeout(300)
        C.ok(await pg.locator(".pf-page").count() == 1 and await pg.locator("dialog[open]").count() == 0, "%s: filter is a full page, not a popup" % tag)
        C.ok(await pg.locator('[data-pf="inc"]').count() == 6, "%s: 6 income ranges in the filter" % tag)
        await pg.click('[data-pf="kids"][data-v="มีบุตร"]'); await pg.wait_for_timeout(200)
        go_txt = await text_of(pg, "#pfGo")
        await pg.click("#pfGo"); await pg.wait_for_timeout(300)
        head = await text_of(pg, "#main")
        C.ok("ตรงเงื่อนไข" in head and go_txt.startswith("ดู "), "%s: match count shown (%s)" % (tag, go_txt))
        # table view
        await pg.click('[data-act="pView"][data-v="table"]'); await pg.wait_for_timeout(300)
        C.ok(await pg.locator("table.pt tbody tr[data-open]").count() >= 1, "%s: table view lists the names" % tag)
        sw = await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        C.ok(sw, "%s: the page itself does not scroll sideways (table scrolls in its box)" % tag)
        await pg.click('[data-act="pfClear"]'); await pg.click('[data-act="pView"][data-v="card"]'); await pg.wait_for_timeout(200)
        # birthday → age, family on คุณบอส
        await pg.fill("#pSearch", "บอส"); await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('#plist .lcard .lc-btn, #plist .lcard button').click()"); await pg.wait_for_timeout(500)
        await pg.evaluate("[...document.querySelectorAll('#main button')].find(b=>/^2(\\s|$)/.test(b.innerText.trim())).click()"); await pg.wait_for_timeout(400)
        C.ok(await pg.locator('select[data-kdob]').count() == 3 and await pg.locator(".kn-agecalc").count() == 1, "%s: วันเกิด วัน/เดือน/ปี and age is worked out" % tag)
        C.ok(await pg.locator(".fam-m").count() == 4, "%s: 4 family members shown" % tag)
        await pg.click('[data-kfam="new"]'); await pg.wait_for_timeout(300)
        C.ok(await pg.locator("#famAge").count() == 1, "%s: add member page opens" % tag)
        C.ok(not pg.errors, "%s: no page errors %s" % (tag, pg.errors[:2]))
        await ctx.close()
    C.done()

run(main)
