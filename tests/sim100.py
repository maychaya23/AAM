"""V339 · SIMULATED usability run: 100 made-up users by role (no real person took part).

Each persona is a set of attributes (role, device, age, comfort with phones, how they answer) that decides
which path the script takes through the real prototype. What is measured comes from the browser:
did the task finish, how many taps, which checks stopped the user, page errors, small tap targets, small text,
horizontal scroll. Nothing here is an opinion of a real user.

Run: python3 tests/sim100.py [path/to/index.html]   → tests/sim100.json
"""
import asyncio, json, random, time, sys, os
from helpers import *

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sim100.json")
DEVICES = {"phone": PHONE, "tablet": (820, 1180), "tablet-land": (1180, 820)}
ROLE_N = [("agent", 60), ("manager", 15), ("tm", 10), ("bdm", 8), ("admin", 7)]
ROLE_TH = {"agent": "ตัวแทน", "manager": "UM", "tm": "TM", "bdm": "BDM", "admin": "Admin"}


def personas():
    rnd = random.Random(339)
    out = []
    for role, n in ROLE_N:
        for i in range(n):
            age = rnd.randint(40, 62) if role == "agent" else rnd.randint(35, 58)
            comfort = rnd.choices(["low", "mid", "high"], [0.35, 0.45, 0.2] if age >= 50 else [0.2, 0.5, 0.3])[0]
            dev = rnd.choices(["phone", "tablet", "tablet-land"], [0.6, 0.25, 0.15] if role == "agent" else [0.45, 0.3, 0.25])[0]
            out.append({"id": "%s-%02d" % (role, i + 1), "role": role, "age": age, "comfort": comfort, "device": dev,
                        "answer": rnd.choices(["yes", "later", "no"], [0.7, 0.15, 0.15])[0],
                        "reply": rnd.choices(["yes", "think", "adjust", "no"], [0.5, 0.2, 0.1, 0.2])[0],
                        "plans": rnd.choices([1, 2], [0.7, 0.3])[0], "leaveQuote": rnd.random() < (0.4 if comfort == "low" else 0.1),
                        "skipAge": comfort == "low" or rnd.random() < 0.15, "seed": rnd.randint(1, 10 ** 6)})
    return out


A11Y = """()=>{const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'};
 const btn=[...document.querySelectorAll('#main button, #main a[href], #main select, #main input:not([type=hidden]), dialog[open] button, dialog[open] input, nav button')].filter(vis);
 const small=btn.filter(e=>{const r=e.getBoundingClientRect();return Math.min(r.height,r.width)<40}).map(e=>(e.innerText||e.getAttribute('aria-label')||e.tagName).trim().replace(/\\s+/g,' ').slice(0,30));
 const txt=[...document.querySelectorAll('#main *, dialog[open] *')].filter(e=>e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&vis(e));
 const tiny=txt.filter(e=>parseFloat(getComputedStyle(e).fontSize)<14).map(e=>e.textContent.trim().slice(0,30));
 return {small:[...new Set(small)].slice(0,12),nSmall:small.length,tiny:[...new Set(tiny)].slice(0,12),nTiny:tiny.length,overflow:document.documentElement.scrollWidth>innerWidth+1}}"""


class Run:
    def __init__(s, p, pg):
        s.p, s.pg, s.tasks, s.screens, s.cur = p, pg, [], {}, None

    def start(s, key, name):
        s.cur = {"key": key, "name": name, "taps": 0, "ok": False, "stops": [], "notes": [], "t0": time.time()}

    async def tap(s, sel, nth=0):
        loc = s.pg.locator(sel).nth(nth)
        if not await loc.count(): raise RuntimeError("ไม่พบ " + sel)
        await loc.scroll_into_view_if_needed(timeout=2000); await loc.click(timeout=2500); s.cur["taps"] += 1
        await s.pg.wait_for_timeout(160)

    async def fill(s, sel, v):
        await s.pg.fill(sel, v); s.cur["taps"] += 1

    async def screen(s, label):
        if label in s.screens: return
        s.screens[label] = await s.pg.evaluate(A11Y)

    def stop(s, why): s.cur["stops"].append(why)

    def end(s, ok, note=None):
        if note: s.cur["notes"].append(note)
        s.cur["ok"] = ok; s.cur["sec"] = round(time.time() - s.cur.pop("t0"), 1); s.tasks.append(s.cur)


