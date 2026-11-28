  /* ---------- person page: one name, its sales path, a conversation recorder and a profile filled bit by bit ---------- */
  const INTERESTS = ["ค่ารักษาพยาบาล", "คุ้มครองครอบครัว", "ออมเงิน", "เกษียณ", "ลดหย่อนภาษี", "โรคร้ายแรง", "อุบัติเหตุ", "การศึกษาลูก"];
  const DECLINE = ["มีประกันพอแล้ว", "ยังไม่มีงบ", "ไม่ชอบประกัน", "ไม่สะดวกให้ข้อมูล"];
  // six things to learn about the person, each answered with a tap; no typing needed
  let personId = null, personBack = "prospects", personFresh = false, freshUntil = 0;
  const prof = (p) => p.profile || (p.profile = {});
  // a task opened from "ภารกิจวันนี้": the person page shows where it came from and leads back there
  let fromTask = null;
  function scrollToKnow() { setTimeout(() => { const c = $("#knowSec"), h = $("header.top"); if (c) window.scrollTo({ top: c.getBoundingClientRect().top + window.scrollY - (h ? h.getBoundingClientRect().bottom : 0) - 12, behavior: "smooth" }); }, 60); }
  function scrollToConv() { setTimeout(() => { const c = $(".panel.conv"), h = $("header.top"); if (c) window.scrollTo({ top: c.getBoundingClientRect().top + window.scrollY - (h ? h.getBoundingClientRect().bottom : 0) - 12, behavior: "smooth" }); }, 60); }
  function goTask(tk) {
    const p = findP(tk.prospectId);
    if (!p || masked(p) || isClient(p)) return dlgResult(p, tk.kind === "callback" && p ? callKind(p) : tk.kind, tk);
    const pa = PROSPECT_TASKS.includes(tk.kind) && prospectAct(p);
    if (pa && pa.page === "person") { openPerson(p.id); fromTask = tk.id; return render(); } // V242 · "ชวนคุยเพิ่มเติม" → the prospect page, not a pop-up
    if (!p.listed && p.stage >= STG.ANALYZE) { fromTask = null; return openRec(p, tk, "cf"); } // V249 · contact + the outcomes of this step (e.g. ลูกค้าตกลง / ขอพิจารณา)
    fromTask = null; return openRec(p, tk, "tc"); // V226 · every contact task opens the record page
  }
  function taskBar(p) {
    const tk = fromTask && S.tasks.find((x) => x.id === fromTask);
    if (!tk || tk.prospectId !== p.id) return "";
    const back = '<button class="btn sm' + (tk.status === "done" ? " primary" : "") + '" type="button" data-act="backTasks">‹ ภารกิจวันนี้</button>';
    if (tk.status === "done") return '<div class="pp-task done" role="status"><b>บันทึกแล้ว' + (tk.nextNote ? " · ถัดไป: " + esc(tk.nextNote) : " · ภารกิจนี้สำเร็จ") + "</b>" + back + "</div>";
    if (tk.attempts) return '<div class="pp-task done" role="status"><b>บันทึกแล้ว · ยังไม่ตอบ ลองใหม่ได้ภายหลัง</b>' + back + "</div>";
    return '<div class="pp-task"><span>จากภารกิจวันนี้ · <b>' + taskInfo(tk).label + "</b>" + (tk.reason ? " · " + esc(tk.reason) : "") + '</span><div class="pp-task-acts"><button class="linkbtn" type="button" data-act="taskSwap" data-id="' + tk.id + '">เปลี่ยนคน</button><button class="linkbtn" type="button" data-act="taskLater" data-id="' + tk.id + '">ไม่ใช่วันนี้</button>' + back + "</div></div>";
  }
  function openPerson(id, fresh) { const p = findP(id); if (!p) return; if (dlg.open) dlg.close();
    // V221/V226 · a name still in "รายชื่อ" (not declined) always opens on the contact page, whatever number of contact it is
    if (!masked(p) && p.listed && !isEnded(p) && statusOf(p) !== "no") { fromTask = null; return openGreet(p, null); }
    if (sfKnFor(p)) { fromTask = null; return sfKnOpen(p, false); } // V324 · a name at "ผู้มุ่งหวัง" opens on its data form
    if (sfAnFor(p)) { fromTask = null; return sfAnOpen(p); }
    if (sfPrFor(p)) { fromTask = null; return sfPrOpen(p); } // V332 · a name at "เสนอขาย" opens on its form (or the quotation number still to fill in) // V330 · a name at "วิเคราะห์ข้อมูล" opens on its recommendation page
    fromTask = null; personHist = false; personRec = false; personStv = null; stvEdit = null; personY = null; personBack = current === "person" ? personBack : current; personId = id; personFresh = !!fresh; freshUntil = fresh ? Date.now() + 4000 : 0; cfPage = newCf(p, null, false, "page"); go("person"); }
  let personHist = false, personRec = false, personRecY = 0;
  function vPerson() {
    const p = findP(personId);
    if (!p) { current = "prospects"; return vProspects(); }
    // V226 · a team member's name (UM / TM / Admin): a full read-only page instead of the old pop-up
    if (masked(p)) return personHead(p, 'data-pp="back"', "") + '<div class="home pp">' + pathCard(p) + '<section class="panel"><div class="panel-head"><h2>ข้อมูลรายชื่อ</h2><span class="chip plain">อ่านอย่างเดียว</span></div>' + detailInfo(p) + "</section>" + sjBack('data-pp="back"') + "</div>";
    if (personHist) return personHead(p, 'data-pp="histBack"', "", true) + '<div class="home pp">' + historyCard(p) + "</div>" + sjBack('data-pp="histBack"');
    if (personRec) return personHead(p, 'data-pp="recBack"', 'data-pp="hist"') + '<div class="home pp">' + pathCard(p) + recPage(p) + "</div>" + sjBack('data-pp="recBack"');
    if (personStv != null && stvReached(p, personStv)) return personHead(p, 'data-pp="stvBack"', 'data-pp="hist"') + '<div class="home pp">' + pathCard(p, true) + stvPage(p, personStv) + "</div>" + sjBack('data-pp="stvBack"');
    personStv = null;
    const head = personHead(p, 'data-pp="back"', 'data-pp="hist"');
    // "added" note: small, only right after adding, gone after about 4 seconds and never shown again for this name
    const showFresh = personFresh && Date.now() < freshUntil;
    if (showFresh) setTimeout(() => { const f = $(".pp-fresh"); if (f) { f.classList.add("bye"); setTimeout(() => f.remove(), 350); } personFresh = false; }, Math.max(0, freshUntil - Date.now()));
    const fresh = showFresh ? '<div class="pp-fresh" role="status"><b>เพิ่มรายชื่อเรียบร้อยแล้ว</b><span>อยากเริ่มพูดคุยเมื่อไหร่ก็ได้เลย</span></div>' : "";
    return taskBar(p) + head + fresh + tipBar() + '<div class="home pp">' + pathCard(p, true) + nowCard(p) + declinedCard(p) + insightsCard(p) + svCard(p) + (isCustomer(p) ? careCard(p) : "") + (isClient(p) ? convCard(p) : "") + "" + offersCard(p) + appsCard(p) + sjBack('data-pp="back"') + "</div>"; // V338 · the folded "ข้อมูลลูกค้า" card is gone from the person page (the data lives in the stage forms) · V287 · no bar fixed over the page: the next step is the "ตอนนี้" card under the sales path
  }
  // V287 · "ตอนนี้": what this person is waiting for and the one thing to do now (replaces the bottom bar of V284)
  const evOf = (p) => S.events.filter((e) => e.prospectId === p.id && !evDone(e)).sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
  const EV_REC = { present: "บันทึกผลการเสนอขาย", deliver: "บันทึกการส่งมอบ" };
  // V292 · a customer: hand over the policy → (from 60 days before the anniversary) book the yearly review → otherwise when the next review is
  function clientNow(p) {
    const lk = (t, attrs) => '<button type="button" class="linkbtn" ' + attrs + ">" + t + "</button>", go = (k) => 'data-act="nowGo" data-k="' + k + '" data-id="' + p.id + '"';
    const evs = evOf(p), due = evs.find((e) => e.date <= todayISO), nxt = evs.find((e) => e.date > todayISO), pol = polLast(p), links = [];
    const wish = careOf(p).bday ? lk("อวยพรวันเกิด", 'data-wish="' + p.id + '"') : "", rec = lk("บันทึกการติดต่อ", go("care"));
    let what = "", sub = "", main = null;
    if (due) {
      what = (due.date === todayISO ? "นัดวันนี้ · " : "นัดที่ผ่านมา ยังไม่บันทึกผล · ") + evLabel(due); sub = whenTxt(due.date, due.time);
      main = { t: due.type === "review" ? "บันทึกผลการทบทวน" : EV_REC[due.type] || "บันทึกผลการพบ", icon: "plan", attrs: 'data-act="nowEv" data-id="' + due.id + '"' };
      links.push(lk("เลื่อนนัด", 'data-act="nowMove" data-id="' + due.id + '"'));
    } else if (nxt) {
      what = "รอ" + evLabel(nxt) + " " + whenTxt(nxt.date, nxt.time);
      links.push(lk("เลื่อนนัด", 'data-act="nowMove" data-id="' + nxt.id + '"'), lk("ยกเลิกนัด", 'data-act="nowCancel" data-id="' + nxt.id + '"'), rec);
    } else if (!polHanded(p)) {
      what = "ยังไม่ได้ส่งมอบกรมธรรม์"; sub = pol && pol.plan ? pol.plan : "";
      main = { t: "ส่งมอบกรมธรรม์", icon: "cal", attrs: 'data-act="followOffer" data-id="' + p.id + '"' }; links.push(rec); // V360 · ขั้น 6
    } else {
      const nx = reviewNext(p), left = nx ? daysBetween(todayISO, nx) : null;
      if (nx && left <= REVIEW_DAYS) {
        what = "ครบรอบกรมธรรม์ " + thDate(nx, { day: "numeric", month: "short", year: "numeric" }); sub = (left >= 0 ? "อีก " + left + " วัน" : "เลยครบรอบมา " + -left + " วัน") + " · ชวนลูกค้าทบทวนความคุ้มครองประจำปี";
        main = { t: "นัดทบทวนกรมธรรม์", icon: "cal", attrs: go("review"), tone: "review" }; if (wish) links.push(wish); links.push(rec);
      } else {
        what = nx ? "ทบทวนกรมธรรม์ครั้งถัดไป " + thDate(nx, { month: "short", year: "numeric" }) : "ดูแลลูกค้าต่อเนื่อง";
        sub = nx ? "ครบรอบ " + thDate(nx, { day: "numeric", month: "short", year: "numeric" }) + " · อีก " + (left > 62 ? Math.round(left / 30.4) + " เดือน" : left + " วัน") + " · ระบบเตือนก่อน " + REVIEW_DAYS + " วัน" : "";
        if (wish) links.push(wish); if (!p.refAsked) links.push(lk("ขอรายชื่อแนะนำ", go("ref"))); links.push(rec);
      }
    }
    return '<section class="panel now-card" id="nowCard" aria-label="ตอนนี้"><span class="now-lbl">ตอนนี้</span><b class="now-what">' + what + "</b>" + (sub ? '<span class="now-sub">' + esc(sub) + "</span>" : "") +
      (main ? axBtn({ tone: main.tone || "main", icon: main.icon, t: main.t, attrs: " " + main.attrs }) : "") + '<div class="now-links">' + links.join("") + "</div></section>";
  }
  // V321 · ปฏิเสธแล้วไม่ใช่ทางตัน: เห็นเหตุผลเดิม เปิดโอกาสขายใหม่ได้โดยไม่ลบประวัติ
  function declinedCard(p) {
    if (S.role !== "agent" || masked(p) || isClient(p) || statusOf(p) !== "no") return "";
    const reasons = (p.declined || []).filter(Boolean);
    return '<section class="panel declined-card"><div class="panel-head"><div><span class="chip hot">ปฏิเสธ</span><h2>ปิดโอกาสการขายแล้ว</h2></div></div>' +
      '<p class="muted" style="margin:0 0 12px">' + (reasons.length ? "เหตุผล: " + reasons.map(esc).join(", ") : "ไม่ได้ระบุเหตุผล") + "</p>" +
      '<button class="btn add-one" type="button" data-act="reopen" data-id="' + p.id + '">' + ico("plus") + "เปิดโอกาสขายใหม่</button></section>";
  }
  function reopenP(p) {
    if (!p || masked(p)) return;
    p.status = p.listed ? "new" : "yes"; p.temp = "warm"; p.snoozeUntil = "";
    if (isEnded(p)) p.history.push({ st: p.stage, start: todayISO }); // ยกเลิกการนับว่า "สิ้นสุดแล้ว" จึงไม่ถูกลบอัตโนมัติอีก
    S.acts.push({ id: nid("a"), agentId: p.agentId, prospectId: p.id, kind: "note", result: "เปิดโอกาสขายใหม่" + ((p.declined || []).length ? " · เคยปฏิเสธ: " + p.declined.join(", ") : ""), date: todayISO });
    p.last = todayISO; save(); render(); toast("เปิดโอกาสขายใหม่แล้ว · ประวัติเดิมยังอยู่ครบ");
  }
  // V321 · "สรุปลูกค้า": รวมสิ่งที่เคยคุยและสนใจไว้ที่เดียว จากข้อมูลที่มีอยู่แล้วในระบบ (ไม่ได้เก็บข้อมูลใหม่)
  // V358 · the new fields on the person page: age (birthday) · sex · marital status · family · income · interests
  function profFacts(p) {
    const kn = p.know || {}, a = ageOf(p), fam = famOf(p), kids = fam.filter((m) => m.rel === "บุตร").length, out = [];
    if (a != null) out.push("อายุ " + a + " ปี" + (kn.dob ? " (เกิด " + thDate(kn.dob, { day: "numeric", month: "short", year: "numeric" }) + ")" : ""));
    if (kn.sex && kn.sex !== "ไม่ระบุ") out.push(esc(kn.sex));
    if (kn.marital) out.push(esc(knShow(p, "marital", kn.marital))); // V364 · "อื่น ๆ" shows its words
    if (kids) out.push("บุตร " + kids + " คน");
    const inc = INC_OLD[kn.income] || kn.income; if (inc) out.push("รายได้ " + esc(inc) + " บาท/ปี");
    const fl = fam.map((m) => { const ma = memAge(m); return esc(m.name || m.rel) + " (" + esc(isOth(m.rel) && m.relOther ? m.relOther : m.rel) + (ma != null ? " " + ma + " ปี" : "") + ")"; });
    const want = catNow(kn.want);
    return (out.length ? '<p class="pf-facts"><b>ข้อมูลส่วนตัว:</b> ' + out.join(" · ") + "</p>" : "") + (fl.length ? '<p class="pf-facts"><b>ครอบครัว:</b> ' + fl.join(" · ") + "</p>" : "") +
      (want.length ? '<p class="pf-facts"><b>สนใจผลิตภัณฑ์:</b> ' + want.map(esc).join(", ") + "</p>" : "");
  }
  function insightsCard(p) {
    if (masked(p) || p.listed || isEnded(p) || statusOf(p) === "no") return "";
    const facts = profFacts(p);
    if (isClient(p)) return facts ? '<section class="panel insights-card"><div class="panel-head"><div><h2>ข้อมูลลูกค้า</h2></div></div>' + facts + "</section>" : "";
    const pr = prof(p), topics = pr.topics || [], interests = pr.interests || [];
    const n = knowCount(p), total = KNOW_ALL.length, missing = total - n;
    if (!facts && !topics.length && !interests.length && !missing) return "";
    return '<section class="panel insights-card"><div class="panel-head"><div><h2>สรุปข้อมูล</h2></div></div>' + facts +
      (interests.length ? '<p style="margin:0 0 6px"><b>สนใจเป็นพิเศษ:</b> ' + interests.map(esc).join(", ") + "</p>" : "") +
      (topics.length ? '<p style="margin:0 0 6px"><b>เคยคุยเรื่อง:</b> ' + topics.map(esc).join(", ") + "</p>" : "") +
      '<p class="muted" style="margin:0">' + (missing > 0 ? "ข้อมูลยังขาดอีก " + missing + " จาก " + total + " รายการ · ดูที่ \"รู้จักผู้มุ่งหวังมากขึ้น\" ด้านล่าง" : "เก็บข้อมูลครบแล้ว") + "</p></section>";
  }
  function nowCard(p) {
    if (S.role === "agent" && !masked(p) && isClient(p)) return clientNow(p);
    if (S.role !== "agent" || masked(p) || p.listed || isEnded(p) || isClient(p) || statusOf(p) === "no") return "";
    const evs = evOf(p), due = evs.find((e) => e.date <= todayISO), nxt = evs.find((e) => e.date > todayISO);
    const cbs = S.tasks.filter((t) => t.prospectId === p.id && t.status !== "done" && (t.kind === "callback" || t.cb)).sort((a, b) => a.date.localeCompare(b.date)), cb = cbs[0];
    const lk = (t, attrs) => '<button type="button" class="linkbtn" ' + attrs + ">" + t + "</button>";
    const go = (k) => 'data-act="nowGo" data-k="' + k + '" data-id="' + p.id + '"';
    let what = "", sub = "", main = null; const links = [];
    if (due) {
      what = (due.date === todayISO ? "นัดวันนี้ · " : "นัดที่ผ่านมา ยังไม่บันทึกผล · ") + evLabel(due); sub = whenTxt(due.date, due.time);
      main = { t: EV_REC[due.type] || "บันทึกผลการพบ", icon: "plan", attrs: 'data-act="nowEv" data-id="' + due.id + '"' };
      links.push(lk("เลื่อนนัด", 'data-act="nowMove" data-id="' + due.id + '"'));
    } else if (statusOf(p) === "later") {
      what = "พักไว้" + (p.snoozeUntil ? " ถึง " + thDate(p.snoozeUntil, { day: "numeric", month: "short" }) : ""); sub = "ยังไม่สนใจตอนนี้ · ระบบจะเตือนให้ทักใหม่" + (nxt ? " · ยังมีนัด" + evLabel(nxt) + " " + whenTxt(nxt.date, nxt.time) : "");
      main = { t: "บันทึกการติดต่อ", icon: "phone", attrs: go("contact") };
      if (nxt) links.push(lk("เลื่อนนัด", 'data-act="nowMove" data-id="' + nxt.id + '"'), lk("ยกเลิกนัด", 'data-act="nowCancel" data-id="' + nxt.id + '"'));
    } else if (nxt) {
      what = "รอ" + evLabel(nxt) + " " + whenTxt(nxt.date, nxt.time); sub = "";
      links.push(lk("เลื่อนนัด", 'data-act="nowMove" data-id="' + nxt.id + '"'), lk("ยกเลิกนัด", 'data-act="nowCancel" data-id="' + nxt.id + '"'), lk("บันทึกการติดต่อ", go("contact")));
    } else if (cb && cb.date <= todayISO) {
      what = "ถึงวันติดต่อ" + (cb.date < todayISO ? " (เลยกำหนด)" : " วันนี้"); sub = cb.reason || "";
      main = { t: "บันทึกการติดต่อ", icon: "phone", attrs: go("contact") };
    } else if (statusOf(p) === "later") {
      what = "พักไว้" + (p.snoozeUntil ? " ถึง " + thDate(p.snoozeUntil, { day: "numeric", month: "short" }) : ""); sub = "ยังไม่สนใจตอนนี้ · ระบบจะเตือนให้ทักใหม่";
      main = { t: "บันทึกการติดต่อ", icon: "phone", attrs: go("contact") };
    } else if (p.stage === STG.PROSPECT) {
      what = "ยังไม่มีนัดพบ"; sub = cb ? "ติดต่อครั้งถัดไป " + whenTxt(cb.date, cb.time) + (cb.reason ? " · " + cb.reason : "") : "";
      main = { t: "นัดพบ", icon: "cal", attrs: go("meetBook") }; links.push(lk("บันทึกการติดต่อ", go("contact")));
    } else if (p.stage === STG.ANALYZE) {
      what = "พร้อมเสนอแผน"; sub = cb ? "ติดต่อครั้งถัดไป " + whenTxt(cb.date, cb.time) : "";
      main = { t: "นัดเสนอแผน", icon: "cal", attrs: go("presBook") };
      if (recList(p).length) links.push(lk("ดูผลการแนะนำ", 'data-recopen="1"'));
      links.push(lk("เสนอขายไปแล้ว", go("presDone")));
    } else if (p.stage === STG.PRESENT) {
      what = "รอคำตอบ"; sub = cb ? "ติดตามคำตอบ " + whenTxt(cb.date, cb.time) : "";
      main = { t: "บันทึกคำตอบ", icon: "plan", attrs: go("yes") };
    } else if (p.stage === STG.APPLY) {
      what = "รอผลใบคำขอ"; sub = cb ? "ติดตาม " + whenTxt(cb.date, cb.time) : "";
      main = { t: "อัปเดตสถานะใบคำขอ", icon: "doc", attrs: go("yes") };
    } else {
      what = "ดูแลลูกค้าต่อเนื่อง"; main = { t: "บันทึกการดูแลลูกค้า", icon: "gift", attrs: go("yes") };
    }
    const at = (k) => ' data-act="oc" data-k="' + k + '" data-id="' + p.id + '"';
    const more = '<details class="now-more"><summary>อื่น ๆ</summary>' + axBar([axBtn({ tone: "later", face: "notnow", t: "ยังไม่สนใจตอนนี้", sub: laterSub(p), attrs: at("later") }), axBtn({ tone: "no", face: "decline", t: "ปฏิเสธ", sub: "ปิดโอกาสการขาย", attrs: at("no") })], "ax-out") + "</details>";
    return '<section class="panel now-card" id="nowCard" aria-label="ตอนนี้"><span class="now-lbl">ตอนนี้</span><b class="now-what">' + what + "</b>" + (sub ? '<span class="now-sub">' + esc(sub) + "</span>" : "") +
      (main ? axBtn({ tone: main.tone || "main", icon: main.icon, t: main.t, attrs: " " + main.attrs }) : "") + '<div class="now-links">' + links.join("") + more + "</div></section>";
  }
  // V219 · one header for the person page and the first-hello page: back · ประวัติ (N) · photo, name, status, added on
  const sjBack = (attr, cls) => '<div class="step-nav sj-nav' + (cls ? " " + cls : "") + '"><button class="btn sj-back" type="button" ' + attr + ">ย้อนกลับ</button></div>";
  function personHead(p, backAttr, histAttr, inHist) {
    const seg = (cls, txt) => '<span class="chip ' + cls + '">' + txt + "</span>";
    const so = statusOf(p), status = (p.listed ? seg("plain", "รายชื่อ") : isEnded(p) ? seg("plain", "สิ้นสุด/ยกเลิก") : seg("info", STAGES[p.stage].label)) + (so === "new" || so === "yes" ? "" : seg(STATUS_CHIP[so], STATUS_TH[so]));
    // V326 · nothing above the name: "ย้อนกลับ" is at the bottom left of every page of the sales path (sjBack), and the history button is gone
    return '<div id="ppHd">' + hdHtml(p, inHist, status + (!inHist && p.snoozeUntil > todayISO ? seg("warm", "พักไว้ถึง " + thDate(p.snoozeUntil)) : "")) + "</div>" + (inHist ? "" : coInfo(p));
  }
  // V288 · a compact header: name, two small contact icons (green = there, dashed = not yet) and a pencil; the pencil opens a small edit box right here
  let hdEdit = null;
  const HD_ICO = { cLine: SVG.line, cSaved: SVG.phone };
  const HD_TXT = { cLine: ["LINE แอดแล้ว", "LINE ยังไม่ได้แอด"], cSaved: ["มีเบอร์ในมือถือ", "ยังไม่มีเบอร์ในมือถือ"] };
  const hasPhone = (p) => !!(p.cSaved || ((p.know || {}).phone || "").trim() || coPhone(p));
  function hdHtml(p, inHist, status) {
    const own = !masked(p) && S.role === "agent" && !inHist;
    const icon = (k, on) => '<span class="hd-ic' + (on ? " on" : "") + '" role="img" aria-label="' + HD_TXT[k][on ? 0 : 1] + '" title="' + HD_TXT[k][on ? 0 : 1] + '"><svg viewBox="0 0 24 24">' + HD_ICO[k] + "</svg></span>";
    // V319 · a name still at "รายชื่อ" (not yet talked to) is called "คุณ..." on its own page, like an agent would greet them
    const nmTitle = p.listed && !/^(พี่|น้อง|คุณ|ป้า|ลุง|เจ๊|น้า|อา)/.test(pName(p)) ? "คุณ" + esc(pName(p)) : esc(pName(p));
    const head = '<div class="pp-head hd"><div class="hd-row"><h1 class="pp-name">' + nmTitle + "</h1>" + (masked(p) ? "" : icon("cLine", !!p.cLine) + icon("cSaved", hasPhone(p))) +
      (own && !(hdEdit && hdEdit.id === p.id) ? '<button type="button" class="hd-pen" data-act="hdEdit" data-id="' + p.id + '" aria-label="แก้ไขชื่อและช่องทางติดต่อ"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button>' : "") + "</div>" +
      "</div>"; // V330 · no status tags under the name
    if (!own || !hdEdit || hdEdit.id !== p.id) return head;
    // V289 · a channel that is not there yet is a button that does the job (open LINE / save the number on the phone); it is marked only after "แอดแล้ว / บันทึกแล้ว"
    const e = hdEdit, HD_ACT = { cLine: "แอด LINE", cSaved: "บันทึกเบอร์ในเครื่อง" }, HD_NAME = { cLine: "LINE", cSaved: "เบอร์ในมือถือ" }, HD_ON = { cLine: "แอดแล้ว", cSaved: "บันทึกในเครื่องแล้ว" }, HD_OFF = { cLine: "ยังไม่ได้แอด", cSaved: "ยังไม่ได้บันทึก" };
    const row = (k) => '<div class="hd-ch"><span class="hd-ic' + (e[k] ? " on" : "") + '" aria-hidden="true"><svg viewBox="0 0 24 24">' + HD_ICO[k] + '</svg></span><span class="hd-cht"><b>' + HD_NAME[k] + "</b><small>" + (e[k] ? HD_ON[k] : HD_OFF[k]) + "</small></span>" +
      (e[k] ? '<button type="button" class="linkbtn hd-off" data-act="hdOff" data-k="' + k + '">เอาออก</button>' : e.ask === k ? "" : '<button type="button" class="btn sm hd-do" data-act="hdGo" data-k="' + k + '">' + HD_ACT[k] + "</button>") + "</div>";
    const ask = e.ask ? '<div class="hd-ask"><b>' + (e.ask === "cLine" ? "แอด LINE ของ " + esc(pName(p)) + " แล้วใช่ไหม?" : "บันทึกเบอร์ของ " + esc(pName(p)) + " ในมือถือแล้วใช่ไหม?") + '</b><div class="hd-two"><button type="button" class="btn" data-act="hdAsk" data-k="no">ยังไม่ได้</button><button type="button" class="btn primary" data-act="hdAsk" data-k="yes">' + (e.ask === "cLine" ? "แอดแล้ว" : "บันทึกแล้ว") + "</button></div></div>" : "";
    return head + '<div class="hd-box" id="hdBox"><label class="lbl" for="hdName">ชื่อที่ใช้เรียก</label><input id="hdName" maxlength="40" autocomplete="off" value="' + esc(e.name) + '">' +
      '<span class="lbl hd-l">ช่องทางติดต่อ</span><div class="hd-chs">' + row("cLine") + row("cSaved") + "</div>" + ask +
      '<p class="muted hd-note">AAM ไม่เก็บ LINE ID และเบอร์โทร เก็บแค่ว่ามีช่องทางแล้ว</p><div class="hd-nav"><button type="button" class="btn ghost" data-act="hdCancel">ยกเลิก</button><button type="button" class="btn primary" data-act="hdSave">บันทึก</button></div></div>';
  }
  function hdRedraw(p) { const h = $("#ppHd"); if (!h) return render(); const n = $("#hdName"); if (n && hdEdit) hdEdit.name = n.value; const so = statusOf(p), seg = (cls, txt) => '<span class="chip ' + cls + '">' + txt + "</span>";
    h.innerHTML = hdHtml(p, false, (p.listed ? seg("plain", "รายชื่อ") : isEnded(p) ? seg("plain", "สิ้นสุด/ยกเลิก") : seg("info", STAGES[p.stage].label)) + (so === "new" || so === "yes" ? "" : seg(STATUS_CHIP[so], STATUS_TH[so])) + (p.snoozeUntil > todayISO ? seg("warm", "พักไว้ถึง " + thDate(p.snoozeUntil)) : ""));
  }
  // how to reach this person: what is saved, a call button for a saved number, and one button to add or edit
  function contactRow(p) {
    const ph = ((p.know || {}).phone || "").trim() || coPhone(p), digits = ph.replace(/\D/g, "");
    if (!hasContact(p) && p.listed && !touches(p).length) return '<div class="pp-contact-row"><span class="muted">ยังไม่มีเบอร์โทรหรือ LINE</span></div>';
    // V163 · a number the company sent: shown and tapped to call, no need to save it on the phone first
    if (coPhone(p) && !masked(p)) { const d = coPhone(p).replace(/\D/g, ""); return '<div class="pp-contact-row"><a class="btn sm call-btn" href="tel:' + d + '">' + ico("phone") + "โทร " + esc(d.replace(/^(\d{3})(\d{3})(\d{4})$/, "$1-$2-$3")) + "</a></div>"; }
    if (!hasContact(p)) return '<div class="pp-contact-row"><span class="muted">ยังไม่มีเบอร์โทรหรือ LINE</span><button class="btn sm" type="button" data-act="addContact" data-id="' + p.id + '">' + ico("plus") + "เพิ่มข้อมูลติดต่อ</button></div>";
    return '<div class="pp-contact-row">' + (/^0[689]\d{8}$/.test(digits) ? '<a class="btn sm call-btn" href="tel:' + digits + '">' + ico("phone") + "โทร " + esc(digits.replace(/^(\d{3})(\d{3})(\d{4})$/, "$1-$2-$3")) + "</a>" : "") + contactBtns(p) +
      '<button class="btn sm ghost" type="button" data-act="addContact" data-id="' + p.id + '">แก้ไข</button></div>';
  }
  // the sales path: where this person is, when each step was reached, and what comes next
  // after the sale: a few small things that make the next contact personal, never health or ID data
  function careCard(p) {
    const c = careOf(p), [dd, mm] = c.bday ? [+c.bday.slice(3), +c.bday.slice(0, 2)] : [0, 0];
    const MON = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleDateString("th-TH", { month: "long" }));
    const bn = bdayNext(p);
    const nexts = [];
    if (bn) nexts.push([bn.date, bn.days === 0 ? "วันนี้วันเกิด" : "วันเกิด " + thDate(bn.date, { day: "numeric", month: "long" }) + " (อีก " + bn.days + " วัน)"]);
    (c.events || []).filter((e) => e.ym + "-01" >= todayISO).forEach((e) => { const st = iso(addDays(parse(e.ym + "-01"), -60)), when = thDate(e.ym + "-01", { month: "short", year: "numeric" }); nexts.push([st, "ทักก่อน" + LIFE[e.k][0] + " (" + when + ")" + (st <= todayISO ? " · ทักได้เลย" : " · ราว " + thDate(st, { day: "numeric", month: "short" }))]); });
    nexts.push([iso(addDays(parse(p.last || p.created), 180)), "ทักถามข่าว ถ้าไม่ได้คุยถึง " + thDate(iso(addDays(parse(p.last || p.created), 180)), { day: "numeric", month: "short" })]);
    const next = nexts.sort((a, b) => a[0].localeCompare(b[0]))[0];
    return '<section class="panel care"><div class="panel-head"><div><div class="sec-tag">หลังปิดการขาย · ไม่บังคับ</div><h2>ดูแลลูกค้า</h2></div></div>' +
      '<div class="next-step">ติดต่อครั้งถัดไป: ' + next[1] + "</div>" +
      '<div class="care-row"><span class="lbl">วันเกิด <small>เก็บแค่วันและเดือน</small></span><div class="care-bday"><select class="sel" id="careDay" aria-label="วันที่"><option value="">วัน</option>' + Array.from({ length: 31 }, (_, i) => '<option value="' + (i + 1) + '"' + (dd === i + 1 ? " selected" : "") + ">" + (i + 1) + "</option>").join("") + '</select><select class="sel" id="careMon" aria-label="เดือน"><option value="">เดือน</option>' + MON.map((m, i) => '<option value="' + (i + 1) + '"' + (mm === i + 1 ? " selected" : "") + ">" + m + "</option>").join("") + "</select></div>" +
      (c.bday ? '<button type="button" class="linkbtn care-cal" data-care="cal">' + ico("cal") + (c.cal ? "เพิ่มลงปฏิทินในมือถือแล้ว · เพิ่มใหม่" : "เพิ่มลงปฏิทินในมือถือ (เตือนก่อน 1 วัน ทุกปี)") + "</button>" : "") + "</div>" +
      '<div class="care-row"><span class="lbl">เหตุการณ์สำคัญที่กำลังจะมาถึง</span>' +
      ((c.events || []).length ? '<div class="care-evs">' + c.events.map((e, i) => '<span class="chip info">' + LIFE[e.k][0] + " · " + thDate(e.ym + "-01", { month: "short", year: "numeric" }) + ' <button type="button" class="linkbtn" data-care="del" data-i="' + i + '" aria-label="ลบ">✕</button></span>').join("") + "</div>" : "") +
      '<div class="care-add"><select class="sel" id="careEv" aria-label="เหตุการณ์">' + Object.keys(LIFE).map((k) => '<option value="' + k + '">' + LIFE[k][0] + "</option>").join("") + '</select><input type="month" id="careYm" value="' + iso(addDays(TODAY, 90)).slice(0, 7) + '" min="' + todayISO.slice(0, 7) + '" aria-label="เดือนและปี"><button class="btn sm" type="button" data-care="add">เพิ่ม</button></div></div>' +
      (referred(p).length ? '<div class="care-row"><span class="lbl">แนะนำมาแล้ว ' + referred(p).length + ' คน</span><div class="care-evs">' + referred(p).map((x) => '<button type="button" class="chip ok linkbtn" data-act="detail" data-id="' + x.id + '">' + esc(pName(x)) + "</button>").join("") + "</div></div>" : "") +
      '<p class="muted care-note">ระบบแนะนำให้ติดต่อลูกค้าแต่ละคนไม่เกิน ' + CARE_MAX + " ครั้งต่อปี · ไม่เก็บข้อมูลสุขภาพหรือเลขบัตรประชาชน</p></section>";
  }
  function pathCard(p, nav) {
    const steps = [{ label: "รายชื่อ", at: p.created }].concat(STAGES.map((s, i) => ({ label: s.label, at: p.listed ? null : stageStart(p, i) })));
    const cur = p.listed ? 0 : p.stage + 1;
    const ev = S.events.filter((e) => e.prospectId === p.id && e.date >= todayISO && !evDone(e)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
    return '<section class="panel"><div class="panel-head"><h2>เส้นทางการขาย</h2>' + (isEnded(p) ? '<span class="chip plain">สิ้นสุด/ยกเลิก</span>' : "") + '</div><div class="path-wrap"><ol class="path">' +
      steps.map((s, i) => { const go = nav && stvReached(p, i);
        return '<li class="' + (i < cur ? "done" : i === cur ? "cur" : "") + (nav && personStv === i ? " view" : "") + '"' + (i === cur ? ' aria-current="step"' : "") + ">" + (go ? '<button type="button" class="path-go" data-stv="' + i + '" aria-label="ดูข้อมูลขั้นที่ ' + (i + 1) + " " + s.label + '"' + (personStv === i ? ' aria-pressed="true"' : "") + ">" : "") + '<span class="dot">' + (i < cur ? ico("check") : i + 1) + '</span><b>' + s.label + "</b><small>" + (i === cur ? (s.at ? "ตั้งแต่ " + thDate(s.at) : "ตอนนี้") : "") + "</small>" + (go ? "</button>" : "") + "</li>"; }).join("") +
      '</ol></div>' + (() => { const k = Math.min(cur, steps.length - 1), s = steps[k]; return '<p class="path-cap">ขั้นที่ ' + (k + 1) + " จาก " + steps.length + " · <b>" + s.label + "</b>" + (s.at ? " · ตั้งแต่ " + thDate(s.at) : "") + (nav ? " · แตะวงกลมเพื่อดูข้อมูลแต่ละขั้น" : "") + "</p>"; })() + '<p class="path-now">' + (steps[Math.min(cur, steps.length - 1)].at ? "ตั้งแต่ " + thDate(steps[Math.min(cur, steps.length - 1)].at) : "") + "</p>" + (p.listed ? "" : '<div class="next-step' + (isEnded(p) ? ' ns-end' : '') + '">' + (isEnded(p) ? "ปฏิเสธแล้ว · ไม่ต้องติดต่อเพิ่ม<small>ระบบจะลบรายชื่อนี้ออกอัตโนมัติ " + thDate(purgeAt(p), { day: "numeric", month: "short", year: "numeric" }) + " (อีก " + Math.max(1, daysBetween(todayISO, purgeAt(p))) + " วัน)</small>" : p.lastResult === "ไม่สนใจ" ? "ปฏิเสธแล้ว" + (p.declined && p.declined.length ? " (" + p.declined.join(", ") + ")" : "") + " · ระบบจะไม่แนะนำให้ติดต่ออีก" : ev && !(nav && current === "person" && S.role === "agent") ? "มีนัด " + evLabel(ev) + " " + thDate(ev.date, { weekday: "short", day: "numeric", month: "short" }) + " เวลา " + ev.time + " น." : p.snoozeUntil > todayISO ? "พักไว้ ติดต่อใหม่ " + thDate(p.snoozeUntil, { day: "numeric", month: "short", year: "numeric" }) : "") + "</div>").replace('<div class="next-step"></div>', "") + (nav && personStv == null ? movedNote(p) + lastNote(p) : "") + "</section>";
  }
  // V274 · the latest note written about this person, always in sight when the page is opened again
  function lastNote(p) {
    const a = S.acts.filter((x) => x.prospectId === p.id && x.note && String(x.note).trim()).slice(-1)[0]; if (!a) return "";
    return '<div class="path-note"><span class="lbl">บันทึกล่าสุด · ' + thDate(a.date, { day: "numeric", month: "short", year: "numeric" }) + "</span><p>" + esc(a.note) + "</p></div>";
  }
  /* V274 · look back at any step already reached: what was recorded there, edit a note, move between steps.
     Looking never changes the stage. 0 = รายชื่อ, 1–5 = STAGES[i − 1] */
  let personStv = null, personStvY = 0, stvEdit = null;
  const STV_LABEL = () => ["รายชื่อ"].concat(STAGES.map((x) => x.label));
  function stvCur(p) { return p.listed ? 0 : p.stage + 1; }
  function stvReached(p, i) { return i === 0 || (!p.listed && i <= stvCur(p) && stageStart(p, i - 1) != null); }
  function stvRange(p, i) {
    const H = p.history || [];
    if (i === 0) return [p.created, p.listed ? null : (H[0] ? H[0].start : null)];
    let from = null, to = null;
    H.forEach((x, k) => { if (x.st === i - 1) { from = from || x.start; to = H[k + 1] ? H[k + 1].start : null; } });
    return [from, to];
  }
  function stvRows(p, i) {
    const [from, to] = stvRange(p, i), key = i === 0 ? "L" : i - 1; if (!from) return [];
    return histRows(p).filter((x) => x.stg != null ? x.stg === key : x.d >= from && (!to || x.d <= to)).filter((x) => !(x.h || "").startsWith("นัดหมาย") || x.d >= from);
  }
  function stvPage(p, i) {
    const L = STV_LABEL(), cur = stvCur(p), [from, to] = stvRange(p, i), rows = stvRows(p, i), isCur = i === cur && !isEnded(p);
    const reach = L.map((x, k) => stvReached(p, k)), prev = reach.lastIndexOf(true, i - 1) >= 0 && i > 0 ? reach.lastIndexOf(true, i - 1) : -1, next = reach.indexOf(true, i + 1);
    const D = (d) => thDate(d, { day: "numeric", month: "short", year: "numeric" });
    const period = from ? (to ? D(from) + " – " + D(to) : "ตั้งแต่ " + D(from) + (isCur ? " · ขั้นปัจจุบัน" : "")) : "";
    const can = !masked(p);
    const row = (x) => '<li class="stv-r"><div class="stv-d">' + thDate(x.d) + '</div><div class="stv-b"><b>' + esc(x.h) + "</b>" + (x.r ? '<span class="muted">' + esc(x.r) + "</span>" : "") +
      (stvEdit && stvEdit === x.id ? '<div class="stv-edit">' + noteField("stvNote", x.note) + '<div class="step-nav eq"><button class="btn" type="button" data-act="stvNoteCancel">ยกเลิก</button><button class="btn primary" type="button" data-act="stvNoteSave" data-id="' + x.id + '">บันทึก</button></div></div>'
        : (x.note ? '<p class="stv-note">' + esc(x.note) + "</p>" : "") + (x.nx ? '<p class="stv-nx">➜ ' + esc(x.nx) + "</p>" : "") + (can && x.id ? '<button type="button" class="linkbtn stv-ed" data-act="stvNote" data-id="' + x.id + '">' + (x.note ? "แก้ไขบันทึก" : "เพิ่มบันทึก") + "</button>" : "")) + "</div></li>";
    let extra = "";
    if (i === 0) extra = '<h3 class="stv-h">ข้อมูลตอนเพิ่มรายชื่อ</h3><div class="info-grid stv-info"><div><span>ชื่อ</span> ' + esc(p.name) + "</div><div><span>เพศ</span> " + esc(({ m: "ชาย", f: "หญิง", x: "ไม่ระบุ" })[(knowOf(p) || {}).sex] || (knowOf(p) || {}).sex || "-") + "</div><div><span>อายุ</span> " + (p.age ? esc(p.age) + " ปี" : "-") + "</div><div><span>อาชีพ</span> " + esc(p.job || "-") + "</div>" + (p.met ? "<div><span>รู้จักจาก</span> " + esc(metWord(p.met)) + "</div>" : "") + "<div><span>หมายเหตุ</span> " + esc(p.note || "-") + "</div></div>";
    else if (i === 1 || i === 2) extra = '<h3 class="stv-h">รู้จักผู้มุ่งหวังมากขึ้น</h3><p class="muted">บันทึกแล้ว ' + knowCount(p) + "/" + KNOW_ALL.length + ' รายการ · แก้ไขได้ทุกเมื่อ</p><button class="btn" type="button" data-act="stvKnow">ดูและแก้ไขข้อมูล ›</button>';
    else if (i === 3) extra = offersCard(p).replace('<section class="panel">', '<div class="stv-sub">').replace(/<\/section>$/, "</div>");
    else extra = appsCard(p).replace(/^<section class="panel[^"]*">/, '<div class="stv-sub">').replace(/<\/section>$/, "</div>");
    return '<section class="panel stv"><div class="panel-head"><div><div class="sec-tag">ขั้นที่ ' + (i + 1) + " จาก " + L.length + (isCur ? " · ขั้นปัจจุบัน" : i < cur ? " · ผ่านแล้ว" : "") + "</div><h2>" + L[i] + '</h2><p class="muted">' + period + "</p></div></div>" +
      '<h3 class="stv-h">บันทึกในขั้นนี้</h3>' + (rows.length ? '<ol class="stv-list">' + rows.map(row).join("") + "</ol>" : '<div class="empty">ยังไม่มีบันทึกในขั้นนี้</div>') + extra +
      '<p class="muted stv-safe">การเปิดดูขั้นก่อนหน้าไม่เปลี่ยนสถานะการขาย</p><div class="stv-nav">' + (prev >= 0 ? '<button class="btn" type="button" data-stv="' + prev + '">‹ ' + L[prev] + "</button>" : "<span></span>") + (next >= 0 ? '<button class="btn" type="button" data-stv="' + next + '">' + L[next] + " ›</button>" : "<span></span>") + "</div>" +
      '<button class="btn primary stv-back" type="button" data-pp="stvBack">กลับไปขั้นปัจจุบัน</button></section>';
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-stv]"); if (!b || current !== "person") return;
    const p = findP(personId); if (!p || masked(p)) return;
    if (personStv == null) personStvY = window.scrollY;
    personStv = +b.dataset.stv; personRec = false; stvEdit = null; render(); window.scrollTo(0, 0);
  });
  function convCard(p) {
    if (isClient(p)) return ""; // V292 · the "ตอนนี้" card has the customer's next step (review / hand-over) and "บันทึกการติดต่อ"
    if (!cfPage || cfPage.p !== p) cfPage = newCf(p, null, false, "page");
    const body = '<div class="cf" id="cfPage">' + cfHtml(cfPage) + "</div>";
    return '<section class="panel conv"><div class="panel-head"><div><div class="sec-tag">บันทึกการติดต่อครั้งแรก</div><h2>คุยกับ ' + esc(pName(p).split(" ")[0]) + " วันนี้</h2></div>" + (p.last ? '<span class="sub">ล่าสุด ' + thDate(p.last) + " · " + esc(p.lastResult || "") + "</span>" : "") + "</div>" + body + "</section>";
  }
  function histRows(p) { return historyCard(p, true); }
  function historyCard(p, rowsOnly) {
    const tl = touches(p), num = new Map(tl.map((a, i) => [a.id, i + 1]));
    const CH = { line: "LINE", phone: "โทรศัพท์", meet: "นัดพบ" };
    const rows = tl.map((a) => ({ id: a.id, stg: a.stg, d: a.date, o: num.get(a.id), h: "ครั้งที่ " + num.get(a.id) + " · " + (CH[a.channel] || (a.kind === "meet" ? "นัดพบ" : "ติดต่อ")) + (a.purpose === "retry" || a.purpose === "know" ? " · " + TC_PURPOSE[a.purpose] : ""), r: a.result, note: a.note || "", nx: a.next || "" }))
      .concat(S.acts.filter((a) => a.prospectId === p.id && ((a.kind === "app" && /^คีย์|^ปิดการขาย|^ออกกรมธรรม์แล้ว|^ส่งมอบแล้ว/.test(a.result || "")) || (a.kind === "note" && (a.co || /^พักไว้/.test(a.result || ""))))).map((a) => ({ d: a.date, o: 0, h: a.kind === "app" ? "ใบคำขอ" : a.co ? "จาก Call Program" : "พักไว้", r: a.result, note: "", nx: "" })))
      .concat(S.events.filter((e) => e.prospectId === p.id).map((e) => ({ d: e.date, o: 0, h: (e.date >= todayISO ? "นัดหมาย" : "นัด") + " · " + evLabel(e), r: e.time + " น.", note: "", nx: "" })))
      .concat(S.acts.filter((a) => a.prospectId === p.id && a.kind === "step").map((a) => ({ id: a.id, stg: a.stg, d: a.date, o: 0, h: "อัปเดตการขาย", r: a.result.replace(/^สนใจ · /, ""), note: a.note || "", nx: "" })))
      .concat(S.acts.filter((a) => a.prospectId === p.id && (a.kind === "appt" || a.kind === "wish" || a.kind === "lc")).map((a) => ({ d: a.date, o: 0, h: a.kind === "wish" ? "วันเกิด" : a.kind === "lc" ? "4 บัญชีชีวิต" : "นัดหมาย", r: a.result, note: "", nx: "" }))) // V250
      .concat(S.acts.filter((a) => a.prospectId === p.id && a.kind === "notice").map((a) => ({ d: a.date, o: 0, h: "ข้อมูลส่วนบุคคล", r: a.result, note: "", nx: "" })))
      .concat(p.created ? [{ d: p.created, o: -1, h: "เพิ่มรายชื่อ", r: "", note: "", nx: "" }] : []) // V289 · "เพิ่มเมื่อ" lives in the history
      .sort((a, b) => b.d.localeCompare(a.d) || b.o - a.o);
    if (rowsOnly) return rows;
    const show = personHist ? rows : histAll === p.id ? rows : rows.slice(0, 3);
    return '<section class="panel"><div class="panel-head"><div><h2>ประวัติการติดต่อ</h2><div class="sub">' + (tl.length ? "ติดต่อแล้ว " + tl.length + " ครั้ง · ล่าสุดอยู่บนสุด" : "ยังไม่มีการติดต่อ") + '</div></div>' + (isClient(p) ? '<button class="btn sm" type="button" data-pp="event">' + ico("cal") + "เพิ่มนัดหมาย</button>" : "") + "</div>" +
      (rows.length ? '<div class="th-list">' + show.map((x) => '<details class="th-item"' + (x.note || x.nx ? (x.note ? " open" : "") : ' data-plain') + '><summary><strong>' + thDate(x.d) + "</strong><span><b>" + esc(x.h) + "</b> · " + esc(say(x.r)) + "</span></summary>" + (x.note || x.nx ? '<div class="th-more">' + (x.note ? "<div>" + esc(x.note) + "</div>" : "") + (x.nx ? "<div>➜ " + esc(say(x.nx)) + "</div>" : "") + "</div>" : "") + "</details>").join("") + "</div>" +
        (rows.length > 3 && !personHist ? '<button class="btn sm ghost" type="button" data-act="histAll" data-id="' + p.id + '" style="margin-top:10px">' + (histAll === p.id ? "แสดงน้อยลง" : "ดูประวัติทั้งหมด " + rows.length + " รายการ") + "</button>" : "")
        : '<div class="empty">ยังไม่มีประวัติ เริ่มจากบันทึกการติดต่อด้านบน</div>') + "</section>";
  }

