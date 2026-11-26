"""V291 · Activity Planner in 3 pages (the V291 home tiles were taken back in V292; see media_review_dash.py).

Planner: the first planner page is unchanged; page 1 asks two questions; page 2 shows the plan only (no form above it);
page 3 has the goal, a names notice, this week against the plan, this month, and one main button.
The calculation itself is checked by rules.py (snapshot), so here only what the screens show.
Home: no social task or tab any more; two shortcut tiles; the company link opens and, back in AAM, one question records it.
"""
import asyncio, json
from helpers import *


async def main():
    C = Check("planner_pages")
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx, pg = await open_app(b, "2026-11-02")
        # ---- planner
        await nav(pg, "planner")
        first = await text_of(pg, "#main")
        C.ok("วางแผนงาน" in first and await pg.locator('[data-gact="new"]').count() == 1, "first planner page: one start button (V315)")
        await pg.click('[data-gact="new"]'); await pg.wait_for_timeout(300)
        C.ok(await pg.locator("#gTarget").count() == 1 and await pg.locator("#gRes").count() == 0, "page 1: the two questions only")
        p1 = await text_of(pg, "#main")
        C.ok("อยากขายเพิ่มเท่าไร" in p1 and "ภายในวันไหน" in p1, "page 1: target (ขายเพิ่ม) and end date")
        await pg.click('[data-gq="300000"]'); await pg.wait_for_timeout(200)
        await pg.click('[data-gend$="12-31"]'); await pg.wait_for_timeout(200)
        await pg.click('[data-gact="toPlan"]'); await pg.wait_for_timeout(400)
        C.ok(await pg.locator("#gRes").count() == 1 and await pg.locator("#gTarget").count() == 0, "page 2: the plan on its own page")
        acts = await pg.evaluate("[...document.querySelectorAll('#gRes .pa-act')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())")
        C.ok(len(acts) == 4 and all(any(w in x for x in acts) for w in ["ติดต่อ 60", "นัดพบ 12", "เสนอขาย 9", "ปิดการขาย 6"]), "page 2 (V316 design A): the whole plan as 4 activity rows · totals unchanged (rules.py checks the calculation)", acts)
        page2 = await text_of(pg, "#main")
        C.ok("💡" not in page2 and "฿300,000" in page2 and "FYC" not in page2, "page 2: no 💡, ขายเพิ่ม target, no FYC")
        await pg.click('[data-gact="toForm"]'); await pg.wait_for_timeout(300)
        C.ok(await pg.input_value("#gTarget") == "300,000", "ปรับเป้า: back to page 1 with the target kept")
        await pg.click('[data-gact="toPlan"]'); await pg.wait_for_timeout(400)
        await pg.click('[data-gact="use"]'); await pg.wait_for_timeout(700)
        await clean(pg); await close_dialog(pg)
        C.ok("ต้องเพิ่มอีก" in await text_of(pg, ".pl-names") and await pg.locator('.pl-names [data-gact="names"]').count() == 1, "page 3: names notice with its เพิ่มรายชื่อ button")
        m = await text_of(pg, "#main")
        C.ok("พฤศจิกายน 2569" in m and "฿143,182" in m and await pg.locator(".pa-act").count() >= 4, "page 3 (V316): this month against this month's plan, 4 activity rows")
        C.ok(await text_of(pg, ".pt-head h1") == "เป้า ฿300,000 ถึง 31 ธ.ค." and await pg.locator(".page-back[data-gact=back]").inner_text() == "‹ แผนงานของฉัน", "page 3: the plan's own page head, back to แผนงานของฉัน")
        C.ok(not pg.errors, "no page errors", pg.errors)
        await b.close()
    C.done()

asyncio.run(main())