async def agent(r):
    p, pg, rnd = r.p, r.pg, random.Random(r.p["seed"])
    name = "ทดสอบ%s" % p["id"][-2:]
    # A1 · add a name and record the first talk
    r.start("A1", "เพิ่มรายชื่อ + บันทึกผลการคุย")
    try:
        await nav(pg, "prospects"); await r.screen("รายชื่อ"); await tap(pg, "เพิ่มรายชื่อ"); r.cur["taps"] += 1
        await pg.fill("dialog[open] input[name=name]", name); r.cur["taps"] += 1
        await pg.evaluate("()=>document.querySelector('dialog[open] button[type=submit]').click()"); r.cur["taps"] += 1
        await pg.wait_for_timeout(600); await clean(pg)
        await r.screen("บันทึกผลการคุย")
        if p["comfort"] == "low":  # presses the main button before answering
            if await pg.locator(".sf-go[disabled]").count(): r.stop("ปุ่มหลักกดไม่ได้จนตอบข้อ 3 (ต้องอ่านข้อความเตือน)")
        for _ in range(rnd.randint(1, 3)): await r.tap('[data-sf="want"]', rnd.randint(0, 11))
        await r.tap('[data-sf="chance"]', rnd.randint(0, 2))
        await r.tap('[data-sf="ans"][data-v="%s"]' % p["answer"])
        if p["answer"] == "no":
            if await pg.locator(".sf-go[disabled]").count(): r.stop("ต้องเลือกเหตุผลก่อนยืนยันปฏิเสธ")
            await r.tap('[data-sf="why"]', rnd.randint(0, 3))
        await r.tap('[data-sf="save"]'); await pg.wait_for_timeout(400)
        pr = await prospect(pg, name)
        ok = pr and ((p["answer"] == "yes" and not pr["listed"]) or (p["answer"] == "later" and pr["status"] == "later") or (p["answer"] == "no" and pr["status"] == "no"))
        r.end(bool(ok), "ผลบันทึก: %s" % p["answer"])
    except Exception as e:
        r.end(False, "ติด: %s" % str(e)[:90]); return
    if p["answer"] != "yes": return
    # A2 · prospect data → analysis → presentation → numbers → closing
    r.start("A2", "ข้อมูลผู้มุ่งหวัง → วิเคราะห์ → เสนอขาย → ปิดการขาย")
    try:
        await r.screen("ข้อมูลผู้มุ่งหวัง")
        if p["skipAge"]:
            await r.tap('[data-sf="next"]')
            if await pg.locator("#kn_page_err:visible").count(): r.stop("ต้องกรอกอายุก่อนไปต่อ")
        await r.fill("#kn_page", str(rnd.randint(25, 60))); await r.tap('[data-sf="next"]')
        for k, v in [("hasLife", "ไม่มี"), ("want", "สะสมทรัพย์"), ("deps", "1–2 คน")]:
            await r.tap('[data-kn="%s"][data-v="%s"]' % (k, v))
        await r.tap('[data-sf="next"]')
        if rnd.random() < 0.5 and await pg.locator('[data-sf="poladd"]').count(): await r.tap('[data-sf="poladd"]')
        await r.tap('[data-sf="done"]'); await pg.wait_for_timeout(300)
        await r.screen("วิเคราะห์ข้อมูล")
        if not await pg.locator("#sfRecs").count(): r.stop("ไม่เห็นผลการแนะนำ")
        await r.tap('[data-sf="ango"]'); await pg.wait_for_timeout(300); await r.screen("บันทึกผลการเสนอขาย")
        cats = ["life", "save", "edu", "retire", "pa", "disab", "health", "ci"]
        for i in range(p["plans"]):
            if i: await r.tap('[data-sf="pradd"]')
            await r.tap('[data-pi="%d"] [data-sf="prcat"][data-v="%s"]' % (i, rnd.choice(cats)))
            opts = await pg.evaluate("(i)=>[...document.querySelectorAll('#pr_sel'+i+' option')].map(o=>o.value).filter(v=>v&&v!=='__own')", i)
            if opts: await pg.select_option("#pr_sel%d" % i, rnd.choice(opts)); r.cur["taps"] += 1
            await r.fill("#pr_prem%d" % i, str(rnd.choice([12000, 24000, 36000, 48000])))
            rep = p["reply"] if i == 0 else rnd.choice(["yes", "think", "no"])
            await r.tap('[data-pi="%d"] [data-sf="prrep"][data-v="%s"]' % (i, rep))
        if await pg.locator('[data-sf="prdecl"]').count():
            r.stop("ไม่เอาทุกแผน: ต้องเลือกเหตุผลก่อน"); await r.tap('[data-sf="prdecl"]', 0)
        btn = (await text_of(pg, ".sf-go") or "").strip()
        await r.tap('[data-sf="prsave"]'); await pg.wait_for_timeout(400)
        pr = await prospect(pg, name)
        if btn != "บันทึกการเสนอขาย":
            r.end(pr["stage"] == 2 or pr["status"] == "no", "ปุ่ม '%s' → ขั้น %s" % (btn, pr["stage"])); return
        await r.screen("บันทึก (เลขที่ใบเสนอขาย)")
        if p["leaveQuote"]:
            await r.tap('[data-sf="qtback"]'); await pg.wait_for_timeout(300)
            pr = await prospect(pg, name)
            if not any(t[2] == "ใส่เลขที่ใบเสนอขายและใบคำขอ" for t in pr["tasks"]): r.stop("ออกก่อนใส่เลข แต่ไม่มีภารกิจเตือน")
            await person(pg, name); r.cur["taps"] += 2; r.stop("ออกก่อนใส่เลข แล้วต้องกลับมาใส่ (ระบบเตือนเป็นภารกิจ)")
        n = await pg.locator("[data-qk]").count()
        for j in range(n):
            await r.fill("[data-qk] >> nth=%d" % j, "Q%07d" % rnd.randint(1, 9999999))
        await r.tap('[data-sf="qtsave"]'); await pg.wait_for_timeout(500)
        pr = await prospect(pg, name)
        r.end(pr["stage"] == 3, "ปิดการขาย · ใส่เลข %d ช่อง" % n)
    except Exception as e:
        r.end(False, "ติด: %s" % str(e)[:90])


