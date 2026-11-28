"""Yearly policy review ·
team dashboard (periods, today's tasks, sales path by team and person) · the same layout on phone, tablet and desktop."""
import asyncio, json
from helpers import *

SETNOI = """(k)=>{const S=JSON.parse(localStorage.getItem(k));const p=S.prospects.find(x=>x.name==='ป้าหน่อย ข้างบ้าน');p.policies[0].issuedAt='2025-11-25';p.policies.forEach(x=>{x.delivered=x.delivered||'2025-11-30'});localStorage.setItem(k,JSON.stringify(S))}"""



async def main():
    C = Check("media_review_dash")
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx, pg = await open_app(b, "2026-11-02", touch=True)
        # ---- yearly review
        await person(pg, "ป้าหน่อย ข้างบ้าน")
        nc = await text_of(pg, "#nowCard")
        C.ok("ทบทวนกรมธรรม์ครั้งถัดไป" in nc and not await pg.locator("#nowCard .ax").count() and "บันทึกการติดต่อ" in nc, "customer, anniversary far away: next review shown, no main button", nc)
        C.ok(not await pg.locator(".conv.after").count(), "the old 'บันทึกเพิ่มเติมหลังการขาย' card is gone")
        await pg.click('#nowCard [data-k="care"]'); await pg.wait_for_timeout(300)
        C.ok(await text_of(pg, "dialog[open] h2") == "บันทึกการติดต่อลูกค้า" and await pg.locator("dialog[open] .ax-face svg").count() == 3, "บันทึกการติดต่อลูกค้า: 3 answers as faces")
        await close_dialog(pg)
        for _ in range(3):  # V364 · the change can be overwritten by a save still running from the page before (flaky since V362): set it again until it holds
            await pg.wait_for_timeout(400); await pg.evaluate(SETNOI, STORE_KEY); await pg.reload(); await pg.wait_for_timeout(700); await clean(pg)
            if await pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).prospects.find(x=>x.name==='ป้าหน่อย ข้างบ้าน').policies[0].issuedAt==='2025-11-25'", STORE_KEY): break
        st = json.loads(await get_state(pg))
        C.ok(any(x["kind"] == "review" and x["status"] == "todo" for x in st["tasks"]), "30 days before the anniversary (V305): a task นัดทบทวนกรมธรรม์")
        await person(pg, "ป้าหน่อย ข้างบ้าน")
        C.ok("นัดทบทวนกรมธรรม์" in await text_of(pg, "#nowCard .ax"), "main button นัดทบทวนกรมธรรม์")
        await pg.click('#nowCard [data-k="review"]'); await pg.wait_for_timeout(300)
        C.ok(await pg.locator('dialog[open] input[name="purpose"][value="review"]:checked').count() == 1, "booking page: ทบทวนกรมธรรม์ประจำปี picked")
        await pg.evaluate("document.querySelector('dialog[open] input[name=time]').value='14:00'")
        await pg.click("dialog[open] button[type=submit]"); await pg.wait_for_timeout(500); await clean(pg)
        st = json.loads(await get_state(pg))
        nid = [x for x in st["prospects"] if x["name"] == "ป้าหน่อย ข้างบ้าน"][0]["id"]
        C.ok(not any(x["kind"] == "review" and x["status"] != "done" and x.get("prospectId") == nid for x in st["tasks"]), "booked: her review task is done")
        await pg.click('#nowCard [data-act="nowEv"]'); await pg.wait_for_timeout(300)
        C.ok(await text_of(pg, "dialog[open] h2") == "บันทึกผลการทบทวนกรมธรรม์" and await pg.locator("dialog[open] .ax-face svg").count() == 3, "review record: 3 answers as faces")
        await pg.click('[data-rv="think"]'); await pg.click('[data-rvn="0"]'); await pg.click('[data-rv="save"]'); await pg.wait_for_timeout(500)
        st = json.loads(await get_state(pg)); noi = [x for x in st["prospects"] if x["name"] == "ป้าหน่อย ข้างบ้าน"][0]
        C.ok(noi.get("reviewedAt") == "2026-11-02" and any(a.get("code") == "review" for a in st["acts"]), "saved: reviewed today, in the history")
        C.ok(any(x["prospectId"] == noi["id"] and x["date"] == "2026-11-16" and x["status"] != "done" for x in st["tasks"]), "ขอคิดดูก่อน: follow-up in 2 weeks")
        await clean(pg); await person(pg, "ป้าหน่อย ข้างบ้าน")
        C.ok("2570" in await text_of(pg, "#nowCard"), "next review moves to next year")
        # ---- team dashboard
        await nav(pg, "home"); await role(pg, "manager", "team")
        # V294 · UM / TM team view: one layout: no search, no สร้างสื่อ, no weekly contacts, no "ดูรายงานเพิ่ม"
        C.ok(not await pg.locator("#main .home-find, .dash-soc, .dash-trend, .dash-more").count(), "UM team: no search, สร้างสื่อ, weekly contacts or ดูรายงานเพิ่ม")
        C.ok(await pg.locator(".dash-filter .rng input[data-range]").count() == 2 and await pg.locator(".dash-mx").count() == 1 and await pg.locator(".coach-card").count() == 1, "UM team: date range, sales path, coaching")
        await role(pg, "tm", "team"); await nav(pg, "home")
        C.ok(not await pg.locator("#main .home-find, .dash-soc, .dash-trend, .dash-more").count() and await pg.locator(".dash-mx").count() == 1, "TM team: the same layout")
        await role(pg, "manager", "me"); await nav(pg, "home")
        C.ok(await pg.locator("#main .home-find").count() == 1, "UM ของฉัน: own home keeps the search")
        await role(pg, "tm", "team"); await nav(pg, "home")  # V347 · BDM removed: the same dashboard as the TM team view
        C.ok(await pg.locator('.rng input[data-range="from"]').input_value() == "2026-11-01" and await pg.locator('.rng input[data-range="to"]').input_value() == "2026-11-02" and not await pg.locator(".dash-per").count(), "BDM: one date range (ตั้งแต่–ถึง) · opens on the 1st of the month to today")
        C.ok("1 พ.ย. 2569" in await text_of(pg, ".rng") and "ตั้งแต่" in await text_of(pg, ".rng"), "the dates show in Thai (พ.ศ.)")
        first = await pg.evaluate("[...document.querySelector('.dash').children].map(x=>x.className)")
        C.ok(first[0] == "dash-filter" and "dash-mx" in first[1] and "dash-today" in first[2], "filter (dates first, then the picker), then the sales path, then today's tasks", first)
        C.ok(await pg.evaluate("(()=>{const f=document.querySelector('.dash-filter');return f.children[0].classList.contains('rng')})()"), "TM team: the dates lead the filter row")
        C.ok(not await pg.locator("#main .home-find, .dash-sum, .dash-soc, .dash-trend, .dash-more").count(), "TM team: no search, 4 figures, สร้างสื่อ, weekly contacts or ดูรายงานเพิ่ม")
        nd = await pg.evaluate("[...document.querySelectorAll('.mx tbody tr')].map(r=>r.classList.contains('mx-need'))")
        C.ok(nd == sorted(nd, reverse=True), "red rows come first", nd)
        C.ok("% ไปต่อ" in await text_of(pg, ".mx-t"), "total row: % from the column before")
        await pg.evaluate("([k,v])=>{const f=document.querySelector('input[data-range='+k+']');f.value=v;f.dispatchEvent(new Event('change',{bubbles:true}))}", ["from", "2026-11-02"]); await pg.wait_for_timeout(300)
        hd = await pg.evaluate("[...document.querySelectorAll('.mx th')].map(x=>x.innerText.replace(/\\s+/g,''))")
        C.ok(hd[1:] == ["รายชื่อ", "ผู้มุ่งหวัง", "วิเคราะห์ข้อมูล", "เสนอขาย", "ปิดการขาย", "ออกกรมธรรม์", "ปฏิเสธ"], "the same sales path as the list page", hd)
        C.ok(await pg.locator(".dash-today .dt-p").count() >= 1 and "ยังไม่เริ่ม" in await text_of(pg, ".dash-today"), "today: who has not started, by name")
        C.ok("2 พ.ย. 2569" in await text_of(pg, ".dash-mx h2"), "one day chosen: the matrix title says the date")
        nt = await text_of(pg, ".mx-need")
        C.ok(nt and ("ไม่มีกิจกรรม" in nt or "ยังไม่เคยบันทึก" in nt), "nothing in the period: red, with days since the last activity", nt)
        await pg.evaluate("([k,v])=>{const f=document.querySelector('input[data-range='+k+']');f.value=v;f.dispatchEvent(new Event('change',{bubbles:true}))}", ["from", "2026-11-01"]); await pg.wait_for_timeout(300)
        C.ok("1–2 พ.ย. 2569" in await text_of(pg, ".dash-mx h2"), "the range is kept and shown in the title")
        # coaching (V296 sample data has 90 days of history): one card per person who needs help, tips with the task tile icons
        C.ok(await pg.locator(".coach-card .cc-p").count() >= 2 and await pg.locator(".coach-card .cc-tip .tk-ico svg").count() >= 2 and not await pg.locator(".coach-card table").count(), "coaching: cards per person, tip icons in task tiles")
        C.ok(await pg.locator(".coach-card .cc-few .tk-ico").count() == 1, "coaching: too little data → one line with a grey tile")
        cc = await text_of(pg, ".coach-card")
        C.ok("ลูกค้าห่างหาย" not in cc and "ผู้มุ่งหวังห่างหาย" in cc, "coaching: ผู้มุ่งหวังห่างหาย (not ลูกค้า)")
        n0 = await pg.locator(".mx-s").count(); await pg.locator('[data-act="dashOpen"]').first.click(); await pg.wait_for_timeout(300)
        C.ok(await pg.locator(".mx-s").count() > n0, "a team opens to show its people")
        C.ok(not await pg.evaluate("document.documentElement.scrollWidth>innerWidth+1"), "phone: no sideways scroll")
        C.ok(not pg.errors, "no page errors (phone)", pg.errors)
        await ctx.close()
        # ---- the same layout on tablet and desktop
        ctx, pg = await open_app(b, "2026-11-02", size=TABLET, touch=True)
        await person(pg, "น้องพลอย เพื่อนมหาลัย")
        ys = await pg.evaluate("(()=>{const b=document.querySelector('.sf-row3');return b?[...b.children].map(c=>Math.round(c.getBoundingClientRect().top)):[]})()")  # V324 · โอกาสในการเข้าพบ: สูง / กลาง / ต่ำ
        C.ok(len(ys) == 3 and len(set(ys)) == 1, "tablet: 3 answers in one row", ys)
        await ctx.close()
        ctx, pg = await open_app(b, "2026-11-02", size=(1440, 900))
        await nav(pg, "home"); await pg.evaluate("document.querySelector('#main [data-act=addProspect]').click()"); await pg.wait_for_timeout(300)
        fr = await pg.evaluate("(()=>{const d=document.querySelector('dialog[open]').getBoundingClientRect(),s=document.querySelector('.side').getBoundingClientRect(),h=document.querySelector('.top').getBoundingClientRect();return [Math.round(d.left-s.width),Math.round(d.top-h.bottom)]})()")
        C.ok(fr == [0, 0], "desktop: a full page sits beside the menu and under the header (V363 · not modal: the menu stays usable)", fr)
        C.ok(not pg.errors, "no page errors (tablet / desktop)", pg.errors)
        await ctx.close()
        ctx, pg = await open_app(b, "2026-11-02", touch=True)
        await person(pg, "ป้าหน่อย ข้างบ้าน")
        C.ok(await pg.locator(".path-cap").is_visible() and "ออกกรมธรรม์" in await text_of(pg, ".path-cap"), "phone: the step is written under the sales path")
        await b.close()
    C.done()

asyncio.run(main())
