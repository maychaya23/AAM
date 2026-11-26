"""V345 · สำรวจ 4 บัญชีชีวิต by account: each card starts its own 16 items, the status shows on the card, "เริ่มทำแบบสำรวจทั้งหมด"
carries on with the accounts still open (no item asked twice), the same question and result pages for both, and nothing summed up
can be changed. Checked on the link page and on the agent's card (back to the card, status on it)."""
from helpers import *

async def yes_n(pg, n):
    for _ in range(n):
        await pg.click('.lws [data-lws="yes"]')
    await pg.wait_for_timeout(100)

async def main(b):
    C = Check("lw_parts")
    ctx, pg = await open_app(b, size=PHONE, touch=True)
    # ---- the link page
    await pg.goto(pg.url.split("#")[0] + "#lw-a1"); await pg.wait_for_timeout(500)
    C.ok(await pg.locator('.lws button.lws-acc[data-lws="acc"]').count() == 4 and await text_of(pg, '.lws [data-lws="start"]') == "เริ่มทำแบบสำรวจทั้งหมด" and await pg.locator('.lws [data-lws="share"]').count() == 1, "link page: 4 cards to tap · เริ่มทำแบบสำรวจทั้งหมด · ส่งลิงก์ให้เพื่อน")
    await pg.click('.lws [data-lws="acc"][data-k="body"]'); await pg.wait_for_timeout(100)
    C.ok(await text_of(pg, ".lws-hd b") == "กายฟิต : บัญชีสุขภาพกาย" and "ด้านนี้ ข้อ 1 จาก 16" in await text_of(pg, ".lws-cnt"), "a card starts that account only (16 items)")
    await yes_n(pg, 16)
    C.ok(await text_of(pg, ".lws-hd b") == "ผลด้านกายฟิต" and await pg.locator(".lws-dots .on").count() == 1, "after 16: that account's own result (V351)")
    await pg.click('.lws [data-lws="res"]'); await pg.wait_for_timeout(100)
    C.ok(await text_of(pg, ".lws-hd b") == "ผลสำรวจสมดุลชีวิตของคุณ" and "ทำแล้ว 1 จาก 4 ด้าน" in await text_of(pg, ".lws-sum") and await pg.locator(".lws-sq").count() == 1, "ดูผลที่ทำแล้ว: the same result page, 1 of 4 done")
    await pg.click('.lws [data-lws="back"]'); await pg.wait_for_timeout(100)
    C.ok("ทำแล้ว" in (await text_of(pg, '.lws [data-k="body"] .lws-st') or "") and not await pg.locator('.lws [data-k="money"] .lws-st').count(), "back → the cards, status on the done card only")
    await pg.click('.lws [data-lws="acc"][data-k="body"]'); await pg.wait_for_timeout(100)
    C.ok(await text_of(pg, ".lws-hd b") == "ผลด้านกายฟิต", "a done card opens its result, not the items again")
    await pg.click('.lws [data-lws="back"]'); await pg.click('.lws [data-lws="start"]'); await pg.wait_for_timeout(100)
    C.ok(await text_of(pg, ".lws-hd b") == "เงินพร้อม : บัญชีการเงิน" and "ทั้งหมด ข้อ 1 จาก 64" in await text_of(pg, ".lws-cnt"), "เริ่มทั้งหมด starts at the first open account")
    await yes_n(pg, 16); await pg.click('.lws .lws-next'); await yes_n(pg, 16)  # money, then bond … body is skipped
    C.ok("ทำด้านต่อไป · ใจสมดุล" in await text_of(pg, ".lws-next"), "the done account is skipped (no item asked twice)")
    await pg.click('.lws .lws-next'); await pg.click('.lws [data-lws="yes"]'); await pg.click('.lws [data-lws="back"]'); await pg.wait_for_timeout(100)
    C.ok(await text_of(pg, ".lws-hn") == "1/16" and await pg.locator('.lws [data-lws="yes"].on').count() == 1, "back inside an account keeps the answer")
    await pg.click('.lws [data-lws="back"]'); await pg.wait_for_timeout(100)
    C.ok(await text_of(pg, ".lws-hero h1") == "ชีวิตคุณสมดุลแค่ไหน?", "back from the first item → the cards (a summed-up account is not reopened)")
    await pg.click('.lws [data-lws="acc"][data-k="mind"]'); await yes_n(pg, 15)  # the first item was answered before going back
    C.ok("ดูผลรวม 4 ด้าน" in await text_of(pg, ".lws-next"), "all 4 done → the button opens the overall result")
    await pg.click('.lws .lws-next'); await pg.wait_for_timeout(150)
    C.ok(await pg.locator(".lws-sum i").count() == 1 and await pg.locator(".lws-cn.off").count() == 0, "all 4 done → the full level")
    await pg.click('.lws [data-lws="back"]'); await pg.wait_for_timeout(100)
    C.ok(await pg.locator(".lws .lws-st").count() == 4, "all 4 cards show their status")
    await pg.click('.lws [data-lws="acc"][data-k="money"]'); await pg.wait_for_timeout(100)
    C.ok(await text_of(pg, ".lws-hd b") == "ผลด้านเงินพร้อม", "summed-up answers can't be opened for change (its result opens)")
    await pg.click('.lws [data-lws="res"]'); await pg.wait_for_timeout(100)
    await pg.click('.lws [data-lws="again"]'); await pg.wait_for_timeout(200)
    C.ok(await pg.locator(".lws .lws-st").count() == 0 and await text_of(pg, ".lws-hero h1") == "ชีวิตคุณสมดุลแค่ไหน?", "ทำแบบสำรวจใหม่ clears all")
    # ---- the agent's card (AAM header and menu stay underneath)
    await pg.goto(pg.url.split("#")[0]); await pg.wait_for_timeout(500)
    await pg.evaluate("document.querySelectorAll('.celebrate').forEach(e=>e.remove())")
    await nav(pg, "script"); await pg.wait_for_timeout(200)
    C.ok(await pg.locator('.lw-card button.lws-acc[data-lwsact="acc"]').count() == 4 and await text_of(pg, '.lw-card [data-lwsact="all"]') == "เริ่มทำแบบสำรวจทั้งหมด" and await pg.locator('.lw-card [data-lwsact="share"]').count() == 1, "agent card: 4 cards to tap · ทั้งหมด · ส่งลิงก์ให้เพื่อน")
    await pg.click('.lw-card [data-lwsact="acc"][data-k="mind"]'); await pg.wait_for_timeout(150)
    C.ok(await text_of(pg, ".lws-hd b") == "ใจสมดุล : บัญชีสุขภาพใจ", "agent card: a card opens the same question page")
    await yes_n(pg, 16)
    await pg.click('.lws [data-lws="back"]'); await pg.wait_for_timeout(200)
    C.ok(not await pg.locator(".lw-mode").count() and "ทำแล้ว" in (await text_of(pg, '.lw-card [data-k="mind"] .lws-st') or ""), "agent card: back from the result → the card, with the status")
    await pg.click('.lw-card [data-lwsact="all"]'); await pg.wait_for_timeout(150)
    C.ok(await text_of(pg, ".lws-hd b") == "เงินพร้อม : บัญชีการเงิน", "agent card: ทั้งหมด carries on with the open accounts")
    await pg.click('.lws [data-lws="back"]'); await pg.wait_for_timeout(150)
    C.ok(not await pg.locator(".lw-mode").count() and await pg.locator(".bottom-nav, nav").count() >= 1, "agent card: back from the first item → the card (AAM header/menu)")
    w = await pg.evaluate("document.documentElement.scrollWidth <= innerWidth")
    C.ok(w and not pg.errors, "no sideways scroll · no page errors", pg.errors)
    await ctx.close()
    C.done()

run(main)
