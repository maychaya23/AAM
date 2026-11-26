# AAM · Agent Activity Management (ต้นแบบ)

ต้นแบบระบบบริหารกิจกรรมตัวแทนประกันชีวิต เป็นหน้าเว็บที่เปิดในเบราว์เซอร์ได้ทันที ทำงานในเครื่องอย่างเดียว ไม่มี backend และไม่มีระบบล็อกอินจริง ข้อมูลเก็บใน `localStorage` ของเบราว์เซอร์

- ผู้ใช้: ตัวแทน (Agent), ผู้บริหารหน่วย (UM), ผู้อำนวยการ (TM), ผู้จัดการเขต (BDM), Admin
- อุปกรณ์หลัก: มือถือและแท็บเล็ต (ทดสอบที่ 390, 820 และ 1180 px)
- ภาษา UI: ไทย
- เวอร์ชันปัจจุบัน: ดูไฟล์ `VERSION` · ประวัติทั้งหมดอยู่ใน `docs/changelog.md`

## เริ่มใช้งานใน 3 นาที

```bash
# 1) เปิดดูแอป: ดับเบิลคลิก dist/index.html (หรือเปิดด้วยเบราว์เซอร์)

# 2) เครื่องมือที่ต้องมี (ครั้งเดียว)
python3 --version            # 3.10 ขึ้นไป
node --version               # ไม่บังคับ: ใช้ตรวจ syntax ตอน build
pip install playwright && playwright install chromium

# 3) แก้ไฟล์ใน src/ แล้ว build และทดสอบ
python3 tools/build.py       # src/ → dist/index.html + dist/artifact.html
python3 tests/run_all.py     # ทดสอบทั้งหมด (~3 นาที) · --full เพิ่ม smoke test ทุกหน้า
```

## โครงไฟล์

```
VERSION                 เลขเวอร์ชันล่าสุด (ตรงกับเลข V ใน changelog)
src/
  manifest.json         ลำดับการต่อไฟล์ (ห้ามสลับลำดับ)
  html/                 โครง HTML: head, body, ปิดท้าย
  styles/               CSS 21 ไฟล์ ต่อกันตามลำดับเลข
  scripts/              JavaScript 25 ไฟล์ ต่อกันตามลำดับเลข
dist/
  index.html            ไฟล์ที่ build แล้ว เปิดในเบราว์เซอร์ได้เลย
  artifact.html         ไฟล์เดียวกันแต่ไม่มี <html><head><body> สำหรับเผยแพร่บน claude.ai
tools/
  build.py              ต่อไฟล์ใน src/ ตาม manifest ตรวจ syntax แล้วเขียน dist/
  release.py            build → ทดสอบ → เลขเวอร์ชัน → changelog → เก็บสำเนา
tests/                  ชุดทดสอบอัตโนมัติ (Playwright) ดู docs/testing.md
releases/               สำเนาแต่ละเวอร์ชันที่ออกไปแล้ว (AAM-V284.html …)
docs/
  architecture.md       โครงสร้างโค้ด ไฟล์ไหนมีอะไร โมเดลข้อมูล วิธีเพิ่มหน้า/ปุ่ม
  business-rules.md     กฎการขายและกฎที่ห้ามเปลี่ยน
  testing.md            การทดสอบแต่ละชุดตรวจอะไร
  backlog.md            รายการรอแก้ที่ผู้ใช้สั่งเก็บไว้ (แบบหน้าจออยู่ใน docs/designs/)
  changelog.md          บันทึกการเปลี่ยนแปลงและการตัดสินใจทุกเวอร์ชัน
  spec-needs-proposals.md, requirement-home-9-points.txt   เอกสาร requirement เดิม
```

## วิธีทำงานแต่ละรอบ

1. แก้ไฟล์ใน `src/` (ไม่แก้ `dist/` ตรง ๆ เพราะจะถูกเขียนทับตอน build)
2. `python3 tools/build.py`
3. เปิด `dist/index.html` ดูผล (เปลี่ยนบทบาทได้จากปุ่มชื่อผู้ใช้มุมขวาบน)
4. `python3 tests/run_all.py` ต้องผ่านทั้งหมด
5. ออกเวอร์ชัน: `python3 tools/release.py "สรุปสั้น ๆ" --note "รายละเอียด 1" --note "รายละเอียด 2"`

ถ้าเปลี่ยนกฎการขายโดยตั้งใจ (ผ่านการอนุมัติแล้ว) ให้อัปเดต snapshot: `python3 tests/rules.py --update` แล้วเขียนเหตุผลใน changelog

## เผยแพร่ (GitHub → Vercel)

