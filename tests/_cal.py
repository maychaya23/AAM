from helpers import *
SP="/tmp/claude-0/-home-claude/33eaea91-53e4-54c7-824c-e8a84f2dad67/scratchpad/"
async def main(b):
    C = Check("cal")
    ctx, pg = await open_app(b, iso="2026-11-15", size=PHONE)
    await nav(pg,"calendar")
    await pg.screenshot(path=SP+"cal_now.png", full_page=True)
    h = await pg.evaluate("document.querySelector('#main').innerHTML")
    import re
    i = h.find('ev'); print(len(h)); 
    open(SP+"cal.html","w").write(h)
    await ctx.close()
run(main)
