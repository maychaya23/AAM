# โครงสร้างโค้ด AAM

## ภาพรวมการทำงาน

- **หน้าเดียว ไม่มี framework:** HTML + CSS + JavaScript ล้วน (ES2020) ไม่มี npm package ใช้ไลบรารีภายนอกตัวเดียวคือ `qrcode-generator` (ทำ QR ของ LINE)
- **build = ต่อไฟล์ตรง ๆ:** `tools/build.py` ต่อไฟล์ทุกไฟล์ตาม `src/manifest.json` แบบไม่แก้เนื้อหา บรรทัดใน `dist/index.html` จึงย้อนกลับไปหาไฟล์ต้นทางได้เสมอ
- **สคริปต์ของแอปเป็น closure เดียว:** `scripts/01-core-store.js` เปิดด้วย `(() => { "use strict";` และ `scripts/24-event-wiring-and-boot.js` ปิดด้วย `})();`
  - ทุกไฟล์ระหว่างนั้นอยู่ใน scope เดียวกัน เรียกฟังก์ชันข้ามไฟล์ได้เลย
  - ลำดับไฟล์สำคัญเฉพาะกับ `const` / `let` ที่ถูกใช้ทันทีตอนโหลด ส่วนฟังก์ชันประกาศที่ไหนก็เรียกได้
- **CSS ซ้อนเป็นชั้นตามเวอร์ชัน:** ไฟล์เลขมากทับไฟล์เลขน้อย ห้ามสลับลำดับ ถ้าจะแก้สไตล์ของอะไร ให้ค้นชื่อ class ในทุกไฟล์ก่อน เพราะอาจถูกกำหนดซ้ำในไฟล์หลัง
- **วาดใหม่ทั้งหน้า:** state ทั้งหมดอยู่ในตัวแปร `S` (บันทึกลง `localStorage` ด้วย `save()`) แล้ว `render()` วาดหน้าปัจจุบันใหม่จาก `S` บางจุดวาดใหม่เฉพาะส่วน เพื่อไม่ให้ข้อความที่กำลังพิมพ์หาย เช่น `hdRedraw` และ `knowRedraw`
- **คลิกทั้งหมดผ่าน event delegation:** ปุ่มใช้ attribute เช่น `data-act="..." data-id="..."` แล้ว `24-event-wiring-and-boot.js` จับใน `switch` เดียว ฟอร์มบันทึกมี handler ของตัวเอง (`data-cf`, `data-tc`, `data-gt`, `data-kn`)
- **คอมเมนต์ `V###`:** เลขเวอร์ชันที่แก้จุดนั้น ค้นรายละเอียดและเหตุผลได้ใน `docs/changelog.md`

## ไฟล์ JavaScript (`src/scripts/`)

