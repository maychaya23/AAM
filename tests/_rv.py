from helpers import *
SP="/tmp/claude-0/-home-claude/33eaea91-53e4-54c7-824c-e8a84f2dad67/scratchpad/"
BELL='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>'
A=f'''<div class="tk-card" style="border-left:4px solid var(--green, #BCD631)"><div class="tk-ico" style="background:var(--green-soft);color:var(--green-ink)">{BELL}</div><div class="tk-card-body"><div class="tk-card-title">คุณสมพร ร้านทอง</div><div class="tk-card-detail">เตือน · ใกล้ครบรอบทบทวน 14 ม.ค. 2570</div></div><button class="btn sm lc-review" style="background:#BCD631;color:#1d2a05" type="button">นัดทบทวน</button></div>
<div class="tk-card" style="border-left:4px solid var(--green, #BCD631)"><div class="tk-ico" style="background:var(--green-soft);color:var(--green-ink)">{BELL}</div><div class="tk-card-body"><div class="tk-card-title">ลุงชัย สวนผลไม้</div><div class="tk-card-detail">เตือน · ครบรอบกรมธรรม์วันนี้ ทักทายลูกค้า</div></div><button class="btn sm" type="button">ทักทาย</button></div>'''
B=f'''<div style="display:flex;align-items:center;gap:10px;border:1.5px dashed var(--green-ink);border-radius:12px;padding:10px 12px;margin:8px 0;background:var(--surface)"><span style="color:var(--green-ink);width:22px;height:22px;flex:none" class="bell-b">{BELL}</span><div style="flex:1;min-width:0;font-size:16px"><b>เตือน</b> · ใกล้ครบรอบทบทวน<br><b>คุณสมพร ร้านทอง</b></div><a class="linkbtn" style="color:var(--green-ink);font-weight:700;white-space:nowrap">นัดทบทวน ›</a></div>
<div style="display:flex;align-items:center;gap:10px;border:1.5px dashed var(--green-ink);border-radius:12px;padding:10px 12px;margin:8px 0;background:var(--surface)"><span style="color:var(--green-ink);width:22px;height:22px;flex:none" class="bell-b">{BELL}</span><div style="flex:1;min-width:0;font-size:16px"><b>เตือน</b> · ครบรอบกรมธรรม์วันนี้<br><b>ลุงชัย สวนผลไม้</b></div><a class="linkbtn" style="color:var(--green-ink);font-weight:700;white-space:nowrap">ทักทาย ›</a></div>'''
def av(t,c): return f'<span style="width:34px;height:34px;border-radius:50%;background:{c};color:#fff;display:grid;place-items:center;font-weight:700;margin-left:-8px;border:2px solid #fff">{t}</span>'
C=f'''<div style="display:flex;align-items:center;gap:12px;background:var(--green-soft);border-radius:14px;padding:12px 14px;margin:8px 0"><div class="tk-ico" style="background:#fff;color:var(--green-ink)">{BELL}</div><div style="flex:1;min-width:0"><b style="font-size:17px;color:var(--green-ink)">ลูกค้าครบรอบทบทวน 3 คน</b><div style="font-size:14.5px;color:var(--muted)">นัดแล้ว 1 · รอนัด 2</div><div style="display:flex;margin:6px 0 0 8px">{av("ส","#0058A9")}{av("ช","#00AEEF")}{av("อ","#7a9a10")}</div></div><button class="btn sm primary" type="button">ดูรายชื่อ</button></div>'''
DOT='<style>.bell-b svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}</style>'
async def main(b):
    Ck = Check("rv")
    ctx, pg = await open_app(b, iso="2026-11-15", size=PHONE)
    await nav(pg,"calendar")
    await pg.evaluate("[...document.querySelectorAll('body *')].forEach(e=>{const p=getComputedStyle(e).position;if(p==='fixed'||p==='sticky')e.style.position='static'})")
    for k,html in (("A",A),("B",B),("C",C)):
        await pg.evaluate("""([h])=>{document.querySelectorAll('.mock-rv').forEach(e=>e.remove());const t=[...document.querySelectorAll('.tk-card')][0];const w=document.createElement('div');w.className='mock-rv';w.innerHTML=h;t.parentElement.insertBefore(w,t)}""", [DOT+html])
        pn = pg.locator(".mock-rv").locator("xpath=ancestor::section[1]")
        await pn.screenshot(path=SP+f"rv_{k}.png")
    await ctx.close()
run(main)
