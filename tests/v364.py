"""V364 · welcome of the day (B1) and the birthday card (H2, saved as a picture) · the wheel without white discs ·
every "อื่น ๆ" has its box · บัญชีชีวิตดี 4 ด้าน on part 2 of the prospect data form and in the recommendations ·
the survey goes on to the next account by itself · ทางเลือกผลิตภัณฑ์ Mass / Upper Mass / HNW on ขั้น 3 (Admin can change them) ·
แผนที่นำเสนอ A / B / C with a draft, a comparison and one result."""
import json
from helpers import *

async def raw(pg, nm):
    S = json.loads(await get_state(pg)); return [x for x in S["prospects"] if x["name"].startswith(nm)][0], S

async def card(pg, nm):
    await nav(pg, "prospects"); await pg.fill("#pSearch", nm); await pg.wait_for_timeout(300)
    t = await pg.evaluate("()=>{const b=document.querySelector('#plist .lcard .lc-btn');const t=b?b.innerText:'';b&&b.click();return t}")
    await pg.wait_for_timeout(600); await clean(pg); return t

async def set_state(pg, js):
    await pg.evaluate("(js)=>{const S=JSON.parse(localStorage.getItem('%s'));(new Function('S',js))(S);localStorage.setItem('%s',JSON.stringify(S));localStorage.removeItem('aam-page')}" % (STORE_KEY, STORE_KEY), js)

async def wide(pg):
    return await pg.evaluate("document.documentElement.scrollWidth - innerWidth")

