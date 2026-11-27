"""V360 · ขั้น 5 ปิดการขาย and ขั้น 6 ออกกรมธรรม์ have their own pages on the sales path (path on top, numbered sections, ย้อนกลับ + main button);
step titles are written the same way on every step; the card buttons name the step."""
import json
from helpers import *

async def card(pg, nm):
    await nav(pg, "prospects"); await pg.fill("#pSearch", nm); await pg.wait_for_timeout(300)
    t = await pg.evaluate("()=>{const b=document.querySelector('#plist .lcard .lc-btn');const t=b?b.innerText:'';b&&b.click();return t}")
    await pg.wait_for_timeout(600); await clean(pg); return t

async def raw(pg, nm):
    S = json.loads(await get_state(pg)); return [x for x in S["prospects"] if x["name"].startswith(nm)][0], S

async def main(b):
    C = Check("v360")
    for size in (PHONE, TABLET):
        tag = "phone" if size == PHONE else "tablet"
        ctx, pg = await open_app(b, size=size); await clean(pg)
        # titles on every step: "N. คำนาม", no question marks
        await card(pg, "น้องพลอย")
        qt = await pg.evaluate("[...document.querySelectorAll('.sf-qt')].map(e=>e.innerText.trim())")
        C.ok(qt[:3] == ["1. เรื่องที่สนใจ", "2. โอกาสในการเข้าพบ", "3. ความสนใจคุยต่อ"] and not any("?" in x for x in qt), "%s: step 1 titles" % tag, qt)
        t = await card(pg, "คุณบอส")
        C.ok(t == "ดูผลวิเคราะห์" and "ขั้น 3 จาก 6" in await text_of(pg, ".sf-path-cap") and "1. ผลการแนะนำจากระบบ" in await text_of(pg, ".sf-an"), "%s: ดูผลวิเคราะห์ opens step 3" % tag)
        # step 5
        t = await card(pg, "พี่แนน")
        C.ok(t == "อัปเดตสถานะใบคำขอ" and "ขั้น 5 จาก 6 · ปิดการขาย" in await text_of(pg, ".sf-path-cap") and await pg.locator(".sf-ap .sf-opt").count() == 6, "%s: อัปเดตสถานะใบคำขอ opens step 5 with 6 statuses" % tag)
        C.ok(await pg.locator(".sf-ap .step-nav .sj-back").count() == 1 and await pg.locator(".sf-ap .sf-pol .step-nav").count() == 0, "%s: step 5 buttons at the end of the form" % tag)
        await pg.click('.sf-ap [data-sf="apst"][data-v="docs"]'); await pg.wait_for_timeout(200)
        C.ok("2. วันติดตามเอกสาร" in await text_of(pg, ".sf-ap"), "%s: รอเอกสารเพิ่ม asks for the follow-up day" % tag)
        await pg.click('[data-sf="apsave"]'); await pg.wait_for_timeout(500)
        p, S = await raw(pg, "พี่แนน")
        C.ok([a["status"] for a in p["apps"]] == ["docs"] and any(t["reason"] == "ติดตามเอกสารและการอนุมัติ" for t in S["tasks"] if t.get("prospectId") == p["id"] and t["status"] != "done"), "%s: status saved + follow-up task" % tag)
        await card(pg, "พี่แนน")
        await pg.click('.sf-ap [data-sf="apst"][data-v="issued"]'); await pg.wait_for_timeout(200)
        C.ok(await text_of(pg, '[data-sf="apsave"]') == "ไปขั้นออกกรมธรรม์", "%s: ออกกรมธรรม์แล้ว → button ไปขั้นออกกรมธรรม์" % tag)
        await pg.click('[data-sf="apsave"]'); await pg.wait_for_timeout(600); await clean(pg)
        p, S = await raw(pg, "พี่แนน")
        C.ok(p["stage"] == 4 and len(p["policies"]) == 1 and not any(t["reason"] == "ติดตามเอกสารและการอนุมัติ" for t in S["tasks"] if t.get("prospectId") == p["id"] and t["status"] != "done"), "%s: issued → stage ออกกรมธรรม์, a policy, the follow-up task closed" % tag)
        # step 6
        C.ok("ขั้น 6 จาก 6 · ออกกรมธรรม์" in await text_of(pg, ".sf-path-cap") and await pg.locator('[data-sf="issave"][disabled]').count() == 1, "%s: step 6 opens; บันทึก waits for how it is handed over" % tag)
        await pg.click('[data-sf="ishow"][data-v="appt"]'); await pg.click('[data-sf="issave"]'); await pg.wait_for_timeout(600)
        p, S = await raw(pg, "พี่แนน")
        C.ok(any(e["type"] == "deliver" for e in S["events"] if e.get("prospectId") == p["id"]) and p["policies"][0]["deliverAt"] and not p["policies"][0].get("delivered"), "%s: นัดส่งมอบ → calendar appointment" % tag)
        C.ok(any("ขอรายชื่อแนะนำ" in (t.get("reason") or "") for t in S["tasks"] if t.get("prospectId") == p["id"] and t["status"] != "done"), "%s: ขอรายชื่อแนะนำ task" % tag)
        t = await card(pg, "พี่แนน")
        C.ok(t == "ส่งมอบกรมธรรม์" and await pg.get_attribute('[data-sf="ishow"][data-v="appt"]', "aria-pressed") == "true", "%s: ส่งมอบกรมธรรม์ reopens step 6 with the appointment" % tag)
        await pg.click('[data-sf="ishow"][data-v="done"]'); await pg.click('[data-sf="issave"]'); await pg.wait_for_timeout(600)
        p, S = await raw(pg, "พี่แนน")
        C.ok(p["policies"][0].get("delivered") and [a["status"] for a in p["apps"]] == ["delivered"] and "ส่งมอบกรมธรรม์" not in await card(pg, "พี่แนน"), "%s: ส่งมอบแล้ว → delivered; the card no longer asks" % tag)
        # decline at step 5 → the usual ปฏิเสธ
        await card(pg, "คุณเจน")
        for i in range(await pg.locator(".sf-ap .sf-pol").count()): await pg.locator(".sf-ap .sf-pol").nth(i).locator('[data-v="declined"]').click()
        C.ok(await pg.locator('[data-sf="apsave"][disabled]').count() == 1 and await text_of(pg, '[data-sf="apsave"]') == "ยืนยันปฏิเสธ", "%s: ไม่อนุมัติ / ยกเลิก needs a reason" % tag)
        await pg.click('[data-sf="apwhy"][data-v="ไม่ผ่านการพิจารณา"]'); await pg.click('[data-sf="apsave"]'); await pg.wait_for_timeout(600)
        p, S = await raw(pg, "คุณเจน")
        C.ok(p["status"] == "no" and p.get("declined") == ["ไม่ผ่านการพิจารณา"], "%s: declined with its reason" % tag)
        C.ok(not pg.errors, "%s: no page errors %s" % (tag, pg.errors[:2]))
        await ctx.close()
    C.done()

run(main)
