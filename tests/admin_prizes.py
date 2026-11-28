"""V352 · Admin: three pages (ของรางวัล · แผนงาน · การใช้งาน) and the prize catalog.
Admin adds, edits and removes prizes, sets pieces left and what each prize is for; the draw goes by pieces left, a prize with
none left is never drawn, a spin waits when every wheel prize is gone, and a removed prize stays in the history of who won it."""
from helpers import *

async def main(b):
    C = Check("admin_prizes")
    ctx, pg = await open_app(b, size=TABLET)
    await pg.goto(URL + "?aamtest#home"); await pg.wait_for_timeout(600); await clean(pg)
    await role(pg, "admin")
    menu = await pg.evaluate("[...document.querySelectorAll('#sideNav [data-view]')].map(e=>e.dataset.view).join(',')")
    C.ok(menu == "rewards,planner,users,surveys,prodopts,boost", "Admin menu: ของรางวัล · แผนงาน · การใช้งาน · แบบสำรวจ (V361) · ทางเลือกผลิตภัณฑ์ (V364) · ตั้งค่าการกระตุ้น (got %s)" % menu)
    C.ok(await text_of(pg, ".page-head h1") == "ของรางวัล", "Admin opens on ของรางวัล")
    C.ok(await pg.locator('.rw-pg-tabs [data-rwtab="give"][aria-selected="true"]').count() == 1, "tab การส่งมอบ first")
    C.ok(await pg.locator('.rw-tabs [data-rw="wait"][aria-pressed="true"]').count() == 1, "the list opens on รอส่งมอบ")
    C.ok("สรุปรางวัลและภารกิจ" not in await text_of(pg, "#main"), "no สรุปรางวัลและภารกิจ panel")
    dates = await pg.evaluate("[...document.querySelectorAll('.rw-tbl .rw-age')].map(e=>e.innerText)")
    C.ok(len(dates) >= 2 and "รอ" in dates[0], "waiting prizes show how long they wait")
    n0 = await pg.locator('.rw-tbl [data-act="prizeGiven"]').count()
    await pg.click('.rw-tbl [data-act="prizeGiven"] >> nth=0'); await pg.wait_for_timeout(300); await clean(pg)
    C.ok(await pg.locator('.rw-tbl [data-act="prizeGiven"]').count() == n0 - 1, "ส่งมอบแล้ว on the page takes the row off รอส่งมอบ")
    # ---- the catalog
    await pg.click('[data-rwtab="stock"]'); await pg.wait_for_timeout(200)
    C.ok(await pg.locator(".pz-it").count() == 5 and await pg.locator('[data-pz="new"]').count() == 1, "คลังของรางวัล: 5 prizes to start · เพิ่มของรางวัล")
    C.ok("ไม่จำกัด" in await text_of(pg, ".pz-it"), "no number yet = ไม่จำกัด")
    await pg.click('[data-pz="edit"][data-k="cup"]'); await pg.wait_for_timeout(200)
    C.ok(await text_of(pg, ".page-head h1") == "แก้ไขของรางวัล" and await pg.locator("dialog[open]").count() == 0, "edit is a full page, not a popup")
    await pg.fill("#pzStock", "2"); await pg.click('[data-pz="plus"]'); await pg.click('[data-pz="save"]'); await pg.wait_for_timeout(200); await clean(pg)
    stock = await pg.evaluate("__aam.prizeCat().find(p=>p.k==='cup').stock")
    C.ok(stock == 3, "pieces left saved (2 + 1 = 3)")
    C.ok("ใกล้หมด" in await text_of(pg, ".pz-list") and "เหลือ 3 ชิ้น" in (await text_of(pg, ".pz-warn") or ""), "≤ 5 left: ใกล้หมด and a warning on top")
    # new prize
    await pg.click('[data-pz="new"]'); await pg.wait_for_timeout(200)
    await pg.click('[data-pz="save"]'); await pg.wait_for_timeout(150)
    C.ok(await text_of(pg, ".page-head h1") == "เพิ่มของรางวัล", "no name: not saved")
    await pg.fill("#pzName", 'ร่มพับ "ใส่ใจ"'); await pg.click('[data-pz="ico"][data-ico="umb"]'); await pg.fill("#pzStock", "4")
    await pg.click('[data-pz="use"][data-u="gift"]')  # wheel only
    await pg.click('[data-pz="save"]'); await pg.wait_for_timeout(200); await clean(pg)
    newp = await pg.evaluate("__aam.prizeCat().find(p=>p.name.startsWith('ร่มพับ'))")
    C.ok(newp and newp["stock"] == 4 and newp["uses"] == ["wheel"] and newp["ico"] == "umb", "new prize saved: name · icon · 4 pieces · wheel only")
    # grand prize: only one
    await pg.click('[data-pz="edit"][data-k="%s"]' % newp["k"]); await pg.click('[data-pz="use"][data-u="grand"]'); await pg.wait_for_timeout(100)
    C.ok("จะไม่ใช่รางวัลครบ 100 รายชื่อ" in await text_of(pg, ".pz-form"), "choosing ครบ 100 says the old one stops")
    await pg.click('[data-pz="save"]'); await pg.wait_for_timeout(200); await clean(pg)
    g = await pg.evaluate("__aam.prizeCat().filter(p=>p.uses.includes('grand')).map(p=>p.k)")
    C.ok(g == [newp["k"]], "only one ครบ 100 รายชื่อ prize")
    # the draw: none left is never drawn; pieces are taken off
    picks = await pg.evaluate("""()=>{const c=__aam.prizeCat(); c.forEach(p=>{if(p.uses.includes('wheel'))p.stock=0}); const k=c.find(p=>p.k==='key'); k.stock=50; const out={}; for(let i=0;i<200;i++){const p=__aam.pzDraw('wheel'); out[p.k]=(out[p.k]||0)+1} return out}""")
    C.ok(list(picks.keys()) == ["key"], "only a prize with pieces left is drawn (%s)" % picks)
    # remove: hidden from the catalog and the draw, history kept
    had = await pg.evaluate("__aam.S.prizes.filter(z=>z.item==='heart').length")
    await pg.click('[data-pz="edit"][data-k="heart"]'); await pg.click('[data-pz="ask"]'); await pg.wait_for_timeout(100)
    C.ok(await pg.locator('[data-pz="del"]').count() == 1, "remove asks once more on the page")
    await pg.click('[data-pz="del"]'); await pg.wait_for_timeout(200); await clean(pg)
    C.ok(await pg.locator('[data-pz="edit"][data-k="heart"]').count() == 0 and await pg.evaluate("__aam.S.prizes.filter(z=>z.item==='heart').length") == had, "removed: off the catalog · who won it keeps it")
    # every wheel prize gone: the spin waits
    await pg.evaluate("()=>{__aam.prizeCat().forEach(p=>{if(p.uses.includes('wheel'))p.stock=0}); __aam.save()}")
    await role(pg, "agent")
    await pg.evaluate("()=>{const b=__aam.S.badges.a1||(__aam.S.badges.a1={shown:[],popupDay:'',quests:[]}); b.spins=[25]; __aam.spinWheel('a1')}"); await pg.wait_for_timeout(200)
    C.ok("ของรางวัลหมดชั่วคราว" in (await text_of(pg, ".celebrate") or "") and await pg.locator('[data-wh="spin"]').count() == 0, "no wheel prize left: หมดชั่วคราว, no spin")
    await pg.click('.celebrate [data-wh="close"] >> nth=0'); await pg.wait_for_timeout(200)
    C.ok(await pg.evaluate("__aam.S.badges.a1.spins.length") == 1, "the spin is kept")
    # pieces back: the wheel shows the prize and the win takes one off
    await pg.evaluate("()=>{__aam.prizeCat().find(p=>p.k==='key').stock=2; __aam.spinWheel('a1')}"); await pg.wait_for_timeout(200)
    await pg.click('[data-wh="spin"]'); await pg.wait_for_timeout(4600)
    C.ok(await pg.evaluate("__aam.prizeCat().find(p=>p.k==='key').stock") == 1 and await pg.evaluate("__aam.S.prizes.slice(-1)[0].item") == "key", "a win takes one piece off")
    C.ok("พวงกุญแจ" in (await text_of(pg, ".wr-name") or "") and await pg.locator(".wr-pic .pz-emo").count() == 1, "result: the prize emoji 🔑 and name (V358)")
    await clean(pg)
    # usage page
    await role(pg, "admin"); await nav(pg, "users")
    C.ok(await text_of(pg, ".page-head h1") == "การใช้งาน" and await pg.locator(".ad-bars .ad-bar").count() == 6 and "เส้นทางการเริ่มใช้งาน" in await text_of(pg, "#main"), "การใช้งาน: numbers · six months · levels · first steps")
    pcts = await pg.evaluate("[...document.querySelectorAll('#main table.team tbody .num')].map(e=>parseInt(e.innerText))")
    C.ok(pcts == sorted(pcts), "levels: fewest users first")
    await nav(pg, "planner")
    C.ok(await text_of(pg, ".page-head h1") == "แผนงาน", "แผนงาน page")
    # V354 · ตั้งค่าการกระตุ้น: a page, not a popup
    await nav(pg, "boost")
    C.ok(await text_of(pg, ".page-head h1") == "ตั้งค่าการกระตุ้น" and await pg.locator("dialog[open]").count() == 0 and await pg.locator("#main .cfg-row").count() >= 3, "ตั้งค่าการกระตุ้น is a full page")
    k = await pg.get_attribute("#main .cfg-row >> nth=0", "data-k"); was = await pg.get_attribute("#main .cfg-row >> nth=0", "aria-pressed")
    await pg.click("#main .cfg-row >> nth=0"); await pg.wait_for_timeout(200); await clean(pg)
    C.ok(await pg.get_attribute('#main .cfg-row[data-k="%s"]' % k, "aria-pressed") != was, "a switch on the page saves")
    await pg.fill("#cfgName", "แคมเปญทดสอบ"); await pg.click('#main [data-cfg="add"]'); await pg.wait_for_timeout(200); await clean(pg)
    C.ok("แคมเปญทดสอบ" in await text_of(pg, "#main"), "a campaign is added on the page")
    C.ok(await pg.locator('.page-head [data-act="cfg"]').count() == 0, "no ตั้งค่าการกระตุ้น popup button")
    C.ok(not pg.errors, "no page errors %s" % pg.errors[:2])
    await ctx.close()
    C.done()

run(main)