โค้ดอยู่ที่ GitHub `maychaya23/AAM` · Vercel เชื่อมกับ repo นี้ และ deploy เองทุกครั้งที่ push ขึ้น `main`
- `vercel.json`: ไม่มีขั้นติดตั้ง/ build บน Vercel · เสิร์ฟโฟลเดอร์ `dist/` (หน้าแรก = `dist/index.html`)
- ลำดับ: แก้ `src/` → `python3 tools/build.py` → `python3 tests/run_all.py` → `python3 tools/release.py "สรุป" --note "..."` → commit (รวม `dist/`) → push
- `releases/` (ไฟล์ทุกเวอร์ชันย้อนหลัง) ไม่ขึ้น GitHub เพราะใหญ่ · ดูเวอร์ชันเก่าจากประวัติ commit แทน

## เผยแพร่ (ต้นแบบบน claude.ai)

ต้นแบบที่ผู้ใช้ทดสอบอยู่เป็น artifact บน claude.ai ชื่อ "Agent Activity Management" ใช้ไฟล์ `dist/artifact.html` เผยแพร่ทับ artifact เดิม (ลิงก์เดิมไม่เปลี่ยน) ขั้นนี้ทำผ่าน Claude ในโปรเจกต์ AAM

ถ้าจะวางบนเว็บเซิร์ฟเวอร์ของบริษัท ใช้ `dist/index.html` ไฟล์เดียวได้เลย ไม่ต้องมีไฟล์อื่น (ใช้ฟอนต์จาก Google Fonts และ qrcode-generator จาก jsDelivr)

## สิ่งที่เป็นต้นแบบเท่านั้น (ต้องทำใหม่ในระบบจริง)

- **ข้อมูล:** อยู่ใน `localStorage` key `aam-state-v31` ทั้งหมด ไม่มีฐานข้อมูล ข้อมูลตัวอย่างสร้างจาก seed (`05-mock-and-demo-data.js`)
- **ผู้ใช้และสิทธิ์:** สลับบทบาทจากปุ่ม "สิทธิ์ผู้ใช้งาน" ไม่มีล็อกอิน สิทธิ์ทั้งหมดตรวจฝั่งหน้าเว็บ (`08-roles-and-icons.js`, `09-navigation-shell.js`) ระบบจริงต้องตรวจที่ server
- **ระบบภายนอก:** BLA Easy Click (ออกใบเสนอขาย), Smart App (คีย์ใบคำขอ), LINE (เพิ่มเพื่อน) และสมุดโทรศัพท์ (vCard) เป็นแค่ลิงก์หรือไฟล์ ไม่มีการเชื่อมข้อมูลจริง
- **Call Program:** ข้อมูลจำลอง ยังไม่มีการทำงานจริง
- **ไฟล์ Excel ของ Admin:** สร้างในเบราว์เซอร์ (`11-admin.js`)
- **ทดสอบภายใน:** เปิด `dist/index.html?aamtest` จะมี `window.__aam` ให้ชุดทดสอบเรียกกฎการขายโดยตรง (ปิดอยู่ในการใช้งานปกติ)

## ข้อห้ามที่ต้องรักษา (สรุป รายละเอียดใน docs/business-rules.md)

- ห้ามเก็บ LINE ID, เลขบัตรประชาชน หรือข้อมูลสุขภาพ · เบอร์โทรและอีเมลเก็บได้ในข้อมูลผู้มุ่งหวัง ส่วนที่ 1 (ไม่บังคับ)
- ห้ามนำฟังก์ชันคีย์ใบคำขอกลับเข้าระบบ (ขั้น "คีย์ใบคำขอ" เป็นสถานะเท่านั้น)
- UM / TM เพิ่มรายชื่อแทนตัวแทนไม่ได้ (BR-03) และเห็นชื่อผู้มุ่งหวังของทีมแบบปิดบางส่วน
- สูตร Planner ห้ามเปลี่ยน · เป้า FYP = ยอดขายเพิ่ม · ไม่มี FYC · ไม่มีการกรอกเป้ารายวัน
- รายชื่อที่ปฏิเสธถูกลบอัตโนมัติหลัง 30 วัน · ยังไม่สนใจครบ 3 ครั้งกลายเป็นปฏิเสธ
- ไม่ใช้ป๊อปอัปเมื่อมีหน้าเต็มให้ใช้ · UI ที่ยกเลิกไปแล้วต้องไม่กลับมา (`tests/removed_ui.py`)
- คง CI: สีหลัก cyan `#00AEEF`, blue `#0058A9`, green `#BCD631` · ฟอนต์ Anuphan + IBM Plex Sans Thai · รองรับ dark mode
