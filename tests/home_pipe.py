"""V355 · the sales path also sits at the bottom of the home page (agent, and UM/TM in กิจกรรมของฉัน); รายชื่อ keeps its own.
Tapping a stage on the home page opens รายชื่อ at that stage."""
from helpers import *

async def main(b):
    C = Check("home_pipe")
    for size in (PHONE, TABLET):
        ctx, pg = await open_app(b, size=size); await clean(pg)
        last = await pg.evaluate("[...document.querySelectorAll('#main .home > *:not(.hs-main):not(.hs-side), #main .home > .hs-side > *')].pop().className")  # V362 · the right column (hs-side) holds the last boxes
        C.ok("list-pipe" in last, "home: เส้นทางการขาย is the last box (%s)" % last)
        C.ok(await pg.locator("#main .list-pipe [data-hstage]").count() == 8 and await pg.locator("#main .list-pipe .add-one").count() == 0, "home: 8 stages, no second เพิ่มรายชื่อ")
        await pg.click('#main [data-hstage="2"]'); await pg.wait_for_timeout(300)
        C.ok(await text_of(pg, ".page-head h1") == "รายชื่อของฉัน" and await pg.locator('[data-lstage="2"][aria-pressed="true"]').count() == 1, "tap a stage → รายชื่อ at that stage")
        C.ok(await pg.locator("#main .list-pipe [data-lstage]").count() == 8 and await pg.locator("#main .list-pipe .add-one").count() == 1, "รายชื่อ keeps its own เส้นทางการขาย and เพิ่มรายชื่อ")
        C.ok(not pg.errors, "no page errors %s" % pg.errors[:2])
        await ctx.close()
    C.done()

run(main)
