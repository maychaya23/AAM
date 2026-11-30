  /* ---------- V324 · ฟอร์มใหม่ทีละขั้น: ขั้นละ 1 ฟอร์มสั้น ๆ มีเส้นทางการขายด้านบน
     ขั้น "รายชื่อ": "บันทึกผลการคุย" 3 คำถาม (เรื่องที่สนใจ · โอกาสในการเข้าพบ · ต้องการคุยเรื่องประกันไหม) · ยังไม่ได้คุย ไม่ต้องบันทึกอะไร
     ขั้น "ผู้มุ่งหวัง": "ข้อมูลผู้มุ่งหวัง" 3 ส่วน ช่องข้อมูลเดิมทุกช่อง (KNOW_GROUPS) · ส่วนที่ 1–2 กด "ถัดไป" ระบบบันทึกให้เอง
     กฎการขายเดิมทั้งหมด (recordContact, NEEDS_MIN, LATER_MAX, ลบหลัง 30 วัน) ไม่เปลี่ยน ---------- */
  const SF_STEPS = ["รายชื่อ"].concat(STAGES.slice(0, 5).map((s) => s.label));
  const SF_WHY = DECLINE.concat(["อื่น ๆ"]);
  // V327 · question 1 is the topics that came up in the talk (saved as p.topics); it no longer fills "สิ่งที่สนใจ" of part 2, which is a different list
  const SF_TOPICS = ["การลงทุน", "การออมเงิน", "ลูกและการศึกษา", "ครอบครัว", "สุขภาพ", "การทำงาน / ธุรกิจ", "บ้านและทรัพย์สิน", "การท่องเที่ยว", "การเกษียณ", "การดูแลพ่อแม่", "ภาษี", "อื่น ๆ"];
  const SF_ANS = [["yes", "ต้องการ", "เพิ่มเป็นผู้มุ่งหวัง"], ["later", "ยังไม่ใช่ตอนนี้", "พักไว้ เตือนทักใหม่ใน 1 เดือน"], ["no", "ไม่ต้องการ", "ปฏิเสธ"]];
  let sfL = null, sfKn = null;
  // the sales path on top of a stage form; "nx" lights the step the name is about to move to
  // V334 · a step the name has reached (ผู้มุ่งหวัง · วิเคราะห์ข้อมูล · เสนอขาย) is a button that opens that step's page; the stage does not change by itself
  const sfReach = (p) => (p.listed ? 0 : p.stage + 1);
  const sfStepOk = (p, i) => !!p && sfOpenOk(p) && p.stage <= STG.PRESENT && i >= 1 && i <= 3 && (i <= sfReach(p) || (i === 3 && p.stage === STG.ANALYZE));
  function sfPath(cur, nx) {
    const p = findP(greetId);
    return '<nav class="sf-path" aria-label="เส้นทางการขาย ขั้นที่ ' + (cur + 1) + " จาก " + SF_STEPS.length + " " + SF_STEPS[cur] + '"><p class="sf-path-cap">ขั้น ' + (cur + 1) + " จาก " + SF_STEPS.length + " · <b>" + SF_STEPS[cur] + "</b>" + (nx ? ' <span>→ ถัดไป: ' + SF_STEPS[cur + 1] + "</span>" : "") + '</p><ol>' +
      SF_STEPS.map((t, i) => { const in_ = "<i>" + (i + 1) + "</i><b>" + t + "</b>", go = i !== cur && sfStepOk(p, i);
        return '<li class="' + (i === cur ? "cur" : i < cur || go ? "done" : nx && i === cur + 1 ? "nx" : "") + '"' + (i === cur ? ' aria-current="step"' : "") + ">" + (go ? '<button type="button" class="sf-step" data-sfstep="' + i + '" aria-label="ไปขั้น ' + (i + 1) + " " + t + '">' + in_ + "</button>" : in_) + "</li>"; }).join("") + "</ol></nav>";
  }
  const sfOpt = (key, v, t, sub, on) => '<button type="button" class="sf-opt" data-sf="' + key + '" data-v="' + v + '" aria-pressed="' + on + '"><span><b>' + t + "</b>" + (sub ? "<small>" + sub + "</small>" : "") + "</span></button>";

  /* ----- ขั้น "รายชื่อ" ----- */
  function sfListState(p) { if (!sfL || sfL.id !== p.id) sfL = { id: p.id, want: (p.topics || []).slice(), chance: "", ans: "", why: "", busy: false }; return sfL; }
  const sfDirty = () => !!(sfL && (sfL.ans || sfL.chance));
  function sfListInner(p) {
    const st = sfListState(p), no = st.ans === "no";
    // V326 · ย้อนกลับ bottom left, the one action bottom right; a short line only when the button cannot be pressed yet, or before closing the sale
    // V336 · "ยังไม่ใช่ตอนนี้" → "บันทึก" + the line "พักไว้ 1 เดือน"; "ไม่ต้องการ" → the line "ปิดโอกาสขาย …" in the same place; a reason is still required
    const btn = !st.ans ? ['<button class="btn primary sf-go" type="button" disabled>บันทึก</button>', "ตอบข้อ 3 ก่อน ปุ่มจึงกดได้"]
      : st.ans === "yes" ? ['<button class="btn primary sf-go" type="button" data-sf="save">เพิ่มผู้มุ่งหวัง</button>', ""]
      : st.ans === "later" ? ['<button class="btn sf-go sf-later" type="button" data-sf="save">บันทึก</button>', "พักไว้ 1 เดือน"]
      : ['<button class="btn danger sf-go" type="button" data-sf="save"' + (st.why ? "" : " disabled") + ">ยืนยันปฏิเสธ</button>", "ปิดโอกาสขาย · ระบบลบรายชื่อเองหลัง " + DECLINE_KEEP + " วัน"];
    return sfPath(0, st.ans === "yes") + '<section class="panel sf-panel"><div class="sf-cols"><div class="sf-col">' +
      '<div class="sf-q"><p class="sf-qt">1. เรื่องที่สนใจ</p><p class="muted sf-hint">เลือกได้หลายข้อ จากเรื่องที่พูดคุยกัน</p><div class="pf-chips">' + SF_TOPICS.map((x) => '<button type="button" class="pf-chip" data-sf="want" data-v="' + esc(x) + '" aria-pressed="' + st.want.includes(x) + '">' + x + "</button>").join("") + "</div>" + (st.want.some(isOth) ? othField("top:" + p.id, "เรื่องที่สนใจ", p.topicOther, "เช่น รถยนต์ · สัตว์เลี้ยง") : "") + "</div>" +
      '<div class="sf-q"><p class="sf-qt">2. โอกาสในการเข้าพบ</p><div class="sf-row3">' + Object.keys(CHANCE).map((k) => sfOpt("chance", k, CHANCE[k], "", st.chance === k)).join("") + "</div></div></div>" +
      '<div class="sf-col"><div class="sf-q" id="sfAns"><p class="sf-qt">3. ความสนใจคุยต่อ</p><div class="sf-row3 sf-ans3">' + SF_ANS.map(([k, t, s]) => sfOpt("ans", k, t, s, st.ans === k)).join("") + "</div></div>" +
      (no ? '<div class="sf-q" id="sfWhy"><p class="sf-qt">เหตุผล <small class="muted">ติ๊ก 1 ข้อ</small></p><div class="sf-row2">' + SF_WHY.map((x) => sfOpt("why", esc(x), x, "", st.why === x)).join("") + "</div>" + (isOth(st.why) ? othField("why:" + p.id, "เหตุผล", "", "เช่น ย้ายไปต่างประเทศ") : "") + "</div>" : "") +
      "</div></div>" + (btn[1] ? '<p class="sf-note' + (no ? " warn" : "") + '" id="sfState">' + btn[1] + "</p>" : "") + '<div class="step-nav sj-nav"><button class="btn sj-back" type="button" data-act="greetBack">ย้อนกลับ</button>' + btn[0] + "</div></section>";
  }
  // V325 · the header of this form is only the name with its contact icons and the pencil: no back button, no history button, no "รายชื่อ" chip
  function sfListPage(p) { return '<div class="sf-hd"><div id="ppHd">' + hdHtml(p, false, "") + "</div>" + coInfo(p) + svLink(p) + "</div>" + '<div class="home pp"><div id="sfBox" data-sfk="list">' + sfListInner(p) + "</div></div>"; }
  function sfListSave(p) {
    const st = sfListState(p); if (st.busy || !st.ans || (st.ans === "no" && !st.why) || masked(p)) return;
    if (st.want.some(isOth) && othNeed("top:" + p.id)) return; // V364 · "อื่น ๆ" needs its words
    if (st.ans === "no" && isOth(st.why) && othNeed("why:" + p.id)) return;
    st.busy = true;
    const snap = JSON.stringify(S), task = tcPage && tcPage.p === p ? tcPage.task : null; let ok = true;
    try {
      p.topics = st.want.slice(); if (st.want.some(isOth)) p.topicOther = othVal("top:" + p.id); else delete p.topicOther;
      // the same rules as every contact record: interested → ผู้มุ่งหวัง · not now → rests 1 month (3 in a row = declined) · no → declined
      recordContact(p, { meet: false, reach: "talked", out: st.ans, nx: st.ans === "yes" ? "keep" : "", picks: st.ans === "no" ? [st.why] : [], note: st.ans === "no" && isOth(st.why) ? "เหตุผลที่ปฏิเสธ: " + othVal("why:" + p.id) : "", date: iso(addDays(TODAY, 1)), time: "10:00", months: 1, offers: [], why: [], pick: "", chance: st.chance, early: true, policy: null, journey: false }, task);
      if (st.chance) p.chance = st.chance;
      p.lastTalk = todayISO; if (st.ans === "yes") { p.interest = "yes"; p.lastResult = "สนใจพูดคุยต่อ"; }
      // today's contact tasks for this name are done; a talk happened
      S.tasks.filter((x) => x.prospectId === p.id && x.status !== "done" && x.date <= todayISO && (CALLS.includes(x.kind) || x.cb)).forEach((t) => { t.status = "done"; t.doneDate = todayISO; t.reached = true; t.outcome = "talked"; t.result = p.lastResult || ""; });
      save();
    } catch (err) { ok = false; }
    if (!ok) { try { S = JSON.parse(snap); save(); } catch (e2) {} st.busy = false; render(); return toast("บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", true); }
    const ans = st.ans; sfL = null; tcPage = null;
    if (ans === "yes" && !p.listed) return sfKnOpen(p, true);
    leaveGreet();
    toast(ans === "no" || p.status === "no" ? "ปิดโอกาสการขายเรียบร้อยแล้ว" : "พักไว้แล้ว · เตือนให้ทักใหม่ " + thDate(p.snoozeUntil, { day: "numeric", month: "short", year: "numeric" }), true);
  }

  /* ----- ขั้น "ผู้มุ่งหวัง" ----- */
  // V330 · the old record forms are not used for รายชื่อ · ผู้มุ่งหวัง · วิเคราะห์ข้อมูล any more: a name at ผู้มุ่งหวัง always opens on its data form
  const sfApptDue = (p) => S.events.filter((e) => e.prospectId === p.id && e.date <= todayISO && !evDone(e));
  function sfStepGo(p, i) {
    if (!sfStepOk(p, i)) return;
    clearTimeout(knowTimer); if (sfKn) sfPolSave(p); save();
    if (recMode === "pr" && sfPr && sfPr.quote && i !== 3) { const t = "ใส่เลขที่ใบเสนอขายและใบคำขอ"; if (sfQtWait(p).some((o) => !o.quoteNo || !o.appNo) && !S.tasks.some((x) => x.prospectId === p.id && x.status !== "done" && x.reason === t)) { addCallback(p, todayISO, t); S.tasks[S.tasks.length - 1].openedAt = new Date().toISOString(); save(); } }
    if (i === 1) return sfKnOpen(p, false);
    if (i === 2) return sfAnOpen(p);
    return sfPrOpen(p);
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-sfstep]"); if (!b || current !== "greet") return; const p = findP(greetId); if (p) sfStepGo(p, +b.dataset.sfstep); });
  const sfOpenOk = (p) => !!p && !masked(p) && !p.listed && !isEnded(p) && !isClient(p) && statusOf(p) !== "no";
  const sfKnFor = (p) => sfOpenOk(p) && p.stage === STG.PROSPECT;
  const sfKnView = (p) => sfOpenOk(p) && p.stage <= STG.PRESENT; // V334 · opened from the sales path at a later stage
  const sfAnFor = (p) => sfOpenOk(p) && p.stage === STG.ANALYZE;
  const sfAnView = (p) => sfOpenOk(p) && (p.stage === STG.ANALYZE || p.stage === STG.PRESENT);
  const sfPrFor = (p) => sfOpenOk(p) && p.stage === STG.PRESENT; // V332
  // one gate for every way into a record form (tasks, calendar, home, lists): the new form of the stage, or null when the stage has no new form yet
  function sjGate(p, task, mode, o) {
    o = o || {};
    if (!p || masked(p) || o.sj) return null;
    if (p.listed && !isEnded(p) && statusOf(p) !== "no") return mode === "cf" ? () => openRec(p, task, "tc", { sj: true }) : null;
    if (sfKnFor(p)) return () => sfKnOpen(p, false);
    if (sfAnFor(p) && !o.present) return () => sfAnOpen(p);
    if (sfAnFor(p) && o.present) return () => sfPrOpen(p);
    if (sfPrFor(p)) return () => sfPrOpen(p);
    if (sfApFor(p)) return () => sfApOpen(p); // V360 · ขั้น 5 ปิดการขาย
    if (sfIsFor(p) && !(task && task.kind === "appt")) return () => sfIsOpen(p); // V360 · ขั้น 6 ออกกรมธรรม์ (a delivery appointment keeps its "ได้พบตามนัดไหม?")
    return null;
  }
  function sfKnOpen(p, fresh) {
    if (current !== "greet") { greetBack = current; greetY = window.scrollY; }
    greetId = p.id; personId = p.id; greetHist = false; tc = null; tcPage = null; cfPage = null; cfDlg = null; sfL = null; if (dlg.open) dlg.close();
    recMode = "kn"; sfAn = null; sfKn = { id: p.id, tab: 0, fresh: !!fresh, ageErr: false };
    go("greet"); window.scrollTo(0, 0);
  }
  // V330 · parts 1–2 "ถัดไป"; part 3 "ถัดไป" moves the name to วิเคราะห์ข้อมูล (the 3-answers rule of part 2 no longer holds the name back here)
  function sfKnFoot(p) {
    return '<div class="step-nav sj-nav"><button class="btn sj-back" type="button" data-sf="back">ย้อนกลับ</button><button class="btn primary sf-go" type="button" data-sf="' + (sfKn.tab < 2 ? "next" : "done") + '">ถัดไป</button></div>';
  }
  // V330 · อายุ must be filled in (1–99) before leaving part 1
  const sfAgeOk = (p) => +p.age >= 1 && +p.age <= 99;
  const sfKnTabs = (p) => '<div class="sf-tabs" role="tablist">' + KNOW_GROUPS.map(([g, t, keys], i) => '<button type="button" role="tab" class="sf-tab" data-sf="tab" data-v="' + i + '" aria-selected="' + (sfKn.tab === i) + '"><small>ส่วนที่ ' + (i + 1) + "</small><b>" + t + '</b><em data-sfc="' + i + '">' + knowCount(p, keys) + "/" + keys.length + "</em></button>").join("") + "</div>";
  function sfKnInner(p) {
    const [g, t, keys] = KNOW_GROUPS[sfKn.tab];
    const fields = (ks) => '<div class="sf-fields">' + ks.map((k) => k === "pols" ? sfPolsField(p) : knowField(p, k)).join("") + "</div>";
    const body = g === "g1" ? fields(keys) // V367 · บันทึกเพิ่มเติม of part 1 left the form (the one in part 2 stays; the person page keeps its own note)
      : (g === "g2" ? lwFormCard(p) : "") + (g === "g2" && (p.topics || []).length ? '<p class="sf-topics">ความสนใจจากการคุย: <b>' + p.topics.map(esc).join(" · ") + "</b></p>" : "") + fields(keys); // V364 · บัญชีชีวิตดี 4 ด้าน on top of part 2
    return sfPath(1, sfKn.tab === 2) + (sfKn.fresh ? '<p class="sf-ok" role="status"><b>เพิ่มเป็นผู้มุ่งหวังแล้ว</b>' + (p.chance ? " · โอกาสในการเข้าพบ: " + CHANCE[p.chance] : "") + "</p>" : "") + sfKnTabs(p) +
      '<section class="panel know sf-panel sf-kn" id="sfKnSec"><div class="panel-head"><div><h2>' + t + '</h2></div></div><div class="kn-body">' + body + "</div>" +
      '<div id="sfKnFoot">' + sfKnFoot(p) + "</div></section>";
  }
  /* ----- กรมธรรม์ที่มีอยู่: typed in on the page, one row per policy (V330) ----- */
  // shown when part 2 says there is a policy: "มี" (life), or "ไม่มี" life but another kind is ticked (health, PA …)
  const sfHasPol = (p) => knowVal(p, "hasLife") === "มี" || (knowVal(p, "hasLife") === "ไม่มี" && knowVal(p, "have").some((x) => x !== "ไม่มีเลย"));
  const sfPolEmpty = (x) => !x.co && !x.type && !+x.sum && !+x.prem && !x.plan;
  let sfPols = null; // the rows on screen (an empty row stays on screen; only filled rows are saved)
  function sfPolRows(p) {
    if (!sfPols || sfPols.id !== p.id) { const ps = knowVal(p, "pols").map((x) => Object.assign({}, x, { type: polT(x) })); sfPols = { id: p.id, rows: ps.length ? ps : [{ id: "pol" + Date.now().toString(36) }] }; }
    return sfPols.rows;
  }
  function sfPolSave(p) {
    const kn = knowOf(p); kn.pols = sfPolRows(p).filter((x) => !sfPolEmpty(x)).map((x) => ({ id: x.id, type: x.type || "", plan: x.plan || "", co: (x.co || "").trim(), sum: +x.sum || "", prem: +x.prem || "", from: x.from || "", to: x.to || "" }));
    kn.pols.forEach((x) => { const hv = POL_HAVE[x.type]; if (hv) { const have = knowVal(p, "have").filter((y) => y !== "ไม่มีเลย"); if (!have.includes(hv)) { have.push(hv); kn.have = have; } } });
    kn.updated = todayISO; clearTimeout(knowTimer); knowTimer = setTimeout(save, 400);
    sfKnCounts(p);
  }
  function sfPolsField(p) {
    if (!sfHasPol(p)) return "";
    const rows = sfPolRows(p), money = (v) => (+v ? (+v).toLocaleString("th-TH") : "");
    const row = (x, i) => '<div class="sf-pol" data-pi="' + i + '"><div class="sf-pol-h"><b>กรมธรรม์ที่ ' + (i + 1) + "</b>" + (rows.length > 1 ? '<button type="button" class="linkbtn sf-pol-del" data-sf="poldel" data-v="' + i + '" aria-label="ลบกรมธรรม์ที่ ' + (i + 1) + '">ลบ</button>' : "") + '</div><div class="sf-pol-g">' +
      '<div class="field"><label for="pol_co' + i + '">บริษัทประกัน</label><input id="pol_co' + i + '" data-pol="co" maxlength="60" autocomplete="off" value="' + esc(x.co || "") + '"></div>' +
      '<div class="field"><label for="pol_type' + i + '">ประเภทประกัน</label><select id="pol_type' + i + '" data-pol="type"><option value="">เลือก</option>' + POL_TYPES.concat(x.type && !POL_TYPES.includes(x.type) ? [x.type] : []).map((t) => "<option" + (t === x.type ? " selected" : "") + ">" + esc(t) + "</option>").join("") + "</select></div>" +
      '<div class="field"><label for="pol_sum' + i + '">ทุนประกัน (บาท)</label><input id="pol_sum' + i + '" data-pol="sum" type="text" inputmode="numeric" autocomplete="off" value="' + money(x.sum) + '"></div>' +
      '<div class="field"><label for="pol_prem' + i + '">เบี้ยประกันต่อปี (บาท)</label><input id="pol_prem' + i + '" data-pol="prem" type="text" inputmode="numeric" autocomplete="off" value="' + money(x.prem) + '"></div></div></div>';
    return '<div class="kn-f sf-pols"><span class="lbl">กรมธรรม์ที่มีอยู่</span>' + rows.map(row).join("") + '<button type="button" class="btn sf-pol-add" data-sf="poladd">+ เพิ่มกรมธรรม์อีก</button></div>';
  }
  document.addEventListener("input", (e) => {
    const el = e.target.closest("[data-pol]"); if (!el || !sfKnOn()) return;
    const p = findP(greetId), r = el.closest("[data-pi]"); if (!p || !r) return;
    const x = sfPolRows(p)[+r.dataset.pi], k = el.dataset.pol; if (!x) return;
    if (k === "sum" || k === "prem") { const n = +String(el.value).replace(/[^0-9]/g, "") || ""; x[k] = n; el.value = n ? n.toLocaleString("th-TH") : ""; } else x[k] = el.value;
    sfPolSave(p);
  });
  document.addEventListener("change", (e) => { const el = e.target.closest('select[data-pol="type"]'); if (!el || !sfKnOn()) return; const p = findP(greetId), r = el.closest("[data-pi]"); if (!p || !r) return; sfPolRows(p)[+r.dataset.pi].type = el.value; sfPolSave(p); });
  function sfKnPage(p) { return '<div class="sf-hd"><div id="ppHd">' + hdHtml(p, false, "") + "</div>" + coInfo(p) + svLink(p) + "</div>" + '<div class="home pp"><div id="sfBox" data-sfk="kn">' + sfKnInner(p) + "</div></div>"; }
  // a field changed: draw the part again (chips, selects); typing only updates the counts and the button
  function sfKnDraw(p) { const b = $("#sfBox"); if (b && sfKn) b.innerHTML = sfKnInner(p); }
  function sfKnCounts(p) {
    KNOW_GROUPS.forEach(([, , keys], i) => { const el = document.querySelector('[data-sfc="' + i + '"]'); if (el) el.textContent = knowCount(p, keys) + "/" + keys.length; });
    if (sfKn && sfKn.ageErr && sfAgeOk(p)) { sfKn.ageErr = false; const er = $("#kn_page_err"); if (er) er.remove(); const a = $("#kn_page"); if (a) a.removeAttribute("aria-invalid"); }
    const f = $("#sfKnFoot"); if (f) f.innerHTML = sfKnFoot(p);
  }
  const sfKnOn = () => current === "greet" && recMode === "kn" && !!sfKn;
  function sfKnDone(p) {
    clearTimeout(knowTimer); sfPolSave(p); clearTimeout(knowTimer); knowOf(p).updated = todayISO;
    // V334 · opened again from the sales path at a later stage: save the data and go on to the analysis page; nothing about the stage changes
    if (p.stage > STG.PROSPECT) { save(); sfKn = null; sfPols = null; sfAnOpen(p, true); return toast("บันทึกข้อมูลผู้มุ่งหวังแล้ว", true); }
    // V330 · a meeting that was due for this name is recorded as met (one "นัดพบ" in the plan), and its task is done
    sfApptDue(p).forEach((ev) => {
      S.acts.push({ id: nid("a"), agentId: p.agentId, prospectId: p.id, kind: "meet", date: ev.date, result: "พบแล้ว · เก็บข้อมูลผู้มุ่งหวัง" });
      S.tasks.filter((t) => t.eventId === ev.id && t.status !== "done").forEach((t) => { t.status = "done"; t.doneDate = todayISO; t.result = "พบแล้ว"; });
    });
    S.tasks.filter((x) => x.prospectId === p.id && x.status !== "done" && x.date <= todayISO).forEach((t) => { t.status = "done"; t.doneDate = todayISO; t.result = "เก็บข้อมูลผู้มุ่งหวังแล้ว"; });
    if (statusOf(p) === "later") { p.status = "yes"; delete p.snoozeUntil; }
    setStage(p, STG.ANALYZE, "เก็บข้อมูลผู้มุ่งหวังแล้ว"); save(); sfKn = null; sfPols = null;
    sfAnOpen(p, true); toast("บันทึกแล้ว · " + pName(p) + " เข้าสู่ขั้น" + STAGES[STG.ANALYZE].label, true);
  }
  /* ----- ขั้น "วิเคราะห์ข้อมูล": the recommendation card; the results show after "ดูผลการแนะนำ" (V330) ----- */
  let sfAn = null;
  function sfAnOpen(p, keepBack) {
    if (current !== "greet") { greetBack = current; greetY = window.scrollY; }
    greetId = p.id; personId = p.id; greetHist = false; tc = null; tcPage = null; cfPage = null; cfDlg = null; sfL = null; sfKn = null; if (dlg.open) dlg.close();
    recMode = "an"; sfAn = { id: p.id, show: true }; // V334 · the results show straight away (no "ดูผลการแนะนำ" button)
    go("greet"); window.scrollTo(0, 0);
  }
  function sfAnPage(p) {
    const rs = recList(p);
    const card = '<div class="rc-card"><div class="rc-h"><span class="rc-ic">' + REC_BULB + '</span><div><b>1. ผลการแนะนำจากระบบ</b><span class="muted">ระบบช่วยวิเคราะห์จากความต้องการและข้อมูลประกอบการวางแผนล่าสุด' + (p.lws && p.lws.sc ? ' <b class="rc-lwnote">และบัญชีชีวิตดี 4 ด้าน</b>' : "") + "</span>" + (rs.length ? '<span class="rc-cnt">พบ ' + rs.length + " เรื่องที่ควรคุย</span>" : "") + "</div></div>" +
      "</div>";
    // V365 · each need carries its own Option 1–3 right under it (ทางเลือกผลิตภัณฑ์ is no longer a section of its own)
    const hasPo = rs.some((r) => PO_DEF[r[0]]);
    const list = !sfAn.show ? "" : rs.length ? (hasPo ? poHead(p) : "") + '<div class="kn-recs rc-needs" id="sfRecs">' + rs.map(([i, t, d, lw]) => '<div class="rc-need' + (PO_DEF[i] ? " has-po" : "") + '"><div class="kn-r"><span class="kn-ri" aria-hidden="true"><svg viewBox="0 0 24 24">' + REC_ICO[i] + '</svg></span><div><b>' + t + (lw ? '<em class="rc-lw">4 บัญชีชีวิต</em>' : "") + '</b><span class="muted">' + esc(d) + "</span></div></div>" + poGroup(p, i, t) + "</div>").join("") + "</div>" + (hasPo ? poFoot() : "")
      : '<p class="muted sf-note" id="sfRecs">ข้อมูลยังไม่พอให้ระบบแนะนำ · กลับไปเพิ่มข้อมูลผู้มุ่งหวังได้</p>';
    return '<div class="sf-hd"><div id="ppHd">' + hdHtml(p, false, "") + "</div>" + coInfo(p) + svLink(p) + "</div>" + '<div class="home pp"><div id="sfBox" data-sfk="an">' + sfPath(2, false) +
      '<section class="panel sf-panel sf-an">' + card + list + '<div class="step-nav sj-nav"><button class="btn sj-back" type="button" data-sf="anback">ย้อนกลับ</button><button class="btn primary sf-go" type="button" data-sf="ango">' + ((sfAn.pick || []).length ? "นำเสนอ " + sfAn.pick.length + " แผน" : "ถัดไป") + "</button></div></section></div></div>"; // V364 · ทางเลือกผลิตภัณฑ์
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-sf]"); if (!b || current !== "greet") return;
    const p = findP(greetId), box = $("#sfBox"); if (!p || !box) return;
    const k = b.dataset.sf, v = b.dataset.v;
    if (box.dataset.sfk === "list") {
      const st = sfListState(p);
      if (k === "want") { const i = st.want.indexOf(v); i >= 0 ? st.want.splice(i, 1) : st.want.push(v); }
      else if (k === "chance") st.chance = st.chance === v ? "" : v;
      else if (k === "ans") { st.ans = v; if (v !== "no") st.why = ""; }
      else if (k === "why") st.why = v;
      else if (k === "save") return sfListSave(p);
      box.innerHTML = sfListInner(p);
      if (k === "ans" && v === "no") { const w = $("#sfWhy"); if (w && w.scrollIntoView) w.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
      return;
    }
    if (box.dataset.sfk === "an") {
      if (k === "anback") { sfAn = null; recMode = "tc"; return leaveGreet(); }
      // ถัดไป → ขั้นเสนอขาย: its form "บันทึกผลการเสนอขาย" (the stage-4 form, kept until that stage is redesigned)
      if (k === "ango") { const rows = poRows(); sfAn = null; return sfPrOpen(p, false, rows); } // V332 · the new presentation form · V364 · with the options ticked
      if (k === "popick") { const pk = sfAn.pick || (sfAn.pick = []), at = pk.indexOf(v); if (at >= 0) pk.splice(at, 1); else { if (pk.length >= PO_MAX) return toast("เลือกได้สูงสุด " + PO_MAX + " แผน · เอาแผนที่เลือกไว้ออกก่อน"); pk.push(v); }
        // V365 · updated in place (no redraw): the row keeps where it was swiped to
        const on = pk.includes(v); b.setAttribute("aria-pressed", on); b.querySelector(".po-box").textContent = on ? "✓" : "";
        const go = box.querySelector('[data-sf="ango"]'); if (go) go.textContent = pk.length ? "นำเสนอ " + pk.length + " แผน" : "ถัดไป";
        const nt = box.querySelector(".po-note"); if (nt) nt.outerHTML = poFoot(); return; }
      return;
    }
    if (!sfKn) return;
    const flush = () => { clearTimeout(knowTimer); save(); };
    if (k === "poladd") { sfPolRows(p).push({ id: "pol" + Date.now().toString(36) }); sfKnDraw(p); const n = document.querySelector('.sf-pol:last-of-type input'); if (n) n.focus(); return; }
    if (k === "poldel") { sfPolRows(p).splice(+v, 1); sfPolSave(p); return sfKnDraw(p); }
    if (k === "next" || k === "done" || (k === "tab" && +v !== sfKn.tab)) { const miss = [...document.querySelectorAll("#sfBox [data-knoth]")].find((i) => !i.value.trim()); if (miss) { flush(); return othMark(miss); } } // V364 · "อื่น ๆ" needs its words
    const leaving1 = sfKn.tab === 0 && (k === "next" || (k === "tab" && +v !== 0));
    if (leaving1 && !sfAgeOk(p)) { flush(); sfKn.ageErr = true; sfKnDraw(p); const a = $("#kn_page"); if (a) { a.focus(); a.scrollIntoView && a.scrollIntoView({ block: "center" }); } return; }
    if (k === "back") { flush(); if (sfKn.tab === 0) return leaveGreet(); sfKn.tab--; sfKn.fresh = false; sfKnDraw(p); return window.scrollTo(0, 0); } // V326 · back one part; from part 1, back to where the form was opened
    if (k === "tab" || k === "next") { flush(); sfKn.tab = k === "next" ? Math.min(2, sfKn.tab + 1) : +v; sfKn.fresh = false; sfKnDraw(p); return window.scrollTo(0, 0); }
    if (k === "done") return sfKnDone(p);
  });

  /* ----- V332 · ขั้น "เสนอขาย": บันทึกผลการเสนอขาย (plans, one answer per plan, reasons once) → ออกใบเสนอขาย → เลขที่ใบเสนอขาย ----- */
  // V336 · หมวดผลิตภัณฑ์ตามวงล้อของบริษัท 8 หมวด · รายชื่อแบบประกันจาก bangkoklife.com/th/products (หมวดที่อ่านได้) และภาพหน้าจอจากเว็บไซต์ที่ผู้ใช้ส่งมา (พ.ย. 2569)
  // "cat" keeps the 5 old groups for the existing logic (dashboard counts); the product category is stored as "pcat"
  const SF_PCATS = [
    { k: "life", t: "คุ้มครองชีวิต", cat: "protect", items: ["ห่วงรัก สุดคุ้ม", "ห่วงรัก พรีเมียร์ 99/20", "ห่วงรัก พรีเมียร์ 9901 (มีเงินปันผล)", "ห่วงรัก พรีเมียร์ (มีเงินปันผล)", "ตลอดชีพ สุดคุ้ม", "บีแอลเอ ตลอดชีพ 99/99", "แฮปปี้ โฮลไลฟ์ (มีเงินปันผล)", "เพรสทีจ ไลฟ์", "แฮปปี้เซฟวิ่ง 999", "กรุงเทพ แฮปปี้ คิดส์", "บีแอลเอ เพรสทีจ เวลธ์ลิงค์", "บีแอลเอ เพรสทีจ พรีเมียร์ลิงค์", "บีแอลเอ พรีเมียร์ลิงค์", "บีแอลเอ เวลธ์ลิงค์"] },
    { k: "save", t: "สะสมทรัพย์", cat: "save", items: ["บีแอลเอ เซฟวิ่ง 168", "บีแอลเอ เซฟวิ่ง แอนด์ แคร์ 168", "เพรสทีจ เซฟวิ่ง 12/6"] },
    { k: "edu", t: "เพื่อการศึกษา", cat: "save", items: ["กรุงเทพ สมาร์ท คิดส์", "บีแอลเอ ปันสุข 80/20"] },
    { k: "retire", t: "เตรียมเกษียณ", cat: "retire", items: ["บีแอลเอ เพนชั่น 888", "บีแอลเอ เพนชั่น แอนด์ แคร์ 888", "แฮปปี้ เพนชั่น (มีเงินปันผล)"] },
    { k: "pa", t: "คุ้มครองอุบัติเหตุ", cat: "health", items: ["พีเอ อุ่นใจรัก", "ประกันภัยอุบัติเหตุส่วนบุคคล (PA)", "กรมธรรม์ประกันภัยกลุ่ม “บีแอลเอ ปกป้อง”", "สัญญาเพิ่มเติม การประกันภัยอุบัติเหตุ (อบ.) และบันทึกแนบท้ายฆาตกรรมจลาจล (ฆจ.)", "สัญญาเพิ่มเติม แอคซิเดนท์ แคร์", "สัญญาเพิ่มเติม ค่ารักษาพยาบาลเนื่องจากอุบัติเหตุ (อบ.3 พลัส)"] },
    { k: "disab", t: "คุ้มครองทุพพลภาพ", cat: "protect", items: ["สัญญาเพิ่มเติม บีแอลเอ ทุพพลภาพ โพรเทค", "บีแอลเอ คุ้มครอง 2 พลัส"] },
    { k: "health", t: "คุ้มครองสุขภาพ", cat: "health", items: ["แวลู เฮลธ์ คิดส์ พรีเมียร์", "บีแอลเอ แฮปปี้ เฮลธ์ พรีเมียร์"] },
    { k: "ci", t: "คุ้มครองโรคร้าย", cat: "health", items: ["บีแอลเอ ลองไลฟ์แคร์ 10 และบีแอลเอ ลองไลฟ์แคร์ 99", "สัญญาเพิ่มเติม แฮปปี้ ซีไอ", "สัญญาเพิ่มเติม บีแอลเอ ซูเปอร์ แคร์", "บีแอลเอ อุ่นใจ โรคร้าย", "บีแอลเอ แคนเซอร์ แม็กซ์", "สัญญาเพิ่มเติม คุ้มครองโรคร้ายแรงและมรณกรรม"] }
  ];
  const SF_PCAT_OF = { save: "save", health: "health", retire: "retire", protect: "life", legacy: "life" }; // offers saved before V336
  const sfPc = (k) => SF_PCATS.find((c) => c.k === k);
  const sfPcatName = (o) => (sfPc(o.pcat) || {}).t || catName(o.cat);
  const SF_OWN = "__own"; // "แบบอื่น (พิมพ์ชื่อ)": a product not in the list
  const SF_REPLY = [["yes", "ตกลง"], ["think", "ขอคิดก่อน"], ["adjust", "ขอปรับแผน"], ["no", "ไม่เอา"]];
  let sfPr = null;
  const sfLastRound = (p) => { const r = roundsOf(p); return r ? offersOf(p).filter((o) => o.round === r) : []; };
  // the agreed plans of the last round that still need their quotation number
  const sfQtWait = (p) => p.stage === STG.PRESENT && sfLastRound(p).some((o) => o.reply === "yes") ? sfLastRound(p).filter((o) => o.reply === "yes") : [];
  function sfPrOpen(p, quote, picks) { // V364 · picks: the options ticked on ขั้น 3 become the plans
    if (current !== "greet") { greetBack = current; greetY = window.scrollY; }
    greetId = p.id; personId = p.id; greetHist = false; tc = null; tcPage = null; cfPage = null; cfDlg = null; sfL = null; sfKn = null; sfAn = null; if (dlg.open) dlg.close();
    const wait = sfQtWait(p);
    recMode = "pr";
    if (quote || (wait.length && wait.some((o) => !o.quoteNo || !o.appNo))) sfPr = { id: p.id, quote: true, nums: Object.fromEntries(wait.flatMap((o) => [[o.id + ":q", o.quoteNo || ""], [o.id + ":a", o.appNo || ""]])) };
    else {
      const prev = sfLastRound(p);
      const pc0 = SF_PCAT_OF[(needsOf(p).cats || [])[0]] || "";
      const dr = p.prDraft && (p.prDraft.rows || []).length ? p.prDraft.rows.map((o) => Object.assign({ cat: "", reply: "" }, o)) : null; // V364 · a draft opens as it was kept
      sfPr = { id: p.id, quote: false, why: [], decl: "", out: "", agree: [], rows: picks && picks.length ? picks : dr ? dr : prev.length ? prev.slice(0, 3).map((o) => { const pc = o.pcat || SF_PCAT_OF[o.cat] || ""; return Object.assign({ pcat: pc, cat: o.cat, plan: o.plan || "", own: !!o.plan && !((sfPc(pc) || {}).items || []).includes(o.plan), premium: o.premium, sum: o.sum || "", reply: "" }, o.from ? { from: o.from } : {}, o.cover ? { cover: o.cover } : {}); }) : [{ pcat: pc0, cat: "", plan: "", own: false, premium: "", sum: "", reply: "" }] };
    }
    go("greet"); window.scrollTo(0, 0);
  }
  // V333 · บันทึกการเสนอขาย: both numbers of every agreed plan are filled in
  const sfQtOk = (p) => { const w = sfQtWait(p); return !!w.length && w.every((o) => String(sfPr.nums[o.id + ":q"] || "").trim() && String(sfPr.nums[o.id + ":a"] || "").trim()); };
  const sfPrOn = () => current === "greet" && recMode === "pr" && !!sfPr;
  function sfPrState(rows) {
    const rep = rows.map((o) => o.reply), open = rep.map((r, i) => r ? 0 : i + 1).filter(Boolean);
    return { open, yes: rep.filter((r) => r === "yes").length, wait: rep.filter((r) => r === "think" || r === "adjust").length, no: rep.filter((r) => r === "no").length, allNo: !open.length && rep.every((r) => r === "no") };
  }
  /* V364 · แผนที่นำเสนอ: plans A / B / C (up to 3) prepared side by side · a draft can be kept before meeting the customer ·
     V367 · one page, no result buttons: "เลือกแผนนี้" on a card = the prospect agreed that plan (more than one is fine);
     no plan picked → "ผู้มุ่งหวังยังไม่เลือก?" ขอคิดก่อน / ขอปรับแผน / ไม่เอาทั้งหมด; nothing at all → บันทึก keeps a draft.
     A plan is added or changed in a bottom sheet (a centred dialog on tablet / computer).
     The answers per plan stay as before (agreed = yes, the others = no and "ไม่ได้เลือก"; think / adjust / no = every plan), so every rule after it stays the same */
  const SF_PLAN_L = ["A", "B", "C"], SF_PR_MAX = 3;
  const SF_PR_OUT = [["yes", "ตกลง"], ["think", "ขอคิดก่อน"], ["adjust", "ขอปรับแผน"], ["no", "ไม่เอาทั้งหมด"]];
  const SF_PR_WAIT = SF_PR_OUT.slice(1);
  function sfPrApply() { // the round's answer onto each plan
    const ag = sfPr.agree || [], out = ag.length ? "yes" : sfPr.out;
    sfPr.rows.forEach((o, i) => { o.reply = !out ? "" : out === "yes" ? (ag.includes(i) ? "yes" : "no") : out; if (out === "yes" && !ag.includes(i)) o.alt = true; else delete o.alt; });
  }
  const sfPrOut = () => ((sfPr.agree || []).length ? "yes" : sfPr.out || "");
  const sfPrReady = () => { const out = sfPrOut(); return !!out && (out !== "no" || !!sfPr.decl); };
  const sfMoney = (v) => (+v ? (+v).toLocaleString("th-TH") : "");
  // the options of ขั้น 3 for the needs the system recommends, of one product category (for the sheet: on top, marked แนะนำ)
  function sfPrRecs(p, pcat) {
    const seen = new Set(), out = [];
    recList(p).forEach((x) => poOpts(x[0]).forEach((o, i) => { const key = o.plan + "|" + o.sum; if (o.pcat !== pcat || seen.has(key)) return; seen.add(key); out.push({ o, i, from: "Option " + (i + 1) + " · " + poSegName(PO_SEGS[i][0]) }); }));
    return out;
  }
  // V368 · the card: letter · category · bin (top right, asks first) · plan · rows ทางเลือก / ความคุ้มครอง / ทุนประกัน / ค่าเบี้ยประกัน · 2 equal buttons
  const SF_BIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/></svg>';
  function sfPrCard(o, i) {
    const ag = (sfPr.agree || []).includes(i), L = SF_PLAN_L[i], one = sfPr.rows.length === 1, del = sfPr.del === i;
    const row = (t, v, cls) => '<li' + (cls ? ' class="' + cls + '"' : "") + "><span>" + t + "</span><b>" + v + "</b></li>";
    return '<article class="sf-plan' + (ag ? " is-on" : "") + '" data-pi="' + i + '"><div class="sf-plan-h"><span class="sf-pl sf-pl' + i + '">' + L + "</span>" + (o.pcat || o.cat ? '<span class="sf-pcat">' + esc(sfPcatName(o)) + "</span>" : "") +
      (one ? "" : '<button type="button" class="sf-bin" data-sf="prdel" data-v="' + i + '" aria-label="ลบแผน ' + L + '">' + SF_BIN + "</button>") + "</div>" +
      '<p class="sf-plan-n">' + (o.plan ? esc(o.plan) : '<span class="muted">ยังไม่ได้เลือกแบบประกัน</span>') + "</p>" +
      '<ul class="sf-rows">' + (o.from ? row("ทางเลือก", esc(o.from)) : "") + (o.cover ? row("ความคุ้มครอง", esc(o.cover)) : "") +
      row("ทุนประกัน", sfMoney(o.sum) ? sfMoney(o.sum) + " บาท" : "—") + row("ค่าเบี้ยประกัน", sfMoney(o.premium) ? sfMoney(o.premium) + " บาท/ปี" : "—", "sf-prem") + "</ul>" +
      (del ? '<div class="sf-delq" role="alert"><p>ลบแผน ' + L + ' ใช่ไหม?</p><div class="sf-plan-b"><button type="button" class="btn" data-sf="prdelno">ยกเลิก</button><button type="button" class="btn danger" data-sf="prdelok" data-v="' + i + '">ลบแผน ' + L + "</button></div></div>"
        : '<div class="sf-plan-b"><button type="button" class="btn sf-pick" data-sf="pragree" data-v="' + i + '" aria-pressed="' + ag + '" aria-label="' + (ag ? "เลือกแผน " + L + " แล้ว · แตะเพื่อยกเลิก" : "เลือกแผน " + L) + '">' + (ag ? "✓ เลือกแล้ว" : "เลือกแผนนี้") + "</button>" +
          '<button type="button" class="btn" data-sf="predit" data-v="' + i + '" aria-label="แก้ไขแผน ' + L + '">แก้ไข</button></div>') + "</article>";
  }
  // the sheet: add or change one plan · category → product (recommended options first) → premium and sum
  function sfPrSheet(p) {
    const e = sfPr.edit; if (!e) return "";
    const L = SF_PLAN_L[e.i], c = sfPc(e.pcat), recs = c ? sfPrRecs(p, e.pcat) : [], recNames = new Set(recs.map((r) => r.o.plan));
    // V368 · two dropdowns: ประเภทผลิตภัณฑ์ → เลือกผลิตภัณฑ์ (recommended options first, then every product of the category, then แบบอื่น)
    const opt = (v, t, on) => '<option value="' + esc(v) + '"' + (on ? " selected" : "") + ">" + esc(t) + "</option>";
    const rec = e.key && e.key.startsWith("po:") ? recs.find((r) => "po:" + r.o.plan + "|" + r.o.sum === e.key) : null;
    const list = '<div class="field sf-pe-f"><label for="pe_cat">ประเภทผลิตภัณฑ์</label><div class="sf-sel"><select id="pe_cat" data-pesel="cat">' + opt("", "เลือกประเภทผลิตภัณฑ์", !c) + SF_PCATS.map((x) => opt(x.k, x.t, e.pcat === x.k)).join("") + "</select></div></div>" +
      '<div class="field sf-pe-f"><label for="pe_sel">เลือกผลิตภัณฑ์</label><div class="sf-sel"><select id="pe_sel" data-pesel="plan"' + (c ? "" : " disabled") + ">" + opt("", c ? "เลือกผลิตภัณฑ์" : "เลือกประเภทผลิตภัณฑ์ก่อน", !e.key && !e.own) +
      (c && recs.length ? '<optgroup label="แนะนำจากผลวิเคราะห์">' + recs.map((r) => opt("po:" + r.o.plan + "|" + r.o.sum, r.o.plan + " · " + r.from.split(" · ")[0] + (+r.o.prem ? " · เบี้ย " + sfMoney(r.o.prem) : ""), !e.own && e.key === "po:" + r.o.plan + "|" + r.o.sum)).join("") + "</optgroup>" : "") +
      (c ? '<optgroup label="แบบประกันทั้งหมด">' + c.items.map((t) => opt("it:" + t, t, !e.own && e.key === "it:" + t)).join("") + "</optgroup>" + opt("own", "แบบอื่น (พิมพ์ชื่อเอง)", e.own) : "") + "</select></div>" +
      (rec ? '<p class="sf-pe-rec"><b>แนะนำ · ' + esc(rec.from) + "</b>" + (rec.o.cover ? "<br>" + esc(rec.o.cover) : "") + "</p>" : "") + "</div>" +
      (e.own ? '<div class="field"><label for="pe_plan">ชื่อแบบประกัน</label><input id="pe_plan" data-pe="plan" maxlength="120" autocomplete="off" value="' + esc(e.plan || "") + '"></div>' : "");
    const ok = !!c && !!String(e.plan || "").trim();
    return '<div class="sf-sheet-bg" data-sf="peclose"></div><div class="sf-sheet" role="dialog" aria-modal="true" aria-labelledby="peTitle"><div class="sf-sheet-grip" aria-hidden="true"></div>' +
      '<div class="sf-sheet-h"><span class="sf-pl sf-pl' + e.i + '">' + L + '</span><b id="peTitle">' + (e.isNew ? "เพิ่มแผน " : "แผน ") + L + '</b><button type="button" class="sf-x" data-sf="peclose" aria-label="ปิด">×</button></div>' +
      '<div class="sf-sheet-b">' + list +
      '<p class="sf-mini">เบี้ยและทุน <small class="muted">เติมให้จากทางเลือก แก้ได้</small></p><div class="sf-pe-g"><div class="field"><label for="pe_prem">เบี้ยต่อปี (บาท)</label><input id="pe_prem" data-pe="premium" type="text" inputmode="numeric" autocomplete="off" value="' + sfMoney(e.premium) + '"></div>' +
      '<div class="field"><label for="pe_sum">ทุนประกัน (บาท)</label><input id="pe_sum" data-pe="sum" type="text" inputmode="numeric" autocomplete="off" value="' + sfMoney(e.sum) + '"></div></div></div>' +
      '<div class="sf-sheet-f"><button type="button" class="btn primary" data-sf="pesave"' + (ok ? "" : " disabled") + ">บันทึกแผน " + L + "</button></div></div>";
  }
  // the bar at the bottom: a summary line + ย้อนกลับ / บันทึก (the same on every page from ขั้น 4 to ขั้น 6)
  const sfBar = (line, back, go) => '<div class="sf-bar"><div class="sf-bar-l" id="sfBarL">' + line + '</div><div class="sj-nav"><button class="btn sj-back" type="button" data-sf="' + back + '">ย้อนกลับ</button>' + go + "</div></div>";
  function sfPrForm(p) {
    const rows = sfPr.rows, ag = sfPr.agree || [], out = sfPrOut(), recs = recList(p).map((x) => x[1]);
    const wait = !ag.length ? '<div class="sf-q sf-wait" id="sfOut"><p class="sf-qt">ผู้มุ่งหวังยังไม่เลือก?</p><div class="sf-row3">' + SF_PR_WAIT.map(([k, t]) => sfOpt("prout", k, t, "", sfPr.out === k).replace('class="sf-opt"', 'class="sf-opt' + (k === "no" ? " sf-no" : "") + '"')).join("") + "</div>" +
      (sfPr.out === "no" ? '<div id="sfWhy"><p class="sf-mini">เหตุผลที่ปฏิเสธ <small class="muted">ติ๊ก 1 ข้อ</small></p><div class="sf-row2">' + SF_WHY.map((x) => sfOpt("prdecl", esc(x), x, "", sfPr.decl === x)).join("") + "</div>" + (isOth(sfPr.decl) ? othField("prwhy:" + p.id, "เหตุผล", "", "เช่น ย้ายไปต่างประเทศ") : "") + "</div>"
        : sfPr.out ? '<p class="sf-mini">เหตุผล <small class="muted">ไม่บังคับ · เลือกได้หลายข้อ</small></p><div class="pf-chips">' + ADJ_WHY.map((x) => '<button type="button" class="pf-chip" data-sf="prwhy" data-v="' + esc(x) + '" aria-pressed="' + sfPr.why.includes(x) + '">' + x + "</button>").join("") + "</div>" : "") + "</div>" : "";
    const tot = ag.reduce((a, i) => a + (+(rows[i] || {}).premium || 0), 0), skip = rows.map((o, i) => i).filter((i) => !ag.includes(i));
    const line = out === "yes" ? "<span>เลือก " + ag.map((i) => SF_PLAN_L[i]).join(", ") + (skip.length ? " · " + skip.map((i) => SF_PLAN_L[i]).join(", ") + " ไม่ได้เลือก" : "") + "</span>" + (tot ? '<span class="sf-tot">เบี้ยรวม <b>' + tot.toLocaleString("th-TH") + "</b> บาท/ปี</span>" : "")
      : out === "no" ? "<span>" + (sfPr.decl ? "ไม่เอาทั้งหมด · ปิดโอกาสขาย ระบบลบรายชื่อเองหลัง " + DECLINE_KEEP + " วัน" : "เลือกเหตุผลที่ปฏิเสธก่อน ปุ่มจึงกดได้") + "</span>"
      : out ? "<span>" + (out === "think" ? "ขอคิดก่อน" : "ขอปรับแผน") + " " + rows.length + " แผน · ระบบตั้งภารกิจติดตามให้ใน 3 วัน</span>"
      : "<span>ยังไม่ได้เลือกแผน · บันทึกเป็นร่างไว้ก่อน</span>";
    const go = out === "no" ? '<button class="btn danger sf-go" type="button" data-sf="prsave"' + (sfPr.decl ? "" : " disabled") + ">ยืนยันปฏิเสธ</button>"
      : '<button class="btn primary sf-go" type="button" data-sf="' + (out ? "prsave" : "prdraft") + '">บันทึก</button>';
    return sfPath(3, false) +
      '<section class="panel sf-panel sf-pr"><div class="sf-q"><p class="sf-qt">แผนที่นำเสนอ</p><p class="muted sf-hint">ผู้มุ่งหวังเลือกแผนไหน แตะ “เลือกแผนนี้” (มากกว่า 1 แผนได้) · เตรียมได้สูงสุด ' + SF_PR_MAX + " แผน</p>" + (recs.length ? '<p class="sf-topics">จากผลการแนะนำ: <b>' + recs.join(" · ") + "</b></p>" : "") +
      '<div class="sf-plans">' + rows.map(sfPrCard).join("") +
      (rows.length < SF_PR_MAX ? '<button type="button" class="sf-add-tile" data-sf="pradd"><span aria-hidden="true">+</span> เพิ่มแผน ' + SF_PLAN_L[rows.length] + "</button>" : "") + "</div>" +
      (rows.length >= SF_PR_MAX ? '<p class="muted sf-hint">ครบ ' + SF_PR_MAX + " แผนแล้ว · ลบแผนเพื่อเพิ่มแผนอื่น</p>" : "") + "</div>" + wait +
      sfBar(line, "prback", go) + "</section>" + '<div id="sfSheet">' + sfPrSheet(p) + "</div>";
  }
  /* V367 · one plan card for ขั้น 4–6: the letter of the plan (A / B / C of its round, kept until the policy), category, name, premium / sum, a tag on the right */
  function sfLetter(p, offerId) {
    const o = offersOf(p).find((x) => x.id === offerId); if (!o) return -1;
    const i = offersOf(p).filter((x) => x.round === o.round).indexOf(o); return i >= 0 && i < SF_PLAN_L.length ? i : -1;
  }
  function sfCard(c) { // { i, plan, cat, tag, tiles: [[label, value]], mini, body, attr }
    const L = c.i >= 0 ? '<span class="sf-pl sf-pl' + c.i + '">' + SF_PLAN_L[c.i] + "</span>" : "";
    return '<article class="sf-plan sf-card"' + (c.attr || "") + '><div class="sf-plan-h">' + L + (c.cat ? '<span class="sf-pcat">' + esc(c.cat) + "</span>" : "") + (c.tag ? '<span class="sf-tag">' + c.tag + "</span>" : "") + "</div>" +
      '<p class="sf-plan-n">' + esc(c.plan || "แผนที่ตกลง") + "</p>" + (c.mini ? '<p class="sf-mini sf-card-m">' + c.mini + "</p>" : "") +
      (c.tiles ? '<div class="sf-plan-m">' + c.tiles.map(([l, v]) => "<div><small>" + l + "</small><b>" + (v || "—") + "</b></div>").join("") + "</div>" : "") + (c.body || "") + "</article>";
  }
  // V367 · Smart App: a small link bar at the top instead of a big button in the middle of the page
  const sfSmart = (p, t) => '<div class="sf-smart"><span><b>Smart App</b> · ' + t + '</span><button class="btn sm" type="button" data-act="bla" data-id="' + p.id + '">เปิด <span aria-hidden="true">↗</span></button></div>';
  // V367 · เลขที่ใบเสนอขายและใบคำขอ: only the plans the prospect picked (with their letters) · a tag per plan · บันทึก (was ปิดการขาย) once all are in
  const sfQtFull = (o) => !!String(sfPr.nums[o.id + ":q"] || "").trim() && !!String(sfPr.nums[o.id + ":a"] || "").trim();
  const sfQtTag = (o) => sfQtFull(o) ? '<span class="sf-ok-t">✓ ครบแล้ว</span>' : '<span class="sf-wait-t">ยังไม่ครบ</span>';
  function sfQtLine(p) {
    const w = sfQtWait(p), n = w.filter(sfQtFull).length, tot = w.reduce((a, o) => a + (+o.premium || 0), 0);
    return "<span>กรอกแล้ว " + n + " จาก " + w.length + " แผน</span>" + (tot ? '<span class="sf-tot">เบี้ยรวม <b>' + tot.toLocaleString("th-TH") + "</b> บาท/ปี</span>" : "");
  }
  function sfQtForm(p) {
    const wait = sfQtWait(p), ok = sfQtOk(p);
    return sfPath(3, !!ok) + '<section class="panel sf-panel sf-quote"><div class="sf-q"><p class="sf-qt">เลขที่ใบเสนอขายและใบคำขอ</p><p class="muted sf-hint">ออกเลขที่ใน Smart App แล้วกลับมากรอกที่นี่</p>' +
      sfSmart(p, "ออกเลขที่ใบเสนอขาย / ใบคำขอ") + '<div class="sf-plans sf-plans-1">' +
      wait.map((o) => sfCard({ i: sfLetter(p, o.id), cat: sfPcatName(o), plan: o.plan || sfPcatName(o), tag: '<span data-qtag="' + o.id + '">' + sfQtTag(o) + "</span>", attr: ' data-qid="' + o.id + '"',
        mini: [o.premium ? "เบี้ย " + baht0(o.premium) + " บาท/ปี" : "", +o.sum ? "ทุน " + (+o.sum).toLocaleString("th-TH") : ""].filter(Boolean).join(" · "),
        body: '<div class="sf-qt-g">' + [["q", "เลขที่ใบเสนอขาย", "เช่น Q-6911-00000"], ["a", "เลขที่ใบคำขอ", "เช่น A-6911-00000"]].map(([k, t, ph]) => '<div class="field"><label for="qt_' + o.id + k + '">' + t + ' <span class="req" aria-hidden="true">*</span></label><input id="qt_' + o.id + k + '" data-qt="' + o.id + '" data-qk="' + k + '" maxlength="30" autocomplete="off" required aria-required="true" placeholder="' + ph + '" value="' + esc(sfPr.nums[o.id + ":" + k] || "") + '"></div>').join("") + "</div>" })).join("") + "</div></div>" +
      sfBar(sfQtLine(p), "qtback", '<button class="btn primary sf-go" type="button" data-sf="qtsave"' + (ok ? "" : " disabled") + ">บันทึก</button>") + "</section>";
  }
  function sfPrPage(p) { return '<div class="sf-hd"><div id="ppHd">' + hdHtml(p, false, "") + "</div>" + coInfo(p) + svLink(p) + "</div>" + '<div class="home pp"><div id="sfBox" data-sfk="pr">' + (sfPr.quote ? sfQtForm(p) : sfPrForm(p)) + "</div></div>"; }
  const sfPrDraw = (p) => { const b = $("#sfBox"); if (b) b.innerHTML = sfPr.quote ? sfQtForm(p) : sfPrForm(p); };
  // V364 · บันทึกร่าง: the plans are kept with the name (no contact, no task, the stage stays) until the result is saved
  function sfPrDraft(p) {
    if (masked(p)) return;
    p.prDraft = { at: todayISO, rows: sfPr.rows.map((o) => ({ pcat: o.pcat || "", plan: (o.plan || "").trim(), own: !!o.own, premium: o.premium || "", sum: o.sum || "", ...(o.from ? { from: o.from } : {}), ...(o.cover ? { cover: o.cover } : {}) })) };
    save(); sfPr = null; recMode = "tc"; leaveGreet(); toast("บันทึกร่างแผนแล้ว · กลับมาบันทึกผลหลังนำเสนอได้", true);
  }
  function sfPrSave(p) {
    if (!sfPrReady() || masked(p) || sfPr.busy) return;
    if (sfPr.out === "no" && isOth(sfPr.decl) && othNeed("prwhy:" + p.id)) return; // V364 · "อื่น ๆ" needs its words
    sfPrApply(); // V364 · the round's answer onto each plan
    const rows = sfPr.rows, s = sfPrState(rows); if (s.open.length || (s.allNo && !sfPr.decl)) return;
    sfPr.busy = true;
    const snap = JSON.stringify(S); let ok = true;
    try {
      if (s.allNo) recordContact(p, { meet: false, reach: "talked", out: "no", nx: "", picks: [sfPr.decl], note: isOth(sfPr.decl) ? "เหตุผลที่ปฏิเสธ: " + othVal("prwhy:" + p.id) : "", date: todayISO, time: "", months: 1, offers: [], why: [], pick: "", chance: "", early: false, policy: null, journey: false }, null);
      else recordContact(p, { meet: false, reach: "talked", out: "yes", nx: p.stage === STG.ANALYZE ? "presented" : "again", noAppt: true, holdApply: true, sj: true, journey: true, picks: [], note: "", date: todayISO, time: "", months: 1,
        offers: rows.map((o) => ({ cat: (sfPc(o.pcat) || {}).cat || o.cat || "", pcat: o.pcat || "", plan: (o.plan || "").trim(), premium: o.premium ? String(o.premium) : "", sum: o.sum || "", reply: o.reply, ...(o.alt ? { alt: true } : {}), ...(o.from ? { from: o.from } : {}), ...(o.cover ? { cover: o.cover } : {}) })), why: sfPr.why.slice(), pick: "", chance: "", early: false, policy: null }, null);
      delete p.prDraft; // V364 · the draft is now the round
      save();
    } catch (err) { ok = false; }
    if (!ok) { try { S = JSON.parse(snap); save(); } catch (e2) {} sfPr.busy = false; render(); return toast("บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", true); }
    if (s.yes) { sfPrOpen(p, true); return toast("บันทึกผลการเสนอขายแล้ว · ใส่เลขที่ใบเสนอขายและใบคำขอ", true); }
    sfPr = null; recMode = "tc"; leaveGreet();
    toast(s.allNo ? "ปิดโอกาสการขายเรียบร้อยแล้ว" : "บันทึกแล้ว · เตือนให้ติดตามใน 3 วัน", true);
  }
  function sfQtSave(p) {
    const wait = sfQtWait(p); if (!sfQtOk(p)) return;
    wait.forEach((o) => { o.quoteNo = String(sfPr.nums[o.id + ":q"]).trim(); o.appNo = String(sfPr.nums[o.id + ":a"]).trim(); }); // V333 · เลขที่ใบคำขอ: the number only (no application keying)
    // V337 · the numbers also go to "ใบคำขอและกรมธรรม์" of the ปิดการขาย stage (the same record the stage already shows: received → company status)
    wait.forEach((o) => { const as = p.apps || (p.apps = []), ex = as.find((x) => x.offerId === o.id), rec = { plan: o.plan || sfPcatName(o), quote: o.quoteNo, appNo: o.appNo, premium: +o.premium || 0, upd: thDate(todayISO, { day: "numeric", month: "short" }) };
      if (ex) Object.assign(ex, rec); else as.push(Object.assign({ id: nid("ap"), offerId: o.id, status: "received" }, rec)); });
    p.agreed = wait[0].id; setStage(p, STG.APPLY, "ปิดการขาย · ใส่เลขที่ใบเสนอขายและใบคำขอแล้ว");
    S.tasks.filter((t) => t.prospectId === p.id && t.status !== "done" && t.reason === "ใส่เลขที่ใบเสนอขายและใบคำขอ").forEach((t) => { t.status = "done"; t.doneDate = todayISO; t.result = "ใส่เลขที่ใบเสนอขายและใบคำขอแล้ว"; t.chained = true; }); // V339 · no late "ถัดไป …" message on another page: the closing page already shows the next step
    save(); sfPr = null; recMode = "tc"; greetId = null; openPerson(p.id); toast("ปิดการขายแล้ว · " + pName(p) + " เข้าสู่ขั้น" + STAGES[STG.APPLY].label, true);
  }
  // leaving the quotation page without the number: the agreed plan is kept, and a task reminds the agent today
  function sfQtLeave(p) {
    if (sfQtWait(p).some((o) => !o.quoteNo || !o.appNo) && !S.tasks.some((t) => t.prospectId === p.id && t.status !== "done" && t.reason === "ใส่เลขที่ใบเสนอขายและใบคำขอ")) { addCallback(p, todayISO, "ใส่เลขที่ใบเสนอขายและใบคำขอ"); S.tasks[S.tasks.length - 1].openedAt = new Date().toISOString(); /* V339 · opened after today's presentation, so the record of that talk does not close it at once (found in the 100-user simulation) */ save(); }
    sfPr = null; recMode = "tc"; leaveGreet();
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-sf]"); if (!b || current !== "greet") return;
    const p = findP(greetId), box = $("#sfBox"); if (!p || !box) return;
    const k = b.dataset.sf, v = b.dataset.v;
    if (box.dataset.sfk !== "pr" || !sfPr) return;
    if (sfPr.quote) { if (k === "qtsave") return sfQtSave(p); if (k === "qtback") return sfQtLeave(p); return; }
    const e0 = sfPr.edit;
    if (k === "pragree") { const ag = sfPr.agree || (sfPr.agree = []), i = ag.indexOf(+v); i >= 0 ? ag.splice(i, 1) : ag.push(+v); ag.sort(); if (ag.length) { sfPr.out = ""; sfPr.decl = ""; sfPr.why = []; } } // V367 · a plan picked = agreed
    else if (k === "prout") { sfPr.out = sfPr.out === v ? "" : v; sfPr.agree = []; sfPr.decl = ""; sfPr.why = []; }
    else if (k === "prwhy") { const i = sfPr.why.indexOf(v); i >= 0 ? sfPr.why.splice(i, 1) : sfPr.why.push(v); }
    else if (k === "prdecl") sfPr.decl = v;
    else if (k === "prdraft") return sfPrDraft(p);
    else if (k === "prsave") return sfPrSave(p);
    else if (k === "prback") { sfPr = null; recMode = "tc"; return leaveGreet(); }
    else if (k === "prdel") { if (sfPr.rows.length < 2) return; sfPr.del = +v; } // V368 · the bin asks first, in the card
    else if (k === "prdelno") sfPr.del = null;
    else if (k === "prdelok") { const d = +v; sfPr.del = null; if (sfPr.rows.length < 2) return; sfPr.rows.splice(d, 1); sfPr.agree = (sfPr.agree || []).filter((i) => i !== d).map((i) => (i > d ? i - 1 : i)); }
    // V367 · the sheet
    else if (k === "pradd" || k === "predit") {
      if (k === "pradd" && sfPr.rows.length >= SF_PR_MAX) return;
      const i = k === "pradd" ? sfPr.rows.length : +v, o = sfPr.rows[i] || {}, items = (sfPc(o.pcat) || {}).items || [];
      const pc = o.pcat || (k === "pradd" ? "" : SF_PCAT_OF[o.cat] || ""), rec = o.from && o.plan ? sfPrRecs(p, pc).find((x) => x.o.plan === o.plan && +x.o.sum === +o.sum) : null;
      const key = !o.plan ? "" : rec ? "po:" + rec.o.plan + "|" + rec.o.sum : items.includes(o.plan) ? "it:" + o.plan : "";
      sfPr.edit = { i, isNew: k === "pradd", pcat: pc, plan: o.plan || "", own: !!o.plan && !key, premium: o.premium || "", sum: o.sum || "", from: rec ? o.from : "", cover: rec ? o.cover || rec.o.cover || "" : "", key }; // a plan from ขั้น 3 shows as its option; any other name as แบบอื่น
      sfSheetDraw(p, true); return;
    }
    else if (k === "peclose") { sfPr.edit = null; return sfSheetDraw(p); }
    else if (k === "pesave" && e0) {
      if (!sfPc(e0.pcat) || !String(e0.plan || "").trim()) return;
      const row = { pcat: e0.pcat, cat: "", plan: String(e0.plan).trim(), own: !!e0.own, premium: e0.premium || "", sum: e0.sum || "", reply: "" }; if (e0.cover) row.cover = e0.cover; if (e0.from) row.from = e0.from;
      if (e0.isNew) sfPr.rows.push(row); else sfPr.rows[e0.i] = row;
      sfPr.edit = null; document.body.classList.remove("sf-sheet-on"); sfPrDraw(p);
      const c = document.querySelector('.sf-plan[data-pi="' + e0.i + '"]'); if (c && c.scrollIntoView) c.scrollIntoView({ block: "nearest", behavior: "smooth" });
      return;
    }
    else return;
    sfPrDraw(p);
  });
  // V367 · only the sheet is drawn again while it is open (the page behind keeps its place)
  function sfSheetDraw(p, first) {
    const w = $("#sfSheet"); if (!w) return;
    const sc = w.querySelector(".sf-sheet-b"), top = sc ? sc.scrollTop : 0, x = (w.querySelector(".sf-scroll") || {}).scrollLeft || 0;
    w.innerHTML = sfPrSheet(p); document.body.classList.toggle("sf-sheet-on", !!sfPr.edit);
    const nb = w.querySelector(".sf-sheet-b"); if (nb && !first) nb.scrollTop = top; const ns = w.querySelector(".sf-scroll"); if (ns && !first) ns.scrollLeft = x;
    if (first && sfPr.edit) { const h = w.querySelector(".sf-x"); if (h) h.focus(); }
  }
  // V368 · the two dropdowns of the sheet
  document.addEventListener("change", (ev) => {
    const el = ev.target.closest("[data-pesel]"); if (!el || !sfPrOn() || !sfPr.edit) return;
    const p = findP(greetId), e0 = sfPr.edit, v = el.value;
    if (el.dataset.pesel === "cat") { if (e0.pcat !== v) { e0.pcat = v; e0.key = ""; e0.own = false; e0.plan = ""; e0.from = ""; e0.cover = ""; } sfSheetDraw(p); const n = $("#pe_sel"); if (n && !n.disabled) n.focus(); return; }
    if (v === "own") { e0.own = true; e0.plan = ""; e0.key = ""; e0.from = ""; e0.cover = ""; sfSheetDraw(p); const t = $("#pe_plan"); if (t) t.focus(); return; }
    e0.own = false; e0.key = v; e0.from = ""; e0.cover = "";
    if (v.startsWith("po:")) { const r = sfPrRecs(p, e0.pcat).find((x) => "po:" + x.o.plan + "|" + x.o.sum === v); if (r) { e0.plan = r.o.plan; e0.premium = r.o.prem ? String(r.o.prem) : e0.premium; e0.sum = r.o.sum ? String(r.o.sum) : e0.sum; e0.from = r.from; e0.cover = r.o.cover || ""; } }
    else e0.plan = v ? v.slice(3) : "";
    sfSheetDraw(p);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && sfPrOn() && sfPr.edit) { sfPr.edit = null; sfSheetDraw(findP(greetId)); } });
  document.addEventListener("input", (e) => {
    if (!sfPrOn()) return;
    const q = e.target.closest("[data-qt]");
    if (q && sfPr.quote) { sfPr.nums[q.dataset.qt + ":" + q.dataset.qk] = q.value; const p = findP(greetId), ok = sfQtOk(p); const g = $('[data-sf="qtsave"]'); if (g) g.disabled = !ok;
      const o = sfQtWait(p).find((x) => x.id === q.dataset.qt), t = document.querySelector('[data-qtag="' + q.dataset.qt + '"]'); if (o && t) t.innerHTML = sfQtTag(o); const l = $("#sfBarL"); if (l) l.innerHTML = sfQtLine(p); return; } // V367 · tags and the line in place
    const el = e.target.closest("[data-pe]"), ed = sfPr.edit; if (!el || !ed) return; // V367 · the sheet
    const k = el.dataset.pe;
    if (k === "premium" || k === "sum") { const n = +String(el.value).replace(/[^0-9]/g, "") || ""; ed[k] = n; el.value = n ? n.toLocaleString("th-TH") : ""; }
    else { ed.plan = el.value; const g = $('[data-sf="pesave"]'); if (g) g.disabled = !el.value.trim(); }
  });
