"""Regression: UI that was removed must not come back (run: python3 removed_ui.py [path/to/index.html])"""
import os, asyncio, sys
from playwright.async_api import async_playwright
URL = "file://" + os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "dist", "index.html"))
FAKE = """(()=>{const T=new Date('2026-11-02T10:00:00+07:00').getTime();const R=Date;const off=T-R.now();class D extends R{constructor(...a){if(a.length)super(...a);else super(R.now()+off);}static now(){return R.now()+off;}};window.Date=D;})()"""
GONE_PLAN = ["ภารกิจเดือนนี้ · รวมทุกแผน", "ดูรายสัปดาห์", "วันทำงานและวันพัก", "ประวัติการปรับแผน"]  # V233/V234
async def main():
  fails = []
  async with async_playwright() as p:
    b = await p.chromium.launch()
    for w, h in ((390, 844), (820, 1180), (1180, 820), (1366, 900)):
      ctx = await b.new_context(viewport={"width": w, "height": h}, is_mobile=w < 1300, has_touch=w < 1300)
      await ctx.add_init_script(FAKE); pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
      await pg.goto(URL); await pg.wait_for_timeout(500); await pg.evaluate("document.querySelectorAll('.celebrate').forEach(e=>e.remove())")  # V337 · a first visit shows the sample data and its celebration
      await pg.evaluate("(()=>{const b=document.createElement('button');b.setAttribute('data-reset','');document.body.appendChild(b);b.click()})()"); await pg.wait_for_timeout(900)
      await pg.evaluate("document.querySelectorAll('.celebrate').forEach(e=>e.remove())")
      # 1 · today's tasks: no light-blue reason badge
      if await pg.locator(".tasks-box .tk-reason").count(): fails.append(f"{w}: reason badge on today's cards")
      if await pg.locator(".tasks-box .tk-done").count() or "ทำสำเร็จแล้ว" in await pg.evaluate("(document.querySelector('.tasks-box')||{}).innerText||''"): fails.append(f"{w}: 'ทำสำเร็จแล้ว' list is back")  # V268
      # V274 · source checks: old round wording and the second "ดูผลการแนะนำ" in ส่วนที่ 3 must not return
      src = open(URL[7:], encoding="utf-8").read()
      if "ข้อเสนอรอบนี้" in src or "รอบที่ ' + (roundsOf" in src: fails.append(f"{w}: 'ข้อเสนอรอบนี้ รอบที่' wording is back")
      # V279 · no FYC conversion, no limit of 5 plans, one contact form (the separate presentation form is gone)
      # V282 · BR-03: nobody adds a name for someone else (no owner picker in the name form, the owner is never taken from the form)
      for bad, why in [("ownerField(p.agentId)", "owner picker in the add-name form"), ("if (d.agentId) rec.agentId", "name saved for another agent")]:
        if bad in src: fails.append(f"{w}: {why} is back")
      for bad, why in [("gRate", "commission-rate field"), ("PLAN_MAX", "5-plan limit"), ("pfHtml", "second contact form")]:
        if bad in src: fails.append(f"{w}: {why} is back")
      if "appsCard(p) + knowFold(p)" in src: fails.append(f"{w}: the folded 'ข้อมูลลูกค้า' card is back on the person page (V338)")
      # V354 · prospects are not called "ลูกค้า" · no emoji stickers · ตั้งค่าการกระตุ้น is a page
      for bad in ["ลูกค้าสนใจไหม", "บันทึกความสนใจของลูกค้า", "ได้พบลูกค้าตามนัด", "เจอลูกค้าโดยไม่ได้นัด", "ครั้งก่อนลูกค้าไม่สะดวกคุย", "ลูกค้าตอบว่า", "🎡", "🔍", "💙", "🚀", "🏆", 'openDialog("ตั้งค่าการกระตุ้น"']:
        if bad in src: fails.append(f"{w}: '{bad}' is back (V354)")
      # V358 · สร้างสื่อประชาสัมพันธ์ is removed: no task, tab, dialog, Admin link setting or Excel column
      for bad in ["สร้างสื่อประชาสัมพันธ์", "ระบบสร้างสื่อ", "dlgSocial", "mediaUrl", 'kind: "social"', "SOC_CH"]:
        if bad in src: fails.append(f"{w}: '{bad}' is back (V358 · สร้างสื่อ removed)")
      # V370 · the birthday bar is the button · สำรวจความคิดเห็น has no เริ่มสำรวจ / ผลสำรวจล่าสุด front · tools have no ย้อนกลับ under the card
      for bad, why in [('class="btn primary bd-go"', "the อวยพรวันเกิด button under the birthday bar"), ("<h2>ผลสำรวจล่าสุด</h2>", "ผลสำรวจล่าสุด on the survey tool"), ('data-sv="start">เริ่มสำรวจ', "the เริ่มสำรวจ step"), ("scBack('data-sc=\"hub\"')", "ย้อนกลับ under the 4-accounts card")]:
        if bad in src: fails.append(f"{w}: {why} is back (V370)")
      if 'class="btn sm primary" type="button" data-recopen' in src: fails.append(f"{w}: duplicate 'ดูผลการแนะนำ' in ส่วนที่ 3 is back")
      # 2 · plan page: the monthly-mission box is gone
      await pg.evaluate("document.querySelector('[data-view=\"planner\"]').click()"); await pg.wait_for_timeout(300)
      # make a plan if there is none, then open it
      if not await pg.locator('[data-gview]').count():
        await pg.click('[data-gact="new"]'); await pg.wait_for_timeout(200)
        await pg.fill('#gTarget', ''); await pg.type('#gTarget', '600000')
        await pg.click('[data-gact="toPlan"]'); await pg.wait_for_timeout(300)
        if await pg.locator('#gName').count() and await pg.locator('#gName').first.is_visible(): await pg.fill('#gName', 'ทดสอบ')  # V279 · the name is asked next to the save button
        if await pg.locator('[data-gact="use"]:not([disabled])').count(): await pg.click('[data-gact="use"]'); await pg.wait_for_timeout(400)
        await pg.evaluate("document.querySelectorAll('.celebrate').forEach(e=>e.remove()); document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
        await pg.evaluate("document.querySelector('[data-view=\"planner\"]').click()"); await pg.wait_for_timeout(300)
      if "รวมทุกแผน · ไม่นับซ้ำ" in await pg.evaluate("(document.querySelector('.yr-card')||{}).innerText||''"): fails.append(f"{w}: year card still says 'รวมทุกแผน · ไม่นับซ้ำ'")
      gv = await pg.evaluate("(document.querySelector('[data-gview]')||{}).dataset?.gview||''")
      if not gv: fails.append(f"{w}: no plan to open")
      if gv:
        await pg.evaluate("v=>document.querySelector('[data-gview=\"'+v+'\"]').click()", gv); await pg.wait_for_timeout(300)
        txt = await pg.evaluate("document.querySelector('#main').innerText")
        # V346 · the plan page is open when its back link shows ("แผนรายเดือน" is only written for a plan that starts later,
        # so the old check passed or failed depending on which plan happened to be first)
        if "แผนงานของฉัน" not in txt or "เป้าขายเพิ่ม" not in txt: fails.append(f"{w}: plan page did not open")
        if await pg.locator('.pt-acts [data-gact="del"], .pn-card, .pt-manage').count(): fails.append(f"{w}: old plan buttons / long add-names box are back")  # V235
        for k in GONE_PLAN:
          if k in txt: fails.append(f"{w}: plan page still shows '{k}'")
      # 3 · contact records never open as a pop-up
      await pg.evaluate("document.querySelector('[data-view=\"prospects\"]').click()"); await pg.wait_for_timeout(300)
      for sel in ['[data-act="firstGo"]', '[data-act="touch"]', '[data-act="logMeet"]']:
        if await pg.locator(sel).count():
          await pg.evaluate("s=>document.querySelector(s).click()", sel); await pg.wait_for_timeout(300)
          if await pg.evaluate("[...document.querySelectorAll('dialog')].some(d=>d.open)"): fails.append(f"{w}: {sel} opened a pop-up")
          await pg.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close()); document.querySelector('[data-view=\"prospects\"]').click()"); await pg.wait_for_timeout(250)
      # 4 · V256: no application-keying page / Smart App simulation, no week/month switch in the calendar
      if await pg.evaluate("!!document.querySelector('#apNo,[data-apsave],[data-apst],[data-act=\"openApp\"],[data-act=\"smartApp\"],[data-act=\"appNext\"]')"): fails.append(f"{w}: application-keying UI is back")
      await pg.evaluate("document.querySelector('[data-view=\"calendar\"]').click()"); await pg.wait_for_timeout(300)
      if await pg.locator('[data-calmode]').count(): fails.append(f"{w}: calendar week/month switch is back")
      await pg.evaluate("document.querySelector('[data-view=\"script\"]').click()"); await pg.wait_for_timeout(300)
      if await pg.locator('#scriptFor').count(): fails.append(f"{w}: script page 'ใช้กับลูกค้า' field is back")  # V257
      # 5 · V261: UM/TM use one "ของฉัน | ภาพรวมทีม" switch; the planner's 3 tabs and WHAM's own switch are gone
      await pg.evaluate("(()=>{const S=JSON.parse(localStorage.getItem('aam-state-v32'));S.role='manager';S.view='m1';localStorage.setItem('aam-state-v32',JSON.stringify(S))})()"); await pg.reload(); await pg.wait_for_timeout(500)
      # V296 · no WHAM menu for any role
      if await pg.locator('#sideNav [data-view="wham"], #tabNav [data-view="wham"]').count(): fails.append(f"{w}: WHAM menu is back")
      for v in ("planner",):
        await pg.evaluate("v=>document.querySelector('[data-view=' + JSON.stringify(v) + ']').click()", v); await pg.wait_for_timeout(300)
        if await pg.locator('[data-pmode],[data-wview]').count(): fails.append(f"{w}: old {v} view tabs are back")
        if await pg.locator('.vtab').count() != 2: fails.append(f"{w}: {v} is missing the ของฉัน | ภาพรวมทีม switch")
      # 6 · V347: no BDM role any more — not in the role picker, and a saved BDM opens as an agent
      if await pg.locator('[data-role="bdm"]').count(): fails.append(f"{w}: BDM is back in the role picker")
      if "BDM" in await pg.evaluate("document.body.innerText"): fails.append(f"{w}: the word BDM is shown")
      await pg.evaluate("(()=>{const S=JSON.parse(localStorage.getItem('aam-state-v32'));S.role='bdm';S.view='all';localStorage.setItem('aam-state-v32',JSON.stringify(S))})()"); await pg.reload(); await pg.wait_for_timeout(500)
      await pg.evaluate("document.querySelectorAll('.celebrate').forEach(e=>e.remove())")
      if await pg.evaluate("JSON.parse(localStorage.getItem('aam-state-v32')).role") != "agent": fails.append(f"{w}: a saved BDM did not open as an agent")
      # V262: the plain "ดูข้อมูลของ" select is gone (searchable picker instead)
      for r0 in ("manager",):
        await pg.evaluate("(r)=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelector('[data-role=\"'+r+'\"]').click()}", r0); await pg.wait_for_timeout(400)
        await pg.evaluate("()=>{const b=document.querySelector('[data-vtab=team]');b&&b.click()}"); await pg.wait_for_timeout(300)
        for v in ("home", "prospects", "calendar"):
          await pg.evaluate("v=>document.querySelector('[data-view=' + JSON.stringify(v) + ']').click()", v); await pg.wait_for_timeout(300)
          if await pg.locator('#viewSel').count() or "ดูข้อมูลของ" in await pg.evaluate("document.querySelector('#main').innerText"): fails.append(f"{w}: old 'ดูข้อมูลของ' select is back on {v}")
      await pg.evaluate("(()=>{const S=JSON.parse(localStorage.getItem('aam-state-v32'));S.role='agent';S.view='all';localStorage.setItem('aam-state-v32',JSON.stringify(S))})()")
      if errs: fails.append(f"{w}: errors {errs[:2]}")
      # V282 · UM/TM team view: no "เพิ่มรายชื่อ" button
      if w == 390:
        for r, tab in (("manager", "team"), ("tm", "team")):
          await pg.evaluate("(r)=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelector('[data-role=\"'+r+'\"]').click()}", r); await pg.wait_for_timeout(500)
          if tab: await pg.evaluate("()=>{const b=document.querySelector('[data-vtab=team]');b&&b.click()}"); await pg.wait_for_timeout(400)
          for v in ("home", "prospects"):
            await pg.evaluate("(v)=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelector('#sideNav [data-view=\"'+v+'\"]').click()}", v); await pg.wait_for_timeout(400)
            n = await pg.evaluate("()=>[...document.querySelectorAll('main [data-act=addProspect]')].filter(b=>b.getBoundingClientRect().height>0).length")
            if n: fails.append(f"{w}: {r} {tab or ''} {v}: 'เพิ่มรายชื่อ' button shown")
        await pg.evaluate("()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelector('[data-role=\"agent\"]').click()}"); await pg.wait_for_timeout(400)
      await ctx.close()
    await b.close()
  print("removed-UI checks:", "PASS" if not fails else "FAIL"); [print(" -", f) for f in fails]
asyncio.run(main())
