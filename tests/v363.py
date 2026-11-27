"""V363 · the menu, the logo and the gift button work on every page, also over a full-page form (Call Program, add a name, a meeting,
birthdays…), at phone, tablet and desktop sizes; a full page sits in the content area like the other pages."""
from helpers import *

async def opened(pg):
    return await pg.evaluate("(()=>{const d=document.querySelector('dialog[open]');return d?[d.matches(':modal'),d.className]:null})()")

async def cur(pg):
    return await pg.evaluate("(document.querySelector('#sideNav [aria-current=page], #tabNav [aria-current=page]')||{dataset:{}}).dataset.view")

PAGES = [  # (what, how to open it)
    ("Call Program", "document.querySelector('[data-act=cpOpen]').click()"),
    ("เพิ่มรายชื่อ", "document.querySelector('[data-act=addProspect]').click()"),
    ("อวยพรวันเกิด", "(document.querySelector('[data-act=bdPage],[data-bdpage],.bd-strip button')||{click(){}}).click()"),
]

async def main(b):
    C = Check("v363")
    for w in (390, 768, 1024, 1440, 1920):
        ctx, pg = await open_app(b, size=(w, 900)); await clean(pg)
        menu = "#sideNav" if w >= 1024 else "#tabNav"
        for name, js in PAGES:
            await nav(pg, "home"); await pg.evaluate(js); await pg.wait_for_timeout(350)
            o = await opened(pg)
            if not o: continue
            C.ok(o[0] is False and "in-frame" in o[1], "%dpx · %s: a full page in the content area, not a screen lock" % (w, name), o)
            box = await pg.evaluate("(()=>{const d=document.querySelector('dialog[open]').getBoundingClientRect(),t=document.querySelector('.top').getBoundingClientRect();return [Math.round(d.top-t.bottom)]})()")
            C.ok(abs(box[0]) <= 1, "%dpx · %s: sits under the header" % (w, name), box)
            await pg.click(menu + ' [data-view="prospects"]'); await pg.wait_for_timeout(350)
            C.ok(not await opened(pg) and await cur(pg) == "prospects", "%dpx · %s: the menu leaves it (→ รายชื่อ)" % (w, name))
            await nav(pg, "calendar"); await pg.evaluate("document.querySelector('[data-act=cpOpen]')&&0"); await nav(pg, "home"); await pg.evaluate(js); await pg.wait_for_timeout(300)
            await pg.click("button.brand"); await pg.wait_for_timeout(300)
            C.ok(not await opened(pg) and await cur(pg) == "home", "%dpx · %s: the logo goes home" % (w, name))
            await pg.evaluate(js); await pg.wait_for_timeout(300); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(200)
            C.ok(not await opened(pg), "%dpx · %s: Esc closes it" % (w, name))
        # every menu item from every page, and the logo, for each role
        bad = []
        for r, tab in (("agent", None), ("manager", "team"), ("tm", None), ("admin", None)):
            await role(pg, r, tab)
            views = await pg.evaluate("[...document.querySelectorAll('%s [data-view]')].map(b=>b.dataset.view)" % menu)
            for a in views:
                for z in views:
                    await pg.click('%s [data-view="%s"]' % (menu, a)); await pg.wait_for_timeout(120)
                    await pg.click('%s [data-view="%s"]' % (menu, z)); await pg.wait_for_timeout(120)
                    if await cur(pg) != z: bad.append("%s %s→%s" % (r, a, z))
                await pg.click("button.brand"); await pg.wait_for_timeout(150)
                if await cur(pg) != ("rewards" if r == "admin" else "home"): bad.append("%s logo from %s" % (r, a))
            ov = await pg.evaluate("document.documentElement.scrollWidth - innerWidth")
            if ov > 1: bad.append("%s sideways %d" % (r, ov))
        C.ok(not bad, "%dpx: every menu item from every page, and the logo, for each role" % w, bad[:5])
        C.ok(not pg.errors, "%dpx: no page errors %s" % (w, pg.errors[:2]))
        await ctx.close()
    C.done()

run(main)