| ไฟล์ | มีอะไร | ฟังก์ชัน / ค่าที่ควรรู้ |
|---|---|---|
| 00-error-screen.js | แสดงข้อความแทนหน้าว่างเมื่อเบราว์เซอร์เปิดแอปไม่ได้ (script แยก ไม่อยู่ใน closure) | |
| 01-core-store.js | เปิด closure · `STORE_KEY` · ตัวช่วยพื้นฐาน | `esc`, `iso`, `addDays`, `parse`, `thDate`, `fmt` |
| 02-reference-data.js | ข้อมูลอ้างอิง: เขต ตำแหน่ง ชื่อจำลอง ผู้ใช้ | `buildUsers`, `userById` |
| 03-organisation.js | โครงองค์กร BDM → TM → UM → Agent · ชื่อบุคลากร (ขึ้นต้น "คุณ") · **ขั้นการขาย `STAGES` / `STG`** | `umOf`, `nodeAgents`, `staffName` |
| 04-call-program.js | Call Program (จำลอง) · ปุ่มแสดงเฉพาะตัวแทน และ UM/TM ในมุมมอง "ของฉัน" | `cpShown`, `cpBtn` |
| 05-mock-and-demo-data.js | สร้างข้อมูลตัวอย่าง (seed คงที่) · ประวัติขั้น · ลบรายชื่อที่ปฏิเสธเกิน 30 วัน | `seed`, `isEnded`, `purgeAt`, `stageStart` |
| 06-daily-tasks-and-care.js | ภารกิจรายวันที่ระบบแนะนำ · การดูแลลูกค้าหลังขาย (วันเกิด เหตุการณ์ชีวิต) | `ensureTasks`, `isCustomer`, `isClient` |
| 07-planner-data-and-goals.js | ข้อมูล Activity Planner และเป้าหมาย · **`load()` / `save()`** | `aamRates`, `save` |
| 08-roles-and-icons.js | บทบาทและขอบเขตข้อมูล (ของฉัน / ภาพรวมทีม) · ไอคอนเส้นชุดหลัก `SVG` / `ico()` | `me`, `scope`, `ownView`, `ico` |
| 09-navigation-shell.js | เมนู `VIEWS` · หัวหน้า · ตัวเลือกมุมมองทีม · **`render()` / `go()`** | `viewsFor`, `render`, `go`, `viewPicker` |
| 10-home.js | หน้าหลักทุกบทบาท · **Dashboard ทีม V292 (`teamDash`, `perRange`, `pathCounts`, `socTeamCard`)** · ภารกิจวันนี้ · นัดที่ยังไม่บันทึกผล · ตารางทีม · จุดที่ควรโค้ช | `vHome`, `teamTable` (การ์ดจุดที่ควรโค้ช `coachCard` อยู่ใน 07) |
| 11-admin.js | หน้า Admin: ภาพรวม ผู้ใช้ รางวัล รายงาน Excel | `vUsers`, `vRewards` |
| 12-prospect-list.js | หน้ารายชื่อ · การ์ดรายชื่อ | `vProspects`, `listCard`, `cardBadge`, `masked0` |
| 13-calendar.js | ปฏิทิน · นัดหมาย · นัดที่แนะนำ | `vCalendar`, `evDone` |
| 14-sales-scripts.js | เครื่องมือชวนคุย: หน้ารวม 3 เครื่องมือ (V361) · ทางเข้าสำรวจ 4 บัญชีชีวิต (การ์ดเดิม `lcCard`) | `vScript`, `scTool`, `SC_TOOLS` |
| 14b-opinion-survey.js | V361 · สำรวจความคิดเห็นด้านประกันชีวิต: แบบสำรวจของบริษัท/ของฉัน · ทำ บันทึกค้าง ทำต่อ · ผลสรุปจากคำตอบ · ประวัติรายบุคคล · หน้า Admin "แบบสำรวจ" · V370 เปิดที่คำถามข้อ 1 (`svFresh` / `svNew` ยังไม่บันทึกจนตอบข้อแรก · `svWhoBox` คุยกับใคร · `svSavePage` บันทึกผลให้ใคร · หน้ารวมแบบ = `lib`) | `ensureSurveys`, `svAnalyze`, `vOpinion`, `svCard`, `svLink`, `vSurveyAdmin` |
| 15-wham-team-rewards.js | ติดตามการขาย (WHAM) · ภารกิจทีม · ส่งกำลังใจ · รางวัล | `vWham` |
| 16-activity-planner.js | Activity Planner (สูตรห้ามเปลี่ยน) | `vPlanner` |
| 17-person-page.js | **หน้าลูกค้า** · หัวแบบย่อ + กล่องแก้ไขชื่อ/ช่องทาง · **การ์ด "ตอนนี้"** · เส้นทางการขาย | `vPerson`, `nowCard`, `personHead`, `hdHtml`, `pathCard` |
| 18-contact-record.js | **หน้าบันทึกการติดต่อ** (ผลการติดต่อ → สนใจไหม → ขั้นถัดไป) · วันติดตามที่ระบบแนะนำ · ตรวจข้อมูลส่วนบุคคลในโน้ต | `openRec`, `greetHtml`, `saveTc`, `noteField`, `maskPII` |
| 19-next-best-action-offers.js | ขั้นถัดไปที่ระบบแนะนำ · การ์ดข้อเสนอ · **ปุ่มใหญ่ `axBtn` + หน้าคน `FACE`** | `stepKey`, `axBtn`, `FACE`, `FACE_OF` |
| 20-record-rules-and-forms.js | **กฎการขาย `recordContact`** · ตัวเลือกขั้นถัดไป `nextOpts` · หน้าบันทึกผลการพบ/การนำเสนอ (`cf`) | `recordContact`, `nextOpts`, `cfBody`, `cfTap` |
| 21-actions-dialogs-needs.js | เลื่อนขั้น `setStage` · ข้อความเลื่อนขั้น · วิเคราะห์ความต้องการ ข้อเสนอ กรมธรรม์ | `setStage`, `promote`, `hasContact` |
| 22-customer-knowledge.js | "ข้อมูลลูกค้า" 3 ส่วน (บันทึกอัตโนมัติ) · **ส่วนที่ 2 ครบ 3 ข้อ → วิเคราะห์ข้อมูล** · ผลการแนะนำ · หน้าต่าง `openDialog` | `knowField`, `stageByNeeds`, `NEEDS_MIN`, `openDialog` |
| 23-social-posts.js | นัดหมาย (`dlgEvent` มีจุดประสงค์ ทบทวนกรมธรรม์) · LINE / vCard · วันเกิด · ตั้งค่าของ Admin (ชื่อไฟล์คงเดิม · สร้างสื่อประชาสัมพันธ์ถูกตัดออกใน V358) | `dlgEvent`, `ctLink`, `dlgBday`, `vBoost` |
| 22b-stage-forms.js | **ฟอร์มทีละขั้น** (V324): เส้นทางการขายด้านบน · ขั้นรายชื่อ "บันทึกผลการคุย" 3 คำถาม · ขั้นผู้มุ่งหวัง "ข้อมูลผู้มุ่งหวัง" 3 ส่วน (ใช้ `knowField` และกฎเดิม `recordContact`) · แสดงในหน้า greet · V367 ขั้นเสนอขายหน้าเดียว: การ์ดแผน `sfPrCard` · V369 การ์ดกรอกในที่เดิม `sfPrEdit` / `sfEdApply` (`sfPr.ed`) · สัญญาเพิ่มเติม `SF_RIDERS` · ช่องความคุ้มครอง `SF_COV` / `sfCovFields` · ลบถามในการ์ด `sfPr.del` · การ์ดแผนกลางของขั้น 4–6 `sfCard` + `sfLetter` (A/B/C ของรอบ) · แถบล่าง `sfBar` · แถบ Smart App `sfSmart` | `sfPath`, `sfListPage`, `sfListSave`, `sfKnFor`, `sfKnOpen`, `sfKnPage`, `sfKnDone`, `sfPrForm`, `sfQtForm` |
| 22c-stage-close.js | V360 · ขั้น 5 ปิดการขาย (สถานะใบคำขอรายแผน · V367 แถวสถานะ + หน้าต่าง `sfApSheet`) · ขั้น 6 ออกกรมธรรม์ (กรมธรรม์ · การส่งมอบ · ดูแลต่อ · V367 สวิตช์) | `sfApOpen`, `sfApSave`, `sfIsOpen`, `sfIsSave`, `AP_OPTS` |
| 22d-product-options.js | V364 · ทางเลือกผลิตภัณฑ์ Option 1–3 (Mass · Upper Mass · HNW) บนขั้นวิเคราะห์ข้อมูล · ตัวเลขตัวอย่าง `PO_DEF` · หน้า Admin "ทางเลือกผลิตภัณฑ์" (`S.prodOpts`) |
| 23b-life-check.js | **ชีวิตดี 4 ด้าน** (V309–V313): การ์ดในหน้าสคริปต์ · แบบทดสอบเต็มจอทีละด้าน · ภาพประกอบ 64 ข้อ · หน้าเช็กสมดุลชีวิตแบบคู่มือ · รูปผล · ไม่บันทึกข้อมูล | `LC_ACC`, `lcCard`, `lcStart`, `lwDraw`, `lwSummary`, `lcRadar`, `lcBalance`, `lwImage` |
| 23c-welcome.js | V364 · ข้อความทักทายครั้งแรกของวัน (B1) · การ์ดวันเกิดผู้ใช้ (H2) + บันทึกเป็นรูป 1080×1350 · วันเกิดผู้ใช้ `S.ubday` (Admin แก้ได้) |
| 24-event-wiring-and-boot.js | ตัวรับคลิกทั้งหมด (`switch` ของ `data-act`) · เริ่มแอป · test hook `?aamtest` · ปิด closure | |

