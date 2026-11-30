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
    const body = g === "g1" ? fields(keys) +
        '<div class="kn-f field"><label for="kn_pnote">บันทึกเพิ่มเติม</label><textarea id="kn_pnote" data-knt="pnote" rows="2">' + esc(p.note || "") + '</textarea><small class="muted kn-warn">ไม่ต้องบันทึกข้อมูลสุขภาพหรือโรคประจำตัว</small></div>'
      : (g === "g2" ? lwFormCard(p) : "") + (g === "g2" && (p.topics || []).length ? '<p class="sf-topics">ความสนใจจากการคุย: <b>' + p.topics.map(esc).join(" · ") + "</b></p>" : "") + fields(keys); // V364 · บัญชีชีวิตดี 4 ด้าน on top of part 2
    return sfPath(1, sfKn.tab === 2) + (sfKn.fresh ? '<p class="sf-ok" role="status"><b>เพิ่มเป็นผู้มุ่งหวังแล้ว</b>' + (p.chance ? " · โอกาสในการเข้าพบ: " + CHANCE[p.chance] : "") + "</p>" : "") + sfKnTabs(p) +
      '<section class="panel know sf-panel sf-kn" id="sfKnSec"><div class="panel-head"><div><h2>' + (sfKn.tab + 1) + ". " + t + '</h2></div></div><div class="kn-body">' + body + "</div>" +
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
      sfPr = { id: p.id, quote: false, why: [], decl: "", out: "", agree: [], rows: picks && picks.length ? picks : dr ? dr : prev.length ? prev.slice(0, 3).map((o) => { const pc = o.pcat || SF_PCAT_OF[o.cat] || ""; return { pcat: pc, cat: o.cat, plan: o.plan || "", own: !!o.plan && !((sfPc(pc) || {}).items || []).includes(o.plan), premium: o.premium, sum: o.sum || "", reply: "" }; }) : [{ pcat: pc0, cat: "", plan: "", own: false, premium: "", sum: "", reply: "" }] };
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
  // the products of the chosen category only; "แบบอื่น" for a product not in the list
  function sfPlanSel(o, i) {
    const c = sfPc(o.pcat);
    if (!c) return '<select id="pr_sel' + i + '" data-prsel disabled><option>เลือกผลิตภัณฑ์ที่นำเสนอก่อน</option></select>';
    return '<select id="pr_sel' + i + '" data-prsel><option value="">เลือกแบบประกัน</option>' + c.items.map((t) => '<option value="' + esc(t) + '"' + (!o.own && o.plan === t ? " selected" : "") + ">" + esc(t) + "</option>").join("") +
      '<option value="' + SF_OWN + '"' + (o.own ? " selected" : "") + ">แบบอื่น (พิมพ์ชื่อ)</option></select>";
  }
  /* V364 · แผนที่นำเสนอ: plans A / B / C (up to 3) prepared side by side, no answer per plan · a draft can be kept before meeting the customer ·
     after presenting, one result for the round: ตกลง (which plans) · ขอคิดก่อน · ขอปรับแผน · ไม่เอาทั้งหมด → the same answers per plan as before
     (agreed = yes, the others = no and marked "ไม่ได้เลือก"; think / adjust / no = every plan), so every rule after it stays the same */
  const SF_PLAN_L = ["A", "B", "C"], SF_PR_MAX = 3;
  const SF_PR_OUT = [["yes", "ตกลง"], ["think", "ขอคิดก่อน"], ["adjust", "ขอปรับแผน"], ["no", "ไม่เอาทั้งหมด"]];
  function sfPrApply() { // the round's answer onto each plan
    const out = sfPr.out, ag = sfPr.agree || [];
    sfPr.rows.forEach((o, i) => { o.reply = !out ? "" : out === "yes" ? (ag.includes(i) ? "yes" : "no") : out; if (out === "yes" && !ag.includes(i)) o.alt = true; else delete o.alt; });
  }
  const sfPrReady = () => !!sfPr.out && (sfPr.out !== "yes" || (sfPr.agree || []).length > 0) && (sfPr.out !== "no" || !!sfPr.decl);
  function sfPrForm(p) {
    const rows = sfPr.rows, money = (v) => (+v ? (+v).toLocaleString("th-TH") : ""), out = sfPr.out || "", ag = sfPr.agree || [];
    const recs = recList(p).map((x) => x[1]);
    const nm = (o) => o.plan || sfPcatName(o) || "ยังไม่ได้เลือกแบบประกัน";
    const card = (o, i) => '<div class="sf-pol sf-plan" data-pi="' + i + '"><div class="sf-pol-h"><b><span class="sf-pl sf-pl' + i + '">' + SF_PLAN_L[i] + "</span>" + (o.from ? esc(sfPcatName(o)) + " · " + esc(o.from) : "แผน " + SF_PLAN_L[i]) + "</b>" + (rows.length > 1 ? '<button type="button" class="linkbtn sf-pol-del" data-sf="prdel" data-v="' + i + '" aria-label="ลบแผน ' + SF_PLAN_L[i] + '">ลบ</button>' : "") + "</div>" +
      '<p class="sf-mini">ผลิตภัณฑ์ที่นำเสนอ</p><div class="sf-pcats">' + SF_PCATS.map((c) => sfOpt("prcat", c.k, c.t, "", o.pcat === c.k)).join("") + "</div>" +
      '<div class="sf-pol-g sf-plan-g"><div class="field sf-wide"><label for="pr_sel' + i + '">เลือกแบบประกันที่นำเสนอ</label>' + sfPlanSel(o, i) + "</div>" +
      (o.own ? '<div class="field sf-wide"><label for="pr_plan' + i + '">ชื่อแบบประกัน</label><input id="pr_plan' + i + '" data-pr="plan" maxlength="120" autocomplete="off" value="' + esc(o.plan || "") + '"></div>' : "") +
      '<div class="field"><label for="pr_prem' + i + '">เบี้ยต่อปี (บาท)</label><input id="pr_prem' + i + '" data-pr="premium" type="text" inputmode="numeric" autocomplete="off" value="' + money(o.premium) + '"></div>' +
      '<div class="field"><label for="pr_sum' + i + '">ทุนประกัน (บาท)</label><input id="pr_sum' + i + '" data-pr="sum" type="text" inputmode="numeric" autocomplete="off" value="' + money(o.sum) + '"></div></div></div>';
    let n = 1;
    const cmp = rows.length > 1 ? '<div class="sf-q" id="sfCmp"><p class="sf-qt">' + (++n) + '. เปรียบเทียบแผน</p><div class="sf-cmp-w"><table class="sf-cmp"><thead><tr><th></th>' + rows.map((o, i) => '<th><span class="sf-pl sf-pl' + i + '">' + SF_PLAN_L[i] + "</span></th>").join("") + "</tr></thead><tbody>" +
      "<tr><th>ผลิตภัณฑ์</th>" + rows.map((o) => "<td>" + esc(sfPcatName(o) || "—") + "</td>").join("") + "</tr>" +
      "<tr><th>แบบประกัน</th>" + rows.map((o) => "<td>" + esc(o.plan || "—") + "</td>").join("") + "</tr>" +
      "<tr><th>ทุนประกัน</th>" + rows.map((o) => '<td class="n">' + (money(o.sum) || "—") + "</td>").join("") + "</tr>" +
      '<tr class="tot"><th>เบี้ย/ปี</th>' + rows.map((o) => '<td class="n">' + (money(o.premium) || "—") + "</td>").join("") + "</tr></tbody></table></div></div>" : "";
    const res = '<div class="sf-q" id="sfOut"><p class="sf-qt">' + (++n) + '. ผลการนำเสนอ <small class="muted">บันทึกหลังนำเสนอแล้ว</small></p><div class="sf-row4 sf-out">' + SF_PR_OUT.map(([k, t]) => sfOpt("prout", k, t, "", out === k)).join("") + "</div>" +
      (out === "yes" ? '<p class="sf-mini">ตกลงแผนไหน <small class="muted">เลือกได้มากกว่า 1</small></p><div class="pf-chips sf-agree">' + rows.map((o, i) => '<button type="button" class="pf-chip" data-sf="pragree" data-v="' + i + '" aria-pressed="' + ag.includes(i) + '"><span class="sf-pl sf-pl' + i + '">' + SF_PLAN_L[i] + "</span>" + esc(nm(o)) + (+o.premium ? " · " + money(o.premium) : "") + "</button>").join("") + "</div>" : "") + "</div>";
    const why = out === "no" ? '<div class="sf-q" id="sfWhy"><p class="sf-qt">' + (++n) + '. เหตุผลที่ปฏิเสธ <small class="muted">ติ๊ก 1 ข้อ</small></p><div class="sf-row2">' + SF_WHY.map((x) => sfOpt("prdecl", esc(x), x, "", sfPr.decl === x)).join("") + "</div>" + (isOth(sfPr.decl) ? othField("prwhy:" + p.id, "เหตุผล", "", "เช่น ย้ายไปต่างประเทศ") : "") + "</div>"
      : out === "think" || out === "adjust" ? '<div class="sf-q"><p class="sf-qt">' + (++n) + '. เหตุผลที่ขอคิดก่อน / ขอปรับแผน <small class="muted">ไม่บังคับ · เลือกได้หลายข้อ</small></p><div class="pf-chips">' + ADJ_WHY.map((x) => '<button type="button" class="pf-chip" data-sf="prwhy" data-v="' + esc(x) + '" aria-pressed="' + sfPr.why.includes(x) + '">' + x + "</button>").join("") + "</div></div>" : "";
    const tot = ag.reduce((a, i) => a + (+(rows[i] || {}).premium || 0), 0), skip = rows.map((o, i) => i).filter((i) => !ag.includes(i));
    const sum = !sfPrReady() ? "" : '<p class="sf-sum"><b>สรุป:</b> ' + (out === "yes" ? "ตกลง " + ag.length + " แผน" + (tot ? " · เบี้ยรวม " + tot.toLocaleString("th-TH") + " บาท/ปี" : "") + (skip.length ? " · แผน " + skip.map((i) => SF_PLAN_L[i]).join(", ") + " ไม่ได้เลือก" : "") + " · ต่อไปใส่เลขที่ใบเสนอขายและใบคำขอของแผนที่ตกลง"
      : out === "no" ? "ไม่เอาทั้งหมด · ปิดโอกาสขาย ระบบลบรายชื่อเองหลัง " + DECLINE_KEEP + " วัน" : (out === "think" ? "ขอคิดก่อน" : "ขอปรับแผน") + " " + rows.length + " แผน · ระบบตั้งภารกิจติดตามให้ใน 3 วัน") + "</p>";
    const btn = !out ? '<button class="btn primary sf-go" type="button" disabled>บันทึกผล</button>'
      : out === "yes" ? '<button class="btn primary sf-go" type="button" data-sf="prsave"' + (ag.length ? "" : " disabled") + ">บันทึกการเสนอขาย</button>"
      : out === "no" ? '<button class="btn danger sf-go" type="button" data-sf="prsave"' + (sfPr.decl ? "" : " disabled") + ">ยืนยันปฏิเสธ</button>"
      : '<button class="btn sf-go sf-later" type="button" data-sf="prsave">บันทึก</button>';
    return sfPath(3, false) +
      '<section class="panel sf-panel sf-pr"><div class="sf-q"><p class="sf-qt">1. แผนที่นำเสนอ <small class="muted">เตรียมได้สูงสุด ' + SF_PR_MAX + " แผน ให้ผู้มุ่งหวังเปรียบเทียบ</small></p>" + (recs.length ? '<p class="sf-topics">จากผลการแนะนำ: <b>' + recs.join(" · ") + "</b></p>" : "") + '<div class="sf-plans">' + rows.map(card).join("") +
      (rows.length < SF_PR_MAX ? '<button type="button" class="sf-add-tile" data-sf="pradd"><span aria-hidden="true">+</span> เพิ่มแผน ' + SF_PLAN_L[rows.length] + "</button>" : '<p class="muted sf-hint">ครบ ' + SF_PR_MAX + " แผนแล้ว · ลบแผนเพื่อเพิ่มแผนอื่น</p>") + "</div></div>" + cmp + res + why + sum +
      (!out ? '<p class="sf-note">ยังไม่ได้นำเสนอ? กด “บันทึกร่าง” เก็บแผนไว้ก่อนได้</p>' : "") +
      '<button class="btn ghost sf-draft" type="button" data-sf="prdraft">บันทึกร่าง (ยังไม่ได้นำเสนอ)</button>' +
      '<div class="step-nav sj-nav"><button class="btn sj-back" type="button" data-sf="prback">ย้อนกลับ</button>' + btn + "</div></section>";
  }
  function sfQtForm(p) {
    const wait = sfQtWait(p), ok = sfQtOk(p);
    const other = sfLastRound(p).filter((o) => o.reply !== "yes");
    return sfPath(3, !!ok) + '<section class="panel sf-panel sf-quote"><div class="sf-q"><p class="sf-qt">2. เลขที่ใบเสนอขายและใบคำขอ</p><p class="muted sf-hint">ยังอยู่ระหว่างเสนอขาย ออกเลขที่ใบเสนอขายและเลขที่ใบคำขอ ที่ระบบ Smart App จากนั้นกลับมาบันทึกที่ระบบ AAM</p>' +
      '<button class="btn sf-ext" type="button" data-act="bla" data-id="' + p.id + '">เข้าสู่ Smart App</button></div>' +
      wait.map((o) => '<div class="sf-pol" data-qid="' + o.id + '"><div class="sf-pol-h"><b>' + esc(o.plan || sfPcatName(o)) + '</b></div><p class="sf-mini">' + [sfPcatName(o), o.premium ? "เบี้ย " + baht0(o.premium) + " บาท/ปี" : "", +o.sum ? "ทุน " + (+o.sum).toLocaleString("th-TH") : ""].filter(Boolean).join(" · ") + "</p>" + '<div class="sf-pol-g sf-qt-g">' + [
        ["q", "เลขที่ใบเสนอขาย"], ["a", "เลขที่ใบคำขอ"]].map(([k, t]) => '<div class="field"><label for="qt_' + o.id + k + '">' + t + ' <span class="req" aria-hidden="true">*</span></label><input id="qt_' + o.id + k + '" data-qt="' + o.id + '" data-qk="' + k + '" maxlength="30" autocomplete="off" required aria-required="true" value="' + esc(sfPr.nums[o.id + ":" + k] || "") + '"></div>').join("") + "</div></div>").join("") + // V360 · the plan card closes here, so the buttons sit at the end of the form like every step
      (other.length ? '<p class="muted sf-hint">' + other.map((o) => esc(o.plan || sfPcatName(o) || "แผนอื่น") + " " + (o.alt ? "ไม่ได้เลือก" : REPLY[o.reply][0])).join(" · ") + " · ไม่ต้องใส่เลขตอนนี้</p>" : "") +
      '<div class="step-nav sj-nav"><button class="btn sj-back" type="button" data-sf="qtback">ย้อนกลับ</button><button class="btn primary sf-go" type="button" data-sf="qtsave"' + (ok ? "" : " disabled") + ">ปิดการขาย</button></div></section>";
  }
  function sfPrPage(p) { return '<div class="sf-hd"><div id="ppHd">' + hdHtml(p, false, "") + "</div>" + coInfo(p) + svLink(p) + "</div>" + '<div class="home pp"><div id="sfBox" data-sfk="pr">' + (sfPr.quote ? sfQtForm(p) : sfPrForm(p)) + "</div></div>"; }
  const sfPrDraw = (p) => { const b = $("#sfBox"); if (b) b.innerHTML = sfPr.quote ? sfQtForm(p) : sfPrForm(p); };
  // V364 · บันทึกร่าง: the plans are kept with the name (no contact, no task, the stage stays) until the result is saved
  function sfPrDraft(p) {
    if (masked(p)) return;
    p.prDraft = { at: todayISO, rows: sfPr.rows.map((o) => ({ pcat: o.pcat || "", plan: (o.plan || "").trim(), own: !!o.own, premium: o.premium || "", sum: o.sum || "", ...(o.from ? { from: o.from } : {}) })) };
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
        offers: rows.map((o) => ({ cat: (sfPc(o.pcat) || {}).cat || o.cat || "", pcat: o.pcat || "", plan: (o.plan || "").trim(), premium: o.premium ? String(o.premium) : "", sum: o.sum || "", reply: o.reply, ...(o.alt ? { alt: true } : {}) })), why: sfPr.why.slice(), pick: "", chance: "", early: false, policy: null }, null);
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
    const r = b.closest("[data-pi]"), row = r ? sfPr.rows[+r.dataset.pi] : null;
    if (k === "prcat" && row) { row.pcat = row.pcat === v ? "" : v; if (!row.own && !((sfPc(row.pcat) || {}).items || []).includes(row.plan)) row.plan = ""; }
    else if (k === "prout") { sfPr.out = v; sfPr.agree = v === "yes" ? (sfPr.rows.length === 1 ? [0] : sfPr.agree || []) : []; if (v !== "no") sfPr.decl = ""; if (v !== "think" && v !== "adjust") sfPr.why = []; } // V364 · one result for the round
    else if (k === "pragree") { const ag = sfPr.agree || (sfPr.agree = []), i = ag.indexOf(+v); i >= 0 ? ag.splice(i, 1) : ag.push(+v); ag.sort(); }
    else if (k === "prdraft") return sfPrDraft(p);
    else if (k === "prdel") { const d = +v; sfPr.rows.splice(d, 1); sfPr.agree = (sfPr.agree || []).filter((i) => i !== d).map((i) => (i > d ? i - 1 : i)); }
    else if (k === "pradd") { if (sfPr.rows.length >= SF_PR_MAX) return; sfPr.rows.push({ pcat: "", cat: "", plan: "", own: false, premium: "", sum: "", reply: "" }); sfPrDraw(p); const n = document.querySelector(".sf-plan:last-of-type"); if (n && n.scrollIntoView) n.scrollIntoView({ block: "start", behavior: "smooth" }); return; }
    else if (k === "prwhy") { const i = sfPr.why.indexOf(v); i >= 0 ? sfPr.why.splice(i, 1) : sfPr.why.push(v); }
    else if (k === "prdecl") sfPr.decl = v;
    else if (k === "prsave") return sfPrSave(p);
    else if (k === "prback") { sfPr = null; recMode = "tc"; return leaveGreet(); }
    else return;
    sfPrDraw(p);
  });
  document.addEventListener("change", (e) => {
    const el = e.target.closest("[data-prsel]"); if (!el || !sfPrOn() || sfPr.quote) return;
    const r = el.closest("[data-pi]"), row = r && sfPr.rows[+r.dataset.pi]; if (!row) return;
    if (el.value === SF_OWN) { if (!row.own) { row.own = true; row.plan = ""; } } else { row.own = false; row.plan = el.value; }
    sfPrDraw(findP(greetId)); if (row.own) { const t = $("#pr_plan" + r.dataset.pi); if (t) t.focus(); }
  });
  document.addEventListener("input", (e) => {
    if (!sfPrOn()) return;
    const q = e.target.closest("[data-qt]");
    if (q && sfPr.quote) { sfPr.nums[q.dataset.qt + ":" + q.dataset.qk] = q.value; const p = findP(greetId), ok = sfQtOk(p); const g = $('[data-sf="qtsave"]'); if (g) g.disabled = !ok; return; }
    const el = e.target.closest("[data-pr]"), r = el && el.closest("[data-pi]"); if (!el || !r) return;
    const row = sfPr.rows[+r.dataset.pi], k = el.dataset.pr; if (!row) return;
    if (k === "premium" || k === "sum") { const n = +String(el.value).replace(/[^0-9]/g, "") || ""; row[k] = n; el.value = n ? n.toLocaleString("th-TH") : ""; } else row[k] = el.value;
  });
