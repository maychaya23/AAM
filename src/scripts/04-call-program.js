  /* ---------- V163 · Call Program: names the company assigns, accepted or declined within 2 hours ---------- */
  // Data source: in this prototype the list comes from CP_MOCK. A real build replaces cpApi.fetch / cpApi.status / cpApi.answer
  // with calls to the company API; the rules below (state, expiry, duplicates, the new prospect) stay the same. Mock data never goes to production.
  const CP_WINDOW = 2 * 60 * 60 * 1000;
  const CP_MOCK = [
    { name: "สุรชัย ทองคำ", province: "ชลบุรี", product: "ประกันออมทรัพย์", phone: "0812345601", age: 42, left: 15 * 60 + 29, hist: [[-2, "ลงทะเบียนสนใจผ่านเว็บไซต์บริษัท"], [-1, "เจ้าหน้าที่บริษัทโทรยืนยัน · สะดวกให้ติดต่อช่วงเย็น"]] },
    { name: "พิมพ์มาดา ศรีวิไล", province: "นนทบุรี", product: "ประกันสุขภาพ", phone: "0812345602", age: 35, left: 41 * 60 + 29, hist: [[-1, "กรอกแบบฟอร์มสนใจประกันสุขภาพ"]] },
    { name: "ณัฐวุฒิ เจริญพร", province: "กรุงเทพมหานคร", product: "ประกันชีวิต", phone: "0812345603", age: 38, left: 97 * 60 + 29, hist: [[-3, "สอบถามผ่านคอลเซ็นเตอร์บริษัท"], [-1, "ขอให้ตัวแทนติดต่อกลับ"]] }];
  const CP_MOCK_MORE = [
    { name: "อรอุมา แก้วใส", province: "เชียงใหม่", product: "ประกันสุขภาพ", phone: "0812345604", age: 31 },
    { name: "ธนพล วงศ์ดี", province: "ขอนแก่น", product: "ประกันออมทรัพย์", phone: "0812345605", age: 45 },
    { name: "กัญญารัตน์ มีสุข", province: "สงขลา", product: "ประกันชีวิต", phone: "0812345606", age: 29 }];
  const cpApi = {
    // the newest copy of one item (here: what is saved in this browser, so a second tab cannot accept it twice)
    status(id) { try { const x = JSON.parse(localStorage.getItem(STORE_KEY) || "{}"); return ((x.cp || []).find((o) => o.id === id) || {}).status || "pending"; } catch (e) { return "pending"; } },
    mock(agentId, rows) { const now = Date.now(); return rows.map((r, i) => ({ id: "cp" + now.toString(36) + i, agentId, name: r.name, province: r.province, product: r.product, phone: r.phone, age: r.age || "", hist: r.hist || [], offeredAt: now, expiresAt: now + (r.left || (CP_WINDOW / 1000 - i * 1800)) * 1000, status: "pending", log: [{ at: new Date(now).toISOString(), what: "บริษัทจัดสรรให้" }] })); }
  };
  function ensureCp() {
    if (!S.cp) { S.cp = cpApi.mock(ROLE_USER.agent, CP_MOCK); S.cpDay = todayISO; }
    // prototype only: a fresh sample batch each day so the demo always has names (the real feed comes from the company)
    if (S.cpDay !== todayISO) { const n = Math.floor(Date.now() / 86400000), pool = CP_MOCK.concat(CP_MOCK_MORE), pick = [0, 1, 2].map((i) => pool[(n + i * 2) % pool.length]);
      S.cp = S.cp.concat(cpApi.mock(ROLE_USER.agent, pick.map((r, i) => Object.assign({}, r, { phone: r.phone.slice(0, 7) + String((n * 3 + i) % 1000).padStart(3, "0"), left: [25 * 60, 70 * 60, 110 * 60][i] })))); S.cpDay = todayISO; }
    cpSweep();
  }
  const cpMine = () => (S.role === "agent" ? (S.cp || []).filter((o) => o.agentId === me().id) : []);
  const cpWaiting = () => cpMine().filter((o) => o.status === "pending");
  const cpLeft = (o) => Math.max(0, o.expiresAt - Date.now());
  const hms = (ms) => { const t = Math.floor(ms / 1000); return Math.floor(t / 3600) + ":" + pad(Math.floor(t / 60) % 60) + ":" + pad(t % 60); };
  const coPhone = (p) => (p.co && p.co.phone) || "";
  // time is up: no answer is possible any more
  function cpSweep() {
    let n = 0; (S.cp || []).forEach((o) => { if (o.status === "pending" && Date.now() >= o.expiresAt) { o.status = "expired"; o.log.push({ at: new Date().toISOString(), what: "หมดเวลาตอบรับ" }); n++; } });
    return n;
  }
  // V286 · no Call Program for Admin, nor in a UM / TM team view · V349 · UM / TM in "ของฉัน" get the working button (it was a dead placeholder)
  const cpShown = () => S.role === "agent" || ((S.role === "manager" || S.role === "tm") && ownView());
  function cpBtn() {
    if (!cpShown()) return "";
    const n = cpWaiting().length;
    return '<button class="btn dark cp-open" type="button" data-act="cpOpen">' + ico("phone") + "Call Program" + (n ? '<span class="cp-badge" aria-label="รอตอบรับ ' + n + ' รายการ">' + n + "</span>" : "") + "</button>";
  }
  let cpDone = []; // answered while the window is open: shown with a link to the new prospect
  function cpRow(o) {
    const head = '<span class="cp-ico">' + ico("phone") + '</span><div class="cp-who"><b>' + esc(o.name) + "</b><span>" + esc(o.province) + " · " + esc(o.product) + "</span>";
    if (o.status === "pending") return '<div class="cp-row">' + head + '<span class="cp-left' + (cpLeft(o) < 30 * 60000 ? " soon" : "") + '">เหลือ <b data-cpleft="' + o.id + '">' + hms(cpLeft(o)) + "</b></span></div>" +
      '<div class="cp-acts"><button class="btn" type="button" data-cp="no" data-id="' + o.id + '">ปฏิเสธ</button><button class="btn primary" type="button" data-cp="yes" data-id="' + o.id + '">ยอมรับ</button></div></div>';
    if (o.status === "accepted") return '<div class="cp-row done">' + head + '<span class="cp-st ok">รับแล้ว</span></div><div class="cp-acts"><button class="btn primary" type="button" data-cp="view" data-id="' + o.prospectId + '">ดูรายละเอียดผู้มุ่งหวัง</button></div></div>';
    return '<div class="cp-row done muted-row">' + head + '<span class="cp-st">' + (o.status === "declined" ? "ปฏิเสธแล้ว" : "หมดเวลา") + "</span></div></div>";
  }
  function cpBody() {
    const wait = cpWaiting().sort((a, b) => a.expiresAt - b.expiresAt), done = [];
    const gone = cpMine().filter((o) => o.status === "expired" && !cpDone.includes(o.id) && Date.now() - o.expiresAt < 24 * 3600000);
    return '<p class="cp-sub">รับ/ปฏิเสธภายใน 2 ชั่วโมง · ' + wait.length + " กำลังดำเนินการ</p>" +
      '<div class="cp-list">' + done.map(cpRow).join("") + wait.map(cpRow).join("") + gone.map(cpRow).join("") +
      (!wait.length ? '<div class="cp-empty"><p>ยังไม่มีรายชื่อรอตอบรับ</p><button class="btn sm ghost" type="button" data-cp="mock">จำลองรายชื่อใหม่ (ตัวอย่าง)</button></div>' : "") + "</div>";
  }
  function dlgCp() {
    cpSweep(); cpDone = [];
    openDialog("ผู้มุ่งหวังสรรหาโดยบริษัท (Call Program)", '<div id="cpBody">' + cpBody() + "</div>", null);
    dlg.classList.add("sheet"); dlgForm.classList.add("cp-dlg");
    const a = dlgForm.querySelector(".dlg-actions"); if (a) a.remove();
    dlgForm.insertAdjacentHTML("afterbegin", '<button type="button" class="dlg-x" data-close aria-label="ปิด">✕</button>');
  }
  const cpOpenNow = () => dlg.open && dlgForm.classList.contains("cp-dlg");
  function cpRefresh() { const b = $("#cpBody"); if (b && cpOpenNow()) b.innerHTML = cpBody(); document.querySelectorAll(".cp-open").forEach((x) => { x.outerHTML = cpBtn(); }); }
  function cpAnswer(id, yes) {
    const o = (S.cp || []).find((x) => x.id === id); if (!o) return;
    cpSweep();
    if (o.status !== "pending" || cpApi.status(id) !== "pending") { save(); cpRefresh(); return toast(o.status === "expired" ? "หมดเวลาตอบรับแล้ว" : "รายการนี้ดำเนินการไปแล้ว"); }
    const at = new Date().toISOString(), by = me().id;
    if (!yes) {
      Object.assign(o, { status: "declined", actedAt: at, actedBy: by }); o.log.push({ at, by, what: "ปฏิเสธ" });
      save(); render(); cpRefresh(); return toast("ปฏิเสธรายชื่อแล้ว");
    }
    if (o.busy) return; o.busy = true; // a second tap while this one is running does nothing
    // one person, one prospect: an item already accepted, or the same number already with this agent, is not added again
    let p = S.prospects.find((x) => x.cpId === o.id || (x.agentId === o.agentId && coPhone(x) && coPhone(x) === o.phone));
    const dup = !!p;
    if (!p) {
      p = { id: nid("p"), agentId: o.agentId, name: o.name, source: CP_SOURCE, cpId: o.id, temp: "warm", stage: 0, listed: false, status: "yes", interest: "yes", created: todayISO, addedAt: Date.now() * 1000 + S.seq, last: null, lastResult: null, note: "",
        age: o.age || "", job: "", history: [{ st: 0, start: todayISO }], co: { phone: o.phone, province: o.province, product: o.product, at } };
      S.prospects.push(p);
      (o.hist || []).forEach(([dd, t]) => S.acts.push({ id: nid("a"), agentId: p.agentId, prospectId: p.id, kind: "note", co: true, result: t, date: iso(addDays(TODAY, dd)), by: "company" }));
      S.acts.push({ id: nid("a"), agentId: p.agentId, prospectId: p.id, kind: "note", co: true, result: "รับเข้าเป็นผู้มุ่งหวัง · " + o.province + " · สนใจ" + o.product, date: todayISO, by });
    }
    delete o.busy; Object.assign(o, { status: "accepted", actedAt: at, actedBy: by, prospectId: p.id }); o.log.push({ at, by, what: dup ? "ยอมรับ (มีผู้มุ่งหวังรายนี้อยู่แล้ว)" : "ยอมรับ · เพิ่มเป็นผู้มุ่งหวัง" });
    save(); render(); cpRefresh();
    toast(dup ? "มีในผู้มุ่งหวังอยู่แล้ว" : "เพิ่มในผู้มุ่งหวังแล้ว");
  }
  // what the company sent, on the prospect page (hidden from anyone who only sees masked data)
  function coInfo(p) {
    if (!p.co || masked(p)) return "";
    return '<div class="co-info"><span class="chip info">' + esc(p.source) + "</span><span>" + esc(p.co.province) + " · สนใจ" + esc(p.co.product) + (p.age ? " · อายุ " + esc(p.age) + " ปี" : "") + "</span></div>";
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cp]"); if (!b) return;
    const k = b.dataset.cp;
    if (k === "yes" || k === "no") { b.disabled = true; return cpAnswer(b.dataset.id, k === "yes"); }
    if (k === "view") { dlg.close(); return openPerson(b.dataset.id); }
    if (k === "mock") { S.cp = (S.cp || []).concat(cpApi.mock(me().id, CP_MOCK_MORE.slice(0, 2 + Math.floor(Math.random() * 2)))); save(); render(); cpRefresh(); }
  });
  // the countdown, once a second; when time runs out the item closes by itself
  setInterval(() => {
    document.querySelectorAll("[data-cpleft]").forEach((x) => { const o = (S.cp || []).find((c) => c.id === x.dataset.cpleft); if (o) x.textContent = hms(cpLeft(o)); });
    if (cpSweep()) { save(); cpRefresh(); }
  }, 1000);
  const CALLS = ["call", "first", "present", "follow", "callback"];
  // contact can be a call or a chat (LINE, Facebook), so results use words that fit both; "ไม่รับสาย" is the older wording still in saved data
  // V162 wording; records saved before keep the older words, so both are read the same way
  const NO_REPLY = "ยังไม่ตอบกลับ", CALL_BACK = "นัดติดต่ออีกครั้ง", BUSY = "ไม่สะดวกคุย";
  const OLD_RES = { "ยังไม่ตอบ": NO_REPLY, "ให้ติดต่อกลับ": CALL_BACK, "ขอให้ติดต่อกลับ": CALL_BACK };
  const resNow = (s) => OLD_RES[s] || s;
  // V296 · records saved before V296 keep their words; they are shown with today's step names (nothing stored is changed) · V354 · and without "ลูกค้า" for prospects
  const OLD_TERMS = [["ติดตามผลการนำเสนอ", "ติดตามผลการเสนอขาย"], ["บันทึกผลการนำเสนอ", "บันทึกผลการเสนอขาย"], ["บันทึกการนำเสนอ", "บันทึกการเสนอขาย"], ["นัดนำเสนอแผน", "นัดเสนอแผน"], ["นำเสนอแผน", "เสนอแผน"], ["นำเสนอ", "เสนอขาย"], ["คีย์ใบคำขอ", "ปิดการขาย"], ["ลูกค้าห่างหาย", "ผู้มุ่งหวังห่างหาย"], ["ลูกค้าตกลง", "ตกลง"], ["ลูกค้าขอให้ติดต่อกลับ", "ขอให้ติดต่อกลับ"], ["ลูกค้าให้ติดต่อกลับ", "ให้ติดต่อกลับ"], ["ลูกค้าเข้ามาติดต่อเอง", "ติดต่อเข้ามาเอง"]];
  const say = (s) => (s && /นำเสนอ|คีย์ใบคำขอ|ลูกค้าห่างหาย|ลูกค้าตกลง|ลูกค้าขอให้ติดต่อกลับ|ลูกค้าให้ติดต่อกลับ|ลูกค้าเข้ามาติดต่อเอง/.test(s) ? OLD_TERMS.reduce((x, [a, b]) => x.split(a).join(b), s) : s);
  const noReply = (s) => resNow(s) === NO_REPLY || s === "ไม่รับสาย";
  const DROP_CALLS = ["call", "first", "present", "follow"];
  const DEFAULT_CALLS = 5, MAX_CALLS = 15, STUCK_DAYS = 14;
  const CHANCE = { high: "สูง", mid: "กลาง", low: "ต่ำ" }; // how likely a first meeting is, the agent's own guess
  const TEMPS = { hot: "สนใจมาก", warm: "สนใจ", cold: "ยังไม่สนใจ" };
  // appointment: how (meet / online / phone), why (purpose) and where (only when meeting in person)
  const EV_MODES = { meet: "นัดพบ", online: "ออนไลน์", phone: "โทรศัพท์" };
  const EV_PLACES = { home: "บ้าน", work: "ที่ทำงาน", other: "อื่นๆ" };
  const PURPOSES = [["review", "ทบทวนกรมธรรม์ประจำปี", "review"], ["first", "ทำความรู้จัก / พบครั้งแรก", "meet"], ["newc", "นัดพบผู้มุ่งหวัง", "meet"], ["oldc", "นัดพบลูกค้าเดิม", "meet"], ["needs", "วิเคราะห์ความต้องการ", "meet"], ["present", "นัดหมายเสนอขาย", "present"], ["app", "นัดจัดทำใบคำขอ", "present"], ["kyc", "นัดพบยืนยันตัวตน", "meet"], ["docs", "ติดตามเอกสาร", "call"], ["service", "บริการลูกค้า", "deliver"], ["team", "ประชุมทีม / พบผู้บริหาร", "team"], ["train", "อบรม / สัมมนา", "team"], ["company", "กิจกรรมบริษัท", "team"]];
  const purposeOf = (k) => PURPOSES.find((x) => x[0] === k);
  // customer meetings vs. the agent's own work activities (newc/oldc stay only to read older appointments)
  const CUST_PURPOSES = ["first", "needs", "present", "app", "kyc", "docs", "service", "review"].map(purposeOf); // V292 · ทบทวนกรมธรรม์ประจำปี
  const ACT_PURPOSES = ["team", "train", "company"].map(purposeOf);
  const evLabel = (e) => (e.purpose && purposeOf(e.purpose) ? purposeOf(e.purpose)[1] : EV_TYPES[e.type]) + (e.mode && e.mode !== "meet" ? " (" + EV_MODES[e.mode] + ")" : "");
  const EV_TYPES = { meet: "นัดพบ", present: "เสนอแผน", call: "ทักติดตาม", deliver: "ส่งมอบกรมธรรม์", review: "ทบทวนกรมธรรม์", team: "ประชุม / อบรม" };
  const JOBS = ["พนักงานบริษัท", "เจ้าของกิจการ", "ข้าราชการ", "พยาบาล", "วิศวกร", "ครู", "ค้าขายออนไลน์", "แพทย์", "นักบัญชี", "โปรแกรมเมอร์", "เจ้าของร้านอาหาร", "พนักงานธนาคาร", "ผู้รับเหมา", "เภสัชกร", "ทนายความ", "เกษียณอายุ"];
  const FIRST = ["วรัญญา", "ธนพล", "ปิยะนุช", "กิตติศักดิ์", "สุภาวดี", "ณัฐวุฒิ", "ชลธิชา", "อนุชา", "พิมพ์ชนก", "ศุภชัย", "มณีรัตน์", "เกียรติศักดิ์", "รัชนี", "วีระพงษ์", "นภัสสร", "ภาณุวัฒน์", "ดวงใจ", "อภิชาติ", "สิริกร", "ประเสริฐ", "จันทร์จิรา", "ธีรพงษ์", "อรวรรณ", "ชัยวัฒน์", "กนกวรรณ", "สมศักดิ์", "พรทิพย์", "วิชัย", "ศิริพร", "เอกชัย", "นันทนา", "ปรีชา", "ลัดดา", "สุรเชษฐ์", "อุไรวรรณ", "ธนกร", "บุษบา", "ไพโรจน์", "รัตนา", "ยุทธนา"];
  /* agents mostly save prospects by nickname, often with a word about where they know them from */
  const NICK = ["ต้อม", "แพร", "หน่อย", "ต้น", "ฝน", "เบียร์", "ปุ้ย", "แบงค์", "จอย", "บอส", "เก่ง", "มิ้นท์", "โอ๋", "นุ่น", "เอ", "บี", "ตาล", "กอล์ฟ", "แนน", "พลอย", "ปาล์ม", "อ้อย", "เปิ้ล", "ตูน", "หนิง", "ก้อย", "แจ็ค", "ไผ่", "ออม", "ป๊อป", "เมย์", "อาร์ม", "ปู", "นก", "แอน", "บอย", "จูน", "ฟ้า", "หมิว", "โจ้", "ติ๊ก", "ปิง", "ตั้ม", "น้ำ", "แป้ง", "หมู", "กุ้ง", "เอ็ม", "ปลา", "อุ้ม"];
  const NICK_PRE = ["", "", "", "พี่", "พี่", "น้อง", "เจ๊", "ป้า", "ลุง", "คุณ"];
  const NICK_TAG = ["", "", "", "", "ร้านกาแฟ", "ฟิตเนส", "เพื่อนมหาลัย", "เพื่อนสมัยเรียน", "ที่ทำงานเก่า", "ข้างบ้าน", "ลูกค้าคุณแม่", "ตลาดนัด", "กลุ่มวิ่ง", "คอนโด", "ร้านตัดผม", "Facebook", "LINE OA"];
  const LAST = ["ศรีสุข", "อินทร์แก้ว", "แก้วมณี", "บุญมา", "จันทร์เพ็ญ", "ทองดี", "วงศ์ใหญ่", "เพชรรัตน์", "สายทอง", "มีสุข", "ประเสริฐ", "ใจงาม", "บุญเรือง", "สมบัติ", "ชัยมงคล", "แสงทอง", "รุ่งเรือง", "คงสวัสดิ์", "พูลผล", "วงศ์สวัสดิ์", "สุขสวัสดิ์", "ทองประเสริฐ", "ศรีวิไล", "นาคสุข", "พรหมมา", "กาญจนา", "บุญยืน", "เจริญสุข", "อ่อนศรี", "ดีมาก"];

