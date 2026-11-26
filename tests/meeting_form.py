"""V330 · a meeting of a name at ผู้มุ่งหวัง opens the data form, from every way in (the calendar, the customer list, a late meeting
on the home page); finishing the data form records the meeting as met. The old 4-answer meeting form is not used at that stage.

Run: python3 tests/meeting_form.py [path/to/index.html]
"""
from helpers import *
import json

C = Check("meeting_form")


async def main(b):
    ctx, pg = await open_app(b, "2026-11-02")
    await nav(pg, "calendar")
    await pg.evaluate("()=>{const b=document.querySelector('main [data-evres]');b&&b.click()}"); await pg.wait_for_timeout(500)
    C.ok(await pg.locator(".sf-tab").count() == 3 and not await pg.locator("#cfPage").count(), "calendar บันทึกผล → ข้อมูลผู้มุ่งหวัง")
    await person(pg, "พี่ต้อม ร้านกาแฟ")
    C.ok(await pg.locator(".sf-tab").count() == 3 and not await pg.locator("#cfPage").count(), "customer list → the same data form")
    C.ok(not pg.errors, "no page errors (2 Nov)", pg.errors)
    st = await get_state(pg); await ctx.close()

    # a meeting from yesterday that was never recorded: shown apart on the home page; it opens the data form, and finishing it records the meeting
    ctx, pg = await open_app(b, "2026-11-03", state=st)
    await nav(pg, "home")
    C.ok(await pg.locator(".late-meet").count() == 1, "home shows 'นัดที่ยังไม่บันทึกผล' outside the folded box")
    name = await pg.evaluate("()=>{const c=document.querySelector('.late-meet .tk-list > *');const n=c.querySelector('.tk-title').innerText.trim();c.querySelector('button.btn').click();return n}")
    await pg.wait_for_timeout(500)
    C.ok(await pg.locator(".sf-tab").count() == 3 and not await pg.locator("#cfPage").count(), "late meeting on home → the data form", name)
    await pg.fill("#kn_page", "40"); await pg.click('[data-sf="tab"][data-v="2"]'); await pg.wait_for_timeout(200); await pg.click('[data-sf="done"]'); await pg.wait_for_timeout(500)
    S = json.loads(await get_state(pg))
    C.ok(any(a["kind"] == "meet" and a["date"] == "2026-11-02" for a in S["acts"]), "finishing the data form records yesterday's meeting as met")
    await nav(pg, "home")
    left = await text_of(pg, ".late-meet") or ""
    C.ok(name not in left, "the late meeting is gone from the home page", left)
    C.ok(not pg.errors, "no page errors (3 Nov)", pg.errors)
    await ctx.close()

run(main)
C.done()
