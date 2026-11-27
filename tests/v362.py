"""V362 · responsive layout: Mobile < 768 · Tablet 768–1023 (tab bar) · Desktop 1024–1439 (side menu) · Large ≥ 1440.
Every role × every menu × 390 / 768 / 1024 / 1280 / 1366 / 1440 / 1920: no sideways page scroll, the right menu, the logo goes home;
plus the wide-screen layouts (home figures, list table by default, person 2 columns, planner side by side, tools grid, pop-up size)."""
from helpers import *

WIDTHS = [390, 768, 1024, 1280, 1366, 1440, 1920]
ROLES = [("agent", None), ("manager", "team"), ("tm", "team"), ("admin", None)]

async def main(b):
    C = Check("v362")
    for w in WIDTHS:
        ctx, pg = await open_app(b, size=(w, 900), pview=None); await clean(pg)
        bad = []
        for r, tab in ROLES:
            await role(pg, r, tab)
            side = await pg.evaluate("getComputedStyle(document.querySelector('.side')).display !== 'none'")
            bar = await pg.evaluate("getComputedStyle(document.querySelector('#tabNav')).display !== 'none'")
            if (side, bar) != ((w >= 1024), (w < 1024)): bad.append("%s menu side=%s bar=%s" % (r, side, bar))
            views = await pg.evaluate("[...document.querySelectorAll('%s [data-view]')].map(b=>b.dataset.view)" % ("#sideNav" if w >= 1024 else "#tabNav"))
            for v in views:
                await nav(pg, v)
                ov = await pg.evaluate("document.documentElement.scrollWidth - innerWidth")
                if ov > 1: bad.append("%s/%s scrolls sideways %dpx" % (r, v, ov))
            await pg.click("button.brand"); await pg.wait_for_timeout(250)
            want = "rewards" if r == "admin" else "home"
            cur = await pg.evaluate("(document.querySelector('#sideNav [aria-current=page], #tabNav [aria-current=page]')||{dataset:{}}).dataset.view")
            if cur != want: bad.append("%s logo → %s" % (r, cur))
        C.ok(not bad, "%dpx: every role and menu — right menu, no sideways scroll, logo goes home" % w, bad[:4])
        await role(pg, "agent")
        await nav(pg, "home")
        C.ok(await pg.locator(".hs-sum").is_visible() == (w >= 768), "%dpx: home figures (today / meetings / earlier / done) %s" % (w, "shown" if w >= 768 else "hidden on phones"))
        cols = await pg.evaluate("getComputedStyle(document.querySelector('.home-solo')).display === 'grid'")
        C.ok(cols == (w >= 1280), "%dpx: home in 2 columns only from 1280px" % w)
        await nav(pg, "prospects")
        C.ok((await pg.locator("table.pt").count() > 0) == (w >= 1024), "%dpx: the list opens on %s" % (w, "the table" if w >= 1024 else "cards"))
        await nav(pg, "script")
        n = await pg.evaluate("getComputedStyle(document.querySelector('.sc-hub')).gridTemplateColumns.split(' ').length")
        C.ok(n == (3 if w >= 1024 else 1), "%dpx: tools in a %d-column grid" % (w, n))
        await nav(pg, "planner"); await pg.click('[data-gact="new"] >> nth=0'); await pg.wait_for_timeout(300)
        C.ok((await pg.locator(".pl-pair").count() == 1) == (w >= 1024), "%dpx: planner target and result %s" % (w, "side by side" if w >= 1024 else "on separate pages"))
        await nav(pg, "calendar"); await pg.evaluate("()=>{const b=[...document.querySelectorAll('#main button')].find(x=>/เพิ่มนัดหมาย/.test(x.innerText));b&&b.click()}"); await pg.wait_for_timeout(400)
        dm = await pg.evaluate("(()=>{const d=document.querySelector('dialog[open]');return [d.matches(':modal'), Math.round(d.querySelector('#dlgForm').getBoundingClientRect().width)]})()")
        C.ok(dm[0] is False and dm[1] <= (1440 if w >= 1440 else 1280), "%dpx: a full-page form sits in the content area like the other pages (V363), %dpx wide" % (w, dm[1]))
        await close_dialog(pg)
        await nav(pg, "prospects"); await pg.fill("#pSearch", "ป้าหน่อย"); await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('#plist .lc-name, #plist tr[data-open]').click()"); await pg.wait_for_timeout(500); await clean(pg)
        cc = await pg.evaluate("getComputedStyle(document.querySelector('#main .home.pp')).columnCount")
        C.ok((cc == "2") == (w >= 1280), "%dpx: customer page in %s" % (w, "2 columns" if w >= 1280 else "1 column"))
        # a click inside the page must not redraw it (the page name is data-page, never data-view, which the menu listens to)
        await role(pg, "manager"); await nav(pg, "home")
        if await pg.locator("#lateBox summary").count():
            await pg.click("#lateBox summary"); await pg.wait_for_timeout(250)
            C.ok(await pg.evaluate("document.querySelector('#lateBox').open"), "%dpx: งานค้างจากวันก่อน opens (a click in the page does not redraw it)" % w)
        C.ok(await pg.evaluate("!document.querySelector('#main').hasAttribute('data-view')"), "%dpx: the page area carries no data-view" % w)
        C.ok(not pg.errors, "%dpx: no page errors %s" % (w, pg.errors[:2]))
        await ctx.close()
    C.done()

run(main)
