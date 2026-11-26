"""V351 · สำรวจ 4 บัญชีชีวิต, one flow for the agent's card and the link: both names on every page ("เงินพร้อม : บัญชีการเงิน"),
each account ends on its own result (score, level, deposits / withdrawals said yes, three deposits to start with) with the next account one tap
away, the overall result has the booklet's square chart with the account names at the corners, what each account is, the criteria, and for the
agent "เพิ่มผู้มุ่งหวัง" (the list form, with the result attached). Nothing is stored until a name is added."""
from helpers import *
from helpers import STORE_KEY

PATS = {"money": [1,0,0,1,1,0,1,1, 0,1,0,0,0,0,0,0], "bond": [1,1,1,1,1,0,0,0, 1,1,1,0,0,0,0,0],
        "body": [1,1,1,0,0,0,0,0, 1,1,1,1,1,0,0,0], "mind": [1,1,1,1,1,1,1,0, 1,0,0,0,0,0,0,0]}
SCORE = {"money": 4, "bond": 2, "body": -2, "mind": 6}

async def answer(pg, k):
    for v in PATS[k]:
        await pg.click('.lws [data-lws="%s"]' % ("yes" if v else "no"))
    await pg.wait_for_timeout(120)

async def main(b):
    C = Check("life_check")
    ctx, pg = await open_app(b, size=PHONE, touch=True)
    before = await get_state(pg)
    await nav(pg, "script")
    C.ok(await pg.locator('.lw-card button.lws-acc[data-k="money"]').count() == 1, "scripts page: the สำรวจ 4 บัญชีชีวิต card")
    await pg.click('.lw-card [data-lwsact="acc"][data-k="money"]'); await pg.wait_for_timeout(150)
    C.ok(await text_of(pg, ".lws-hd b") == "เงินพร้อม : บัญชีการเงิน" and await text_of(pg, ".lws-hn") == "1/16", "question page: both names + item number")
    C.ok("จดบันทึกรายรับ–รายจ่าย" in await text_of(pg, ".lws .lw-qt"), "the booklet's wording")
    await answer(pg, "money")
    t = await text_of(pg, ".lws-acc-r")
    C.ok("เงินพร้อม : บัญชีการเงิน" in t and await text_of(pg, ".lws-score b") == "+4" and await text_of(pg, ".lws-lvrow .lws-lvc") == "เริ่มมีจุดที่ควรเติม", "account result: name, score, level")
    C.ok("รายการฝาก 5 ข้อ · รายการถอน 1 ข้อ" in t and await pg.locator(".lws-tips li").count() == 3, "account result: deposits / withdrawals said yes + 3 deposits to start with")
    C.ok("ทำด้านต่อไป · ความสัมพันธ์ดี" in await text_of(pg, ".lws-next") and await pg.locator('.lws [data-lws="cards"]').count() == 1 and await pg.locator('.lws [data-lws="res"]').count() == 1, "next account one tap away · choose another · see results")
    await pg.click('.lws [data-lws="next"]'); await pg.wait_for_timeout(120)
    C.ok(await text_of(pg, ".lws-hd b") == "ความสัมพันธ์ดี : บัญชีความสัมพันธ์", "ทำด้านต่อไป goes straight to the next account")
    await answer(pg, "bond")
    await pg.click('.lws [data-lws="res"]'); await pg.wait_for_timeout(150)
    C.ok("ทำแล้ว 2 จาก 4 ด้าน" in await text_of(pg, ".lws-sum") and await pg.locator(".lws-cn.off").count() == 2 and await pg.locator('.lws-res [data-lws="next"]').count() == 1, "half done: no level yet, the undone corners grey, ทำด้านอื่นต่อ")
    await pg.click('.lws-res [data-lws="next"]'); await pg.wait_for_timeout(120)
    await answer(pg, "body"); await pg.click('.lws [data-lws="next"]'); await answer(pg, "mind")
    C.ok("ดูผลรวม 4 ด้าน" in await text_of(pg, ".lws-next"), "last account: the button goes to the overall result")
    await pg.click('.lws [data-lws="res"]'); await pg.wait_for_timeout(200)
    C.ok("เริ่มเสียสมดุล" in await text_of(pg, ".lws-sum") and "ควรเริ่มเติม กายฟิต ก่อน" in await text_of(pg, ".lws-sum"), "overall: the booklet's level + which account to fill first")
    corners = await pg.eval_on_selector_all(".lws-cn b", "e=>e.map(x=>x.textContent)")
    C.ok(corners == ["บัญชีความสัมพันธ์", "บัญชีการเงิน", "บัญชีสุขภาพใจ", "บัญชีสุขภาพกาย"], "chart: the account names at the corners, as in the booklet", corners)
    vals = await pg.eval_on_selector_all(".lws-sq .lws-bv", "e=>e.map(x=>x.textContent)")
    C.ok(sorted(vals) == sorted(["+2", "+4", "−2", "+6"]), "chart: a score at every point", vals)
    C.ok(await pg.evaluate("[...document.querySelectorAll('.lws-sq circle')].some(c=>c.getAttribute('fill')==='#E8890C')") and not await pg.evaluate("document.querySelector('.lws-res').innerHTML.includes('#D64545')"), "negative = orange, no red")
    rows = await pg.eval_on_selector_all(".lws-row .lws-rn b", "e=>e.map(x=>x.firstChild.textContent)")
    C.ok(rows == ["เงินพร้อม : บัญชีการเงิน", "ความสัมพันธ์ดี : บัญชีความสัมพันธ์", "กายฟิต : บัญชีสุขภาพกาย", "ใจสมดุล : บัญชีสุขภาพใจ"] and await pg.locator(".lws-row.low .lws-flag").count() == 1, "what each account is: 4 rows, the lowest flagged", rows)
    crit = await text_of(pg, ".lws-crit")
    C.ok(all(w in crit for w in ["+1", "−1", "6–8", "3–5", "0–2", "ชีวิตสมดุล", "เริ่มเสียสมดุล", "เสี่ยงเสียสมดุลระยะยาว"]), "the criteria are on the page")
    C.ok(await get_state(pg) == before, "nothing is stored while testing")
    C.ok(await pg.locator('.lws-res [data-lws="add"]').count() == 1 and not await pg.locator('.lws-res [data-lws="form"]').count(), "agent: เพิ่มผู้มุ่งหวัง (not the prospect's call-back form)")
    w = await pg.evaluate("document.querySelector('.lw-mode').scrollWidth <= innerWidth")
    C.ok(w, "no sideways scroll")
    await pg.click('.lws-res [data-lws="add"]'); await pg.wait_for_timeout(300)
    C.ok("แนบผลสำรวจ 4 บัญชีชีวิต" in await text_of(pg, "dialog[open]") and "เริ่มเสียสมดุล" in await text_of(pg, "dialog[open] .dlg-attach"), "the list form opens with the result attached")
    await pg.fill('dialog[open] [name="name"]', "ทดสอบสำรวจ"); await pg.click('dialog[open] button[type="submit"], dialog[open] .btn.primary'); await pg.wait_for_timeout(400)
    p = await pg.evaluate("([k,n])=>{const p=JSON.parse(localStorage.getItem(k)).prospects.find(x=>x.name===n);return p&&{source:p.source,lws:p.lws}}", [STORE_KEY, "คุณทดสอบสำรวจ"])
    C.ok(p and p.get("source") == "แบบสำรวจ 4 บัญชีชีวิต" and (p.get("lws") or {}).get("level") == "เริ่มเสียสมดุล" and (p.get("lws") or {}).get("low") == ["body"], "saved: source + result go with the name", p and {k: p.get(k) for k in ("source", "lws")})
    C.ok(not pg.errors, "no page errors", pg.errors)
    await role(pg, "admin")
    C.ok(not await pg.locator('[data-view="script"]').count(), "Admin: no scripts menu (agents only)")
    await ctx.close(); return C
run(main)