## ไฟล์ CSS (`src/styles/`)

โทเคนสีและฟอนต์อยู่ที่ต้น `01-foundation-header-nav.css` (`:root` + dark mode) ไฟล์ถัดไปเรียงตามช่วงเวลาที่เพิ่ม ชื่อไฟล์บอกเรื่องหลักของไฟล์นั้น

| ไฟล์ | เรื่องหลัก |
|---|---|
| 01 | โทเคน · โครงหน้า · หัว · เมนู |
| 02–04 | การ์ดหน้าหลัก · รายชื่อ · ทีม · วันพัก · รางวัล |
| 05–07 | หน้าลูกค้าชุดแรก · WHAM · ปฏิทิน · สคริปต์ · Planner · เส้นทางการขาย |
| 08–10 | ช่องทางติดต่อ · Call Program · Planner · โพสต์ · ฟอร์มบันทึกชุดเดิม |
| 11–13 | หน้าต่าง · แถบเมนูล่าง · ปฏิทินบนมือถือ · มาตรฐานปุ่มและช่องกรอก |
| 14–17 | ปุ่มย้อนกลับ · iPad · ข้อมูลลูกค้า · **ปุ่มใหญ่ `.ax`** · ตัวเลือก · toast |
| 18 | **การ์ด "ตอนนี้" · หัวแบบย่อ · กล่องแก้ไข · ความคืบหน้า "ข้อ X จาก Y"** |
| 19 | ตารางทีม · ตัวเลือกมุมมอง (ส่วนโพสต์วันนี้ไม่ได้ใช้แล้ว) |
| 20 | Planner 3 หน้า (ตั้งเป้า → ดูแผน → แผนที่ใช้อยู่) |
| 21 | **V292: ทบทวนกรมธรรม์ · Dashboard ทีม · กฎหน้าจอเหมือนกันทุกอุปกรณ์** |

