"""Phone and tablet checks for every role, plus the layout rules agreed for the sales path.

- every page of every role opens without errors and without sideways scrolling (phone 390, tablet 820 and 1180)
- big buttons in one group: icons and text start at the same place (V289)
- the customer header shows each fact once: no "เพิ่มเมื่อ", no "สนใจ" chip when that is the usual status (V289)
- record pages start with the question: no sales-path card and no date in the record heading (V289)
- a page that opens as a window puts the focus on its title, not on "‹ ย้อนกลับ" (iPhone drew a ring around it)
- no emoji on the sales-path pages; Call Program only where it is allowed (V286)

Run: python3 tests/screens.py [path/to/index.html]
"""
from helpers import *

C = Check("screens")
ROLES = [("agent", None), ("manager", "team"), ("tm", "team"), ("admin", None)]
ALIGN = """()=>{const groups=[...document.querySelectorAll('main .ax-bar')].filter(g=>g.getBoundingClientRect().height>0);
  return groups.map(g=>{const xs=[...g.querySelectorAll(':scope > .ax')].map(b=>{const f=b.querySelector('.ax-face'),t=b.querySelector('.ax-ft');
    return f&&t?[Math.round(b.getBoundingClientRect().left),Math.round(f.getBoundingClientRect().left),Math.round(t.getBoundingClientRect().left)]:null});
    const cols={};xs.forEach(x=>{if(!x)return;(cols[x[0]]=cols[x[0]]||[]).push(x)});
    return Object.values(cols).every(c=>c.every(x=>x[1]===c[0][1]&&x[2]===c[0][2]))&&xs.every(Boolean)})}"""
EMOJI = r"[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]"


async def devices(b):
    for label, size in [("phone", PHONE), ("tablet", TABLET), ("tablet-wide", TABLET_WIDE)]:
        ctx, pg = await open_app(b, "2026-11-02", size=size, touch=True)
        bad = []
        for r, tab in ROLES:
            await role(pg, r, tab)
            views = await pg.evaluate("()=>[...document.querySelectorAll('#sideNav [data-view]')].map(b=>b.dataset.view)")
            for v in views:
                await nav(pg, v)
                if await pg.evaluate("()=>document.documentElement.scrollWidth>innerWidth+1"):
                    bad.append("%s/%s" % (r, v))
        C.ok(not bad, "%s: no page scrolls sideways (all roles, all pages)" % label, bad)
        C.ok(not pg.errors, "%s: no page errors" % label, pg.errors[:3])
        await ctx.close()


async def layout(b):
    ctx, pg = await open_app(b, "2026-11-02")
    await add_name(pg, "ฝ้าย")
    C.ok(all(await pg.evaluate(ALIGN)), "contact page: icons and text line up in every button group")
    C.ok(not await pg.locator(".gt-panel ~ section .path, .home.pp .path").count(), "record page has no sales-path card")
    C.ok(await pg.locator(".sf-path li").count() == 6 and "ขั้น 1 จาก 6" in (await text_of(pg, ".sf-path-cap") or ""), "V324: the stage form shows the sales path on top (6 steps, view only)")
    C.ok(await pg.locator(".sf-q").count() == 3, "V324: a new name opens on the รายชื่อ form")
    head = await text_of(pg, "#ppHd") or ""
    C.ok("เพิ่มเมื่อ" not in head, "header has no 'เพิ่มเมื่อ' (it is in the history)", head)
    await pg.click('[data-sf="ans"][data-v="yes"]'); await pg.click('[data-sf="save"]'); await pg.wait_for_timeout(400)
    await book_meeting(pg, "ฝ้าย", "2026-11-02"); await person(pg, "ฝ้าย")
    head = await text_of(pg, "#ppHd") or ""
    C.ok("สนใจ" not in head, "customer header: no 'สนใจ' chip for the usual status", head)
    C.ok(all(await pg.evaluate(ALIGN)), "customer page: icons and text line up")
    emoji = await pg.evaluate("(re)=>(document.querySelector('main').innerText.match(new RegExp(re,'gu'))||[])", EMOJI)
    C.ok(not emoji, "customer page: no emoji", emoji)

    await nav(pg, "prospects"); await tap(pg, "เพิ่มรายชื่อ")
    focus = await pg.evaluate("()=>document.activeElement.tagName")
    C.ok(focus in ("H2", "INPUT"), "a page opened as a window starts with the focus on its title or its first text box, never on a button", focus)
    await close_dialog(pg)

    for r, tab, want in [("agent", None, True), ("manager", "team", False), ("tm", "team", False)]:
        await role(pg, r, tab); await nav(pg, "prospects")
        n = await pg.evaluate("()=>[...document.querySelectorAll('main button')].filter(b=>b.innerText.includes('Call Program')&&b.getBoundingClientRect().height>0).length")
        C.ok((n > 0) == want, "Call Program %s for %s%s" % ("shown" if want else "hidden", r, " (team view)" if tab else ""), n)
    C.ok(not pg.errors, "no page errors (layout)", pg.errors)
    await ctx.close()


async def main(b):
    await layout(b)
    await devices(b)

run(main)
C.done()
