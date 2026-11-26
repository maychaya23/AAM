from helpers import *
SP="/tmp/claude-0/-home-claude/33eaea91-53e4-54c7-824c-e8a84f2dad67/scratchpad/"
async def main(b):
    C = Check("shots")
    ctx, pg = await open_app(b, iso="2026-11-15", size=PHONE)
    await nav(pg,"prospects")
    await pg.locator(".src-panel").screenshot(path=SP+"src_view.png")
    await pg.fill("#pSearch","ป้าหน่อย"); await pg.wait_for_timeout(600)
    card = pg.locator("article.lcard").first
    await card.screenshot(path=SP+"card_now.png")
    await pg.evaluate("""(()=>{const b=document.querySelector('article.lcard .lc-btn');b.textContent='นัดทบทวนกรมธรรม์';b.classList.add('lc-review')})()""")
    await card.screenshot(path=SP+"card_A.png")
    await pg.evaluate("""(()=>{document.querySelector('article.lcard .lc-btn').remove()})()""")
    await card.screenshot(path=SP+"card_B.png")
    await ctx.close()
run(main)