## โมเดลข้อมูล (`S` ใน localStorage key `aam-state-v31`)

| key | คืออะไร |
|---|---|
| `prospects[]` | รายชื่อ/ลูกค้า: `id, agentId, name, listed, stage, status, history[{st,start}], created, last, temp, cLine, cSaved, snoozeUntil, laterCount, noAnswer, know{…}, offers[], apps[], policies[]` |
| `tasks[]` | ภารกิจ: `id, agentId, date, time, kind (callback/appt/…), prospectId, reason, status (todo/done), eventId` |
| `events[]` | นัดหมาย: `id, agentId, prospectId, date, time, type (meet/present/deliver/…), title` |
| `acts[]` | ประวัติการติดต่อและเหตุการณ์: `id, agentId, prospectId, kind (call/meet/stage/…), result, note, date` |
| `plans`, `cfg`, `badges`, `prizes`, `cp` | Planner · ตั้งค่า · รางวัล · Call Program |
| prospect `reviewedAt` · task `review` · event `type: "review"` | V292 · วันที่ทบทวนกรมธรรม์ล่าสุด · ภารกิจนัดทบทวน |
| prospect `demo` · `know.dob` · `know.fam[]` (rel, name, sex, dob, age) | V356–V358 · ป้ายข้อมูลตัวอย่าง · วันเกิดเต็ม (= `care.bday` วัน/เดือน) · สมาชิกครอบครัว · task `social` ไม่มีแล้ว |
| `S.surveys[]` (id, owner company/agent id, title, desc, from, upd, qs[{id,text,type,opts[{t,need[],w?,talk?}]}]) · `S.surveyRes[]` (surveyId, agentId, prospectId, title, qs สำเนา, ans, cur, status draft/done, started, updated, done) | V361 · แบบสำรวจความคิดเห็น · เพิ่มครั้งเดียวตอนเปิดถ้ายังไม่มี (ไม่แทนข้อมูลเดิม) |
| `role`, `view` | บทบาทและมุมมองที่เลือก (ต้นแบบเท่านั้น) |

- **`listed`:** `true` = ยังเป็นรายชื่อ, `false` = เป็นผู้มุ่งหวังแล้ว
- **`stage`:** 0 ผู้มุ่งหวัง · 1 วิเคราะห์ข้อมูล · 2 นำเสนอ · 3 คีย์ใบคำขอ · 4 ออกกรมธรรม์ (ใช้ `STG.PROSPECT … STG.ISSUED`)
  - ถ้าค่าสุดท้ายของ `history` เป็น `st: 5` (`STG.ENDED`) แปลว่าสิ้นสุด/ปฏิเสธ ตรวจด้วย `isEnded(p)`
- **`status`:** อ่านผ่าน `statusOf(p)` เสมอ: `new` ยังไม่ได้คุย · `yes` สนใจ · `later` ยังไม่สนใจ (พักไว้) · `no` ปฏิเสธ
- **`phone` / `line`:** ต้องว่างเสมอ เพราะเก็บแค่สถานะ `cLine` / `cSaved`

## หน้าบันทึก (สำคัญที่สุดของตัวแทน)

ทุกการบันทึกใช้กฎชุดเดียว `recordContact()` แต่มีหน้าจอ 2 ตัวควบคุม ทั้งสองตัวหน้าตาเหมือนกัน (ถามทีละข้อ มีแถบ "ข้อ X จาก Y" ย้อนกลับอยู่ซ้ายล่าง บันทึกอยู่ขวาล่าง)

- **`tc` (18-contact-record.js):** บันทึกการติดต่อ และคำตอบหลังนำเสนอ · `greetHtml()` วาดหน้า · `saveTc()` บันทึก
- **`cf` (20-record-rules-and-forms.js):** บันทึกผลการพบ (เริ่มด้วย "ได้พบลูกค้าตามนัดไหม?") · ขั้นถัดไป · บันทึกผลการนำเสนอ · `cfBody()` วาดหน้า · `cfTap()` รับคลิก