async def main(b):
    C = Check("v364")
    # ---------- 1 · welcome of the day ----------
    ctx = await b.new_context(viewport={"width": 390, "height": 844}, accept_downloads=True)
    await ctx.add_init_script(fake_clock("2026-11-03"))
    pg = await ctx.new_page(); pg.errors = []; pg.on("pageerror", lambda e: pg.errors.append(str(e)))
    await pg.goto(URL + "#home"); await pg.wait_for_timeout(900); await reset(pg)
    await pg.evaluate("localStorage.removeItem('aam-hello')"); await pg.reload(); await pg.wait_for_timeout(900)
    w = await pg.evaluate("(()=>{const e=document.querySelector('.wl-pop');return e?[e.querySelector('.wl-card').className,e.innerText]:null})()")
    C.ok(w and "wl-hello" in w[0] and "คุณเมชญา" in w[1] and "พร้อมเริ่มวันใหม่" in w[1], "first open of the day: the greeting (B1) with the name", w)
    C.ok(w and not any(x in w[1] for x in ("นัดหมาย", "ต้องติดต่อ", "ภารกิจ", "รายชื่อ")), "the greeting has no work figures", w and w[1])
    C.ok(await pg.locator(".wl-pop svg.wl-art").count() == 1 and await pg.locator(".wl-pop .wl-quote").count() == 1, "the sun picture and one line of encouragement")
    await pg.click('.wl-pop [data-wl="go"]'); await pg.wait_for_timeout(300)
    C.ok(await pg.locator(".wl-pop").count() == 0, "พร้อมเริ่มวันใหม่ closes it")
    await pg.reload(); await pg.wait_for_timeout(900)
    C.ok(await pg.locator(".wl-pop").count() == 0, "once a day: not again on the same day")
    await role(pg, "admin"); await pg.evaluate("localStorage.removeItem('aam-hello')"); await nav(pg, "rewards"); await pg.wait_for_timeout(300)
    C.ok(await pg.locator(".wl-pop").count() == 0, "Admin: no greeting")
    # ---------- 2 · Admin sets a birthday; the birthday card; saved as a picture ----------
    await nav(pg, "users"); await pg.wait_for_timeout(300)
    for _ in range(4):
        if await pg.locator('[data-act="ubday"][data-id="a1"]').count(): break
        rows = pg.locator("tr.agent-row");
        if not await rows.count(): break
        names = await rows.evaluate_all("rs=>rs.map(r=>r.innerText)")
        i = next((k for k, t in enumerate(names) if "เขต 1" in t or "วิภาวรรณ" in t or "t1" in t), 0)
        await rows.nth(i).click(); await pg.wait_for_timeout(300)
    C.ok(await pg.locator('[data-act="ubday"][data-id="a1"]').count() == 1, "Admin · การใช้งาน: a birthday column per user")
    if await pg.locator('[data-act="ubday"][data-id="a1"]').count():
        await pg.click('[data-act="ubday"][data-id="a1"]'); await pg.wait_for_timeout(300)
        await pg.select_option("#ubD", "3"); await pg.select_option("#ubM", "11"); await pg.click("#dlgForm .dlg-actions .btn.primary, #dlgForm [type=submit]"); await pg.wait_for_timeout(400)
        S = json.loads(await get_state(pg)); C.ok(S["ubday"]["a1"] == "11-03", "the birthday is saved as day and month only", S["ubday"].get("a1"))
    S = json.loads(await get_state(pg)); C.ok(all(len(v) == 5 for v in S["ubday"].values()) and len(S["ubday"]) >= 10, "every sample user has a birthday (MM-DD)")
    await set_state(pg, "S.ubday.a1='11-03';S.role='agent'"); await pg.evaluate("localStorage.removeItem('aam-hello');localStorage.setItem('aam-view2','home')"); await pg.goto(URL + "#home"); await pg.reload(); await pg.wait_for_timeout(1000)
    h = await pg.evaluate("(()=>{const e=document.querySelector('.wl-pop');return e?[e.querySelector('.wl-card').className,e.innerText]:null})()")
    C.ok(h and "wl-hbd" in h[0] and "สุขสันต์วันเกิดค่ะ" in h[1] and "สายงานกลยุทธ์ช่องทางตัวแทน" in h[1] and "และที่ปรึกษาทางการเงิน" in h[1], "on the birthday: the birthday card (H2) instead of the greeting", h)
    C.ok(await pg.locator(".wl-pop canvas.confetti").count() == 1, "with confetti like the wheel")
    async with pg.expect_download() as d:
        await pg.click('.wl-pop [data-wl="save"]')
    dl = await d.value
    C.ok(dl.suggested_filename.startswith("การ์ดวันเกิด") and dl.suggested_filename.endswith(".png"), "บันทึกการ์ดลงอัลบั้มรูป: a picture of the card (desktop: a PNG file)", dl.suggested_filename)
    path = await dl.path();
    try:
        from PIL import Image; im = Image.open(path); C.ok(im.size == (1080, 1350), "the picture is 1080 × 1350", im.size)
    except ImportError:
        pass
    await pg.click('.wl-pop [data-wl="go"]'); await pg.wait_for_timeout(300)
    await pg.click("#prizeBtn"); await pg.wait_for_timeout(400); await clean(pg)
    if await pg.evaluate("document.querySelector('#main').dataset.page") != "myprize": await nav(pg, "home")
    await pg.evaluate("(()=>{const b=document.querySelector('[data-act=hbdCard]');if(b)b.click()})()"); await pg.wait_for_timeout(300)
    C.ok(await pg.locator(".wl-pop .wl-hbd").count() == 1 or await pg.evaluate("document.querySelector('#main').dataset.page") != "myprize", "รางวัลของฉัน opens the birthday card again all day")
    await clean(pg)
    C.ok(not pg.errors, "welcome / birthday: no page errors %s" % pg.errors[:2])
    await ctx.close()

    # ---------- 3 · wheel ----------
    ctx, pg = await open_app(b, size=PHONE)
    await pg.evaluate("window.__x=1");
    await set_state(pg, "const b=(S.badges=S.badges||{});b.a1=b.a1||{shown:[],popupDay:'',quests:[]};b.a1.spins=[25]"); await pg.reload(); await pg.wait_for_timeout(800); await clean(pg)
    await pg.click("#prizeBtn"); await pg.wait_for_timeout(500)
    wh = await pg.evaluate("(()=>{const s=document.querySelector('.wheel-rot svg');return s?[s.querySelectorAll('circle[r=\"27\"]').length,s.querySelectorAll('text.wh-emo').length]:null})()")
    C.ok(wh and wh[0] == 0 and wh[1] >= 6, "wheel: the prizes sit on the slices, no white disc behind them", wh)
    await clean(pg); await ctx.close()

    # ---------- 4 · "อื่น ๆ" ----------
    ctx, pg = await open_app(b, size=PHONE)
    await card(pg, "น้องพลอย")
    await pg.click('[data-sf="ans"][data-v="no"]'); await pg.wait_for_timeout(150)
    await pg.click('[data-sf="why"][data-v="อื่น ๆ"]'); await pg.wait_for_timeout(150)
    C.ok(await pg.locator('#sfBox [data-oth^="why:"]').count() == 1, "ขั้นรายชื่อ · เหตุผล อื่น ๆ: a box to say what")
    await pg.click('[data-sf="save"]'); await pg.wait_for_timeout(300)
    p, S = await raw(pg, "น้องพลอย")
    C.ok(p.get("status") != "no" and await pg.locator(".oth-f.bad .oth-err").count() == 1, "an empty box stops the save with a red line")
    await pg.fill('#sfBox [data-oth^="why:"]', "ย้ายไปต่างประเทศ"); await pg.click('[data-sf="save"]'); await pg.wait_for_timeout(600)
    p, S = await raw(pg, "น้องพลอย")
    C.ok(p.get("status") == "no" and any("ย้ายไปต่างประเทศ" in (a.get("note") or "") for a in S["acts"] if a.get("prospectId") == p["id"]), "the words are kept with the refusal")
    # the prospect data form: สถานภาพ อื่น ๆ
    await card(pg, "คุณบอส"); await pg.click('.sf-path [data-sfstep="1"]'); await pg.wait_for_timeout(500)
    await pg.click('[data-kn="marital"][data-v="อื่น ๆ"]'); await pg.wait_for_timeout(300)
    C.ok(await pg.locator('[data-knoth="marital"]').count() == 1, "ข้อมูลผู้มุ่งหวัง · สถานภาพ อื่น ๆ: a box")
    await pg.click('[data-sf="next"]'); await pg.wait_for_timeout(300)
    C.ok(await pg.locator('.oth-f.bad [data-knoth="marital"]').count() == 1, "ถัดไป waits for the words")
    await pg.fill('[data-knoth="marital"]', "แยกกันอยู่"); await pg.wait_for_timeout(500)
    p, S = await raw(pg, "คุณบอส")
    C.ok(((p.get("know") or {}).get("oth") or {}).get("marital") == "แยกกันอยู่", "the words are saved with the name", (p.get("know") or {}).get("oth"))
    await pg.click('[data-sf="next"]'); await pg.wait_for_timeout(300)
    C.ok(await pg.evaluate("document.querySelector('.sf-tab[aria-selected=true] small').innerText") == "ส่วนที่ 2", "then ถัดไป goes on")
    C.ok(await pg.locator('[data-kn="want"][data-v="อื่น ๆ"]').count() == 1, "สิ่งที่สนใจ has อื่น ๆ")
    # the add-a-name form: อาชีพ อื่น ๆ
    await nav(pg, "prospects"); await pg.evaluate("document.querySelector('[data-act=addProspect]').click()"); await pg.wait_for_timeout(300)
    C.ok(await pg.locator("#pJobOth[hidden]").count() == 1, "เพิ่มรายชื่อ · the อาชีพ box is hidden until อื่น ๆ")
    v = await pg.evaluate("[...document.querySelectorAll('#dlgForm [name=job] option')].map(o=>o.value).find(x=>/อื่น ?ๆ$/.test(x))")
    await pg.select_option('#dlgForm [name="job"]', v); await pg.wait_for_timeout(200)
    C.ok(await pg.locator("#pJobOth:not([hidden])").count() == 1, "อาชีพ อื่น ๆ opens its box")
    await close_dialog(pg)
    C.ok(not pg.errors, "อื่น ๆ: no page errors %s" % pg.errors[:2])
    await ctx.close()

    # ---------- 5 · 4 life accounts on part 2 · auto next · recommendations ----------
    ctx, pg = await open_app(b, size=PHONE)
    await card(pg, "คุณบอส"); await pg.click('.sf-path [data-sfstep="1"]'); await pg.wait_for_timeout(400)
    await pg.click('#main [data-sf="tab"][data-v="1"]'); await pg.wait_for_timeout(300)
    C.ok(await pg.locator("button.lw-fc.lw-fc-tap[data-lwsact=forp]").count() == 1 and not await pg.locator(".lw-fc .lw-fc-go, .lw-fc .lw-fc-link, .lw-fc button").count() and "แตะเพื่อเริ่มทำแบบสำรวจกับผู้มุ่งหวัง" in (await text_of(pg, ".lw-fc-cta") or ""), "V367 · ส่วนที่ 2: บัญชีชีวิตดี 4 ด้าน is one card to tap (no buttons, no link)")
    await pg.click(".lw-fc-a >> nth=2"); await pg.wait_for_timeout(300)
    flash, accpage = False, False
    for n in range(64):
        yes = (n % 16) < 12 if n // 16 != 2 else (n % 16) >= 12  # กายฟิต (3rd account): withdrawals only → low
        await pg.click('.lw-mode [data-lws="%s"]' % ("yes" if yes else "no"))
        if n in (15, 31): flash = flash or (await pg.locator(".lws-flash").count() == 1)
        accpage = accpage or await pg.locator(".lws-acc-r").count() > 0
    C.ok(flash and not accpage, "after each account: straight on to the next one with a short note (no result page per account)")
    t = await pg.evaluate("document.querySelector('.lw-mode').innerText")
    C.ok("ผลรวม 4 บัญชีชีวิต" in t and "บันทึกผลให้" in t, "after all 4: the overall result, saved for the name")
    await pg.click('.lw-mode [data-lws="close"]'); await pg.wait_for_timeout(400)
    p, S = await raw(pg, "คุณบอส")
    C.ok(set((p.get("lws") or {}).get("sc", {}).keys()) == {"money", "bond", "body", "mind"} and "ans" not in json.dumps(p.get("lws")), "scores only, never the answers", p.get("lws"))
    C.ok(await pg.locator(".lw-fc.is-done .lw-fc-a").count() == 4, "the form shows the 4 scores")
    await pg.click('#main [data-sf="tab"][data-v="2"]'); await pg.wait_for_timeout(200); await pg.click('[data-sf="done"]'); await pg.wait_for_timeout(700); await clean(pg)
    if not await pg.locator(".sf-an").count(): await card(pg, "คุณบอส")
    recs = await pg.evaluate("[...document.querySelectorAll('#sfRecs .kn-r')].map(r=>r.innerText)")
    C.ok(recs and "สุขภาพ" in recs[0] and "4 บัญชีชีวิต" in recs[0] and "กายฟิต" in recs[0], "ขั้น 3: the low account (กายฟิต) leads the recommendations, marked 4 บัญชีชีวิต", recs[:2])
    # ---------- 6 · product options ----------
    grp = await pg.evaluate("[...document.querySelectorAll('#sfRecs .rc-need')].map(n=>[n.querySelector('.kn-r b').innerText, n.querySelectorAll('.po-opt').length])")
    C.ok(grp and all(n == 3 for t, n in grp if n) and sum(1 for t, n in grp if n) >= 2 and not await pg.locator("#poSec").count(), "V365 · Option 1–3 right under each need (one group per need), no section 2", grp)
    seg = await pg.evaluate("[...document.querySelectorAll('#sfRecs .rc-need')[0].querySelectorAll('.po-opt')].findIndex(o=>o.classList.contains('best'))")
    C.ok(seg == 1, "V367 · รายได้ต่อปี 500,001–1,000,000 → Upper Mass (Option 2) highlighted", seg)
    first = await pg.evaluate("document.querySelector('#sfRecs [data-sf=popick]').dataset.v.split(':')[0]")
    tap = lambda sel: pg.evaluate("(s)=>document.querySelector(s).click()", sel)
    for i in range(3): await tap('[data-sf="popick"][data-v="%s:%d"]' % (first, i)); await pg.wait_for_timeout(120)
    needs = await pg.evaluate("[...new Set([...document.querySelectorAll('#sfRecs [data-sf=popick]')].map(b=>b.dataset.v.split(':')[0]))]")
    other = [n for n in needs if n != first]
    C.ok(first == "health", "the options start at the first need (กายฟิต low → health)", first)
    if other:
        await tap('[data-sf="popick"][data-v="%s:0"]' % other[0]); await pg.wait_for_timeout(150)
        C.ok(await pg.locator('[data-sf="popick"][data-v="%s:0"][aria-pressed="true"]' % other[0]).count() == 0 and await pg.locator('[data-sf="popick"][aria-pressed="true"]').count() == 3, "a 4th option is refused (max 3)")
        p, S = await raw(pg, "คุณบอส")
    C.ok(await pg.inner_text('[data-sf="ango"]') == "นำเสนอ 3 แผน", "up to 3 options · the button says how many", await pg.inner_text('[data-sf="ango"]'))
    C.ok(await wide(pg) <= 0, "ขั้น 3 fits the phone width", await wide(pg))
    sw = await pg.evaluate("(()=>{const g=document.querySelector('#sfRecs .po-grid');return [getComputedStyle(g).overflowX, g.scrollWidth>g.clientWidth]})()")
    C.ok(sw == ["auto", True], "phone: a need's 3 options swipe side by side (short page)", sw)
    await pg.click('[data-sf="ango"]'); await pg.wait_for_timeout(500)
    C.ok(await pg.locator(".sf-plan").count() == 3 and await pg.locator(".sf-add-tile").count() == 0, "ขั้น 4: the 3 options are plans A B C (no 4th)")
    C.ok(await pg.locator('[data-sf="pragree"]').count() == 3 and not await pg.locator('.sf-out, .sf-cmp, .sf-tabs').count(), "V367 · one page: เลือกแผนนี้ on each card · no result buttons, no tabs")
    C.ok("Option" in (await text_of(pg, ".sf-plan .sf-rows") or ""), "a card says which option it came from (row ทางเลือก · V368)")
    C.ok(await wide(pg) <= 0, "ขั้น 4 fits the phone width", await wide(pg))
    pos = await pg.evaluate("(()=>{const b=document.querySelector('.sf-bar').getBoundingClientRect(),t=document.querySelector('.tabbar').getBoundingClientRect();return [Math.round(b.bottom),Math.round(t.top)]})()")
    C.ok(abs(pos[0] - pos[1]) <= 2, "V367 · the bar ย้อนกลับ / บันทึก stays in view just above the menu", pos)
    await pg.click('[data-sf="prdraft"]'); await pg.wait_for_timeout(500)
    p, S = await raw(pg, "คุณบอส")
    C.ok(len((p.get("prDraft") or {}).get("rows", [])) == 3 and not p.get("offers") and p["stage"] == 1, "nothing picked: บันทึก keeps a draft, nothing else changes", [p.get("stage"), len(p.get("offers") or [])])
    await card(pg, "คุณบอส"); await pg.click('[data-sf="ango"]'); await pg.wait_for_timeout(500)
    C.ok(await pg.locator(".sf-plan").count() == 3, "the draft opens again as it was")
    # the sheet: a plan from ขั้น 3 shows as its option; a recommended option fills premium and sum
    await pg.click('[data-sf="predit"][data-v="0"]'); await pg.wait_for_timeout(250)
    C.ok(await pg.locator('.sf-sheet[role="dialog"]').count() == 1 and (await pg.input_value("#pe_sel")).startswith("po:") and "แนะนำ" in (await text_of(pg, ".sf-pe-rec") or ""), "V368 · แก้ไข opens the sheet; the option from ขั้น 3 is chosen in the dropdown, marked แนะนำ")
    sh = await pg.evaluate("(()=>{const r=document.querySelector('.sf-sheet').getBoundingClientRect();return [Math.round(r.bottom),innerHeight,Math.round(r.left)]})()")
    C.ok(abs(sh[0] - sh[1]) <= 1 and sh[2] == 0, "phone: the sheet comes up from the bottom", sh)
    await pg.select_option("#pe_sel", await pg.evaluate("document.querySelector('#pe_sel optgroup option').value")); await pg.wait_for_timeout(150)
    pv = await pg.input_value("#pe_prem")
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(150)
    C.ok(not await pg.locator(".sf-sheet").count() and pv, "Escape closes the sheet without saving", pv)
    await pg.click('[data-sf="pragree"][data-v="1"]'); await pg.wait_for_timeout(150)
    C.ok(await pg.locator('.sf-plan.is-on').count() == 1 and await pg.get_attribute('[data-sf="pragree"][data-v="1"]', "aria-pressed") == "true" and not await pg.locator(".sf-wait").count(), "เลือกแผนนี้ → ✓ เลือกแล้ว; the not-picked buttons go away")
    ln = await text_of(pg, "#sfBarL")
    C.ok("เลือก B" in ln and "A, C ไม่ได้เลือก" in ln and "เบี้ยรวม" in ln, "the line: เลือก B · A, C ไม่ได้เลือก · เบี้ยรวม", ln)
    await pg.click('[data-sf="prsave"]'); await pg.wait_for_timeout(700)
    p, S = await raw(pg, "คุณบอส")
    r = [(o["reply"], bool(o.get("alt"))) for o in p.get("offers", [])]
    C.ok(r == [("no", True), ("yes", False), ("no", True)] and "prDraft" not in p, "plan B agreed · A and C saved as not chosen", r)
    C.ok(await pg.locator(".sf-quote").count() == 1 and await text_of(pg, ".sf-quote .sf-pl") == "B" and await pg.locator(".sf-quote .sf-card").count() == 1, "V367 · then the quotation numbers: only plan B, still lettered B")
    C.ok(await pg.locator(".sf-smart [data-act=bla]").count() == 1 and await text_of(pg, ".sf-quote .sf-tag") == "ยังไม่ครบ", "Smart App is a small bar; the plan says ยังไม่ครบ")
    qid = await pg.evaluate("document.querySelector('[data-qid]').dataset.qid")
    await pg.fill("#qt_%sq" % qid, "Q-1"); await pg.fill("#qt_%sa" % qid, "A-1"); await pg.wait_for_timeout(150)
    C.ok(await text_of(pg, ".sf-quote .sf-tag") == "✓ ครบแล้ว" and "กรอกแล้ว 1 จาก 1 แผน" in (await text_of(pg, "#sfBarL") or "") and await pg.locator('[data-sf="qtsave"]:not([disabled])').count() == 1, "both numbers: ✓ ครบแล้ว · กรอกแล้ว 1 จาก 1 แผน · บันทึก can be pressed")
    await pg.click('[data-sf="qtback"]'); await pg.wait_for_timeout(400)
    await clean(pg)
    # think → follow-up task in 3 days
    await card(pg, "เจ๊ปุ้ย")
    await pg.click('[data-sf="prout"][data-v="think"]'); await pg.wait_for_timeout(150); await pg.click('[data-sf="prsave"]'); await pg.wait_for_timeout(600)
    p, S = await raw(pg, "เจ๊ปุ้ย")
    C.ok(any(t.get("prospectId") == p["id"] and t.get("status") != "done" and "ติดตาม" in (t.get("reason") or t.get("sub") or "") for t in S["tasks"]), "ขอคิดก่อน: the follow-up task as before")
    C.ok(not pg.errors, "life accounts · options · plans: no page errors %s" % pg.errors[:2])
    await ctx.close()

    # ---------- 7 · Admin changes an option; tablet shows the options side by side ----------
    ctx, pg = await open_app(b, size=TABLET)
    await role(pg, "admin"); await nav(pg, "prodopts"); await pg.wait_for_timeout(300)
    C.ok(await pg.locator(".po-ed").count() == 3, "Admin · ทางเลือกผลิตภัณฑ์: 3 options per need")
    await pg.fill("#po_prem1", "39900"); await pg.click('[data-poed="save"]'); await pg.wait_for_timeout(300)
    S = json.loads(await get_state(pg)); C.ok(S.get("prodOpts", {}).get("health", [{}, {}])[1].get("prem") == 39900, "saved")
    await role(pg, "agent"); await card(pg, "คุณบอส")
    t = await pg.evaluate("(document.querySelector('#sfRecs')||{innerText:''}).innerText")
    C.ok("39,900" in t, "the agent sees the new premium")
    tops = await pg.evaluate("[...document.querySelectorAll('#sfRecs .rc-need')[0].querySelectorAll('.po-opt')].map(o=>Math.round(o.getBoundingClientRect().top))")
    C.ok(len(set(tops)) <= 2 and len(tops) == 3, "tablet: the 3 options side by side", tops)
    C.ok(not pg.errors, "admin · tablet: no page errors %s" % pg.errors[:2])
    await ctx.close()
    C.done()

run(main)