async def agent_more(r):
    pg, rnd = r.pg, random.Random(r.p["seed"] + 1)
    r.start("A3", "การ์ดวันเกิด: แก้ข้อความ + บันทึกรูป")
    try:
        await nav(pg, "home"); await r.screen("หน้าหลัก (ตัวแทน)")
        if not await pg.locator('[data-act="bdayPage"]').count(): r.end(False, "ไม่มีวันเกิดวันนี้"); return
        await r.tap('[data-act="bdayPage"]'); await r.screen("วันเกิดวันนี้")
        await r.tap("dialog[open] [data-bdsend]"); await pg.wait_for_timeout(300)
        await r.tap("dialog[open] [data-bdedit]"); await r.screen("การ์ดวันเกิด")
        await r.fill("#bdtx_wish", rnd.choice(["ขอให้มีความสุขมาก ๆ", "ขอให้สุขภาพแข็งแรง ร่ำรวย และสมหวังทุกอย่างที่ตั้งใจไว้ตลอดปีนี้และตลอดไป"]))
        await pg.wait_for_timeout(250); await pg.evaluate("document.querySelectorAll('.toast').forEach(t=>t.textContent='')")
        await r.tap("dialog[open] [data-bdsave]"); await pg.wait_for_timeout(600)
        t = await pg.evaluate("(document.querySelector('.toast')||{}).innerText||''")
        if "บันทึกรูปแล้ว" not in t:
            await pg.wait_for_timeout(1500); t = await pg.evaluate("[...document.querySelectorAll('.toast')].map(x=>x.innerText).join('|')")
            t += " dlg:" + str(await pg.locator("dialog[open] [data-bdsave]").count()) + " err:" + ";".join(pg.errors)[:80]
        r.end("บันทึกรูปแล้ว" in t, "toast: " + t[:140])
    except Exception as e:
        r.end(False, "ติด: %s" % str(e)[:90])
    await close_dialog(pg)
    r.start("A4", "ดูปฏิทิน + แผนงาน")
    try:
        await nav(pg, "calendar"); await r.screen("ปฏิทิน"); await nav(pg, "planner"); await r.screen("คำนวณแผนงาน"); r.cur["taps"] += 2
        r.end(True)
    except Exception as e:
        r.end(False, "ติด: %s" % str(e)[:90])


