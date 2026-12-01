"""Run every check before a release. Stops nothing early: prints one summary at the end and exits 1 if any failed.

  python3 tests/run_all.py          build check + rules + removed UI + journey + meeting form + screens
  python3 tests/run_all.py --full   also smoke.py (every page × role × device × light/dark, takes several minutes)
"""
import os, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = os.path.join(ROOT, "tests")
STEPS = [
    ("build is up to date", [sys.executable, os.path.join(ROOT, "tools", "build.py"), "--check"]),
    ("sales rules (snapshot)", [sys.executable, os.path.join(T, "rules.py")]),
    ("removed UI stays removed", [sys.executable, os.path.join(T, "removed_ui.py")]),
    ("sales journey, 3 days", [sys.executable, os.path.join(T, "journey.py")]),
    ("stage forms: รายชื่อ · ผู้มุ่งหวัง (V324)", [sys.executable, os.path.join(T, "stage_forms.py")]),
    ("meetings of a prospect open the data form (V330)", [sys.executable, os.path.join(T, "meeting_form.py")]),
    ("no old forms at รายชื่อ → เสนอขาย (V330–V332)", [sys.executable, os.path.join(T, "no_old_forms.py")]),
    ("phone / tablet / layout rules", [sys.executable, os.path.join(T, "screens.py")]),
    ("planner pages", [sys.executable, os.path.join(T, "planner_pages.py")]),
    ("birthday page", [sys.executable, os.path.join(T, "birthday_page.py")]),
    ("review reminder · sources view only", [sys.executable, os.path.join(T, "review_remind.py")]),
    ("ชีวิตดี 4 ด้าน (flow B, V309–V313)", [sys.executable, os.path.join(T, "life_check.py")]),
    ("ลิงก์สำรวจ 4 บัญชีชีวิต + แหล่งที่มาการ์ด (V341)", [sys.executable, os.path.join(T, "lw_link.py")]),
    ("สำรวจ 4 บัญชีชีวิต ทีละด้าน (V345)", [sys.executable, os.path.join(T, "lw_parts.py")]),
    ("review · team dashboard", [sys.executable, os.path.join(T, "media_review_dash.py")]),
    ("Admin 3 หน้า · คลังของรางวัล (V352)", [sys.executable, os.path.join(T, "admin_prizes.py")]),
    ("เส้นทางการขายบนหน้าหลัก (V355)", [sys.executable, os.path.join(T, "home_pipe.py")]),
    ("ข้อมูลรายชื่อตามอุปกรณ์ · ตัวกรอง · ตาราง (V356)", [sys.executable, os.path.join(T, "v356.py")]),
    ("ข้อมูลจำลอง · ความสอดคล้องเมื่อเพิ่ม แก้ ลบ (V358)", [sys.executable, os.path.join(T, "v358.py")]),
    ("ขั้น 5 ปิดการขาย · ขั้น 6 ออกกรมธรรม์ (V360)", [sys.executable, os.path.join(T, "v360.py")]),
    ("เครื่องมือชวนคุย · สำรวจความคิดเห็นด้านประกันชีวิต (V361)", [sys.executable, os.path.join(T, "v361.py")]),
    ("Responsive ทุกหน้า ทุกบทบาท 7 ขนาดจอ (V362)", [sys.executable, os.path.join(T, "v362.py")]),
    ("Navigation ทุกหน้า + หน้าเต็มไม่ล็อกเมนู (V363)", [sys.executable, os.path.join(T, "v363.py")]),
    ("ทักทาย · HBD · อื่น ๆ · 4 บัญชีชีวิตในฟอร์ม · ทางเลือกผลิตภัณฑ์ · แผน A B C (V364)", [sys.executable, os.path.join(T, "v364.py")]),
    ("ข้อมูลผู้มุ่งหวังกระชับ · แผนที่นำเสนอหน้าเดียว · ขั้น 4–6 การ์ดเดียวกัน (V367)", [sys.executable, os.path.join(T, "v367.py")]),
    ("วันเกิดแตะกล่อง · ปฏิทินสัปดาห์ · ปฏิทินทีมแถบสี · เครื่องมือชวนคุยเริ่มทันที (V370)", [sys.executable, os.path.join(T, "v370.py")]),
]
if "--full" in sys.argv:
    STEPS.append(("smoke: every page × role × device", [sys.executable, os.path.join(T, "smoke.py")]))

results = []
for name, cmd in STEPS:
    t0 = time.time()
    print("\n=== %s" % name, flush=True)
    r = subprocess.run(cmd, cwd=T, capture_output=True, text=True)
    out = (r.stdout + r.stderr).strip().splitlines()
    for line in out[-12:]:
        print("   " + line)
    results.append((name, r.returncode == 0, time.time() - t0))

print("\n=== summary")
for name, ok, sec in results:
    print("%s %-36s %5.0fs" % ("✓" if ok else "✗", name, sec))
sys.exit(0 if all(ok for _, ok, _ in results) else 1)
