  /* ---------- one way to record a contact: the same questions and the same rules from cards, today's tasks, the person page and meetings ---------- */
  const STATUS_TH = { new: "ยังไม่ได้คุย", yes: "สนใจ", later: "ยังไม่สนใจ", no: "ปฏิเสธ" };
  const STATUS_CHIP = { new: "plain", yes: "ok", later: "warm", no: "hot" };
  // "not now" answers in a row; the 3rd one closes the deal. Older data has no count, so a parked person counts as 1
  const LATER_MAX = 3;
  const laterCount = (p) => p.laterCount != null ? p.laterCount : statusOf(p) === "later" ? 1 : 0;
  function statusOf(p) { return p.status || (p.lastResult === "ไม่สนใจ" ? "no" : p.listed ? "new" : p.temp === "cold" ? "later" : "yes"); }
  // counted in the sales path only while the deal is alive: not parked, not declined, not ended
  const active = (p) => !isEnded(p) && (p.listed ? statusOf(p) === "new" : statusOf(p) === "yes");
  function ensureStatus() {
    ensureCp();
    if (!S.mig168) { (S.tasks || []).forEach((t) => { if (t.status === "done") t.chained = true; }); S.mig168 = true; }
    S.prospects.forEach((p) => { if (!p.status) p.status = statusOf(p); if (OLD_RES[p.lastResult]) p.lastResult = OLD_RES[p.lastResult]; });
    // V161: "ปิดการขาย" starts when the application is keyed; an agreed deal without one stays in "เสนอขาย"
    S.mig161 = true; // V256 · "ปิดการขาย" no longer needs an application record
  }
  // what can happen next after "สนใจ", by where the person is now
  function nextOpts(p) {
    const st = p.listed ? STG.PROSPECT : p.stage;
    if (st === STG.PROSPECT) return [
      { k: "meet", t: "นัดพบ", s: "ทำความรู้จัก เก็บข้อมูล", appt: "meet", to: STG.PROSPECT },
      { k: "call", t: "คุยต่อวันอื่น", s: "เลือกวันที่", cb: "นัดคุยต่อ", to: STG.PROSPECT },
      { k: "keep", t: "ยังไม่นัด", s: "บันทึกไว้ก่อน", to: STG.PROSPECT }];
    if (st === STG.ANALYZE) return [
      { k: "present", t: "นัดเสนอแผน", s: "เลือกวันเวลา", appt: "present", to: STG.ANALYZE },
      { k: "presented", t: "เสนอแผนแล้ว", s: "ไปขั้นเสนอขาย", to: STG.PRESENT },
      { k: "call", t: "คุยต่อวันอื่น", s: "เลือกวันที่", cb: "นัดคุยต่อ", to: STG.ANALYZE }];
    if (st === STG.PRESENT) return [
      { k: "agree", t: "ผู้มุ่งหวังตกลง", s: "ไปขั้นปิดการขาย", to: STG.APPLY }, // V256 · the step is the status of the application process
      { k: "think", t: "ขอพิจารณาเพิ่ม", s: "เลือกวันติดตาม", cb: "ติดตามคำตอบหลังเสนอขาย", to: STG.PRESENT },
      { k: "again", t: "นัดคุยอีกครั้ง", s: "เลือกวันเวลา", appt: "present", to: STG.PRESENT }];
    if (st === STG.APPLY) return [
      { k: "issued", t: "ออกกรมธรรม์แล้ว", s: "ไปขั้นออกกรมธรรม์", to: STG.ISSUED },
      { k: "wait", t: "ติดตามเอกสาร", s: "เลือกวันติดตาม", cb: "ติดตามเอกสารและการอนุมัติ", to: STG.APPLY }];
    return [
      { k: "deliver", t: "นัดส่งมอบกรมธรรม์", s: "เลือกวันเวลา", appt: "deliver", to: STG.ISSUED },
      { k: "ref", t: "ขอรายชื่อแนะนำแล้ว", s: "เพิ่มรายชื่อที่ได้ทีหลัง", to: STG.ISSUED },
      { k: "keep", t: "ดูแลต่อเนื่อง", s: "บันทึกการคุย", to: STG.ISSUED }];
  }
  // V284 · a meeting with an appointment starts with "ได้พบตามนัดไหม?" (the same 4 answers from the calendar, the home list and the customer page)
  const hasEv = (task) => !!(task && task.kind === "appt" && task.eventId && S.events.some((e) => e.id === task.eventId));
  function newCf(p, task, meet, mode) { return { p, task: task || null, meet: !!meet, metq: !!meet && hasEv(task), mode, step: meet ? (hasEv(task) ? "metq" : "talk") : "reach", nx: "", picks: [], chance: p.chance || "", note: tcDraft.get("cf:" + p.id), topics: [], res: "" }; }
  // V274 · the note on the record page is kept while it is typed, so moving away, refreshing or going back never loses it
  document.addEventListener("input", (e) => { if (e.target.id !== "cfNote") return; const cf = e.target.closest("#cfDlg") ? cfDlg : cfPage; if (!cf) return; cf.note = e.target.value; tcDraft.set("cf:" + cf.p.id, e.target.value); });
  // V245 · the record page's big choices use the shared action button: colour from what the choice means, an icon per choice
  const CV_TONE = { go: "go", wait: "later", no: "no" };
  const CV_ICO = { talked: "chat", busy: "clock", callback: "phone", noanswer: "noreply", yes: "check", later: "pause", no: "x", meet: "cal", analyzed: "plan", call: "phone", keep: "keep",
    metyes: "meet", metmove: "cal", metno: "clock", metcancel: "x", present: "cal", presented: "plan", agree: "check", think: "clock", again: "cal", issued: "doc", wait: "clock", deliver: "cal", ref: "userplus" };
  // V287 · the record page shows where the agent is: "ข้อ 2 จาก 4"
  const wzProg = (i, n) => '<div class="wz-prog" role="img" aria-label="ข้อ ' + (i + 1) + " จาก " + n + '">' + Array.from({ length: n }, (_, j) => "<i" + (j <= i ? ' class="d"' : "") + "></i>").join("") + "<span>ข้อ " + (i + 1) + " จาก " + n + "</span></div>";
  // V287 · after "พบแล้ว · สนใจ" at the prospect step, the needs questions (part 2 of the customer details) are asked right here
  const needsAsk = (cf) => cf.meet && !cf.present && !cf.p.listed && !isEnded(cf.p) && cf.p.stage === STG.PROSPECT;
  function cfProg(cf) {
    let s = [];
    if (cf.meet) { if (cf.metq) s.push("metq"); if (!(cf.present && cf.step === "yes")) { s.push("talk"); if (cf.didNeeds || needsAsk(cf)) s.push("needs"); } }
    else if (!cf.journey) s.push("reach", "talk");
    s.push(["later", "no", "callback", "busy"].includes(cf.step) ? cf.step : "yes");
    if (!cf.meet && !cf.journey && (cf.step === "callback" || cf.step === "busy")) s = ["reach", cf.step];
    if (s.length < 2) return "";
    return wzProg(Math.max(0, s.indexOf(cf.step)), s.length);
  }
  function cfHtml(cf) { return cfProg(cf) + cfBody(cf); }
  function cfBody(cf) {
    const p = cf.p, big = (k, cls, title, sub, on) => axBtn({ tone: CV_TONE[cls] || "info", icon: CV_ICO[k.replace(/^nx:/, "")], t: title, sub, attrs: ' data-cf="' + k + '"', pressed: on });
    const back = (to) => '<button class="btn sm ghost" type="button" data-cf="go:' + to + '">ย้อนกลับ</button>';
    const tmr = iso(addDays(TODAY, 1));
    const dateIn = (lbl) => '<div class="cf-when"><label class="lbl" for="cfDate">' + lbl + '</label><input type="date" id="cfDate" value="' + tmr + '" min="' + todayISO + '"></div>';
    const note = noteField("cfNote", cf.note, { ph: "เช่น สะดวกคุยช่วงเย็น" });
    const chips = (list) => '<div class="pf-chips">' + list.map((x) => '<button type="button" class="pf-chip" data-cfpick="' + esc(x) + '" aria-pressed="' + cf.picks.includes(x) + '">' + x + "</button>").join("") + "</div>";
    if (cf.step === "reach") return '<p class="cv-q">ผลการติดต่อ</p><div class="ax-bar ax-four">' + big("talked", "go", "ได้พูดคุยแล้ว", "พูดพูดคุยเรียบร้อย") + big("busy", "", BUSY, "เลือกวันติดต่อใหม่") + big("callback", "", CALL_BACK, "เลือกวันที่") + big("noanswer", "", NO_REPLY, 'ไม่รับสาย หรือ<span class="nw">ไม่ตอบแชท</span>') + "</div>";
    if (cf.step === "callback" || cf.step === "busy") return '<p class="cv-q">' + (cf.step === "busy" ? "สะดวกคุยวันไหน?" : "ให้ติดต่อกลับวันไหน?") + "</p>" + dateIn("วันที่ติดตามครั้งต่อไป") + '<div class="step-nav">' + back("reach") + '<button class="btn primary" type="button" data-cf="save:' + cf.step + '">บันทึก</button></div>';
    if (cf.step === "metq") return '<p class="cv-q">ได้พบตามนัดไหม?</p><div class="ax-bar ax-four">' + big("metyes", "go", "พบแล้ว", "บันทึกผลการพบ") + big("metmove", "", "เลื่อนนัด", "เลือกวันเวลาใหม่") + big("metno", "wait", "ไม่ได้พบ", "ระบบเตือนให้ทักนัดใหม่") + big("metcancel", "no", "ยกเลิกนัด", "ไม่ต้องนัดใหม่") + "</div>";
    if (cf.step === "needs") {
      const keys = KNOW_GROUPS[1][2], n = knowCount(p, keys), done = p.stage >= STG.ANALYZE;
      return '<p class="cv-q">ได้คุยเรื่องความต้องการไหม?</p><p class="muted cf-needs-h">ตอบ ' + NEEDS_MIN + " ข้อขึ้นไป ชื่อนี้จะเข้าสู่ขั้นวิเคราะห์ข้อมูล · ยังไม่ได้คุยกดข้ามได้</p>" +
        '<div class="cf-needs">' + keys.map((k) => knowField(p, k)).join("") + "</div>" +
        '<p class="cf-needs-st' + (done ? " ok" : "") + '" role="status">' + (done ? "ครบ " + n + " ข้อ · " + esc(pName(p)) + " เข้าสู่ขั้นวิเคราะห์ข้อมูลแล้ว" : "ตอบแล้ว " + n + " ข้อ · อีก " + Math.max(0, NEEDS_MIN - n) + " ข้อจะไปขั้นวิเคราะห์ข้อมูล") + "</p>" +
        '<div class="step-nav">' + back("talk") + '<button class="btn primary" type="button" data-cf="go:yes">' + (n ? "ถัดไป" : "ข้าม ›") + "</button></div>";
    }
    if (cf.step === "talk") return (cf.meet ? "" : noteField("cfNote", cf.note, { label: "คุยเรื่องอะไรกันบ้าง", ph: "เช่น ลูกกำลังจะเข้ามหาวิทยาลัย สะดวกคุยช่วงเย็น" })) +
      '<p class="cv-q">' + (cf.meet ? "ผลการพบเป็นอย่างไร?" : "สนใจไหม?") + '</p><div class="ax-bar">' + big("later", "wait", "ยังไม่สนใจตอนนี้", laterCount(p) + 1 >= LATER_MAX ? "ครั้งที่ " + LATER_MAX + " · ย้ายไปปฏิเสธ" : "ครั้งที่ " + (laterCount(p) + 1) + " จาก " + LATER_MAX + " · ติดต่อใหม่เดือนหน้า") + big("no", "no", "ปฏิเสธ", "ปิดโอกาสการขาย") + big("yes", "go", "สนใจ", p.listed ? "เปลี่ยนเป็นผู้มุ่งหวัง" : "เลือกขั้นถัดไป") + "</div>" + (cf.meet ? (cf.metq ? back("metq") : "") : back("reach"));
    if (cf.step === "yes" && cf.present) // V244 · the presentation page: only the plans offered, then save (the stage moves on save)
      return '<p class="muted pr-hint">บันทึกแล้วจะไปขั้น <b>เสนอขาย</b> และระบบตั้งภารกิจติดตามคำตอบให้</p>' + offerFields(cf) + note +
        '<div class="kn-bla pr-bla"><div><b>ใบเสนอขาย</b><span class="muted">ทำในระบบ BLA Easy Click</span></div><button class="btn" type="button" data-act="bla" data-id="' + p.id + '">ออกใบเสนอขาย ↗</button></div>' +
        '<div class="step-nav gt-foot">' + (cf.metq ? back("metq") : "") + '<button class="btn primary" type="button" data-cf="save:yes">บันทึก</button></div>' + (cf.metq ? "" :
        '<button type="button" class="linkbtn tc-meet" data-act="bookPresent" data-id="' + p.id + '">ยังไม่ได้เสนอขาย? นัดเสนอแผน</button>');
    if (cf.step === "yes") {
      // a name that just became interested: no "next step" to pick, it simply becomes a prospect
      const firstYes = false; // V287 · after the first "สนใจ" the next step is picked here too (no second question on the person page)
      const opts = nextOpts(p), o = opts.find((x) => x.k === cf.nx);
      const when = !o ? "" : o.appt ? '<div class="cf-when two"><div><label class="lbl" for="cfDate">วันที่นัด</label><input type="date" id="cfDate" value="' + tmr + '" min="' + todayISO + '"></div><div><label class="lbl" for="cfTime">เวลา</label><input type="time" id="cfTime" value="10:00"></div></div>' : o.cb ? dateIn(o.k === "call" ? "คุยต่อวันที่" : "ติดตามวันที่") : "";
      const minor = (p.listed || p.stage === STG.PROSPECT) && !firstYes ? opts.filter((x) => x.k === "keep") : [];
      const majorOpts = opts.filter((x) => !minor.includes(x));
      const minorHtml = minor.length ? '<div class="cf-minor">' + minor.map((x) => '<button type="button" class="linkbtn cf-minor-b" data-cf="nx:' + x.k + '" aria-pressed="' + (cf.nx === x.k) + '">' + x.t + "</button>").join("") + "</div>" : "";
      const extra = (p.listed || p.stage === STG.PROSPECT) ? '<details class="cf-more" open><summary>เพิ่มบันทึก <small>ไม่บังคับ · สนใจเรื่องไหน' + (!cf.meet ? " · โอกาสเข้าพบ" : "") + " · โน้ต</small></summary>" : "";
      return (firstYes ? "" : '<p class="cv-q">ขั้นถัดไป</p><div class="ax-bar cf-next">' + majorOpts.map((x) => big("nx:" + x.k, x.to > (p.listed ? -1 : p.stage) && !x.appt && !x.cb && x.k !== "keep" && x.k !== "ref" ? "go" : "", (cf.meet && x.k === "meet" ? "นัดพบอีกครั้ง" : x.k === "present" ? "นัดเสนอแผน" : x.t).replace("ความต้องการ", '<span class="nw">ความต้องการ</span>'), x.s, cf.nx === x.k)).join("") + "</div>" + minorHtml + when) + extra +
        (cf.nx === "presented" || cf.nx === "again" ? offerFields(cf) : cf.nx === "agree" ? pickOffer(cf, "ตกลงแผนไหน") : cf.nx === "issued" ? policyFields(cf) : "") +
        ((p.listed || p.stage === STG.PROSPECT) ? '<p class="cv-q cf-sub">สนใจเรื่องไหน? <small>ไม่บังคับ · เลือกได้หลายข้อ</small></p>' + chips(INTERESTS) : "") +
        ((p.listed || p.stage === STG.PROSPECT) && !cf.meet ? '<p class="cv-q cf-sub">โอกาสเข้าพบ <small>ไม่บังคับ · แตะซ้ำเพื่อยกเลิก</small></p><div class="pf-chips">' + Object.keys(CHANCE).map((k) => '<button type="button" class="pf-chip" data-cfchance="' + k + '" aria-pressed="' + (cf.chance === k) + '">' + CHANCE[k] + "</button>").join("") + "</div>" : "") + (extra ? note + "</details>" : note) +
        '<div class="step-nav">' + (cf.didNeeds ? back("needs") : cf.journey ? "" : back("talk")) + '<button class="btn primary" type="button" data-cf="save:yes"' + (o ? "" : " disabled") + ">บันทึก</button></div>";
    }
    if (cf.step === "later") {
      const n = laterCount(p) + 1, last = n >= LATER_MAX;
      return '<div class="ct-confirm"><b>' + (last ? "ยังไม่สนใจครบ " + LATER_MAX + " ครั้งแล้ว" : "ยังไม่สนใจ ครั้งที่ " + n + " จาก " + LATER_MAX) + "</b><span>" +
        (last ? "ระบบจะย้าย " + esc(pName(p)) + " ไปที่กล่องปฏิเสธ และไม่แนะนำให้ติดต่ออีก" : "ระบบจะสร้างภารกิจให้ติดต่อใหม่ " + thDate(iso(addDays(TODAY, 30)), { day: "numeric", month: "short", year: "numeric" }) + (n === LATER_MAX - 1 ? " · ถ้าครั้งหน้ายังไม่สนใจ จะย้ายไปปฏิเสธ" : "")) + "</span></div>" + note +
        '<div class="step-nav">' + back("talk") + '<button class="btn ' + (last ? "danger" : "primary") + '" type="button" data-cf="save:later:1">' + (last ? "บันทึกว่าปฏิเสธ" : "บันทึก") + "</button></div>";
    }
    if (cf.step === "no") return '<p class="cv-q">เหตุผล <small>ไม่บังคับ</small></p>' + chips(DECLINE) + note + '<div class="step-nav">' + back("talk") + '<button class="btn danger" type="button" data-cf="save:no">บันทึกว่าปฏิเสธ</button></div>';
    return "";
  }
  // the rules: one place decides the stage, the status and what is created next
  function recordContact(p, r, task) {
    const stg0 = p.listed ? "L" : isEnded(p) ? STG.ENDED : p.stage;
    let label, kind = r.journey ? "step" : r.meet ? "meet" : "call";
    if (r.reach === "talked" && r.out === "later") { p.laterCount = laterCount(p) + 1; if (p.laterCount >= LATER_MAX) { r.out = "no"; r.picks = ["ยังไม่สนใจครบ " + LATER_MAX + " ครั้ง"]; } }
    // a new "not now" or a refusal replaces any "contact again" reminder still waiting for this person
    if (r.reach === "talked" && (r.out === "later" || r.out === "no")) for (let i = S.tasks.length - 1; i >= 0; i--) { const x = S.tasks[i]; if (x.prospectId === p.id && x.status !== "done" && x.date > todayISO && x.reason === "ครบกำหนดติดต่อใหม่") S.tasks.splice(i, 1); }
    if (r.reach === "noanswer") { label = NO_REPLY; p.noAnswer = (p.noAnswer || 0) + 1; }
    else if (r.reach === "callback") { label = CALL_BACK; addCallback(p, r.date, "ขอให้ติดต่อกลับวันนี้"); }
    else if (r.reach === "busy") { label = BUSY; addCallback(p, r.date, "ครั้งก่อนไม่สะดวกคุย · ติดต่อใหม่วันนี้"); }
    else if (r.out === "yes") {
      const o = nextOpts(p).find((x) => x.k === r.nx);
      if (p.listed) { promote(p); r.first = r.nx === "keep"; }
      if (isEnded(p)) p.history.push({ st: p.stage, start: todayISO });
      p.status = "yes"; p.snoozeUntil = ""; p.laterCount = 0; if (p.temp === "cold") p.temp = "warm";
      if (r.picks.length) { const pr = prof(p); pr.interests = Array.from(new Set((pr.interests || []).concat(r.picks))); p.temp = "hot"; }
      if (o.to > p.stage) setStage(p, o.to, "บันทึกการติดต่อ");
      if (o.appt && !r.noAppt) { // V332 · r.noAppt: the new presentation form records a later round without booking a meeting
        const ev = { id: nid("e"), agentId: p.agentId, prospectId: p.id, date: r.date, time: r.time, type: o.appt, title: EV_TYPES[o.appt] };
        S.events.push(ev);
        // a meeting booked for today shows up in today's tasks right away
        if (ev.date === todayISO) S.tasks.push({ id: nid("t"), agentId: p.agentId, date: todayISO, time: ev.time, kind: "appt", eventId: ev.id, prospectId: p.id, title: "ไปพบตามนัด " + p.name, sub: ev.title, status: "todo", result: "" });
      }
      if (o.cb) addCallback(p, r.date, o.cb);
      let extra = "";
      if (r.offers && r.offers.length && (r.nx === "presented" || r.nx === "again")) {
        const round = roundsOf(p) + 1;
        r.offers.forEach((x) => offersOf(p).push({ id: nid("o"), round, date: todayISO, cat: x.cat, plan: x.plan, premium: x.premium, sum: x.sum || "", reply: x.reply || "think", why: (r.why || []).slice(), ...(x.pcat ? { pcat: x.pcat } : {}), ...(x.from ? { from: x.from } : {}), ...(x.cover ? { cover: x.cover } : {}), ...(x.riders ? { riders: x.riders.slice() } : {}), ...(x.cov ? { cov: Object.assign({}, x.cov) } : {}), ...(x.alt ? { alt: true } : {}) })); // V364 · alt: a plan offered beside the one agreed (shown "ไม่ได้เลือก") // V336 · pcat: the product category of the new presentation form
        extra = " · " + r.offers.map((x) => (x.plan || catName(x.cat)) + (x.premium ? " " + baht0(x.premium) + "/ปี" : "") + " (" + (x.alt ? "ไม่ได้เลือก" : REPLY[x.reply || "think"][0]) + ")").join(", ");
        if (r.offers.some((x) => x.reply === "yes") && p.stage < STG.APPLY && !r.holdApply) setStage(p, STG.APPLY, "ลูกค้าตกลง"); // V256 · V332 r.holdApply: the name stays at เสนอขาย until the quotation number is in
        if (r.offers.some((x) => x.reply === "yes")) p.agreed = offersOf(p).filter((x) => x.round === round && x.reply === "yes")[0].id;
        else if ((r.nx === "presented" || r.sj) && r.offers.some((x) => x.reply === "think" || x.reply === "adjust")) addCallback(p, iso(addDays(TODAY, 3)), "ติดตามคำตอบหลังเสนอขาย");
      }
      if (r.nx === "agree" && r.pick) { const x = offersOf(p).find((y) => y.id === r.pick); if (x) { x.reply = "yes"; p.agreed = x.id; extra = " · " + (x.plan || catName(x.cat)); } }
      if (r.nx === "issued" && r.policy) {
        const x = offersOf(p).find((y) => y.id === r.pick) || {};
        const pol = { offerId: x.id || "", cat: x.cat || "", plan: r.policy.plan || x.plan || "", premium: r.policy.premium || x.premium || "", mode: r.policy.mode, issuedAt: todayISO, deliverAt: r.policy.deliverAt };
        (p.policies = p.policies || []).push(pol);
        const ap = appsOf(p).find((y) => y.offerId === pol.offerId && !["issued", "delivered", "declined"].includes(y.status)); if (ap) { ap.status = "issued"; ap.upd = stamp(); pol.appId = ap.id; } // V249
        S.events.push({ id: nid("e"), agentId: p.agentId, prospectId: p.id, date: pol.deliverAt, time: "10:00", type: "deliver", title: EV_TYPES.deliver });
        addCallback(p, iso(addDays(parse(pol.deliverAt), 1)), "ขอรายชื่อแนะนำต่อหลังส่งมอบกรมธรรม์");
        extra = " · " + (pol.plan || catName(pol.cat)) + (pol.premium ? " " + baht0(pol.premium) + "/ปี" : "");
      }
      if (r.early) { p.chance = r.chance; if (r.chance) extra += " · โอกาสเข้าพบ" + CHANCE[r.chance]; }
      label = "สนใจ · " + (r.first ? "เปลี่ยนเป็นผู้มุ่งหวัง" : o.t) + extra + (r.picks.length ? " (" + r.picks.join(", ") + ")" : "");
    } else if (r.out === "later") {
      const until = iso(addDays(TODAY, r.months * 30));
      p.status = "later"; p.temp = "cold"; p.snoozeUntil = until; addCallback(p, until, "ครบกำหนดติดต่อใหม่");
      label = "ยังไม่สนใจตอนนี้ ครั้งที่ " + p.laterCount + " จาก " + LATER_MAX + " (ติดต่อใหม่ " + thDate(until, { day: "numeric", month: "short" }) + ")";
    } else {
      p.status = "no"; p.temp = "cold"; p.declined = r.picks.slice(); p.snoozeUntil = "";
      if (!p.listed && !isEnded(p)) { p.history = p.history || []; p.history.push({ st: STG.ENDED, start: todayISO }); }
      label = "ปฏิเสธ" + (r.picks.length ? " (" + r.picks.join(", ") + ")" : "");
    }
    const result = r.reach === "noanswer" || r.reach === "callback" || r.reach === "busy" ? label : r.out === "no" ? "ไม่สนใจ" : r.out === "later" ? "ยังไม่สนใจตอนนี้" : label;
    if (r.reach !== "noanswer") p.noAnswer = 0;
    S.acts.push({ id: nid("a"), agentId: p.agentId, prospectId: p.id, kind, code: r.reach && r.reach !== "talked" ? r.reach : r.out === "yes" ? r.nx || "yes" : r.out || "", result: label, note: cleanNote(r.note), stg: stg0, date: todayISO });
    p.last = todayISO; p.lastResult = result;
    const t = task || S.tasks.find((x) => x.prospectId === p.id && x.date <= todayISO && x.status !== "done" && (CALLS.includes(x.kind) || x.kind === "appt"));
    if (t) {
      if (r.reach === "noanswer") { t.attempts = (t.attempts || 0) + 1; t.status = "done"; t.doneDate = todayISO; t.result = NO_REPLY + " " + t.attempts + " ครั้ง"; }
      else { t.status = "done"; t.result = label; t.doneDate = todayISO; }
    }
    return label;
  }
  // a tap inside either form: move between steps, pick options, or save
  function cfTap(cf, el) {
    if (el.dataset.cfchance != null) { cf.chance = cf.chance === el.dataset.cfchance ? "" : el.dataset.cfchance; return "draw"; }
    if (el.dataset.cfpick != null) { const v = el.dataset.cfpick, i = cf.picks.indexOf(v); i >= 0 ? cf.picks.splice(i, 1) : cf.picks.push(v); return "draw"; }
    const k = el.dataset.cf;
    if (k.startsWith("go:")) { cf.step = k.slice(3); cf.nx = ""; if (cf.step !== "yes" && cf.step !== "no") cf.picks = []; return "draw"; }
    if (k === "talked") { cf.step = "talk"; return "draw"; }
    if (k === "metyes") { // V287 · a presentation appointment at the analysis step goes straight to the plans that were presented
      const ev = cf.task && S.events.find((x) => x.id === cf.task.eventId);
      if (ev && ev.type === "present" && cf.p.stage === STG.ANALYZE) { cf.step = "yes"; cf.present = true; cf.nx = "presented"; return "draw"; }
      cf.step = "talk"; return "draw"; }
    if (k === "metmove" || k === "metno" || k === "metcancel") { // V284 · the same outcome wherever the meeting is recorded from
      const tk = cf.task, ev = tk && S.events.find((x) => x.id === tk.eventId); if (!ev) return;
      if (cf === cfDlg) { cfDlg = null; dlg.close(); } else if (current === "greet") leaveGreet(); else { cfPage = newCf(cf.p, null, false, "page"); personFresh = false; }
      return k === "metmove" ? dlgEvEdit(ev) : k === "metcancel" ? evCancel(ev) : evNoShow(ev);
    }
    if (k === "callback" || k === "busy") { cf.step = k; return "draw"; }
    if (k === "yes" || k === "later" || k === "no") { const n = $("#cfNote"); if (n && cf.step === "talk") cf.note = n.value; cf.step = k; cf.picks = []; cf.nx = ""; if (k === "yes" && needsAsk(cf)) { cf.step = "needs"; cf.didNeeds = true; personId = cf.p.id; } return "draw"; }
    if (k.startsWith("nx:")) { cf.nx = k.slice(3); return "draw"; }
    const box = el.closest(".cf"), val = (sel) => { const x = box.querySelector(sel); return x ? x.value : ""; };
    const r = { meet: cf.meet, reach: "talked", out: "", nx: cf.nx, picks: cf.picks.slice(), note: (box.querySelector("#cfNote") ? val("#cfNote") : cf.note || "").trim(), date: val("#cfDate") || iso(addDays(TODAY, 1)), time: val("#cfTime") || "10:00", months: 0,
      offers: (cf.offers || []).filter((o) => o.cat || o.plan || o.premium), why: (cf.why || []).slice(), pick: cf.pick || "", chance: cf.chance || "", early: !cf.meet && (cf.p.listed || cf.p.stage === STG.PROSPECT), policy: cf.nx === "issued" ? { plan: val("#poPlan").trim(), premium: val("#poPrem").replace(/[^\d]/g, ""), mode: cf.mode || "y", deliverAt: val("#poDel") || iso(addDays(TODAY, 7)) } : null };
    r.journey = !!cf.journey;
    if (k === "noanswer") r.reach = "noanswer";

    else if (k === "save:callback") r.reach = "callback";
    else if (k === "save:busy") r.reach = "busy";
    else if (k === "save:yes") r.out = "yes";
    else if (k.startsWith("save:later:")) { r.out = "later"; r.months = +k.split(":")[2]; }
    else if (k === "save:no") r.out = "no";
    else return "";
    const st0 = cf.p.listed ? -1 : cf.p.stage;
    recordContact(cf.p, r, cf.task);
    tcDraft.set("cf:" + cf.p.id, "");
    const msg = r.reach === "callback" || r.reach === "busy" ? "บันทึกแล้ว · เตือนให้ติดต่อ " + thDate(r.date, { weekday: "short", day: "numeric", month: "short" }) : r.meet ? "บันทึกผลการพบเรียบร้อยแล้ว" : "บันทึกการติดต่อเรียบร้อยแล้ว"; // V226 · short toasts
    const cheer = cheerLine(st0, cf.p, r);
    return { msg: msg + (cheer ? "\n" + cheer : "") };
  }
  let cfDlg = null, cfPage = null;
  function dlgLog(p, task, meet) {
    if (!p) return;
    if (isClient(p) && !masked(p)) return dlgAfter(p, task);
    if (masked(p)) { toast("บันทึกได้เฉพาะตัวแทนเจ้าของรายชื่อ"); return; }
    return openRec(p, task, "cf", { meet }); // V226 · no pop-up: the record page
  }
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-cf],[data-cfpick],[data-cfchance],[data-ofcat],[data-ofrep],[data-ofadd],[data-ofpick],[data-pomode],[data-ofwhy]"); if (!el) return;
    const inDlg = !!el.closest("#cfDlg"), cf = inDlg ? cfDlg : cfPage; if (!cf) return;
    // V226 · closing the sale from a meeting result is confirmed first, like everywhere else (reasons were picked on the page already)
    if (el.dataset.cf === "save:no" && !el.dataset.ok) { const n = $("#cfNote"), keepNote = n ? n.value : ""; return confirmDecline(() => { const b = document.querySelector('#cfPage [data-cf="save:no"], #cfDlg [data-cf="save:no"]'); if (!b) return false; const n2 = $("#cfNote"); if (n2) n2.value = keepNote; b.dataset.ok = "1"; b.click(); }, true); }
    const fbox = el.closest(".cf"); if (fbox && cf.offers) readOffers(cf, fbox);
    if (el.dataset.cf === "save:yes" && cf.present && !(cf.offers || []).some((o) => String(o.plan || "").trim() || +String(o.premium || "").replace(/[^0-9]/g, ""))) return toast("ใส่ชื่อแบบประกันหรือเบี้ยอย่างน้อย 1 แผน", true);
    let res;
    if (el.dataset.ofcat || el.dataset.ofrep) { const i = +el.closest("[data-ofi]").dataset.ofi, o = cf.offers[i]; if (el.dataset.ofcat) o.cat = el.dataset.ofcat; else o.reply = el.dataset.ofrep; res = "draw"; }
    else if (el.dataset.ofadd) { cf.offers.push({ cat: "", plan: "", premium: "", sum: "", reply: "" }); res = "draw"; }
    else if (el.dataset.ofwhy) { const w = cf.why || (cf.why = []), v = el.dataset.ofwhy, i = w.indexOf(v); i >= 0 ? w.splice(i, 1) : w.push(v); res = "draw"; }
    else if (el.dataset.ofpick) { cf.pick = el.dataset.ofpick; const o = offersOf(cf.p).find((x) => x.id === cf.pick); if (o) { cf.poPlan = o.plan; cf.poPrem = o.premium; } res = "draw"; }
    else if (el.dataset.pomode) { cf.mode = el.dataset.pomode; res = "draw"; }
    else res = cfTap(cf, el);
    if (res === "draw" && $("#poPlan") && !el.dataset.ofpick) { cf.poPlan = $("#poPlan").value; cf.poPrem = $("#poPrem").value; }
    if (res === "draw") { const box = $(inDlg ? "#cfDlg" : "#cfPage"); const keep = { note: ($("#cfNote") || {}).value, date: ($("#cfDate") || {}).value, time: ($("#cfTime") || {}).value }; box.innerHTML = cfHtml(cf); if (cf.poPlan != null && $("#poPlan")) { $("#poPlan").value = cf.poPlan; $("#poPrem").value = cf.poPrem || ""; } if (keep.note && $("#cfNote")) $("#cfNote").value = keep.note; if (keep.date && $("#cfDate")) $("#cfDate").value = keep.date; if (keep.time && $("#cfTime")) $("#cfTime").value = keep.time; return; }
    if (!res) return;
    const askNeeds = false; // the person page's "รู้จักผู้มุ่งหวังมากขึ้น" replaces the old needs helper
    if (inDlg) { cfDlg = null; save(); dlg.close(); render(); }
    else if (current === "greet") { save(); leaveGreet(); }
    else { cfPage = newCf(cf.p, null, false, "page"); personFresh = false; save(); render(); if (fromTask) window.scrollTo({ top: 0, behavior: "smooth" }); }
    toast(res.msg);
    // finished gathering information: open the needs helper right away
    if (askNeeds) setTimeout(() => dlgNeeds(cf.p), 50);
  });

