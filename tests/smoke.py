"""Smoke test: every page x role x screen size x light/dark. Run: python3 tests/smoke.py"""
import asyncio, json
from playwright.async_api import async_playwright
import pathlib
HERE=pathlib.Path(__file__).resolve().parent
SP=str(HERE/"shots")+"/"
import os; os.makedirs(SP, exist_ok=True)
URL=(HERE.parent/"dist"/"index.html").as_uri()
VIEWS=["home","prospects","planner","calendar","script"]  # V296 · no WHAM menu
ADMIN_VIEWS=["rewards","planner","users"]  # V352 · Admin: ของรางวัล · แผนงาน · การใช้งาน
CHECK="""() => {
 const out=[]; const vw=innerWidth;
 if (document.documentElement.scrollWidth>vw+1) out.push('page scrolls sideways');
 for (const e of document.querySelectorAll('#main *, .top *, #tabNav *')) {
   const r=e.getBoundingClientRect(); if(!r.width||!r.height) continue;
   const cs=getComputedStyle(e); if(cs.visibility==='hidden'||cs.display==='none') continue;
   if (e.closest('.tbl-wrap,.mx-wrap,.gantt-wrap,.board-wrap,.path-wrap,.script-nav,.tk-tabs')) continue;
   if (r.right>vw+1 && !e.closest('[hidden]')) { out.push('off-screen: '+e.tagName+'.'+e.className+' "'+(e.textContent||'').trim().slice(0,30)+'"'); }
   if ((e.tagName==='BUTTON'||e.classList.contains('btn')) && e.scrollWidth>e.clientWidth+2 && cs.overflow!=='hidden' && cs.textOverflow!=='ellipsis') out.push('button text spills: "'+e.textContent.trim().slice(0,30)+'"');
 }
 return [...new Set(out)].slice(0,8);
}"""
async def main():
    res=[]
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for dev,vp in [("Desktop",{"width":1366,"height":900}),("iPad",{"width":820,"height":1180}),("Mobile",{"width":390,"height":844})]:
            for scheme in ["light","dark"]:
                ctx=await b.new_context(viewport=vp, color_scheme=scheme); await ctx.add_init_script("try{if(!localStorage.getItem('aam-pview'))localStorage.setItem('aam-pview','card')}catch(e){}"); pg=await ctx.new_page(); errs=[]  # V362 · desktop lists open as a table; this test opens a card
                pg.on("pageerror",lambda e: errs.append(str(e)))
                await pg.goto(URL+"#home"); await pg.wait_for_timeout(300); await pg.evaluate("document.querySelectorAll('.celebrate').forEach(e=>e.remove())")  # V337 · first visit = sample data + celebration
                # seed: five names, two with phones, so lists are not empty
                # the app now starts empty; load the sample data so every list has something to check
                await pg.click("#demoFab"); await pg.click("[data-reset]"); await pg.wait_for_timeout(250)
                if await pg.locator("#demoPanel:visible").count(): await pg.click("#demoFab")
                await pg.evaluate("document.querySelectorAll('.celebrate').forEach(e=>e.remove())")
                for role in ["agent","manager","tm","admin"]:  # V347 · no BDM
                    if role!="agent":
                        await pg.click("#demoFab"); await pg.click(f'[data-role="{role}"]'); await pg.wait_for_timeout(250)
                        await pg.evaluate("document.querySelectorAll('.celebrate').forEach(e=>e.remove())")
                    # each role has its own menu (V352 · Admin: ของรางวัล · แผนงาน · การใช้งาน)
                    for v in (ADMIN_VIEWS if role=="admin" else VIEWS):
                        if role!="agent" and v=="script": continue  # V284 · scripts are for agents only
                        await pg.click(f'[data-view="{v}"]:visible'); await pg.wait_for_timeout(200)
                        await pg.evaluate("document.querySelectorAll('.celebrate').forEach(e=>e.remove())")
                        issues=await pg.evaluate(CHECK)
                        if scheme=="light" and role=="agent": await pg.screenshot(path=SP+f"{dev}-{v}.png", full_page=True)
                        res.append((dev,scheme,role,v,issues))
                # person page (agent)
                await pg.click("#demoFab"); await pg.click('[data-role="agent"]'); await pg.wait_for_timeout(200)
                await pg.click('[data-view="prospects"]:visible'); await pg.wait_for_timeout(200)
                await pg.click('.lcard .lc-name >> nth=0'); await pg.wait_for_timeout(250)
                res.append((dev,scheme,"agent","person",await pg.evaluate(CHECK)))
                if scheme=="light": await pg.screenshot(path=SP+f"{dev}-person.png", full_page=True)
                res.append((dev,scheme,"-","js-errors",errs))
                await ctx.close()
        await b.close()
    bad=[r for r in res if r[4]]
    print("checks:",len(res),"with issues:",len(bad))
    for r in bad: print(r)
asyncio.run(main())
