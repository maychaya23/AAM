"""Shared helpers for the browser tests (Playwright, Chromium).

Every test opens dist/index.html (or the file given as the first argument), fixes the clock to a given day
in Bangkok, resets the sample data, and fails on any page error.
"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
APP = os.path.abspath(ARGS[0]) if ARGS else os.path.join(ROOT, "dist", "index.html")
URL = "file://" + APP
STORE_KEY = "aam-state-v32"
PHONE, TABLET, TABLET_WIDE = (390, 844), (820, 1180), (1180, 820)


def fake_clock(iso):
    """Freeze "today" at 10:00 Bangkok time on the given date (the app reads the date from Date)."""
    return ("(()=>{const T=new Date('%sT10:00:00+07:00').getTime();const R=Date;const off=T-R.now();"
            "class D extends R{constructor(...a){if(a.length)super(...a);else super(R.now()+off);}static now(){return R.now()+off;}};window.Date=D;})()" % iso)


class Failed(Exception):
    pass


class Check:
    """Collects pass/fail lines; a test ends with check.done(), which exits 1 when anything failed."""
    def __init__(self, name):
        self.name, self.fails, self.n = name, [], 0

    def ok(self, cond, what, got=None):
        self.n += 1
        if cond:
            print("  ✓", what)
        else:
            self.fails.append(what)
            print("  ✗", what, "" if got is None else "→ got: %s" % json.dumps(got, ensure_ascii=False)[:300])

    def done(self):
        print("%s: %d checks · %s" % (self.name, self.n, "PASS" if not self.fails else "FAIL (%d)" % len(self.fails)))
        sys.exit(1 if self.fails else 0)


async def open_app(browser, iso="2026-11-02", size=PHONE, state=None, touch=False, pview="card"):
    ctx = await browser.new_context(viewport={"width": size[0], "height": size[1]}, has_touch=touch, is_mobile=touch)
    await ctx.add_init_script(fake_clock(iso))
    if pview:  # V362 · desktop opens the list as a table; the older tests read the cards, so they start on cards (v362.py checks the default)
        await ctx.add_init_script("try{if(!localStorage.getItem('aam-pview'))localStorage.setItem('aam-pview','%s')}catch(e){}" % pview)
    pg = await ctx.new_page()
    pg.errors = []
    pg.on("pageerror", lambda e: pg.errors.append(str(e)))
    await pg.goto(URL + "#home")
    await pg.wait_for_timeout(600)
    if state is None:
        await reset(pg)
    else:
        await load_state(pg, state)
    await clean(pg)
    return ctx, pg


async def reset(pg):
    """Back to the sample data (the same button as the prototype's reset)."""
    # V337 · a first visit already loads the sample data and may show its celebration: close it, as a person would, before loading again
    await pg.evaluate("(()=>{document.querySelectorAll('.celebrate').forEach(e=>e.remove());const b=document.createElement('button');b.setAttribute('data-reset','');document.body.appendChild(b);b.click()})()")
    await pg.wait_for_timeout(800)


async def clean(pg):
    """Hide celebrations and toasts so they never cover what a test clicks."""
    await pg.evaluate("document.querySelectorAll('.celebrate').forEach(e=>e.remove());const t=document.getElementById('toast');if(t){t.style.display='none';}")


async def get_state(pg):
    return await pg.evaluate("(k)=>localStorage.getItem(k)", STORE_KEY)


async def load_state(pg, state):
    # V365 · a first visit loads the sample data a moment after the page opens; on a busy machine that can land after the state
    # given here and replace it (a flaky "name not on the list") · so check the names are the ones given, and load again if not
    want = [x["id"] for x in json.loads(state).get("prospects", [])]
    for _ in range(3):
        await pg.evaluate("([k,s])=>{localStorage.setItem(k,s);localStorage.removeItem('aam-page')}", [STORE_KEY, state])
        await pg.reload()
        await pg.wait_for_timeout(700)
        have = await pg.evaluate("(k)=>{try{return JSON.parse(localStorage.getItem(k)).prospects.map(x=>x.id)}catch(e){return []}}", STORE_KEY)
        if have[:len(want)] == want: break


async def close_dialog(pg):
    await pg.evaluate("()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close())")


async def role(pg, r, tab=None):
    """Switch the prototype role (agent, manager, tm, admin); tab = "me" or "team" for UM/TM."""
    await close_dialog(pg)
    await pg.evaluate("(r)=>document.querySelector('[data-role=\"'+r+'\"]').click()", r)
    await pg.wait_for_timeout(600)
    await clean(pg)
    await close_dialog(pg)
    if tab:
        await pg.evaluate("(t)=>{const b=document.querySelector('[data-vtab='+t+']');b&&b.click()}", tab)
        await pg.wait_for_timeout(400)


async def nav(pg, view):
    await close_dialog(pg)
    await pg.evaluate("(v)=>{const b=document.querySelector('.tabbar [data-view=\"'+v+'\"]')||document.querySelector('#sideNav [data-view=\"'+v+'\"]');b.click()}", view)
    await pg.wait_for_timeout(450)
    await clean(pg)


async def person(pg, name):
    """Open a name from the list page."""
    await nav(pg, "prospects")
    pick = "(n)=>{const b=[...document.querySelectorAll('.lc-name')].find(x=>x.innerText.trim()===n||x.innerText.trim()==='คุณ'+n);if(b){b.click();return true}return false}"  # V326 · a new name is saved with "คุณ" in front
    found = await pg.evaluate(pick, name)
    if not found and await pg.locator("#pSearch").count():  # V296 · a longer sample list: search when the name is past the first page
        await pg.fill("#pSearch", name); await pg.wait_for_timeout(400)
        found = await pg.evaluate(pick, name)
    if not found:
        raise Failed("name not on the list: " + name)
    await pg.wait_for_timeout(500)
    await clean(pg)


async def tap(pg, text, where="button, summary, label", exact=False):
    """Click the visible control whose text starts with (or, exact=True, equals) the given text."""
    ok = await pg.evaluate("""([t,s,ex])=>{const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};
      const norm=e=>(e.innerText||'').trim().replace(/\\s+/g,' ');
      let L=[...document.querySelectorAll(s)].filter(vis).filter(e=>ex?norm(e)===t:norm(e).startsWith(t));
      L=L.filter(e=>!L.some(o=>o!==e&&e.contains(o)));const e=L[0];if(!e)return false;e.scrollIntoView({block:'center'});e.click();return true}""", [text, where, exact])
    if not ok:
        raise Failed("no button: " + text)
    await pg.wait_for_timeout(450)
    await clean(pg)


async def add_name(pg, name):
    await nav(pg, "prospects")
    await tap(pg, "เพิ่มรายชื่อ")
    await pg.fill("dialog[open] input[name=name]", name)
    await pg.evaluate("()=>document.querySelector('dialog[open] button[type=submit]').click()")
    await pg.wait_for_timeout(700)
    await clean(pg)


async def book_meeting(pg, name, date=None):
    """V326 · book a first meeting for a name from the calendar ("เพิ่มนัดหมาย"); a name at ผู้มุ่งหวัง has no page of its own to book from."""
    await nav(pg, "calendar"); await tap(pg, "เพิ่มนัดหมาย")
    ok = await pg.evaluate("""([n,d])=>{const f=document.querySelector('#dlgForm');const s=f.querySelector('select[name=prospectId]');
      const o=[...s.options].find(o=>{const t=o.textContent.trim();return t===n||t==='คุณ'+n||t.startsWith(n+' ')||t.startsWith('คุณ'+n+' ')});if(!o)return false;
      s.value=o.value;s.dispatchEvent(new Event('change',{bubbles:true}));
      const r=f.querySelector('input[name=purpose][value=first]');r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}));
      if(d){const i=f.querySelector('input[name=date]');i.value=d;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))}
      f.querySelector('button[type=submit]').click();return true}""", [name, date])
    if not ok:
        raise Failed("name not in the appointment form: " + name)
    await pg.wait_for_timeout(600)


async def prospect(pg, name):
    """The stored record of a name: listed, stage, status, open events and open tasks."""
    return await pg.evaluate("""([k,n])=>{const S=JSON.parse(localStorage.getItem(k));const p=S.prospects.find(x=>x.name===n||x.name==='คุณ'+n);if(!p)return null;
      return {listed:!!p.listed,stage:p.stage,status:p.status||'',cLine:!!p.cLine,cSaved:!!p.cSaved,
        events:S.events.filter(e=>e.prospectId===p.id).map(e=>[e.type,e.date,e.time]),
        tasks:S.tasks.filter(t=>t.prospectId===p.id&&t.status!=='done').map(t=>[t.kind,t.date,t.reason||'']),
        acts:S.acts.filter(a=>a.prospectId===p.id).map(a=>a.result)}}""", [STORE_KEY, name])


async def text_of(pg, sel):
    return await pg.evaluate("(s)=>{const e=document.querySelector(s);return e?e.innerText.replace(/\\s+/g,' ').trim():null}", sel)


def run(main):
    async def go():
        async with async_playwright() as p:
            b = await p.chromium.launch()
            try:
                await main(b)
            finally:
                await b.close()
    asyncio.run(go())


async def open_lw(pg):
    """V361 · เครื่องมือชวนคุย opens on a hub: tap สำรวจ 4 บัญชีชีวิต to reach its card (works on builds before the hub too)."""
    await nav(pg, "script")
    if await pg.locator('[data-sc="lw"]').count():
        await pg.click('[data-sc="lw"]'); await pg.wait_for_timeout(250)