async def leader(r):
    p, pg = r.p, r.pg
    await role(pg, p["role"], "team" if p["role"] in ("manager", "tm") else None)
    r.start("L1", "ภาพรวมทีม/เขต → ดูในหน้ารายชื่อ")
    try:
        await nav(pg, "home"); await r.screen("หน้าหลัก (%s)" % ROLE_TH[p["role"]])
        if await pg.locator('[data-act="openWham"]').count():
            await r.tap('[data-act="openWham"]'); await pg.wait_for_timeout(300)
            r.end(await pg.evaluate("window.__aam ? window.__aam.current : document.querySelector('[data-view=prospects][aria-current]') ? 'prospects' : ''") in ("prospects",) or await pg.locator('#tabNav [data-view="prospects"][aria-current="page"]').count() > 0, "เปิดหน้ารายชื่อตามขั้น")
        else:
            r.end(True, "ไม่มีปุ่มดูในหน้ารายชื่อ")
    except Exception as e:
        r.end(False, "ติด: %s" % str(e)[:90])
    r.start("L2", "ดูรายชื่อของทีม · ไม่เพิ่มรายชื่อแทนตัวแทน (BR-03)")
    try:
        await nav(pg, "prospects"); await r.screen("รายชื่อ (%s)" % ROLE_TH[p["role"]])
        add = await pg.locator('#main button:has-text("เพิ่มรายชื่อ")').count()
        cards = await pg.locator("#main [data-open]").count()
        if cards:
            await r.tap("#main [data-open]"); await pg.wait_for_timeout(300); await r.screen("หน้ารายชื่อของตัวแทน (%s)" % ROLE_TH[p["role"]])
            txt = await pg.evaluate("document.querySelector('#main').innerText")
            if any(ch.isdigit() for ch in txt.replace(" ", "")[:0]): pass
            rec = await pg.locator('#main [data-sf="save"], #main [data-sf="prsave"], #main [data-sf="next"]').count()
            if rec: r.stop("หัวหน้าเห็นปุ่มบันทึกในหน้ารายชื่อของตัวแทน")
        r.end(add == 0, "ปุ่มเพิ่มรายชื่อ: %d · การ์ด: %d" % (add, cards))
    except Exception as e:
        r.end(False, "ติด: %s" % str(e)[:90])
    r.start("L3", "แผนงาน + ปฏิทินของทีม")
    try:
        await nav(pg, "planner"); await r.screen("แผนงาน (%s)" % ROLE_TH[p["role"]]); await nav(pg, "calendar"); await r.screen("ปฏิทิน (%s)" % ROLE_TH[p["role"]]); r.cur["taps"] += 2
        r.end(True)
    except Exception as e:
        r.end(False, "ติด: %s" % str(e)[:90])


async def admin(r):
    pg = r.pg
    await role(pg, "admin")
    for key, v, label in [("D1", "home", "ภาพรวม"), ("D2", "users", "ผู้ใช้งาน"), ("D3", "rewards", "รางวัล"), ("D4", "planner", "แผนงาน")]:
        r.start(key, "เปิดหน้า " + label)
        try:
            await nav(pg, v); r.cur["taps"] += 1; await r.screen(label + " (Admin)")
            r.end(len(await pg.evaluate("document.querySelector('#main').innerText")) > 40)
        except Exception as e:
            r.end(False, "ติด: %s" % str(e)[:90])


async def one(b, p):
    ctx, pg = await open_app(b, size=DEVICES[p["device"]], touch=p["device"] != "tablet-land")
    await pg.goto(URL + "?aamtest#home"); await pg.wait_for_timeout(300); await clean(pg)
    r = Run(p, pg)
    try:
        if p["role"] == "agent":
            await agent(r); await agent_more(r)
        elif p["role"] == "admin": await admin(r)
        else: await leader(r)
    except Exception as e:
        r.tasks.append({"key": "X", "name": "ระบบ", "ok": False, "stops": [], "notes": [str(e)[:120]], "taps": 0, "sec": 0})
    res = dict(p, tasks=r.tasks, screens=r.screens, errors=pg.errors[:5])
    await ctx.close(); return res


async def main(b):
    ps = personas(); out = []; sem = asyncio.Semaphore(4)
    if os.environ.get("SIM_ONLY"): ps = [p for p in ps if p["id"] in os.environ["SIM_ONLY"].split(",")]
    async def go(p):
        async with sem:
            res = await one(b, p); out.append(res)
            print(p["id"], p["device"], " ".join(("✓" if t["ok"] else "✗") + t["key"] for t in res["tasks"]), ("ERR " + res["errors"][0][:60]) if res["errors"] else "", flush=True)
    await asyncio.gather(*(go(p) for p in ps))
    out.sort(key=lambda x: x["id"])
    json.dump(out, open(OUT, "w"), ensure_ascii=False, indent=1)

run(main)
