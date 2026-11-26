# AAM · คำแนะนำสำหรับ Claude

อ่าน `README.md` ก่อน แล้วอ่าน `docs/architecture.md` และ `docs/business-rules.md` ก่อนแก้โค้ด

## วิธีทำงาน
- **แก้ใน `src/` เท่านั้น:** ห้ามแก้ `dist/` ตรง ๆ แล้วรัน `python3 tools/build.py`
- **ก่อนเผยแพร่:** `python3 tests/run_all.py` ต้องผ่านทั้งหมด จากนั้น `python3 tools/release.py "สรุป" --note "..."`
- **เผยแพร่ (V355):** commit และ push ขึ้น GitHub `maychaya23/AAM` สาขา `main` → Vercel deploy `dist/index.html` เอง (ตั้งค่าใน `vercel.json` ไม่มีขั้น build บน Vercel จึงต้อง commit `dist/` ที่ build แล้วเสมอ)
  · artifact บน claude.ai (ถ้ายังใช้): publish `dist/artifact.html` ทับ https://claude.ai/artifact/QG3w8dNpvtVJQHLXiPjt6D (artifact ที่เป็น Public แก้จากเซสชันที่ปิดเน็ตไม่ได้)
  · โปรเจกต์ AAM บน claude.ai: `dist/index.html` → `index.html` · `docs/changelog.md` → `claude/aam-changelog.md` · `docs/business-rules.md` → `claude/aam-business-rules.md`
- **เปลี่ยนกฎการขายโดยตั้งใจเท่านั้น:** ให้รัน `python3 tests/rules.py --update` และเขียนเหตุผลใน changelog

## การทำงานกับผู้ใช้
- ผู้ใช้คุยภาษาไทย ตอบภาษาไทยลงท้าย "ค่ะ"
- ผู้ใช้มักขอ "แสดงความคิดเห็นก่อนแก้ไข": วิเคราะห์และเสนอก่อน แก้เมื่อผู้ใช้สั่ง "แก้ไข"
- **ผลจากการจำลองต้องแยกจากผลที่ตรวจจริงเสมอ:** ห้ามอ้างว่ามีผู้ใช้จริงร่วมทดสอบ
- อุปกรณ์หลักคือมือถือและแท็บเล็ต ผู้ใช้อายุ 40 ปีขึ้นไป
- ข้อห้ามทั้งหมดอยู่ใน `docs/business-rules.md` ห้ามละเมิด