ทั้งสองเปิดผ่าน `openRec(p, task, mode, options)` หน้าลูกค้าเริ่มทุกอย่างจากการ์ด "ตอนนี้" (`nowCard`) ซึ่งเลือกปุ่มหลักจากนัดที่ถึงวัน นัดที่รออยู่ วันติดตาม และขั้นการขาย

## ปุ่มและไอคอน

- **ปุ่มใหญ่:** สร้างด้วย `axBtn({ tone, icon | face, t, sub, attrs })` เสมอ ไอคอนหรือหน้าคนอยู่ในช่อง 48 px ช่องเดียวกัน ชิดซ้าย
  - `tone`: `go` เขียว (ไปต่อ) · `later` ส้ม (รอ) · `no` แดง (ปฏิเสธ) · `info` เทา · `main` ฟ้าทึบ (ปุ่มหลักของหน้า ปุ่มเดียว)
- **หน้าคน `FACE`:** ใช้กับคำตอบของลูกค้าเท่านั้น (ผลการติดต่อ · สนใจไหม · ได้พบไหม · ลูกค้าตอบแผน) จับคู่ผ่าน `FACE_OF`
  - วาดบนกริดเดียวกัน: หน้ากลมจุดกลาง (27,33) รัศมี 22 และป้ายมุมขวาบนจุดกลาง (48,12) รัศมี 10
- **ไอคอนเส้น:** ใช้กับสิ่งที่ตัวแทนทำ หนึ่งเรื่องหนึ่งรูป (นัด = ปฏิทิน · บันทึกผล = คลิปบอร์ด · ติดต่อ = โทรศัพท์ · LINE = ฟองคำพูด · ประวัติ = รายการ)
  - เมนูและการ์ดใช้ `SVG` / `ico()` · ปุ่มใหญ่ใช้ `AX_ICO` (ชี้ไปที่ภาพเดียวกัน)
- ไม่ใช้ emoji บนหน้าเส้นทางการขาย

## สูตรทำงานที่ใช้บ่อย

- **เพิ่มปุ่มที่ทำงานอย่างหนึ่ง:** ใส่ `data-act="ชื่อ" data-id="${p.id}"` ในปุ่ม แล้วเพิ่ม `case "ชื่อ":` ใน switch ของ `24-event-wiring-and-boot.js` ถ้าเป็นการเปลี่ยนข้อมูลที่ผู้บริหารห้ามทำ ให้เพิ่มชื่อใน `RO_ACTS` (09)
- **แก้ข้อความบนจอ:** ค้นข้อความภาษาไทยใน `src/scripts/` ถ้าข้อความนั้นถูกบันทึกลงประวัติด้วย (เช่นชื่อตัวเลือกใน `nextOpts`) การแก้จะเปลี่ยนผลของ `tests/rules.py` ให้แก้เฉพาะตอนแสดงผลแทน (ดูตัวอย่าง "ผู้มุ่งหวังตกลง" → "ตกลง" ใน `axBtn`)
- **เพิ่มหน้าใหม่:** เพิ่มรายการใน `VIEWS` (09) · กำหนดสิทธิ์ใน `viewsFor` · เขียนฟังก์ชัน `vชื่อหน้า()` · เพิ่มใน `render()`
- **แก้สไตล์:** ใช้โทเคนใน `:root` ไม่ใส่สีตรง ๆ · เพิ่มกฎใหม่ไว้ท้ายไฟล์ CSS ที่ตรงเรื่อง · ทดสอบทั้ง light และ dark

## หนี้ทางเทคนิค (แนะนำทำเมื่อย้ายไประบบจริง)

1. **CSS:** รวมกฎที่ซ้อนทับกันตามเวอร์ชันให้เหลือชุดเดียวต่อ component เริ่มจากปุ่ม `.ax` ช่องกรอก และการ์ด
2. **JS:** แยก closure เป็น ES modules (ข้อมูล · กฎการขาย · หน้าจอ) โดยให้ `recordContact`, `nextOpts`, `setStage` และ `stageByNeeds` เป็นโมดูลกฎที่ทดสอบแยกได้
3. **ข้อมูล:** ย้าย `S` ไป API และฐานข้อมูล ตรวจสิทธิ์ (BR-03, การปิดชื่อลูกค้าของทีม) ที่ server และเก็บ log การแก้ไข
4. **ข้อความ:** รวมข้อความบนจอไว้ไฟล์เดียว (i18n) ให้แก้คำได้โดยไม่ต้องค้นโค้ด
