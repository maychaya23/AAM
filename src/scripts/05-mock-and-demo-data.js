  /* ---------- mock data (seeded, so a reset always gives the same set) ---------- */
  /* mock schedule: today's times start a little after "now", so the demo always has tasks still on time */
  function slotTime(k) {
    const d = new Date(), now = d.getHours() * 60 + d.getMinutes(), cap = 23 * 60 + 55, base = now + 30;
    const step = Math.max(5, Math.min(40, Math.floor((cap - base) / 14)));
    const m = Math.min(cap, Math.round((base + k * step) / 5) * 5);
    return pad(Math.floor(m / 60)) + ":" + pad(m % 60);
  }
  /* stage history: every prospect keeps the real date it entered each stage (st 5 = สิ้นสุด/ยกเลิก) */
  function daysBetween(a, b) { return Math.max(0, Math.round((parse(b) - parse(a)) / 86400000)); }
  function segs(p) { const h = p.history || []; return h.map((x, i) => { const end = h[i + 1] ? h[i + 1].start : null; return { st: x.st, start: x.start, end, days: daysBetween(x.start, end || todayISO) }; }); }
  function curSeg(p) { const s = segs(p); return s[s.length - 1] || { st: p.stage, start: p.created, end: null, days: 0 }; }
  /* V275 · what a record means is kept as a code (act.code); records made before codes are read from their text, here only */
  function isEnded(p) { const h = p.history; return !!(h && h.length && h[h.length - 1].st === STG.ENDED); }
  /* V271 · a declined customer is removed automatically 30 days after the decline (tasks and appointments go with it; activity counts stay) */
  const DECLINE_KEEP = 30;
  const endedAt = (p) => isEnded(p) ? p.history[p.history.length - 1].start : "";
  const purgeAt = (p) => { const d = endedAt(p); return d ? iso(addDays(parse(d), DECLINE_KEEP)) : ""; };
  function stageStart(p, st) { const h = (p.history || []).filter((x) => x.st === st); return h.length ? h[h.length - 1].start : null; }
  // mock history: the current stage starts on the last activity date, earlier stages are spread between the creation date and that day
  function ensureHistory() {
    const r = rng(31);
    S.prospects.forEach((p) => {
      if (p.history || p.listed) return;
      const end = p.last && p.last >= p.created ? p.last : todayISO;
      const span = daysBetween(p.created, end), pre = Math.floor(span * 0.15 * r()), avail = span - pre;
      const w = Array.from({ length: p.stage }, () => 0.4 + r()), tot = w.reduce((a, b) => a + b, 0) || 1;
      let cum = 0; p.history = [];
      for (let i = 0; i <= p.stage; i++) {
        p.history.push({ st: i, start: i === p.stage ? end : iso(addDays(parse(p.created), pre + Math.round(avail * cum / tot))) });
        if (i < p.stage) cum += w[i];
      }
      if ((p.stage === STG.ANALYZE || p.stage === STG.PRESENT) && r() < 0.12) {
        const d = daysBetween(end, todayISO);
        if (d > 1) p.history.push({ st: STG.ENDED, start: iso(addDays(parse(end), 1 + Math.floor((d - 1) * r()))) });
      }
    });
  }
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  /* ---------- demo data: one agent's list that covers every card situation, plus a little for the team view ---------- */
  const DEMO_AGENTS = ["a1", "a2", "a3"];
  function demoSeed(st) {
    const d = (n) => iso(addDays(TODAY, n));
    const h = (...pairs) => pairs.map(([s, n]) => ({ st: s, start: d(n) }));
    const soon = pad(Math.min(21, new Date().getHours() + 1)) + ":00";
    let k = 0;
    const P = (o) => {
      const p = Object.assign({ id: "d" + (++k), agentId: "a1", source: SOURCES[0], temp: "warm", stage: 0, listed: true, created: d(-5), last: null, lastResult: null, note: "", age: "", job: "", met: "", phone: "", line: "", cSaved: false, cLine: false, status: "new", snoozeUntil: "", noAnswer: 0 }, o);
      st.prospects.push(p);
      if (p.last) st.acts.push({ id: "da" + k, agentId: p.agentId, prospectId: p.id, kind: p.actKind || "call", result: p.lastResult, date: p.last });
      delete p.actKind; // V296 · sample people met in person record a meeting, not a call
      return p;
    };
    const cb = (p, n, reason) => st.tasks.push({ id: "dt" + (++k), agentId: p.agentId, date: d(n), time: "", kind: "callback", cb: true, reason, prospectId: p.id, title: "ติดต่อ " + p.name, sub: reason, status: "todo", result: "" });
    /* V256 · a new sample set for agent a1: every step of the sales path, a contact history and appointments that fit each step,
       people the calendar should suggest a meeting for, people who already have one (not suggested again), a birthday and meetings today */
    const ev2 = (p, n, time, purpose) => { const pu = purposeOf(purpose); st.events.push({ id: "de" + (++k), agentId: p.agentId, prospectId: p.id, date: d(n), time, type: pu[2], purpose: pu[0], title: pu[1], mode: "meet" }); };
    const met = (p, n, result) => st.acts.push({ id: "dm" + (++k), agentId: p.agentId, prospectId: p.id, kind: "meet", result, date: d(n), outcome: "talk", reached: true });
    // รายชื่อรอติดต่อ
    P({ name: "น้องพลอย เพื่อนมหาลัย", created: d(0), cSaved: true });
    P({ name: "พี่โอ๋ ที่ทำงานเก่า", created: d(-1), met: "อื่น ๆ" });
    P({ name: "คุณจอย ร้านตัดผม", created: d(-2), cLine: true });
    P({ name: "พี่ต้น กลุ่มวิ่ง", created: d(-6), cSaved: true, last: d(-2), lastResult: NO_REPLY, noAnswer: 1 });
    const may = P({ name: "น้องเมย์ ร้านดอกไม้", created: d(-4), cLine: true, last: d(-1), lastResult: CALL_BACK });
    cb(may, 0, "ขอให้ติดต่อกลับวันนี้");
    // ผู้มุ่งหวัง
    const tom = P({ name: "พี่ต้อม ร้านกาแฟ", listed: false, status: "yes", temp: "hot", cSaved: true, cLine: true, created: d(-10), history: h([0, -4]), last: d(-4), lastResult: "สนใจ · นัดพบ", know: { marital: "สมรส", kids: "1 คน" } });
    ev2(tom, 0, soon, "first"); // meeting today → "วันนี้" box and today's tasks
    P({ name: "น้องแพร คอนโด", listed: false, status: "yes", temp: "hot", cSaved: true, created: d(-12), history: h([0, -3]), last: d(-3), lastResult: "สนใจ · คุยแล้ว" }); // talked, never met → suggest "นัดพบแนะนำตัว"
    const keng = P({ name: "คุณเก่ง อู่ซ่อมรถ", listed: false, status: "yes", cSaved: true, created: d(-18), history: h([0, -9]), last: d(-5), lastResult: "สนใจ · พบแล้ว", job: "เจ้าของกิจการ" });
    met(keng, -5, "พบแล้ว · ทำความรู้จัก"); // met once → suggest "นัดสำรวจความต้องการ"
    const fon = P({ name: "พี่ฝน ครูโรงเรียน", listed: false, status: "yes", cSaved: true, created: d(-8), history: h([0, -2]), last: d(-2), lastResult: "สนใจ · นัดพบ" });
    ev2(fon, 3, "16:00", "first"); // already booked → not suggested again
    // วิเคราะห์ข้อมูล
    P({ name: "คุณบอส ที่ทำงานเก่า", listed: false, status: "yes", temp: "hot", cSaved: true, created: d(-20), history: h([0, -15], [1, -6]), last: d(-6), lastResult: "สนใจ · คุยเรื่องความต้องการแล้ว", age: 41, job: "วิศวกร",
      know: { marital: "สมรส", head: "ใช่", hasLife: "ไม่มี", income: "500,001–1,000,000", welfare: ["ประกันสังคม"], want: ["คุ้มครองสุขภาพ", "เตรียมเกษียณ (บำนาญ)"], sex: "ชาย",
        dob: iso(new Date(TODAY.getFullYear() - 41, 2, 12)), // V356 · a birthday, and a family with children and a parent past 60
        fam: [{ id: "fmb1", rel: "คู่สมรส", name: "พี่ปุ๊ก", sex: "หญิง", dob: "", age: 39 }, { id: "fmb2", rel: "บุตร", name: "น้องมิว", sex: "หญิง", dob: iso(new Date(TODAY.getFullYear() - 12, 6, 4)), age: "" },
          { id: "fmb3", rel: "บุตร", name: "น้องเมฆ", sex: "ชาย", dob: "", age: 7 }, { id: "fmb4", rel: "มารดา", name: "คุณแม่", sex: "หญิง", dob: "", age: 71 }] } }); // enough data → suggest "นัดเสนอแผน"
    P({ name: "คุณนุ่น ร้านขนม", listed: false, status: "yes", cSaved: true, created: d(-16), history: h([0, -10], [1, -4]), last: d(-4), lastResult: "สนใจ · คุยเรื่องความต้องการแล้ว", age: 34, topics: ["การออมเงิน", "สุขภาพ"], // V330 · at วิเคราะห์ข้อมูล the 3 parts have been through (อายุ is required)
      know: { marital: "โสด", sex: "หญิง", hasLife: "มี", have: ["คุ้มครองสุขภาพ"], want: ["สะสมทรัพย์"], saving: ["เงินฝาก"], pols: [{ id: "polnun1", type: "สุขภาพ", co: "บริษัท ก", sum: 300000, prem: 12000, plan: "", from: "", to: "" }] } });
    const bank = P({ name: "คุณแบงค์ วิศวกร", listed: false, status: "yes", cSaved: true, created: d(-22), history: h([0, -14], [1, -5]), last: d(-5), lastResult: "สนใจ · นัดเสนอแผน", age: 38, topics: ["ลูกและการศึกษา", "ภาษี"], know: { kids: "1 คน", hasLife: "ไม่มี", income: "300,001–600,000", deps: "1–2 คน", want: ["คุ้มครองชีวิตแบบตลอดชีพ"] } });
    ev2(bank, 1, "10:00", "present"); // presentation booked tomorrow → not suggested
    // เสนอขาย
    P({ name: "เจ๊ปุ้ย ตลาดนัด", listed: false, status: "yes", cSaved: true, created: d(-40), history: h([0, -34], [1, -28], [2, -16]), last: d(-16), lastResult: "สนใจ · เสนอแผนแล้ว", temp: "warm" }); // asked to think → "นัดติดตามผลการเสนอขาย"
    const tan = P({ name: "คุณตาล สำนักงานบัญชี", listed: false, status: "yes", cSaved: true, created: d(-30), history: h([0, -25], [1, -18], [2, -7]), last: d(-7), lastResult: "สนใจ · เสนอแผนแล้ว" });
    ev2(tan, 2, "13:30", "present"); // second talk booked → not suggested
    // ปิดการขาย (the status while the application goes through the company)
    P({ name: "พี่แนน ฟิตเนส", listed: false, status: "yes", cSaved: true, created: d(-50), history: h([0, -44], [1, -30], [2, -14], [3, -3]), last: d(-3), lastResult: "สนใจ · ตกลง" }); // no meeting yet → "นัดดำเนินการสมัคร"
    const beer = P({ name: "คุณเบียร์ ร้านเสื้อ", listed: false, status: "yes", cSaved: true, cLine: true, created: d(-35), history: h([0, -30], [1, -22], [2, -12], [3, -2]), last: d(-2), lastResult: "สนใจ · ตกลง" });
    ev2(beer, 0, "15:00", "app"); // signing the application today → "วันนี้" box
    // ออกกรมธรรม์
    P({ name: "ป้าหน่อย ข้างบ้าน", listed: false, status: "yes", cSaved: true, cLine: true, created: d(-80), history: h([0, -75], [1, -60], [2, -45], [3, -25], [4, -10]), last: d(-10), lastResult: "สนใจ · ออกกรมธรรม์แล้ว" }); // birthday today
    const chai = P({ name: "ลุงชัย สวนผลไม้", listed: false, status: "yes", cSaved: true, created: d(-70), history: h([0, -66], [1, -50], [2, -35], [3, -20], [4, -4]), last: d(-4), lastResult: "สนใจ · ออกกรมธรรม์แล้ว" });
    st.events.push({ id: "de" + (++k), agentId: chai.agentId, prospectId: chai.id, date: d(4), time: "10:00", type: "deliver", title: EV_TYPES.deliver }); // delivery booked (as the policy flow books it) → not suggested
    P({ name: "คุณอ้อย ร้านยา", listed: false, status: "yes", cSaved: true, created: d(-60), history: h([0, -55], [1, -40], [2, -28], [3, -15], [4, -3]), last: d(-3), lastResult: "สนใจ · ออกกรมธรรม์แล้ว" }); // not delivered, nothing booked → "นัดส่งมอบกรมธรรม์"
    // พักไว้ และ ปฏิเสธ
    const toon = P({ name: "คุณตูน", listed: false, status: "later", temp: "cold", cSaved: true, created: d(-20), history: h([0, -15]), last: d(-9), lastResult: "ยังไม่สนใจตอนนี้", snoozeUntil: d(81), laterCount: 1 });
    cb(toon, 81, "ครบกำหนดติดต่อใหม่");
    P({ name: "พี่เปิ้ล", status: "no", temp: "cold", cSaved: true, created: d(-14), last: d(-7), lastResult: "ไม่สนใจ", declined: ["มีประกันพอแล้ว"] });
    P({ name: "คุณกอล์ฟ", listed: false, status: "no", temp: "cold", cSaved: true, created: d(-45), history: h([0, -45], [1, -38], [2, -30], [5, -12]), last: d(-12), lastResult: "ไม่สนใจ", declined: ["ยังไม่มีงบ"], stage: 2 });
    // proposals, policies and birthdays that match each step
    const byName = (n) => st.prospects.find((x) => x.name === n);
    const off = (p, round, n, cat, plan, premium, reply, sum) => { (p.offers = p.offers || []).push({ id: "do" + (++k), round, date: d(n), cat, plan, premium, sum: sum || "", reply }); return p.offers[p.offers.length - 1]; };
    off(byName("เจ๊ปุ้ย ตลาดนัด"), 1, -16, "health", "บีแอลเอ แฮปปี้ เฮลธ์ พรีเมียร์", "36000", "think", "1000000");
    off(tan, 1, -7, "retire", "บีแอลเอ เพนชั่น 888", "48000", "adjust");
    const nanO = off(byName("พี่แนน ฟิตเนส"), 1, -14, "save", "สะสมทรัพย์ 15 ปี", "24000", "yes"); byName("พี่แนน ฟิตเนส").agreed = nanO.id;
    const beerO = off(beer, 1, -12, "health", "บีแอลเอ แฮปปี้ เฮลธ์ พรีเมียร์", "21000", "yes", "500000"); beer.agreed = beerO.id;
    const noi = byName("ป้าหน่อย ข้างบ้าน"), noiO = off(noi, 1, -45, "health", "บีแอลเอ แฮปปี้ เฮลธ์ พรีเมียร์", "18500", "yes"); noi.agreed = noiO.id;
    noi.policies = [{ offerId: noiO.id, cat: "health", plan: "บีแอลเอ แฮปปี้ เฮลธ์ พรีเมียร์", premium: "18500", mode: "y", issuedAt: d(-10), deliverAt: d(-5), delivered: d(-5) }];
    noi.care = { bday: todayISO.slice(5), events: [] };
    const chaiO = off(chai, 1, -35, "protect", "ห่วงรัก พรีเมียร์ 99/20", "30000", "yes", "1000000"); chai.agreed = chaiO.id;
    chai.policies = [{ offerId: chaiO.id, cat: "protect", plan: "ห่วงรัก พรีเมียร์ 99/20", premium: "30000", mode: "y", issuedAt: d(-4), deliverAt: d(4) }];
    const aoy = byName("คุณอ้อย ร้านยา"), aoyO = off(aoy, 1, -28, "retire", "บีแอลเอ เพนชั่น 888", "40000", "yes"); aoy.agreed = aoyO.id;
    aoy.policies = [{ offerId: aoyO.id, cat: "retire", plan: "บีแอลเอ เพนชั่น 888", premium: "40000", mode: "y", issuedAt: d(-3), deliverAt: "" }];
    aoy.care = { bday: iso(addDays(TODAY, 2)).slice(5), events: [] };
    off(byName("คุณกอล์ฟ"), 1, -30, "retire", "บีแอลเอ เพนชั่น 888", "50000", "no");
    // two teammates, so the UM view has something to show
    P({ agentId: "a2", name: "คุณวรัญญา", listed: false, status: "yes", cSaved: true, created: d(-18), history: h([0, -12], [1, -4]), last: d(-4), lastResult: "สนใจ · คุยเรื่องความต้องการแล้ว" });
    P({ agentId: "a2", name: "พี่ธนพล", cSaved: true, created: d(-2) });
    const piya = P({ agentId: "a2", name: "คุณปิยะนุช", listed: false, status: "yes", cSaved: true, created: d(-30), history: h([0, -25], [1, -20], [2, -17]), last: d(-17), lastResult: "สนใจ · เสนอแผนแล้ว" });
    piya.offers = [{ id: "do" + (++k), round: 1, date: d(-17), cat: "save", plan: "บีแอลเอ เซฟวิ่ง 168", premium: "30000", reply: "think" }];
    // a3 has recorded nothing for over two weeks, so the UM sees "ไม่มีความเคลื่อนไหว 2 สัปดาห์"
    P({ agentId: "a3", name: "พี่กิตติศักดิ์", listed: false, status: "yes", cSaved: true, created: d(-30), history: h([0, -20]), last: d(-17), lastResult: "สนใจ · นัดพบ" });
    P({ agentId: "a3", name: "น้องสุภาวดี", created: d(-19) });
    /* ---------- V296 · sample data that covers every situation the system handles (made-up names; no phone, LINE ID, ID card or health data) ---------- */
    // a1 · contact results and pauses
    P({ name: "คุณมด ร้านเบเกอรี่", created: d(-12), cSaved: true, last: d(-3), lastResult: NO_REPLY, noAnswer: 2 }); // ยังไม่ตอบ 2 ครั้ง → เว้น 1 สัปดาห์
    P({ name: "พี่หมู กลุ่มปั่นจักรยาน", created: d(-30), cLine: true, last: d(-8), lastResult: NO_REPLY, noAnswer: 3 }); // 3 ครั้ง → พักไว้ก่อนได้
    const busy = P({ name: "น้องฝ้าย ร้านเสริมสวย", created: d(-6), cSaved: true, last: d(-1), lastResult: BUSY }); cb(busy, 0, "ครั้งก่อนไม่สะดวกคุย · ติดต่อใหม่วันนี้");
    const nut = P({ actKind: "meet", name: "คุณนัท ที่ทำงานเก่า", listed: false, status: "later", temp: "cold", cSaved: true, created: d(-70), history: h([0, -60]), last: d(-25), lastResult: "ยังไม่สนใจตอนนี้", snoozeUntil: d(5), laterCount: 2 }); cb(nut, 5, "ครบกำหนดติดต่อใหม่");
    P({ actKind: "meet", name: "พี่จุ๋ม ตลาดเช้า", listed: false, status: "no", temp: "cold", cSaved: true, created: d(-50), history: h([0, -45], [5, -28]), last: d(-28), lastResult: "ไม่สนใจ", declined: ["ยังไม่พร้อม"] }); // ปฏิเสธ 28 วัน → เตือนก่อนลบ
    // a1 · quiet prospect: วิเคราะห์ข้อมูล, nothing for 20 days and nothing booked → ผู้มุ่งหวังห่างหาย
    P({ actKind: "meet", name: "คุณโต้ง บริษัทขนส่ง", listed: false, status: "yes", cSaved: true, created: d(-45), history: h([0, -35], [1, -20]), last: d(-20), lastResult: "สนใจ · คุยเรื่องความต้องการแล้ว", age: 47, topics: ["ครอบครัว", "การเกษียณ"],
      know: { marital: "สมรส", sex: "ชาย", kids: "2 คน", head: "ใช่", hasLife: "มี", have: ["คุ้มครองชีวิต"], want: ["เตรียมเกษียณ (บำนาญ)"], income: "1,000,001–3,000,000", saving: ["เงินฝาก", "กองทุนรวม"], pols: [{ id: "poltong1", type: "ชีวิต", co: "บริษัท ข", sum: 1000000, prem: 25000, plan: "", from: "", to: "" }] } });
    // a1 · applications going through the company (ปิดการขาย): documents asked, under review, approved
    const appP = (name, n, status, plan, prem) => { const x = P({ actKind: "meet", name, listed: false, status: "yes", cSaved: true, created: d(n - 40), history: h([0, n - 35], [1, n - 25], [2, n - 12], [3, n]), last: d(n), lastResult: "สนใจ · ตกลง" });
      const o = off(x, 1, n - 12, "save", plan, prem, "yes"); x.agreed = o.id; x.apps = [{ id: "dp" + (++k), plan, appNo: "AP" + (690000 + k), premium: +prem, status, upd: thDate(d(n + 1), { day: "numeric", month: "short" }) }]; return x; };
    appP("คุณแอน คลินิกทันตกรรม", -6, "docs", "บีแอลเอ เซฟวิ่ง 168", "36000");
    appP("พี่ป๊อป ร้านอาหาร", -9, "review", "บีแอลเอ แฮปปี้ เฮลธ์ พรีเมียร์", "28000");
    appP("คุณเจน บริษัทออกแบบ", -12, "approved", "บีแอลเอ เพนชั่น 888", "45000");
    // a1 · clients and the yearly policy review: due within 60 days (green button) · booked · reviewed this year
    const client = (name, issuedAgo, extra) => { const x = P(Object.assign({ actKind: "meet", name, listed: false, status: "yes", cSaved: true, cLine: true, created: d(-issuedAgo - 60), history: h([0, -issuedAgo - 55], [1, -issuedAgo - 40], [2, -issuedAgo - 25], [3, -issuedAgo - 10], [4, -issuedAgo]), last: d(-40), lastResult: "สนใจ · ออกกรมธรรม์แล้ว" }, extra || {}));
      const o = off(x, 1, -issuedAgo - 25, "protect", "ห่วงรัก พรีเมียร์ 99/20", "26000", "yes", "1000000"); x.agreed = o.id;
      x.policies = [{ offerId: o.id, cat: "protect", plan: "ห่วงรัก พรีเมียร์ 99/20", premium: "26000", mode: "y", issuedAt: d(-issuedAgo), deliverAt: d(-issuedAgo + 5), delivered: d(-issuedAgo + 5) }]; return x; };
    client("คุณสมพร ร้านทอง", 345); // V305 · ครบรอบในอีก ~20 วัน → การ์ดเตือนในปฏิทิน + นัดทบทวนกรมธรรม์
    client("คุณมาลี ร้านผ้า", 320); // V305 · ครบรอบในอีก ~45 วัน → ยังไม่มีปุ่ม · ปฏิทินเตือนอีก ~15 วัน
    const bear = client("พี่หมี อู่ซ่อมรถ", 340); ev2(bear, 6, "14:00", "review"); // นัดทบทวนแล้ว → ดูนัดทบทวน
    client("คุณเปรม โรงพิมพ์", 380, { reviewedAt: d(-20) }); // ทบทวนแล้วปีนี้ → ไม่มีปุ่ม · บรรทัด "ครบรอบทบทวน …"
    // V354 · UM and TM sell too: a few names of their own, so "กิจกรรมของฉัน" is not empty in the demo (own random stream: other mock data unchanged)
    const ur = rng(354), upick = (xs) => xs[Math.floor(ur() * xs.length)];
    [["m1", [3, 2, 1, 1, 1, 0]], ["tm1", [2, 2, 1, 1, 0, 0]]].forEach(([ag, per]) => per.forEach((n, k) => { for (let j = 0; j < n; j++) {
      const st0 = k - 1, created = -(20 + Math.floor(ur() * 120)), path = [];
      if (st0 >= 0) for (let q = 0; q <= st0; q++) path.push([q, Math.min(-1, created + Math.round((q + 1) * (-created - 2) / (st0 + 2)))]);
      const last = st0 < 0 ? (ur() < 0.5 ? d(-(1 + Math.floor(ur() * 10))) : null) : d(Math.max(path[path.length - 1][1], -(1 + Math.floor(ur() * 6))));
      P({ agentId: ag, name: (upick(NICK_PRE) + upick(NICK) + " " + upick(NICK_TAG)).trim() || upick(FIRST) + " " + upick(LAST), listed: st0 < 0, status: st0 < 0 ? "new" : "yes", temp: st0 >= 2 ? "hot" : "warm", cSaved: ur() < 0.7, cLine: ur() < 0.4, created: d(created),
        history: st0 >= 0 ? h(...path) : undefined, last, lastResult: st0 < 0 ? (last ? NO_REPLY : null) : ["สนใจ · นัดพบ", "สนใจ · คุยเรื่องความต้องการแล้ว", "สนใจ · เสนอแผนแล้ว", "สนใจ · ตกลง", "สนใจ · ออกกรมธรรม์แล้ว"][st0] });
    } }));
    // a1 · several birthdays today (the birthday card for many people)
    byName("คุณสมพร ร้านทอง").care = { bday: todayISO.slice(5), events: [] };
    byName("คุณเจน บริษัทออกแบบ").care = { bday: todayISO.slice(5), events: [] };
    // area 1 (เขต 1) · one agent per coaching situation, with 90 days of history so the coaching card has real rates
    const cr = rng(296), cpick = (a) => a[Math.floor(cr() * a.length)];
    const cname = () => (cpick(NICK_PRE) + cpick(NICK) + " " + cpick(NICK_TAG)).trim() || cpick(FIRST) + " " + cpick(LAST);
    const area1 = USERS.filter((u) => u.role === "agent" && u.team === "t1" && !DEMO_AGENTS.includes(u.id)).map((u) => u.id);
    // [names waiting, ผู้มุ่งหวัง, วิเคราะห์ข้อมูล, เสนอขาย, ปิดการขาย, ออกกรมธรรม์, calls in 90 days, calls that got a meeting, quiet prospects]
    const PROFILES = { fine: [6, 5, 4, 3, 2, 2, 30, 10, 0], lowAppt: [8, 4, 4, 3, 2, 1, 40, 5, 0], lowPresent: [5, 4, 10, 3, 2, 1, 30, 10, 0], lowClose: [5, 4, 4, 6, 1, 0, 30, 10, 0], stall: [4, 3, 4, 3, 2, 1, 26, 9, 2], few: [3, 1, 0, 0, 0, 0, 6, 1, 0] };
    const order = ["lowAppt", "lowClose", "lowPresent", "few", "fine", "stall"];
    area1.forEach((ag, i) => {
      const pf = PROFILES[order[i % order.length]], mine = [];
      for (let st0 = -1; st0 <= 4; st0++) for (let j = 0; j < pf[st0 + 1]; j++) {
        const created = -(30 + Math.floor(cr() * 240)), path = [];
        if (st0 >= 0) for (let q = 0; q <= st0; q++) path.push([q, Math.min(-1, created + Math.round((q + 1) * (-created - 2) / (st0 + 2)))]);
        const last = st0 < 0 ? (cr() < 0.5 ? d(-(1 + Math.floor(cr() * 20))) : null) : d(Math.max(path[path.length - 1][1], -(1 + Math.floor(cr() * 10)))); // in touch lately
        mine.push(P({ agentId: ag, name: cname(), listed: st0 < 0, status: st0 < 0 ? "new" : "yes", temp: st0 >= 2 ? "hot" : "warm", cSaved: cr() < 0.7, cLine: cr() < 0.4, created: d(created), history: st0 >= 0 ? h(...path) : undefined, last, lastResult: st0 < 0 ? (last ? NO_REPLY : null) : ["สนใจ · นัดพบ", "สนใจ · คุยเรื่องความต้องการแล้ว", "สนใจ · เสนอแผนแล้ว", "สนใจ · ตกลง", "สนใจ · ออกกรมธรรม์แล้ว"][st0] }));
      }
      for (let j = 0; j < pf[8]; j++) mine.push(P({ agentId: ag, name: cname(), listed: false, status: "yes", cSaved: true, created: d(-60), history: h([0, -45], [1, -18 - j * 4]), last: d(-18 - j * 4), lastResult: "สนใจ · คุยเรื่องความต้องการแล้ว" }));
      for (let j = 0; j < pf[6]; j++) { const pp = mine[j % mine.length]; st.acts.push({ id: "dc" + ag + "_" + j, agentId: ag, prospectId: pp.id, kind: "call", result: j < pf[7] ? "ได้นัดหมาย" : cpick(["คุยแล้ว", NO_REPLY, BUSY]), date: d(-(1 + Math.floor(cr() * 85))) }); }
      mine.filter((x) => (x.history || []).length >= 3).forEach((x) => { const o = off(x, 1, -daysBetween(x.history[2].start, todayISO), "health", "บีแอลเอ แฮปปี้ เฮลธ์ พรีเมียร์", "22000", (x.history || []).length >= 4 ? "yes" : "think"); if (o.reply === "yes") x.agreed = o.id; });
    });
    // stage numbers come from each history's last live step
    st.prospects.forEach((p) => { if (p.history && p.stage === STG.PROSPECT) { const live = p.history.filter((x) => x.st < STG.ENDED); p.stage = live[live.length - 1].st; } });
    // the 5-name badge is already behind this agent, so no celebration pops up on first open
    st.badges = { a1: { shown: [5], popupDay: "", quests: [] } };
    // a2 finished the first 3 steps yesterday, so the UM sees "เริ่มต้นครบแล้ว" in the team table
  }
  function seed() {
    const r = rng(20261020);
    const pick = (a) => a[Math.floor(r() * a.length)];
    const wpick = (items, w) => { let x = r() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < items.length; i++) { x -= w[i]; if (x < 0) return items[i]; } return items[items.length - 1]; };
    const prospects = [], acts = [], events = [];
    let n = 0;
    AGENTS.forEach((ag) => {
      const count = 0; // every user starts with no names (the sample names come from the demo seed)
      for (let i = 0; i < count; i++) {
        const age = Math.floor(r() * 150);
        let stage = wpick([0, 1, 2, 3, 4], [54, 17, 13, 8, 8]);
        if (age < 12) stage = Math.min(stage, 1);
        const contacted = stage > 0 || r() < 0.55;
        const last = contacted ? iso(addDays(TODAY, -Math.floor(r() * Math.min(age + 1, stage >= 3 ? 40 : 24)))) : null;
        const lastResult = !contacted ? null : stage === 0 ? pick(["คุยแล้ว สนใจ", NO_REPLY, "คุยแล้ว สนใจ", "ไม่สนใจ"]) : ["", "พบแล้ว เก็บข้อมูลครบ", "เสนอแผนแล้ว", "ตกลง", "ตกลง"][stage];
        const p = {
          id: "p" + (++n), agentId: ag.id, name: r() < 0.7 ? (pick(NICK_PRE) + pick(NICK) + " " + pick(NICK_TAG)).trim() : pick(FIRST) + " " + pick(LAST),
          phone: pick(["081", "082", "086", "089", "091", "094", "095", "098"]) + "-" + (100 + Math.floor(r() * 900)) + "-" + (1000 + Math.floor(r() * 9000)),
          age: 24 + Math.floor(r() * 36), job: pick(JOBS), source: wpick(SOURCES, [42, 21, 16, 13, 8]),
          temp: lastResult === "ไม่สนใจ" ? "cold" : stage >= 2 ? pick(["hot", "hot", "warm"]) : pick(["hot", "warm", "warm", "cold"]),
          stage, listed: stage === 0 && lastResult !== "คุยแล้ว สนใจ", created: iso(addDays(TODAY, -age)), last, lastResult, note: ""
        };
        if (p.listed && !p.last && n % 3 === 0) p.phone = ""; // some names were saved before getting a number
        prospects.push(p);
        if (last) acts.push({ id: "x" + n, agentId: ag.id, prospectId: p.id, kind: stage > 0 ? "meet" : "call", result: lastResult, date: last });
        if (contacted && r() < 0.5) acts.push({ id: "y" + n, agentId: ag.id, prospectId: p.id, kind: "call", result: "ได้นัดหมาย", date: iso(addDays(TODAY, -Math.floor(r() * 7))) });
      }
      const mine = prospects.filter((p) => p.agentId === ag.id && p.stage >= STG.PROSPECT && p.stage <= STG.PRESENT);
      const evN = !mine.length ? 0 : 8 + Math.floor(r() * 8);
      for (let k = 0; k < evN; k++) {
        const p = pick(mine);
        const off = k < 2 ? 0 : Math.floor(r() * 30) - 10;
        const type = p.stage >= STG.ANALYZE ? "present" : pick(["meet", "meet", "call"]);
        events.push({ id: "e" + ag.id + k, agentId: ag.id, prospectId: p.id, date: iso(addDays(TODAY, off)), time: pad(9 + Math.floor(r() * 9)) + ":" + pick(["00", "30"]), type, title: EV_TYPES[type] });
      }
    });
    AGENTS.forEach((ag) => events.filter((e) => e.agentId === ag.id && e.date === todayISO && e.prospectId).sort((a, b) => a.time.localeCompare(b.time)).forEach((e, i) => { e.time = slotTime(i * 2); }));
    const st = { role: "agent", view: "all", prospects, acts, events, tasks: [], seq: n + 1, };
    S = st;
    demoSeed(st);
    ensureLines(); ensureHistory();
    ensureTasks();
    // a realistic day: some tasks done, one in progress, a few carried over from yesterday
    const yest = iso(addDays(TODAY, -1));
    AGENTS.forEach((ag, i) => {
      if (DEMO_AGENTS.includes(ag.id)) return;
      const t = S.tasks.filter((x) => x.agentId === ag.id && x.kind !== "add" && x.kind !== "social").sort((a, b) => a.time.localeCompare(b.time));
      const soc = S.tasks.find((x) => x.agentId === ag.id && x.kind === "social");
      if (soc && i % 2) { soc.status = "done"; soc.doneDate = todayISO; soc.result = "โพสต์แล้ว"; }
      t.slice(0, ag.id === "a1" ? 2 : 1 + (i % 3)).forEach((x) => { x.status = "done"; x.doneDate = todayISO; x.result = x.kind === "appt" ? "พบแล้ว เก็บข้อมูลครบ" : CALL_BACK; });
      const call = t.find((x) => x.kind === "call" && x.status !== "done");
      if (call) { call.status = "doing"; call.attempts = 1; call.result = NO_REPLY + " 1 ครั้ง"; }
      const used = new Set(S.tasks.map((x) => x.prospectId));
      const left = S.prospects.filter((p) => p.agentId === ag.id && !used.has(p.id));
      const c = left.find((p) => p.stage === STG.PROSPECT && p.lastResult !== "ไม่สนใจ");
      if (c) S.tasks.push({ id: "t" + (S.seq++), agentId: ag.id, date: yest, time: "", kind: "callback", cb: true, reason: "ขอให้ติดต่อกลับเมื่อวาน", prospectId: c.id, title: "ติดต่อกลับ " + c.name, sub: "ขอให้ติดต่อกลับเมื่อวาน", status: "todo", result: "" });
    });
    ensurePlans(); ensureLines();
    // yearly goals for the team view: a2 ahead of time, a3 behind, the UM a little behind
    if (S.plans.a2) S.plans.a2.firstStart = iso(addDays(TODAY, -1)); // demo: a2 just started a plan, so the UM sees "เริ่มใช้แผนแล้ว"
    [["a2", 600000, 520000], ["a3", 500000, 250000], ["m1", 800000, 600000]].forEach(([id, tg, act]) => { const pl = S.plans[id]; if (pl) { pl.targets.year = tg; pl.actual = pl.actual || {}; pl.actual.year = act; } });
    // V296 · plan situations: a2 has three plans (this year · Q4 · an ended first half) and counts once · a plan that starts next month · one that has ended
    const y = TODAY.getFullYear(), gmk = (id, name, target, start, end, used) => ({ id: "gs" + id + start.replace(/-/g, ""), kind: "own", name, target, start, end, used: used || "", created: used || start, bal: "" });
    const addGoals = (id, gs) => { const pl = S.plans[id]; if (!pl) return; pl.goals = (pl.goals || []).concat(gs); pl.made = pl.made || {}; pl.made[y] = (pl.made[y] || 0) + gs.length; };
    const a1x = USERS.filter((u) => u.role === "agent" && u.team === "t1" && !DEMO_AGENTS.includes(u.id)).map((u) => u.id);
    if (a1x[0]) { const pl = S.plans[a1x[0]]; if (pl) { pl.targets.year = 400000; pl.actual = pl.actual || {}; pl.actual.year = 90000; } } // behind its plan
    rollYear(); // the yearly targets become "แผนงานปี" plans first, then the extra plans are added beside them
    addGoals("a2", [gmk("a2", "เป้าไตรมาส 4", 200000, y + "-10-01", y + "-12-31", y + "-10-01"), gmk("a2", "เป้าครึ่งปีแรก", 250000, y + "-01-01", y + "-06-30", y + "-01-02")]);
    if (a1x[4]) addGoals(a1x[4], [gmk(a1x[4], "เป้าเดือนธันวาคม", 120000, iso(new Date(y, TODAY.getMonth() + 1, 1)), iso(new Date(y, TODAY.getMonth() + 2, 0)))]);
    if (a1x[1]) addGoals(a1x[1], [gmk(a1x[1], "เป้าไตรมาส 3", 150000, y + "-07-01", y + "-09-30", y + "-07-01")]);
    // demo rewards for the Admin pages: wheel prizes, gift boxes, one given, one waiting for a while, a team quest done last month
    const dd = (n) => iso(addDays(TODAY, -n)), sellers = AGENTS.filter((u) => u.role === "agent");
    S.prizes = (S.prizes || []).concat([
      { id: "zd1", agentId: "a2", at: 25, item: "heart", date: dd(20), status: "given", givenDate: dd(16), by: "adm" },
      { id: "zd2", agentId: "a3", at: 25, item: "key", date: dd(3), status: "wait" },
      { id: "zd3", agentId: sellers[5].id, at: 25, item: "heart", date: dd(12), status: "wait" },
      { id: "zd4", agentId: sellers[8].id, at: "ปิดการขายรายแรก", item: "coffee", date: dd(9), status: "given", givenDate: dd(5), by: "adm" },
      { id: "zd5", agentId: sellers[12].id, at: 50, item: "cup", date: dd(2), status: "wait" },
      { id: "zd6", agentId: sellers[20].id, at: "แผนครบเดือน", item: "key", date: dd(40), status: "given", givenDate: dd(35), by: "adm" }]);
    S.badges = S.badges || {};
    const prevMk = iso(new Date(TODAY.getFullYear(), TODAY.getMonth() - 1, 1));
    AGENTS.filter((u) => umOf(u) === "m2").forEach((u) => { const b = S.badges[u.id] || (S.badges[u.id] = { shown: [], popupDay: "", quests: [] }); b.quests = (b.quests || []).concat(["m2:" + prevMk]); });
    return st;
  }

