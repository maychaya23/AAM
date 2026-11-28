  /* ---------- V168 · Next Best Action: when a task is done, the system decides the next step and when to do it ----------
     Rules (change them here): an appointment or a date the customer gave always wins → "ตามนัด"; a step the agent can do right after
     the last one → a new task today; a contact that needs time → a reminder on the next work day (it shows on that day and in the calendar);
     not interested / declined / ended / parked after no replies → nothing. A step is never created twice. */
  const NBA_NOW = { info: "วิเคราะห์ความต้องการ", analyzed: "กรอกส่วนที่ 2 ของข้อมูลผู้มุ่งหวัง แล้วไปขั้นวิเคราะห์ข้อมูล", meet: "นัดพบ", app: "ปิดการขาย", deliver: "นัดส่งมอบกรมธรรม์", present: "นัดเสนอขาย" };
  const NBA_LATER = { touch: "ติดต่ออีกครั้ง", retry: "ลองทักอีกครั้ง", know: "ทำความรู้จักมากขึ้น", first: "ทักทายครั้งแรก", docs: "ติดตามเอกสาร", offer: "ติดตามข้อเสนอ" };
  function nextPlan(p) {
    if (!p || isEnded(p) || ["later", "no"].includes(statusOf(p))) return { when: "none" };
    const ev = S.events.filter((e) => e.prospectId === p.id && e.date >= todayISO).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
    if (ev) return { when: "sched", date: ev.date, label: evLabel(ev) + " " + ev.time + " น." };
    const open = S.tasks.filter((t) => t.prospectId === p.id && t.status !== "done" && t.date >= todayISO).sort((a, b) => a.date.localeCompare(b.date))[0];
    if (open) return open.date > todayISO ? { when: "sched", date: open.date, label: open.kind === "callback" ? (/^ระบบแนะนำ · /.test(open.reason || "") ? open.reason.replace(/^ระบบแนะนำ · /, "") : "ติดต่อตามวันที่นัดไว้") : taskInfo(open).label } : { when: "none" };
    let key = "";
    if (p.listed) { const r = nextRec(p); if (r.park) return { when: "none" }; key = r.key; }
    else if (isClient(p)) { const pol = polLast(p); key = pol && !pol.delivered ? "deliver" : ""; }
    else { key = stepKey(p).key; if (key === "touch" && p.stage === STG.PRESENT) key = "offer"; if (!key && p.stage === STG.ANALYZE) key = "present"; }
    if (NBA_NOW[key]) {
      // the same "do it now" step once a day; after that it waits for the next work day
      const again = S.tasks.some((t) => t.prospectId === p.id && t.kind === "next" && t.step === key && t.date === todayISO);
      return again ? { when: "later", key, label: NBA_NOW[key], date: nextWorkDay(p.agentId) } : { when: "now", key, label: NBA_NOW[key] };
    }
    if (NBA_LATER[key]) return { when: "later", key, label: NBA_LATER[key], date: nextWorkDay(p.agentId) };
    return { when: "none" };
  }
  // a "do it now" task is done once something new is recorded for that person (a contact, a stage, customer details, an application, a meeting)
  const nbaBase = (p) => [S.acts.filter((a) => a.prospectId === p.id).length, p.stage, knowCount(p), (p.apps || []).length, S.events.filter((e) => e.prospectId === p.id).length, (p.policies || []).filter((x) => x.delivered).length].join("|");
  let nbaMsg = "";
  function chainTasks() {
    if (S.role !== "agent") return;
    let changed = false; const msgs = [];
    // V242 · "ชวนคุยเพิ่มเติม / เตรียมก่อนนัด" is done once a contact or meeting is recorded for that prospect today
    S.tasks.forEach((t) => {
      if (t.status === "done" || !PROSPECT_TASKS.includes(t.kind) || t.date > todayISO || !t.prospectId) return;
      const p = findP(t.prospectId); if (!p || p.listed) return;
      if (S.acts.some((a) => a.prospectId === p.id && (a.kind === "call" || a.kind === "meet") && a.date === todayISO && (!t.openedAt || (a.at || "") >= t.openedAt))) { t.status = "done"; t.doneDate = todayISO; t.result = t.result || "บันทึกแล้ว"; changed = true; }
    });
    S.tasks.forEach((t) => {
      if (t.kind === "next" && t.status !== "done") { const p = findP(t.prospectId); if (p && t.base !== nbaBase(p)) { t.status = "done"; t.doneDate = todayISO; t.result = "ทำแล้ว"; changed = true; } }
    });
    S.tasks.slice().forEach((t) => {
      if (t.status !== "done" || t.chained || !t.prospectId || t.doneDate !== todayISO) return;
      t.chained = true; changed = true;
      const p = findP(t.prospectId); if (!p) return; const np = nextPlan(p);
      const when = (d) => (d === iso(addDays(TODAY, 1)) ? "พรุ่งนี้" : thDate(d, { weekday: "short", day: "numeric", month: "short" }));
      if (np.when === "now") { S.tasks.push({ id: nid("t"), agentId: p.agentId, date: todayISO, time: "", kind: "next", step: np.key, title: np.label + " · " + p.name, sub: np.label, reason: "ต่อจากภารกิจที่เพิ่งทำ", prospectId: p.id, status: "todo", result: "", base: nbaBase(p) }); msgs.push("ถัดไป: " + np.label + " · ทำต่อได้เลยวันนี้"); nbaNote(t, p, np.label + " · ทำต่อได้เลยวันนี้"); }
      else if (np.when === "later") { addCallback(p, np.date, "ระบบแนะนำ · " + np.label); msgs.push("ถัดไป: " + np.label + " · " + when(np.date)); nbaNote(t, p, np.label + " · " + when(np.date)); }
      else if (np.when === "sched") { msgs.push("ถัดไป: " + np.label + " · " + when(np.date)); nbaNote(t, p, np.label + " · " + when(np.date)); }
    });
    if (changed) save();
    if (msgs.length) nbaMsg = msgs[msgs.length - 1];
  }
  // the step the system chose is written on the task and on the last contact, so it shows on the person's page and in the history
  function nbaNote(t, p, txt) {
    t.nextNote = txt;
    const a = S.acts.filter((x) => x.prospectId === p.id && (x.kind === "call" || x.kind === "meet") && x.date === todayISO).slice(-1)[0];
    if (a && !a.next) a.next = txt;
  }
  /* V242 · one Next Action for a prospect at "ผู้มุ่งหวัง" (stage 0), used by the list card and today's tasks alike:
     no reply / busy / never reached → the contact page; already talked → "ชวนคุยเพิ่มเติม" on the prospect page;
     a meeting booked for a later day → "เตรียมก่อนนัด" on the prospect page (today's meeting keeps "บันทึกผลการพบ") */
  const PROSPECT_TASKS = ["call", "follow", "callback"];
  function prospectAct(p) {
    if (!p || p.listed || isClient(p) || isEnded(p) || p.stage !== STG.PROSPECT || ["later", "no"].includes(statusOf(p))) return null;
    if (stepKey(p).key === "touch" || !touches(p).length) return { label: !touches(p).length ? "ติดต่อครั้งแรก" : (p.noAnswer || 0) > 0 ? "ลองทักอีกครั้ง" : "ติดต่ออีกครั้ง", page: "rec" };
    const ev = S.events.filter((e) => e.prospectId === p.id && e.date > todayISO).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
    if (ev) return { label: "เตรียมก่อนนัด", page: "person", ev };
    return { label: "ชวนคุยเพิ่มเติม", page: "person" };
  }
  function stepKey(p, ev, met) {
    if (met === undefined) { ev = S.events.filter((e) => e.prospectId === p.id && e.date >= todayISO).sort((x, y) => (x.date + x.time).localeCompare(y.date + y.time))[0]; met = !!ev || touches(p).some((x) => x.kind === "meet") || S.events.some((e) => e.prospectId === p.id && e.date < todayISO); }
    const st = p.stage, lr = p.lastResult || "", again = (p.noAnswer || 0) > 0 || lr === CALL_BACK || lr === BUSY || lr === "เลื่อนนัด" || lr === "ขอให้ติดต่อกลับ";
    let key = "", msg = "";
    if (statusOf(p) === "later") msg = "ยังไม่สนใจตอนนี้ · พักไว้ก่อน" + (p.snoozeUntil > todayISO ? " แล้วค่อยทักใหม่ " + thDate(p.snoozeUntil, { day: "numeric", month: "short", year: "numeric" }) : "");
    else if (st === 0) {
      if (p.cpId && !touches(p).length) { key = "touch"; msg = "รับจาก Call Program แล้ว · โทรครั้งแรก แล้วบันทึกผล"; }
      else if (again) { key = "touch"; msg = nextRec(p).msg; }
      else if ((touches(p).slice(-1)[0] || {}).outcome === "talk" && !met && knowCount(p) < Math.ceil(KNOW_ALL.length * 5 / 19)) { key = "info"; msg = "สนใจพูดคุยต่อ · ก้าวต่อไป: วิเคราะห์ความต้องการ · บันทึกเบอร์โทรและข้อมูลที่จำเป็น"; }
      else if ((needsOf(p).cats || []).length) { key = "analyzed"; msg = "ตอบส่วนที่ 2 ของข้อมูลผู้มุ่งหวังให้ครบ " + NEEDS_MIN + " ข้อ เพื่อไปขั้นวิเคราะห์ข้อมูล"; }
      else if (met) { key = "info"; msg = ev ? "มีนัด " + thDate(ev.date, { weekday: "short", day: "numeric", month: "short" }) + " " + ev.time + " น. · ค่อย ๆ เพิ่มข้อมูลผู้มุ่งหวังเพื่อเตรียมเสนอขาย" : "พบแล้ว · ค่อย ๆ เพิ่มข้อมูลผู้มุ่งหวังเพื่อเตรียมเสนอขาย"; }
      else { key = "meet"; msg = "สนใจ · ชวนนัดพบเพื่อพูดคุยและค้นหาความต้องการ"; }
    } else if (st === 1 && touches(p).length) { const r = nextRec(p); key = r.key === "meet" ? "meet" : r.key === "info" ? "info" : r.key ? "touch" : ""; msg = r.msg; }
    if (st === 2 && statusOf(p) !== "later") { key = "touch"; msg = ""; }
    if (st === 3) { key = "docs"; msg = ""; }
    return { key, msg };
  }
  /* ---------- V131 · offers round by round, then the application in the company's Smart App and the policy status from the company system ---------- */
  // every offer round: what was offered, how many plans, the premium, the answer, and what was finally sold
  function offersCard(p) {
    const os = offersOf(p); if (!os.length || p.listed) return "";
    const rounds = Array.from(new Set(os.map((o) => o.round))).sort((a, b) => a - b);
    const sold = (p.policies || []).length ? p.policies : os.filter((o) => o.reply === "yes");
    const sum = (list) => list.reduce((a, o) => a + (+o.premium || 0), 0);
    const row = (r) => { const x = os.filter((o) => o.round === r), why = Array.from(new Set(x.flatMap((o) => o.why || []))); return '<div class="of-sum-r"><div class="of-sum-h"><b>เสนอครั้งที่ ' + r + '</b><span class="muted">' + thDate(x[0].date) + "</span><b class=\"num\">" + baht0(sum(x)) + '<small>/ปี</small></b></div>' +
      '<div class="of-sum-l">' + x.map((o) => '<span>' + esc(o.plan || catName(o.cat)) + ' <small class="muted">' + (o.plan ? catName(o.cat) : "") + (o.sum ? " · ทุน " + baht0(o.sum) : "") + "</small> · " + baht0(o.premium) + ' <span class="chip ' + (o.alt ? "plain" : REPLY[o.reply || "think"][1]) + '">' + (o.alt ? "ไม่ได้เลือก" : REPLY[o.reply || "think"][0]) + "</span></span>").join("") + "</div>" +
      (why.length ? '<p class="muted of-why">เหตุผล: ' + why.join(", ") + "</p>" : "") + "</div>"; };
    return '<section class="panel"><div class="panel-head"><div><div class="sec-tag">เสนอแล้ว ' + rounds.length + ' ครั้ง</div><h2>การเสนอขาย</h2></div></div>' + rounds.slice().reverse().map(row).join("") +
      (sold.length ? '<div class="of-sold"><span>ผลการขาย</span><b>' + sold.map((o) => esc(o.plan || catName(o.cat))).join(", ") + " · " + baht0(sum(sold)) + "/ปี</b></div>" : "") + "</section>";
  }
  const APP_ST = [["received", "รับใบคำขอแล้ว", "info"], ["docs", "รอเอกสารเพิ่ม", "warm"], ["review", "รอพิจารณา", "info"], ["approved", "อนุมัติแล้ว", "ok"], ["issued", "ออกกรมธรรม์แล้ว", "ok"], ["delivered", "ส่งมอบแล้ว", "ok"], ["declined", "ไม่อนุมัติ / ยกเลิก", "plain"]];
  const appSt = (k) => APP_ST.find((x) => x[0] === k) || APP_ST[0];
  const appsOf = (p) => p.apps || (p.apps = []);
  // the application and the policy, as the company system reports them
  function appsCard(p) {
    const as = appsOf(p); if (!as.length) return "";
    return '<section class="panel"><div class="panel-head"><div><div class="sec-tag">บันทึกโดยตัวแทน ตามที่บริษัทแจ้ง</div><h2>ใบคำขอและกรมธรรม์</h2></div></div>' + as.map((a) => { const s2 = appSt(a.status);
      return '<div class="ap-row"><div class="ap-top"><b>' + esc(a.plan) + '</b><span class="chip ' + s2[2] + '">' + s2[1] + "</span></div>" +
        '<dl class="ap-dl">' + (a.quote ? "<div><dt>เลขที่ใบเสนอขาย</dt><dd>" + esc(a.quote) + "</dd></div>" : "") + "<div><dt>เลขที่ใบคำขอ</dt><dd>" + esc(a.appNo || "-") + "</dd></div><div><dt>เบี้ย/ปี</dt><dd>" + baht0(a.premium) + "</dd></div></dl>" +
        '<div class="ap-foot"><span class="muted">อัปเดตล่าสุด ' + esc(a.upd) + "</span>" + "" + "</div></div>"; }).join("") +
      (as.some((a) => a.status === "docs") ? '<p class="nx-msg">บริษัทขอเอกสารเพิ่ม · นัดส่งเอกสาร หรือแจ้งทาง LINE</p>' : "") + "</section>";
  }
  // an activity that moves the journey goes through the same rules as before (meetings, offers, policies)
  // V205 · bottom of the person page: three outcomes in one place (not now · declined · interested → next step)
  // V245 · one shared action button for the whole system: pastel by meaning, icon left of the main line, what happens next below.
  // Each page passes its own words, icon, colour, data-* target and when it shows; nothing page-specific lives here.
  const AX_ICO = {
    pause: '<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    meet: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c0-3 2.5-5.2 5.5-5.2s5.5 2.2 5.5 5.2"/><path d="M16 11.5l2 2 3.5-4"/>',
    chat: '<path d="M4 11c0-3.3 3.6-6 8-6s8 2.7 8 6-3.6 6-8 6H8l-3 2v-3.5C4.4 14.5 4 12.8 4 11z"/>',
    plan: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4v2h6V4M9 11h6M9 15h4"/>',
    follow: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v4h-4"/><path d="M12 8v4l2.5 1.5"/>',
    userplus: '<circle cx="10" cy="8" r="3.5"/><path d="M3.5 20c0-3.6 2.9-6.3 6.5-6.3 1.4 0 2.6.4 3.6 1"/><path d="M18 14v6M15 17h6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    phone: '<path d="M6.6 3.5h3l1.5 4-2 1.3a11 11 0 0 0 6.1 6.1l1.3-2 4 1.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z"/>',
    noreply: '<path d="M4 11c0-3.3 3.6-6 8-6s8 2.7 8 6-3.6 6-8 6H8l-3 2v-3.5C4.4 14.5 4 12.8 4 11z"/><path d="M9.5 9.5l5 3M14.5 9.5l-5 3"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>', doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
    keep: '<path d="M7 4h10v17l-5-3.5L7 21z"/>', gift: '<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M12 9v11M4 13h16M12 9c-2-4-6-3-5 0M12 9c2-4 6-3 5 0"/>'
  };
  // V288 · contact results use friendly faces (design F): talked · busy · no reply · call back
  // V289 · every face is drawn on the same grid: face circle (27,33) r 22 and a badge (48,12) r 10, so faces and text line up in every button
  const FACE = {
    talked: '<circle cx="27" cy="33" r="22" fill="#FFD27A"/><circle cx="20" cy="30" r="2.4" fill="#10243A"/><circle cx="34" cy="30" r="2.4" fill="#10243A"/><path d="M18 38q9 8 18 0" stroke="#10243A" stroke-width="2.8" fill="none" stroke-linecap="round"/><circle cx="48" cy="12" r="10" fill="#2E9E4A"/><circle cx="44" cy="12" r="1.6" fill="#fff"/><circle cx="48" cy="12" r="1.6" fill="#fff"/><circle cx="52" cy="12" r="1.6" fill="#fff"/>',
    busy: '<circle cx="27" cy="33" r="22" fill="#FFD27A"/><path d="M17 30h7M30 30h7M20 41h14" stroke="#10243A" stroke-width="2.8" stroke-linecap="round" fill="none"/><circle cx="48" cy="12" r="10" fill="#E08A00"/><path d="M48 7.5V12l3 2" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    noanswer: '<circle cx="27" cy="33" r="22" fill="#E3E8EE"/><path d="M17 31q3.5 3 7 0M30 31q3.5 3 7 0" stroke="#4F6378" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="27" cy="42" r="2.6" fill="#4F6378"/><circle cx="48" cy="12" r="10" fill="#7A8A9C"/><path d="M44.5 8.5h7l-7 7h7" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    callback: '<circle cx="27" cy="33" r="22" fill="#FFD27A"/><circle cx="20" cy="30" r="2.4" fill="#10243A"/><circle cx="34" cy="30" r="2.4" fill="#10243A"/><path d="M20 40q7 4 14 0" stroke="#10243A" stroke-width="2.8" fill="none" stroke-linecap="round"/><circle cx="48" cy="12" r="10" fill="#0058A9"/><path d="M43.5 8.5h2l1 2.6-1.3.8a6 6 0 0 0 2.9 2.9l.8-1.3 2.6 1v2a1.2 1.2 0 0 1-1.3 1.2 9 9 0 0 1-8-8 1.2 1.2 0 0 1 1.3-1.2z" fill="#fff"/>',
    interest: '<circle cx="27" cy="33" r="22" fill="#FFD27A"/><path d="M17 29q3-4 6 0M31 29q3-4 6 0" stroke="#10243A" stroke-width="2.8" fill="none" stroke-linecap="round"/><path d="M16 37q11 11 22 0z" fill="#10243A"/><circle cx="48" cy="12" r="10" fill="#2E9E4A"/><path d="M44 12l3 3 5-6" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    notnow: '<circle cx="27" cy="33" r="22" fill="#FFE2A8"/><circle cx="20" cy="30" r="2.4" fill="#10243A"/><circle cx="34" cy="30" r="2.4" fill="#10243A"/><path d="M20 41h14" stroke="#10243A" stroke-width="2.8" stroke-linecap="round"/><circle cx="48" cy="12" r="10" fill="#E08A00"/><path d="M45 8v8M51 8v8" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>',
    decline: '<circle cx="27" cy="33" r="22" fill="#F6C9C4"/><circle cx="20" cy="30" r="2.4" fill="#10243A"/><circle cx="34" cy="30" r="2.4" fill="#10243A"/><path d="M19 43q8-7 16 0" stroke="#10243A" stroke-width="2.8" fill="none" stroke-linecap="round"/><circle cx="48" cy="12" r="10" fill="#C62828"/><path d="M44.5 8.5l7 7M51.5 8.5l-7 7" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>',
    met: '<circle cx="27" cy="33" r="22" fill="#FFD27A"/><circle cx="20" cy="30" r="2.4" fill="#10243A"/><circle cx="34" cy="30" r="2.4" fill="#10243A"/><path d="M18 38q9 8 18 0" stroke="#10243A" stroke-width="2.8" fill="none" stroke-linecap="round"/><circle cx="48" cy="12" r="10" fill="#0058A9"/><circle cx="45" cy="10" r="2.2" fill="#fff"/><circle cx="51" cy="10" r="2.2" fill="#fff"/><path d="M41.5 17c.5-2.3 2-3.5 3.5-3.5s3 1.2 3.5 3.5M47.5 17c.5-2.3 2-3.5 3.5-3.5s3 1.2 3.5 3.5" stroke="#fff" stroke-width="1.6" fill="none"/>',
    nomeet: '<circle cx="27" cy="33" r="22" fill="#E3E8EE"/><path d="M17 31h7M30 31h7" stroke="#4F6378" stroke-width="2.6" stroke-linecap="round"/><path d="M21 43q6-4 12 0" stroke="#4F6378" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="48" cy="12" r="10" fill="#7A8A9C"/><path d="M48 7v6M48 16.5v.2" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>',
    think: '<circle cx="27" cy="33" r="22" fill="#FFD27A"/><circle cx="20" cy="30" r="2.4" fill="#10243A"/><circle cx="34" cy="30" r="2.4" fill="#10243A"/><path d="M21 42h10" stroke="#10243A" stroke-width="2.8" stroke-linecap="round"/><circle cx="48" cy="12" r="10" fill="#E08A00"/><path d="M45 9.5a3 3 0 1 1 3.8 2.9c-.6.2-.8.7-.8 1.3v.6M48 17.2v.2" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>'

  };
  // answers given by the customer get a face; things the agent does keep a line icon
  const FACE_OF = { talked: "talked", busy: "busy", callback: "callback", noanswer: "noanswer", yes: "interest", later: "notnow", no: "decline", metyes: "met", metno: "nomeet", agree: "interest", think: "think" };
  // a line under a big button only when it says what will happen (not when it repeats the button)
  const SUB_DROP = new Set(["บันทึกผลการพบ", "เลือกขั้นถัดไป", "เลือกวันเวลา", "เลือกวันที่", "เลือกวันเวลาใหม่", "เลือกวันติดตาม", "บันทึกการเสนอขาย"]);
  AX_ICO.phone = SVG.phone; AX_ICO.cal = SVG.cal; // the same drawing as the menus and list cards
  function axBtn(o) {
    if (o.sub && SUB_DROP.has(o.sub)) o = Object.assign({}, o, { sub: "" });
    if (o.t === "ผู้มุ่งหวังตกลง") o = Object.assign({}, o, { t: "ตกลง" }); // the record keeps its old wording; the button says it short
    if (o.face && FACE[o.face]) return '<button type="button" class="ax ax-f ax-' + (o.tone || "info") + '"' + (o.attrs || "") + (o.pressed != null ? ' aria-pressed="' + o.pressed + '"' : "") + (o.disabled ? " disabled" : "") +
      '><span class="ax-face" aria-hidden="true"><svg viewBox="0 0 60 60">' + FACE[o.face] + '</svg></span><span class="ax-ft"><b>' + o.t + "</b>" + (o.sub ? "<small>" + o.sub + "</small>" : "") + "</span></button>";
    // V289 · a line icon sits in the same 48px slot as a face, so icons and text start at the same place in every button of a group
    return '<button type="button" class="ax ax-f ax-' + (o.tone || "info") + '"' + (o.attrs || "") + (o.pressed != null ? ' aria-pressed="' + o.pressed + '"' : "") + (o.disabled ? " disabled" : "") +
      '><span class="ax-face ax-lnic" aria-hidden="true"><svg viewBox="0 0 24 24">' + (AX_ICO[o.icon] || AX_ICO.arrow) + '</svg></span><span class="ax-ft"><b>' + o.t + "</b>" + (o.sub ? "<small>" + o.sub + "</small>" : "") + "</span></button>";
  }
  const axBar = (btns, cls) => '<div class="ax-bar' + (cls ? " " + cls : "") + '">' + btns.filter(Boolean).join("") + "</div>";
  // the "ยังไม่สนใจตอนนี้" line: when the system will bring the name back (1 month, the same rule as before)
  const laterSub = (p) => { const n = laterCount(p) + 1; return n >= LATER_MAX ? "ครั้งที่ " + LATER_MAX + " · ย้ายไปปฏิเสธ" : (n > 1 ? "ครั้งที่ " + n + " จาก " + LATER_MAX + " · " : "") + "เตือนอีกครั้ง " + thDate(iso(addDays(TODAY, 30)), { day: "numeric", month: "short" }); };
  // a meeting today that is still to be recorded: the green button follows the appointment
  const apptToday = (p) => S.tasks.find((t) => t.kind === "appt" && t.prospectId === p.id && t.date === todayISO && t.status !== "done" && S.events.some((e) => e.id === t.eventId));
  function dlgOutcome(p, step, title) {
    if (!p) return;
    if (step === "meet") { const ap = apptToday(p); if (ap) return openRec(p, ap, "cf", { meet: true }); }
    if (step === "later") return ocLater(p); // V226 · same as the contact page: saved at once, back in the tasks in 1 month
    if (!p.listed && p.stage === STG.ANALYZE) return openRec(p, null, "cf", { step: "yes", journey: true, nx: "presented", present: true, title: title || "บันทึกผลการเสนอขาย" }); // V244 · straight to the presentation record
    return openRec(p, null, "cf", { step: "yes", journey: true, title });
  }
  const addCallback = (p, date, reason) => S.tasks.push({ id: nid("t"), agentId: p.agentId, date, time: "", kind: "callback", cb: true, reason, prospectId: p.id, title: "ติดต่อ " + p.name, sub: reason, status: "todo", result: "" });
