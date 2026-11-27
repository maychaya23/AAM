  /* ---------- contacts after the first one: a short sheet that never moves the sales journey ---------- */
  // every contact with this person, oldest first; the order gives "ครั้งที่ N"
  function touches(p) { return S.acts.filter((a) => a.prospectId === p.id && (a.kind === "call" || a.kind === "meet")); }
  let histAll = null;
  /* ---------- V131 · one contact record along the whole sales path: what happened, what was talked about,
     how interested the person is and how likely a meeting is (the agent's own view) → the system suggests the next step ---------- */
  const TC_RES = [["talked", "ได้พูดคุยแล้ว"], ["busy", BUSY], ["callback", CALL_BACK], ["noanswer", NO_REPLY]];
  // V162 · which date box each answer shows: [label, required]
  const TC_WHEN = { talked: ["ติดตามวันที่", false], busy: ["ติดต่ออีกครั้งวันที่", false], callback: ["นัดติดต่อวันที่", true], noanswer: ["ติดต่ออีกครั้งวันที่", false], moved: ["นัดใหม่วันที่", true], noshow: ["ติดต่ออีกครั้งวันที่", false] };
  const TC_WHY = { talked: "ติดตามตามที่ตั้งไว้", busy: "ครั้งก่อนไม่สะดวกคุย · ติดต่อใหม่วันนี้", callback: "นัดให้ติดต่ออีกครั้งวันนี้", noanswer: "ครั้งก่อนยังไม่ตอบกลับ · ลองทักใหม่วันนี้", moved: "ขอเลื่อนนัด · ติดต่อใหม่วันนี้", noshow: "ไม่ได้พบตามนัด · ติดต่อใหม่วันนี้" };
  // a name on the list becomes a prospect only when the agent confirms interest
  const LIST_INT = [["yes", "สนใจพูดคุยต่อ", "เปลี่ยนเป็นผู้มุ่งหวัง"], ["unsure", "ยังไม่แน่ใจ", "คุยต่ออีกครั้ง"], ["later", "ยังไม่สนใจตอนนี้", "พักการติดตาม"]];
  // the note being typed is kept in this browser until it is saved
  const tcDraft = { get(id) { try { return (JSON.parse(localStorage.getItem("aam-tcdraft") || "{}"))[id] || ""; } catch (e) { return ""; } },
    set(id, v) { try { const d = JSON.parse(localStorage.getItem("aam-tcdraft") || "{}"); if (v) d[id] = maskPII(v); else delete d[id]; localStorage.setItem("aam-tcdraft", JSON.stringify(d)); } catch (e) {} } };
  const TC_RES_MEET = [["talked", "พบแล้ว"], ["moved", "เลื่อนนัด"], ["noshow", "ไม่ได้พบ"]];
  const TOPICS = ["ทักทาย / ถามข่าว", "งาน / ธุรกิจ", "ครอบครัว / ลูก", "เก็บเงิน / ออม", "การลงทุน", "ค่ารักษาพยาบาล", "ลดหย่อนภาษี", "ประกันที่มีอยู่", "บ้าน", "รถ", "สัตว์เลี้ยง"];
  const TC_INT = [["yes", "สนใจ"], ["unsure", "ยังไม่แน่ใจ"], ["later", "ยังไม่สนใจตอนนี้"], ["no", "ปฏิเสธ"]];
  const INT_TH = { yes: "สนใจ", unsure: "ยังไม่แน่ใจ", later: "ยังไม่สนใจตอนนี้", no: "ปฏิเสธ" };
  const CHANCE_TIP = { high: "เปิดใจ ชวนเจอได้", mid: "สนใจ แต่ยังไม่สะดวกเจอ", low: "คุยได้ แต่ยังห่าง" };
  const TC_PURPOSE = { first: "ติดต่อครั้งแรก", retry: "ลองทักอีกครั้ง", know: "ทำความรู้จักมากขึ้น", follow: "ติดตาม" };
  // interest × chance of a meeting → the suggested next step and when to follow up (days)
  const REC = {
    yes: { high: ["meet", 3, "นัดเข้าพบภายใน 3 วัน"], mid: ["info", 7, "เก็บข้อมูลเพิ่ม แล้วชวนนัดพบภายใน 7 วัน"], low: ["know", 14, "คุยทางโทร / LINE สอบถามความต้องการก่อน · ติดตามใน 14 วัน"] },
    unsure: { high: ["know", 3, "ทำความรู้จักมากขึ้นภายใน 3 วัน"], mid: ["know", 14, "ทักถามข่าวใน 14 วัน แชร์เรื่องที่ตรงกับที่คุยกัน"], low: ["know", 30, "ทักถามข่าวใน 30 วัน ไม่ต้องรีบ"] }
  };
  // the interest question is asked until an offer is made; after that the offer itself carries the answer
  const askInt = (p) => p.listed || p.stage <= STG.ANALYZE;
  let tc = null, tcPage = null;
  /* V275 · one note field for every record form (contact, follow-up, after-sale, look-back), one look, one guard.
     The system keeps only what selling needs: no phone number, national ID, LINE ID or health detail in notes. */
  const NOTE_HINT = "ห้ามใส่เลขบัตร เบอร์โทร LINE ID หรือข้อมูลสุขภาพ";
  const PII = [
    [/(?<!\d)\d[\s-]?\d{4}[\s-]?\d{5}[\s-]?\d{2}[\s-]?\d(?!\d)/g, "เลขบัตรประชาชน"],
    [/(?<!\d)(?:\+66[\s-]?|0)\d(?:[\s-]?\d){7,8}(?!\d)/g, "เบอร์โทร"],
    [/(?:line\s*id|ไลน์\s*ไอดี|ไอดีไลน์|ไอดี\s*ไลน์)\s*[:：]?\s*@?[\w.\-]+/gi, "LINE ID"]];
  function piiFound(t) { return PII.filter(([re]) => { re.lastIndex = 0; return re.test(t || ""); }).map((x) => x[1]); }
  // what is written is stored without those details; the agent is told what was left out
  function maskPII(t) { let out = String(t || ""); PII.forEach(([re, w]) => { re.lastIndex = 0; out = out.replace(re, "[" + w + " ไม่บันทึก]"); }); return out; } // drafts kept in the browser are masked too
  function cleanNote(t) {
    let out = String(t || "").trim(); const hit = piiFound(out); if (!hit.length) return out;
    out = maskPII(out);
    setTimeout(() => toast("ไม่ได้บันทึก" + hit.join(" ") + " ในบันทึก เพื่อความปลอดภัยของข้อมูลส่วนบุคคล"), 0);
    return out;
  }
  function noteField(id, value, o) {
    o = o || {};
    return '<div class="field tc-f note-f"><label class="lbl" for="' + id + '">' + (o.label || "บันทึกเพิ่มเติม") + ' <small class="muted">(ไม่บังคับ)</small></label><textarea id="' + id + '" rows="' + (o.rows || 3) + '" maxlength="500" aria-describedby="' + id + 'Hint" placeholder="' + (o.ph || "เช่น ขอปรึกษาครอบครัวก่อน สะดวกคุยช่วงเย็น") + '">' + esc(value || "") + '</textarea>' +
      '<p class="note-hint" id="' + id + 'Hint">' + NOTE_HINT + '</p><p class="note-warn" role="alert"' + (piiFound(value).length ? "" : " hidden") + ">พบ" + piiFound(value).join(" ") + " ระบบจะไม่บันทึกส่วนนี้</p></div>";
  }
  const NOTE_IDS = ["tcNote", "cfNote", "afNote", "stvNote", "ppNote"];
  document.addEventListener("input", (e) => {
    const t = e.target; if (!(t instanceof HTMLTextAreaElement)) return;
    if (!NOTE_IDS.includes(t.id) && t.name !== "note") return;
    const box = t.closest(".note-f, .field, label") || t.parentElement; let w = box && box.querySelector(".note-warn");
    const hit = piiFound(t.value);
    if (!w && hit.length && box) { w = document.createElement("p"); w.className = "note-warn"; w.setAttribute("role", "alert"); t.insertAdjacentElement("afterend", w); }
    if (w) { w.hidden = !hit.length; if (hit.length) w.textContent = "พบ" + hit.join(" ") + " ระบบจะไม่บันทึกส่วนนี้"; }
  });
  /* V275 · one place fills a contact record: the step it belongs to, its number, time, channel, topics, note, what comes next and its code.
     Every contact form (first contact, follow-up, presentation follow-up) goes through here after recordContact has applied the rules. */
  function fillContact(act, p, f) {
    return Object.assign(act, f, { note: cleanNote(f.note), at: f.at || pad(new Date().getHours()) + ":" + pad(new Date().getMinutes()), n: f.n || touches(p).length, code: act.code || f.code || "" });
  }
  const newTc = (p, task, purpose, where) => ({ p, task: task || null, n: touches(p).length + 1, ch: "", res: "", topics: [], int: "", chance: "", months: 1, picks: [], note: tcDraft.get(p.id), date: "", fu: "", purpose: purpose || (touches(p).length ? "follow" : "first"), where: where || "dlg", saving: false });
  function tcHtml(st) {
    if (st.where === "greet") return greetHtml(st);
    const p = st.p, L = p.listed, many = (key, list, val) => '<div class="pf-chips">' + list.map((x) => '<button type="button" class="pf-chip" data-tcm="' + key + '" data-v="' + esc(x) + '" aria-pressed="' + val.includes(x) + '">' + x + "</button>").join("") + "</div>";
    const chips = (key, list, val) => '<div class="pf-chips">' + list.map(([k, t]) => '<button type="button" class="pf-chip" data-tc="' + key + '" data-v="' + k + '" aria-pressed="' + (val === k) + '">' + t + "</button>").join("") + "</div>";
    const meet = st.ch === "meet", talked = st.res === "talked";
    // V165 · no channel to pick: a contact is a contact; meeting the customer without an appointment is one small link away
    let h = '<div class="tc-f" id="tcRes"><span class="lbl">' + (meet ? "ผลการพบ" : "ผลการติดต่อ") + "</span>" + chips("res", meet ? TC_RES_MEET : TC_RES, st.res) + "</div>";
    if (talked && L && askInt(p)) {
      h += '<div class="tc-f" id="tcInt"><span class="lbl">สนใจไหม</span><div class="pf-chips tc-chance">' + LIST_INT.map(([k, t, sub]) => '<button type="button" class="pf-chip" data-tc="int" data-v="' + k + '" aria-pressed="' + (st.int === k) + '"><b>' + t + "</b><small>" + sub + "</small></button>").join("") + "</div></div>";
      if (st.int === "later") { const n = laterCount(p) + 1; h += '<div class="tc-f"><span class="lbl">ทักใหม่อีกครั้งใน</span>' + chips("months", [["1", "1 เดือน"], ["3", "3 เดือน"], ["6", "6 เดือน"]], String(st.months)) + (n >= LATER_MAX ? '<p class="of-hint">ยังไม่สนใจครบ ' + LATER_MAX + " ครั้งแล้ว · ระบบจะย้ายไปปฏิเสธ และไม่แนะนำให้ติดต่ออีก</p>" : "") + "</div>"; }
    } else if (talked) {
      h += '<div class="tc-f"><span class="lbl">คุยเรื่องอะไร <small class="muted">ไม่บังคับ · เลือกได้หลายข้อ</small></span>' + many("topics", TOPICS, st.topics) + "</div>";
      if (askInt(p)) {
        h += '<div class="tc-f" id="tcInt"><span class="lbl">ความสนใจ</span>' + chips("int", TC_INT, st.int) + "</div>";
        if (st.int === "yes" || st.int === "unsure") h += '<div class="tc-f" id="tcChance"><span class="lbl">โอกาสในการเข้าพบ <small class="muted">ประเมินเอง</small></span><div class="pf-chips tc-chance">' +
          Object.keys(CHANCE).map((k) => '<button type="button" class="pf-chip" data-tc="chance" data-v="' + k + '" aria-pressed="' + (st.chance === k) + '"><b>' + CHANCE[k] + "</b><small>" + CHANCE_TIP[k] + "</small></button>").join("") + "</div></div>";
        if (st.int === "later") { const n = laterCount(p) + 1; h += '<div class="tc-f"><span class="lbl">ทักใหม่อีกครั้งใน</span>' + chips("months", [["1", "1 เดือน"], ["3", "3 เดือน"], ["6", "6 เดือน"]], String(st.months)) + (n >= LATER_MAX ? '<p class="of-hint">ยังไม่สนใจครบ ' + LATER_MAX + " ครั้งแล้ว · ระบบจะย้ายไปปฏิเสธ และไม่แนะนำให้ติดต่ออีก</p>" : "") + "</div>"; }
        if (st.int === "no") h += '<div class="tc-f"><span class="lbl">เหตุผล <small class="muted">ไม่บังคับ</small></span>' + many("picks", DECLINE, st.picks) + "</div>";
        const rc = (REC[st.int] || {})[st.chance];
        if (rc) h += '<p class="tc-rec">ระบบแนะนำ: ' + rc[2] + (st.int === "yes" && p.listed ? " · เปลี่ยนเป็นผู้มุ่งหวังให้" : "") + "</p>";
      }
    }
    if (!(st.int === "later" && talked)) h += tcWhen(st);
    h += noteField("tcNote", st.note, { ph: "เช่น สนใจประกันสุขภาพ ขอข้อมูลเพิ่มเติม" });
    h += '<button type="button" class="linkbtn tc-meet" data-tcmeet="1">พบโดยไม่ได้นัด? บันทึกผลการพบ</button>';
    if (st.where === "page") h += '<div class="step-nav eq tc-foot"><button class="btn" type="button" data-act="firstClose">ยกเลิก</button><button class="btn primary" type="button" data-tcsave="1">บันทึก</button></div>';
    return h;
  }
  // V162 · the date box under the answer: quick picks, or any day from today on, shown in Thai (พ.ศ.)
  /* V227 · Smart Next Action: the system proposes the next contact day from the answer and the work days (shared work-day setting);
     no reply again and again → the gap grows (3 days → 1 week → 2 weeks) so the agent never chases too often */
  function workDayOn(id, d) { try { return isWorkDay(monthOf(id, d.slice(0, 8) + "01"), d); } catch (e) { return true; } }
  function workDayFrom(id, n) { let d = addDays(TODAY, n); for (let i = 0; i < 21 && !workDayOn(id, iso(d)); i++) d = addDays(d, 1); return iso(d); }
  function smartNext(p, res) {
    if (res === "noanswer") {
      const n = (p.noAnswer || 0) + 1; // this time included
      if (n <= 1) return { date: workDayFrom(p.agentId, 3), why: "ยังไม่ตอบ · ลองทักใหม่อีก 3 วัน" };
      if (n === 2) return { date: workDayFrom(p.agentId, 7), why: "ยังไม่ตอบ 2 ครั้งติดกัน · เว้นระยะเป็น 1 สัปดาห์" };
      return { date: workDayFrom(p.agentId, 14), why: "ยังไม่ตอบ " + n + " ครั้งติดกัน · เว้น 2 สัปดาห์ ลองเปลี่ยนช่องทางหรือช่วงเวลา" };
    }
    if (res === "busy") return { date: workDayFrom(p.agentId, 1), why: "ไม่สะดวกคุย · ติดต่อใหม่วันทำงานถัดไป" };
    if (res === "callback") return { date: workDayFrom(p.agentId, 1), why: "นัดให้ติดต่อ · เลือกวันและเวลาที่นัดไว้" };
    return null;
  }
  // one follow-up task per person: an open one is moved to the new day (never a second one)
  function upsertFollow(p, date, time, reason) {
    const open = S.tasks.filter((t) => t.prospectId === p.id && t.status !== "done" && t.date > todayISO && (t.kind === "callback" || t.cb));
    const t = open[0];
    for (let i = S.tasks.length - 1; i >= 0; i--) if (open.indexOf(S.tasks[i]) > 0) S.tasks.splice(i, 1);
    if (t) { Object.assign(t, { date, time: time || "", reason, sub: reason, status: "todo", result: "" }); return t; }
    addCallback(p, date, reason); const nt = S.tasks[S.tasks.length - 1]; nt.time = time || ""; return nt;
  }
  const whenTxt = (d, tm) => thDate(d, { weekday: "short", day: "numeric", month: "short" }) + (tm ? " " + tm + " น." : "");
  // the box under the answer: the suggested day + "เปลี่ยนวัน" (and a time when the customer named one)
  function tcNext(st) {
    const sug = st.sug; if (!sug) return "";
    const picked = st.date || sug.date, own = picked !== sug.date || !!st.time;
    let h = '<div class="tc-f tc-next" id="tcWhen"><span class="lbl">ติดต่อครั้งถัดไป</span><div class="nx-sug">' + ico("cal") +
      '<div><b>' + whenTxt(picked, st.time) + "</b><small>" + (own ? "วันที่คุณเลือก" : "ระบบแนะนำ · " + sug.why) + "</small></div>" +
      (st.chg ? "" : '<button type="button" class="btn sm" data-tc="chg" data-v="1">เปลี่ยนวัน</button>') + "</div>";
    if (st.chg) {
      const q = [[1, "พรุ่งนี้"], [3, "อีก 3 วัน"], [7, "อีก 1 สัปดาห์"]].map(([n, t]) => { const d = workDayFrom(st.p.agentId, n); return '<button type="button" class="pf-chip" data-tc="date" data-v="' + d + '" aria-pressed="' + (picked === d) + '">' + t + "</button>"; }).join("");
      h += '<div class="pf-chips">' + q + "</div>" +
        '<div class="th-row"><label class="th-date set">' + ico("cal") + "<span>" + thDate(picked, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) + '</span><input type="date" id="tcDate" min="' + todayISO + '" value="' + picked + '" aria-label="วันที่ติดต่อครั้งถัดไป"></label>' +
        '<label class="tc-time">เวลา <small class="muted">(ถ้านัดไว้)</small><input type="time" id="tcTime" value="' + (st.time || "") + '"></label></div>' +
        (!workDayOn(st.p.agentId, picked) ? '<p class="of-hint">วันที่เลือกเป็นวันหยุดของคุณ · บันทึกได้ ระบบจะเตือนในวันนั้น</p>' : "");
    }
    return h + "</div>";
  }
  function tcWhen(st) {
    const w = TC_WHEN[st.res]; if (!w) return "";
    if (st.res === "talked" && !st.fu) return '<div class="tc-f"><button type="button" class="linkbtn tc-fu" data-tc="fu" data-v="1">' + ico("cal") + "กำหนดวันติดตาม <small class=\"muted\">(ไม่บังคับ)</small></button></div>";
    const q = [[1, "พรุ่งนี้"], [3, "อีก 3 วัน"], [7, "อีก 1 สัปดาห์"]].map(([n, t]) => { const d = iso(addDays(TODAY, n)); return '<button type="button" class="pf-chip" data-tc="date" data-v="' + d + '" aria-pressed="' + (st.date === d) + '">' + t + "</button>"; }).join("");
    return '<div class="tc-f tc-when" id="tcWhen"><span class="lbl">' + w[0] + (w[1] ? ' <small class="req">*</small>' : ' <small class="muted">(ไม่บังคับ)</small>') + '</span><div class="pf-chips">' + q + "</div>" +
      '<div class="th-row"><label class="th-date' + (st.date ? " set" : "") + '">' + ico("cal") + "<span>" + (st.date ? thDate(st.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "เลือกวันอื่น") + '</span><input type="date" id="tcDate" min="' + todayISO + '" value="' + (st.date || "") + '" aria-label="' + w[0] + '"></label>' +
      (st.date && !w[1] ? '<button type="button" class="linkbtn tc-clear" data-tc="date" data-v="">ไม่ระบุวัน</button>' : "") + "</div></div>";
  }
  function dlgTouch(p, task, purpose) {
    if (!p) return; if (isClient(p) && !masked(p)) return dlgAfter(p, task);
    return openRec(p, task, "tc", { purpose }); // V226 · no pop-up: the record page
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tc],[data-tcm],[data-tcsave]"); if (!b) return;
    const onPage = !!b.closest("#tcPage"), st = onPage ? tcPage : tc; if (!st) return;
    const box = onPage ? $("#tcPage") : $("#tcBody"), keep = (sel, k) => { const x = box.querySelector(sel); if (x) st[k] = x.value; };
    keep("#tcNote", "note");
    if (b.dataset.tcsave) { if (saveTc(st) === false) return; if (st.where === "greet") { tcPage = null; save(); return leaveGreet(); } tcPage = null; personFresh = false; save(); render(); if (fromTask) window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (b.dataset.tcm) { const arr = st[b.dataset.tcm], v = b.dataset.v, i = arr.indexOf(v); i >= 0 ? arr.splice(i, 1) : arr.push(v); }
    else {
      const k = b.dataset.tc, v = b.dataset.v;
      if (k === "months") st.months = +v; else st[k] = v;
      if (k === "ch") { st.res = ""; }
      if (k === "res" && v !== "talked") { st.int = ""; st.chance = ""; }
      if (k === "res" && st.where === "greet") { st.pend = ""; st.int = ""; st.picks = []; st.chg = ""; st.time = ""; }
      if (k === "res") { st.fu = st.where === "greet" ? "1" : ""; if ((TC_WHEN[v] || [])[1] === false) st.date = ""; }
      if (k === "res" && st.where === "greet") { st.sug = smartNext(st.p, v); if (st.sug) { st.date = st.sug.date; if (v === "callback") st.chg = "1"; } }
      if (k === "date" && !v && st.res === "talked") st.fu = "";
      if (k === "int" && v !== "yes" && v !== "unsure") st.chance = "";
      if (k === "nx") { st.date = ""; st.time = ""; st.pick = ""; }
      if (k === "res") { st.nx = ""; st.pick = ""; }
    }
    box.innerHTML = onPage ? tcHtml(st) : tcHtml(st);
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tcmeet]"); if (!b) return;
    const st = b.closest("#tcPage") ? tcPage : tc; if (!st) return;
    const p = st.p, task = st.task; tc = null; if (dlg.open) dlg.close();
    dlgLog(p, task, true);
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "tcTime") { const st0 = tcPage; if (st0) { st0.time = e.target.value; const n0 = $("#tcNote"); if (n0) st0.note = n0.value; $("#tcPage").innerHTML = tcHtml(st0); } return; }
    if (e.target.id !== "tcDate") return;
    const onPage = !!e.target.closest("#tcPage"), st = onPage ? tcPage : tc; if (!st) return;
    const v = e.target.value;
    if (v && v < todayISO) { toast("เลือกวันที่ตั้งแต่วันนี้เป็นต้นไป"); }
    else st.date = v;
    const box = onPage ? $("#tcPage") : $("#tcBody"), n = box.querySelector("#tcNote"); if (n) st.note = n.value;
    box.innerHTML = tcHtml(st);
  });
  document.addEventListener("click", (e) => { const d = e.target.closest(".th-date input"); if (d && d.showPicker) { try { d.showPicker(); } catch (x) {} } });
  document.addEventListener("input", (e) => {
    if (e.target.id !== "tcNote") return;
    const st = e.target.closest("#tcPage") ? tcPage : tc; if (!st) return;
    st.note = e.target.value; tcDraft.set(st.p.id, e.target.value);
  });
  // what the system suggests now, from the last contacts (never a rule that blocks anything)
  function nextRec(p) {
    const tl = touches(p), last = tl[tl.length - 1], when = (d) => d === todayISO ? "วันนี้" : d === iso(addDays(TODAY, 1)) ? "พรุ่งนี้" : thDate(d, { weekday: "short", day: "numeric", month: "short" });
    const cb = S.tasks.filter((t) => t.prospectId === p.id && t.kind === "callback" && t.status !== "done").sort((a, b) => a.date.localeCompare(b.date))[0];
    if (!last) return { key: "first", msg: hasContact(p) ? "พร้อมเริ่มพูดคุยแล้ว ลองทักทายเพื่อทำความรู้จักกัน" : "เพิ่มช่องทางติดต่อ หรือเริ่มพูดคุยเพื่อทำความรู้จักกัน" };
    if (p.snoozeUntil > todayISO) return { key: "", msg: "พักการติดตาม · ไม่ต้องรีบ ทักใหม่ได้ " + when(p.snoozeUntil) };
    // a meeting already booked comes first: get ready for it
    const ev = S.events.filter((e) => e.prospectId === p.id && e.date >= todayISO).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
    if (ev && (p.noAnswer || 0) === 0) return { key: "", msg: "มีนัด" + esc(evLabel(ev)).replace(/^นัด/, "") + " " + when(ev.date) + " " + ev.time + " น. · เตรียมข้อมูลให้พร้อม แล้วบันทึกผลหลังพบ" };
    if ((p.noAnswer || 0) > 0) return { key: "retry", park: p.noAnswer >= 3, msg: p.noAnswer >= 3 ? "ยังไม่ตอบ " + p.noAnswer + " ครั้งแล้ว ไม่ต้องรีบ พักไว้ก่อนได้" : "ยังไม่ตอบ · ลองทักทายอีกครั้ง" + (cb ? " " + when(cb.date) : "") + " อาจเปลี่ยนช่วงเวลาหรือช่องทาง" };
    if (last.outcome === "again" || last.outcome === "busy") return { key: "retry", msg: last.outcome === "again" ? "ติดต่ออีกครั้งตามนัด" + (cb ? " · " + when(cb.date) : "") : "ยังไม่สะดวกคุย · ลองติดต่อใหม่" + (cb ? " " + when(cb.date) : " วันอื่น") };
    if (last.result === BUSY || resNow(last.result) === CALL_BACK || last.result === "เลื่อนนัด") return { key: "retry", msg: (resNow(last.result) === CALL_BACK ? "ให้ติดต่อกลับ" : last.result === BUSY ? "ครั้งก่อนไม่สะดวกคุย" : "ขอเลื่อนนัด") + (cb ? " · ทักได้ " + when(cb.date) : " ลองทักใหม่ในวันที่สะดวก") };
    const lt = tl.filter((a) => a.interest).slice(-1)[0], rc = lt && (REC[lt.interest] || {})[lt.chance || "mid"];
    if (!rc) return { key: "know", msg: "ได้พูดคุยกันแล้ว ลองทำความรู้จักกันมากขึ้น" };
    if (tl.length >= 4 && lt.chance === "low") return { key: "know", msg: "คุยมาแล้ว " + tl.length + " ครั้ง โอกาสยังต่ำ ลองพักไว้ก่อน ไม่ต้องรีบ" };
    let key = rc[0]; if (key === "info" && knowCount(p) >= Math.ceil(KNOW_ALL.length * 10 / 19)) key = "meet";
    return { key, msg: (INT_TH[lt.interest] || "") + " · โอกาสเข้าพบ" + CHANCE[lt.chance || "mid"] + " → " + (key === "meet" && rc[0] === "info" ? "รู้จักกันพอสมควรแล้ว ลองชวนนัดพบ" : rc[2]) };
  }
  function saveTc(st) {
    if (!st || st.saving) return false;
    const p = st.p, box = st.where === "dlg" ? $("#tcBody") : $("#tcPage"), val = (sel) => { const x = box && box.querySelector(sel); return x ? x.value : ""; };
    const need = (id, msg) => { const r = $(id); if (r) { markErr(r, msg); r.scrollIntoView({ block: "center", behavior: "smooth" }); } toast(msg); return false; };
    if (!st.res) return need("#tcRes", "กรุณาเลือกผลการติดต่อ");
    const talked = st.res === "talked", ask = talked && askInt(p), pres = talked && presStage(p);
    if (ask && !st.int) return need("#tcInt", "กรุณาเลือกความสนใจ");
    if (pres && !st.nx) return need("#tcAns", "กรุณาเลือกคำตอบ");
    if (ask && !p.listed && st.where !== "greet" && (st.int === "yes" || st.int === "unsure") && !st.chance) return need("#tcChance", "กรุณาประเมินโอกาสในการเข้าพบ");
    const w = TC_WHEN[st.res], picked = val("#tcDate") || st.date || "";
    if (w && w[1] && !picked) return need("#tcWhen", "กรุณาเลือก" + w[0]);
    if (picked && picked < todayISO) return need("#tcWhen", "เลือกวันที่ตั้งแต่วันนี้เป็นต้นไป");
    const fuDate = pres || (st.int === "yes" && st.nx) ? "" : w && (st.res !== "talked" || st.fu) && !(talked && (st.int === "later" || st.int === "no")) ? picked : "";
    st.saving = true; // a second tap on "บันทึก" does nothing
    box && box.querySelectorAll("[data-tcsave]").forEach((b) => { b.disabled = true; });
    const note = cleanNote(val("#tcNote") || st.note || ""), date = picked || iso(addDays(TODAY, 1)), at = pad(new Date().getHours()) + ":" + pad(new Date().getMinutes()), kind = st.ch === "meet" ? "meet" : "call", wasListed = p.listed, stg0 = p.listed ? "L" : p.stage;
    const resLabel = ((st.ch === "meet" ? TC_RES_MEET : TC_RES).find((x) => x[0] === st.res) || [])[1] || "";
    let next = "", label = resLabel, act = null;
    if (ask && (st.int === "later" || st.int === "no" || (st.int === "yes" && (p.listed || p.stage === STG.PROSPECT)))) {
      // the same rules as before decide the status: a prospect, a "not now" with its count, or a refusal
      recordContact(p, { meet: st.ch === "meet", reach: "talked", out: st.int, nx: st.int === "yes" && st.nx ? st.nx : "keep", picks: st.int === "no" ? st.picks.slice() : [], note: "", date, time: val("#tcTime") || st.time || "10:00", months: st.months, offers: [], pick: "", chance: st.chance, early: false, journey: false }, st.task);
      act = S.acts.filter((a) => a.prospectId === p.id && (a.kind === "call" || a.kind === "meet")).slice(-1)[0];
      // V227 · no double follow-ups: "not now" keeps only its own reminder, a refusal keeps none
      const keep = (st.int === "later" && p.status === "later") || (st.int === "yes" && st.nx === "call") ? S.tasks.filter((x) => x.prospectId === p.id && x.status !== "done" && x.date > todayISO && (x.kind === "callback" || x.cb)).slice(-1)[0] : null;
      for (let i = S.tasks.length - 1; i >= 0; i--) { const x = S.tasks[i]; if (x !== keep && x.prospectId === p.id && x.status !== "done" && x.date > todayISO && (x.kind === "callback" || x.cb)) S.tasks.splice(i, 1); }
      if (keep) st.nextOn = keep.date;
    }
    if (pres) {
      // same call as the presentation follow-up always made: ตกลง → ปิดการขาย · ขอพิจารณา → follow-up · นัดคุยอีกครั้ง → appointment
      const tm = val("#tcTime") || st.time || "10:00", ans = nextOpts(p).find((x) => x.k === st.nx);
      recordContact(p, { meet: false, reach: "talked", out: "yes", nx: st.nx, pick: st.pick || "", picks: [], note: "", date, time: tm, months: 1, offers: [], chance: "", early: false, journey: false }, st.task);
      act = S.acts.filter((a) => a.prospectId === p.id && (a.kind === "call" || a.kind === "meet")).slice(-1)[0];
      // one follow-up per person: after a talk, older "contact again" reminders give way to the answer's own
      const mine = S.tasks.filter((x) => x.prospectId === p.id && x.status !== "done" && x.date > todayISO && (x.kind === "callback" || x.cb)), keepT = ans && ans.cb ? mine[mine.length - 1] : null;
      for (let i = S.tasks.length - 1; i >= 0; i--) { const x = S.tasks[i]; if (mine.includes(x) && x !== keepT) S.tasks.splice(i, 1); }
      label += " · " + (ans ? ans.t : "");
      next = ans && ans.appt ? "นัดคุยอีกครั้ง " + whenTxt(date, tm) : ans && ans.cb ? "ติดตามคำตอบ " + thDate(date, { day: "numeric", month: "short", year: "numeric" }) : "";
      if (ans && (ans.cb || ans.appt)) st.nextOn = date;
    }
    if (talked) {
      if (st.topics.length) label += " · " + st.topics.join(", ");
      if (ask) label += " · " + (st.int === "later" && p.status === "no" ? "ปฏิเสธ (ยังไม่สนใจครบ " + LATER_MAX + " ครั้ง)" : INT_TH[st.int]) + (st.chance ? " · โอกาส" + CHANCE[st.chance] : "") + (st.int === "no" && st.picks.length ? " (" + st.picks.join(", ") + ")" : "");
      if (wasListed && !p.listed) label += " → เปลี่ยนเป็นผู้มุ่งหวัง";
      if (st.int === "later" && p.status === "later") next = "ทักใหม่ " + thDate(p.snoozeUntil, { day: "numeric", month: "short", year: "numeric" });
      const rc = ask && (REC[st.int] || {})[st.chance];
      if (st.int === "yes" && st.nx && st.nx !== "keep") { const nxo = nextOpts(p).find((x) => x.k === st.nx) || {}; next = (nxo.appt ? "นัด" + (EV_TYPES[nxo.appt] || "") + " " + whenTxt(date, val("#tcTime") || st.time || "10:00") : "คุยต่อ " + whenTxt(date, "")); st.nextOn = date; }
      if (rc && !fuDate && !(st.int === "yes" && st.nx && st.nx !== "keep")) {
        // one follow-up reminder from the suggestion; an older suggested one waiting for this person is replaced
        for (let i = S.tasks.length - 1; i >= 0; i--) { const x = S.tasks[i]; if (x.prospectId === p.id && x.status !== "done" && x.date > todayISO && /^ระบบแนะนำ · /.test(x.reason || "")) S.tasks.splice(i, 1); }
        const d = workDayFrom(p.agentId, rc[1]); upsertFollow(p, d, "", "ระบบแนะนำ · " + rc[2]); st.nextOn = d;
        next = rc[2] + " (เตือน " + thDate(d, { day: "numeric", month: "short" }) + ")";
        if (st.int === "unsure") p.status = p.status === "later" ? (p.listed ? "new" : "yes") : p.status;
      }
      p.interest = st.int || p.interest; if (st.chance) p.chance = st.chance; if (st.wantsIns) p.wantsIns = st.wantsIns;
      if (st.topics.length) { const pr = prof(p); pr.topics = Array.from(new Set((pr.topics || []).concat(st.topics))); }
    }
    if (fuDate) { st.nextOn = fuDate;
      // the day the agent picked becomes the next contact; a reminder on the same day is not doubled
      upsertFollow(p, fuDate, st.time || "", (st.sug && !(st.date && st.date !== st.sug.date) && st.res !== "callback" ? "ระบบแนะนำ · " : "") + TC_WHY[st.res]); // V227 · one follow-up, moved not doubled
      next = (st.res === "callback" || st.res === "moved" ? "นัดติดต่อ " : st.res === "talked" ? "ติดตาม " : "ติดต่ออีกครั้ง ") + thDate(fuDate, { day: "numeric", month: "short", year: "numeric" });
    }
    if (!act) { act = { id: nid("a"), agentId: p.agentId, prospectId: p.id, kind, date: todayISO }; S.acts.push(act); }
    const outcome = talked ? (wasListed && !p.listed ? "talk" : "talked") : st.res === "callback" ? "again" : st.res;
    fillContact(act, p, { code: talked ? "talked" : st.res, stg: stg0, reached: talked, kind, channel: st.ch, purpose: st.purpose, outcome, topics: st.topics.slice(), interest: ask ? st.int : "", chance: st.chance, result: label, note, next, n: st.n, at, nextDate: fuDate || "" });
    const miss = st.res === "noanswer" || st.res === "noshow";
    p.last = todayISO; if (talked) p.lastTalk = todayISO; if (!(ask && (st.int === "later" || st.int === "no"))) p.lastResult = talked ? (wasListed && !p.listed ? "สนใจพูดคุยต่อ" : "ได้พูดคุยแล้ว") : ({ busy: BUSY, callback: CALL_BACK, noanswer: NO_REPLY })[st.res] || resLabel;
    if (wasListed && !p.listed) p.interest = "yes";
    tcDraft.set(p.id, "");
    p.noAnswer = miss ? (p.noAnswer || 0) + 1 : 0;
    // V227 · today's contact tasks for this person are done (the task is done; whether we talked is kept apart in "outcome" / "reached")
    const due = S.tasks.filter((x) => x.prospectId === p.id && x.status !== "done" && (x === st.task || (x.date <= todayISO && (CALLS.includes(x.kind) || x.cb))));
    due.forEach((t) => { if (miss) t.attempts = (t.attempts || 0) + 1; t.status = "done"; t.result = label; t.doneDate = todayISO; t.outcome = st.res; t.reached = talked; if (st.nextOn) { t.chained = true; t.nextNote = "ติดต่อครั้งถัดไป " + whenTxt(st.nextOn, st.time); } });
    const nxt = st.nextOn ? " · ติดต่อครั้งถัดไป " + whenTxt(st.nextOn, fuDate ? st.time : "") : "";
    toast(wasListed && !p.listed ? pName(p) + " เป็นผู้มุ่งหวังแล้ว" : (talked ? "บันทึกการติดต่อเรียบร้อยแล้ว" : "บันทึกแล้ว") + nxt, wasListed && !p.listed); // V226/V227 · short toast + the next contact day
    if (st === tc) tc = null;
    // back to the list, with this name's card in view
    if (!fromTask && (current === "person" || current === "prospects")) { current = "prospects"; try { localStorage.setItem("aam-view2", "prospects"); } catch (e) {} setTimeout(() => { const c = document.querySelector('.lcard[data-open="' + p.id + '"]'); if (c) { c.scrollIntoView({ block: "center" }); c.classList.add("lc-flash"); } }, 120); }
    if (fromTask) setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 60);
  }
  // no reply three times: rest for 30 days without counting it as "not interested"
  function parkP(p) {
    const until = iso(addDays(TODAY, 30)); p.snoozeUntil = until; p.noAnswer = 0;
    addCallback(p, until, "ครบกำหนดติดต่อใหม่");
    S.acts.push({ id: nid("a"), agentId: p.agentId, prospectId: p.id, kind: "note", result: "พักไว้ 30 วัน (ยังไม่ตอบหลายครั้ง) · ทักใหม่ " + thDate(until, { day: "numeric", month: "short" }), date: todayISO });
    toast("พักไว้แล้ว · เตือนให้ทักใหม่ " + thDate(until, { day: "numeric", month: "short", year: "numeric" }));
  }
  // V136 · a new name, step by step: first a phone number or LINE, then the first contact (the form opens on the page), then the suggestions

  /* ---------- V217 · "เริ่มทักทาย" opens its own page (not the person page, not a pop-up): one page, the questions follow the answers.
     Talked → the 3 outcome buttons save the record; not talked → one "บันทึก". The same contact record and the same suggestion rules. ---------- */
  let greetId = null, greetBack = "home", greetHist = false, greetY = 0, personY = null; // V220 · where the page was scrolled, to come back to the same place
  // V226 · every contact record and meeting result opens on this one full page (no pop-up): mode "tc" = contact, "cf" = meeting result / next step
  let recMode = "tc", recTitle = "";
  function openRec(p, task, mode, o) {
    o = o || {};
    if (!p) return; if (masked(p)) { toast("บันทึกได้เฉพาะตัวแทนเจ้าของรายชื่อ"); return; }
    const gate = sjGate(p, task, mode, o); if (gate) return gate(); // V330 · รายชื่อ · ผู้มุ่งหวัง · วิเคราะห์ข้อมูล open their new pages, never the old forms
    if (current !== "greet") { greetBack = current; greetY = window.scrollY; }
    greetId = p.id; greetHist = false; tc = null; cfDlg = null; sfL = null; sfKn = null; sfAn = null; if (dlg.open) dlg.close();
    recMode = mode === "cf" ? "cf" : "tc";
    // V279 · one contact form: a contact record at any step (also the presentation follow-up) uses the same form and the same controller
    const contact = !o.meet && !o.present && !o.nx && (!o.step || o.step === "reach" || o.step === "pf" || (o.step === "yes" && presStage(p)));
    if (contact) recMode = "tc";
    if (recMode === "cf") {
      tcPage = null; cfPage = newCf(p, task || null, !!o.meet, "page");
      if (o.step) cfPage.step = o.step; if (o.journey) cfPage.journey = true; if (o.nx) cfPage.nx = o.nx; if (o.present) cfPage.present = true; if (o.pick) cfPage.pick = o.pick;
      recTitle = o.title ? o.title : o.present ? "บันทึกผลการเสนอขาย" : o.meet ? "บันทึกผลการพบ" : o.step === "yes" ? "สนใจ · เลือกขั้นถัดไป" : "บันทึกการติดต่อ";
    } else {
      cfPage = null;
      tcPage = newTc(p, task, o.purpose || (touches(p).length ? (p.status === "later" || (p.noAnswer || 0) > 0 ? "retry" : "follow") : "first"), "greet"); tcPage.fu = "1"; tcPage.pend = ""; tcPage.title = o.title || "";
    }
    go("greet");
  }
  const presStage = (p) => !!p && !p.listed && !isEnded(p) && !isClient(p) && p.stage === STG.PRESENT;
  function openGreet(p, task, purpose) { return openRec(p, task, "tc", { purpose }); }
  function leaveGreet() {
    const back = greetBack; tcPage = null; cfPage = null; greetId = null; sfL = null; sfKn = null; sfAn = null; sfPols = null; sfPr = null; sfAp = null; sfIs = null; if (["kn", "an", "pr", "ap", "is"].includes(recMode)) recMode = "tc";
    if (back === "person" && findP(personId)) { go("person"); return; }
    go(back && back !== "greet" ? back : "home"); window.scrollTo(0, greetY);
  }
  function greetExit() {
    const st = tcPage, n = $("#tcNote"); if (st && n) st.note = n.value;
    if (recMode === "pr" && sfPr && sfPr.quote) { const pq = findP(greetId); if (pq) return sfQtLeave(pq); }
    if (["kn", "an", "pr"].includes(recMode)) { clearTimeout(knowTimer); save(); return leaveGreet(); } // V324 · the data form saves by itself
    if (sfDirty()) return openDialog("ยังไม่ได้บันทึก", '<p style="margin:4px 0 8px">ออกจากหน้านี้เลยไหม? ตัวเลือกที่กดไว้จะไม่ถูกบันทึก</p>', () => { leaveGreet(); }, "ออกเลย");
    if (recMode === "tc" && st && (st.res || st.topics.length || st.chance)) return openDialog("ยังไม่ได้บันทึก", '<p style="margin:4px 0 8px">ออกจากหน้านี้เลยไหม? ตัวเลือกที่กดไว้จะไม่ถูกบันทึก</p>', () => { leaveGreet(); }, "ออกเลย");
    leaveGreet();
  }
  function vGreet() {
    const p = findP(greetId);
    // V324 · stage forms: "ข้อมูลผู้มุ่งหวัง" (3 parts) and, for a name still in "รายชื่อ", the 3-question "บันทึกผลการคุย"
    if (p && recMode === "kn" && sfKn && sfKn.id === p.id) { if (sfKnView(p)) return sfKnPage(p); sfKn = null; recMode = "tc"; }
    if (p && recMode === "an" && sfAn && sfAn.id === p.id) { if (sfAnView(p)) return sfAnPage(p); sfAn = null; recMode = "tc"; }
    if (p && recMode === "pr" && sfPr && sfPr.id === p.id) { if (sfPrFor(p) || sfAnFor(p)) return sfPrPage(p); sfPr = null; recMode = "tc"; }
    if (p && recMode === "ap" && sfAp && sfAp.id === p.id) { if (sfApFor(p)) return sfApPage(p); sfAp = null; recMode = "tc"; }
    if (p && recMode === "is" && sfIs && sfIs.id === p.id) { if (sfIsFor(p)) return sfIsPage(p); sfIs = null; recMode = "tc"; }
    const cfm = recMode === "cf";
    if (!p || (cfm ? !cfPage || cfPage.p !== p : !tcPage || tcPage.p !== p)) { greetId = null; tcPage = null; cfPage = null; current = "home"; return vHome(); }
    const st = tcPage;
    if (greetHist) return personHead(p, 'data-act="greetHistBack"', "", true) + '<div class="home pp">' + historyCard(p) + sjBack('data-act="greetHistBack"') + "</div>";
    if (!cfm && p.listed && !isEnded(p) && statusOf(p) !== "no") return sfListPage(p);
    if (cfm) return personHead(p, 'data-act="greetBack"', 'data-act="greetHist"') + '<div class="home pp">' + '<section class="panel gt-panel"><div class="panel-head"><div><h2>' + recTitle + '</h2></div></div><div class="cf" id="cfPage">' + cfHtml(cfPage) + "</div>" +
      "</section>" + sjBack('data-act="greetBack"', "sj-exit") + "</div>";
    return personHead(p, 'data-act="greetBack"', 'data-act="greetHist"') +
      '<div class="home pp">' + '<section class="panel gt-panel"><div class="panel-head"><div><h2>' + esc(st.title || "บันทึกการติดต่อ") + ' <small class="muted tc-sub">· ครั้งที่ ' + st.n + "</small></h2></div></div>" + lastOfferStrip(p) +
      // V288 · no separate "ยังไม่มีเบอร์หรือ LINE" box: the dashed icons and the pencil next to the name say it
      '<div class="cf" id="tcPage">' + greetHtml(st) + "</div></section>" + sjBack('data-act="greetBack"', "sj-exit") + "</div>";
  }
  /* V279 · "เสนอขาย": after a talk the customer's answer is asked in the same form (ตกลง · ขอพิจารณาเพิ่ม · นัดคุยอีกครั้ง); the rules are recordContact's */
  function lastOfferStrip(p) {
    if (!presStage(p)) return ""; const os = offersOf(p); if (!os.length) return "";
    const r = roundsOf(p), x = os.filter((o) => o.round === r), sum = x.reduce((a, o) => a + (+o.premium || 0), 0), rp = REPLY[x[0].reply || "think"];
    return '<div class="lo-strip"><span class="sec-tag">ข้อเสนอล่าสุด · เสนอครั้งที่ ' + r + " · " + thDate(x[0].date, { day: "numeric", month: "short" }) + "</span><b>" + x.map((o) => esc(o.plan || catName(o.cat))).join(", ") + " · " + baht0(sum) + '/ปี</b> <span class="chip ' + rp[1] + '">' + rp[0] + "</span></div>";
  }
  function presAnswer(st) {
    const p = st.p; if (st.res !== "talked" || !presStage(p)) return "";
    const opts = nextOpts(p), o = opts.find((x) => x.k === st.nx);
    let h = '<div class="tc-f gt-ask" id="tcAns"><span class="lbl">ผู้มุ่งหวังตอบว่าอย่างไร</span>' + axBar(opts.map((x) => axBtn({ tone: x.k === "agree" ? "go" : x.k === "think" ? "later" : "info", icon: CV_ICO[x.k], t: x.t, sub: x.s, attrs: ' data-tc="nx" data-v="' + x.k + '"', pressed: st.nx === x.k }))) + "</div>";
    if (o && o.k === "agree") {
      const list = offersOf(p).slice().reverse();
      if (list.length) { if (!st.pick) { const y = list.find((x) => x.reply === "yes"); st.pick = (y || list[0]).id; }
        h += '<div class="tc-f"><span class="lbl">ตกลงแผนไหน</span><div class="of-pick">' + list.map((x) => '<button type="button" class="nd-opt" data-tc="pick" data-v="' + x.id + '" aria-pressed="' + (st.pick === x.id) + '"><b>' + esc(x.plan || catName(x.cat)) + "</b><small>" + catName(x.cat) + " · " + baht0(x.premium) + " บาท</small></button>").join("") + "</div></div>"; }
    }
    if (o && (o.cb || o.appt)) {
      if (!st.date) st.date = o.appt ? workDayFrom(p.agentId, 1) : workDayFrom(p.agentId, 3);
      const q = [[1, "พรุ่งนี้"], [3, "อีก 3 วัน"], [7, "อีก 1 สัปดาห์"]].map(([n, t]) => { const d = iso(addDays(TODAY, n)); return '<button type="button" class="pf-chip" data-tc="date" data-v="' + d + '" aria-pressed="' + (st.date === d) + '">' + t + "</button>"; }).join("");
      h += '<div class="tc-f tc-when" id="tcWhen"><span class="lbl">' + (o.appt ? "วันเวลานัด" : "วันติดตามคำตอบ") + ' <small class="req">*</small></span><div class="pf-chips">' + q + "</div>" +
        '<div class="th-row"><label class="th-date set">' + ico("cal") + "<span>" + thDate(st.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) + '</span><input type="date" id="tcDate" min="' + todayISO + '" value="' + st.date + '" aria-label="วันที่"></label>' +
        (o.appt ? '<label class="tc-time">เวลา<input type="time" id="tcTime" value="' + (st.time || "10:00") + '"></label>' : "") + "</div></div>";
    }
    return h;
  }
  // V287 · the contact page asks one thing at a time, like every other record page: ผลการติดต่อ → สนใจไหม → ขั้นถัดไป (then one "บันทึก")
  const TC_RES_ICO = { talked: "chat", busy: "clock", callback: "phone", noanswer: "noreply" };
  const TC_RES_SUB = { talked: "พูดคุยเรียบร้อย", busy: "เลือกวันติดต่อใหม่", callback: "ให้ติดต่อกลับ", noanswer: "ลองติดต่อใหม่ภายหลัง" };
  function greetHtml(st) {
    const p = st.p, talked = st.res === "talked", ask = talked && askInt(p), pres = talked && presStage(p);
    const many = (key, list, val) => '<div class="pf-chips">' + list.map((x) => '<button type="button" class="pf-chip" data-tcm="' + key + '" data-v="' + esc(x) + '" aria-pressed="' + val.includes(x) + '">' + x + "</button>").join("") + "</div>";
    const back = (to) => '<button class="btn sm ghost" type="button" data-gt="back" data-v="' + to + '">ย้อนกลับ</button>';
    const total = p.listed || askInt(p) ? 3 : 2;
    const topicsF = '<div class="tc-f"><span class="lbl">คุยเรื่องอะไร <small class="muted">เลือกได้หลายข้อ</small></span>' + many("topics", TOPICS, st.topics) + "</div>";
    const chanceF = ask ? '<div class="tc-f" id="tcChance"><span class="lbl">โอกาสในการเข้าพบ <small class="muted">ประเมินเอง</small></span><div class="pf-chips tc-chance gt-chance">' +
      Object.keys(CHANCE).map((k) => '<button type="button" class="pf-chip" data-tc="chance" data-v="' + k + '" aria-pressed="' + (st.chance === k) + '"><b>' + CHANCE[k] + "</b><small>" + CHANCE_TIP[k] + "</small></button>").join("") + "</div></div>" : "";
    const noteF = noteField("tcNote", st.note, { ph: "เช่น สนใจประกันสุขภาพ ขอข้อมูลเพิ่มเติม" });
    // V319 · ที่ขั้น "รายชื่อ" เท่านั้น ถามเพิ่มว่าสนใจมีประกันไหม อยู่ล่างสุดของฟอร์ม ไม่บังคับ
    const insF = p.listed ? '<div class="tc-f"><span class="lbl">สนใจมีประกันไหม <small class="muted">ไม่บังคับ</small></span><div class="pf-chips">' +
      [["yes", "สนใจ"], ["no", "ยังไม่สนใจ"]].map(([v, t]) => '<button type="button" class="pf-chip" data-tc="wantsIns" data-v="' + v + '" aria-pressed="' + (st.wantsIns === v) + '">' + t + "</button>").join("") + "</div></div>" : "";
    const more = (inner) => '<details class="cf-more" open><summary>เพิ่มบันทึก <small>ไม่บังคับ · ' + (talked ? "คุยเรื่องอะไร · " : "") + (ask ? "โอกาสเข้าพบ · " : "") + "โน้ต</small></summary>" + inner + "</details>";
    const picked = (t) => '<p class="tc-picked"><span class="muted">ผลการติดต่อ</span> <b>' + t + "</b></p>";
    // 1 · ผลการติดต่อ (a big button moves on by itself)
    if (!st.res) {
      const list = st.n > 1 ? TC_RES : TC_RES.filter((x) => x[0] !== "callback"); // V222 · no "นัดติดต่ออีกครั้ง" on the first hello
      return wzProg(0, total) + '<div class="tc-f" id="tcRes"><p class="cv-q">ผลการติดต่อ</p>' + axBar(list.map(([k, t]) => axBtn({ tone: k === "talked" ? "go" : "info", icon: TC_RES_ICO[k], t, sub: TC_RES_SUB[k], attrs: ' data-tc="res" data-v="' + k + '"' })), "ax-four") + "</div>" +
        (!p.listed ? '<button type="button" class="linkbtn tc-meet" data-tcmeet="1">พบโดยไม่ได้นัด? บันทึกผลการพบ</button>' : "");
    }
    const resT = (TC_RES.find((x) => x[0] === st.res) || [])[1] || "";
    // not reached: when to try again, then save
    if (!talked) return wzProg(1, 2) + picked(resT) + (st.sug ? tcNext(st) : tcWhen(st)) + noteF + '<div class="step-nav">' + back("res") + '<button class="btn primary" type="button" data-tcsave="1">บันทึก</button></div>';
    // the presentation step: the customer's answer
    if (pres) return wzProg(1, 2) + picked(resT) + presAnswer(st) + more(topicsF + noteF) + '<div class="step-nav">' + back("res") + '<button class="btn primary" type="button" data-tcsave="1">บันทึก</button></div>';
    if (!ask) return wzProg(1, 2) + picked(resT) + (st.sug ? tcNext(st) : tcWhen(st)) + more(topicsF + noteF) + '<div class="step-nav">' + back("res") + '<button class="btn primary" type="button" data-tcsave="1">บันทึก</button></div>';
    // 2 · สนใจไหม: "ยังไม่สนใจ" and "ปฏิเสธ" save straight away (same rules as before); "สนใจ" goes on to the next step
    if (st.int !== "yes") {
      const nx = p.listed ? STAGES[0] : null;
      const ob = (k, tone, icon, t, sb) => axBtn({ tone, icon, t, sub: sb, attrs: ' data-gt="' + k + '"' });
      // V320 · ไม่ถามคุยเรื่องอะไร/โอกาสเข้าพบ/โน้ตซ้ำที่นี่: ถ้าสนใจ จะถามครั้งเดียวที่ขั้นถัดไป · ถ้ายังไม่สนใจ/ปฏิเสธ ไม่มีอะไรต้องเพิ่ม บันทึกได้ทันที
      return wzProg(1, 3) + '<div class="tc-f" id="tcInt"><p class="cv-q">สนใจไหม?</p>' + axBar([ob("later", "later", "pause", "ยังไม่สนใจตอนนี้", laterSub(p)), ob("no", "no", "x", "ปฏิเสธ", "ปิดโอกาสการขาย"), ob("yes", "go", nx ? "userplus" : "check", "สนใจ", nx ? "เป็น" + nx.label : "")]) + "</div>" +
        '<div class="step-nav">' + back("res") + "</div>";
    }
    // 3 · ขั้นถัดไป: นัดพบ (date and time) · คุยต่อวันอื่น (date) · ยังไม่นัด, then one "บันทึก"
    const opts = nextOpts(p).filter((x) => x.k !== "presented"), o = opts.find((x) => x.k === st.nx);
    const label = (x) => (x.k === "present" ? "นัดเสนอแผน" : x.k === "keep" ? "ยังไม่นัด" : x.t);
    let when = "";
    if (o && (o.appt || o.cb)) {
      if (!st.date) st.date = workDayFrom(p.agentId, o.appt ? 1 : 3);
      when = '<div class="cf-when' + (o.appt ? " two" : "") + '"><div><label class="lbl" for="tcDate">' + (o.appt ? "วันที่นัด" : "คุยต่อวันที่") + '</label><input type="date" id="tcDate" value="' + st.date + '" min="' + todayISO + '"></div>' +
        (o.appt ? '<div><label class="lbl" for="tcTime">เวลา</label><input type="time" id="tcTime" value="' + (st.time || "10:00") + '"></div>' : "") + "</div>";
    }
    const sum = o ? '<div class="tc-sum"><b>สรุปก่อนบันทึก</b><span>' + resT + " · สนใจ" + (p.listed ? " · " + esc(pName(p)) + " เป็นผู้มุ่งหวัง" : "") + "</span><span>ขั้นถัดไป: " + label(o) + (o.appt || o.cb ? " " + whenTxt(st.date, o.appt ? st.time || "10:00" : "") : "") + "</span></div>" : "";
    return wzProg(2, 3) + '<div class="tc-f" id="tcNx"><p class="cv-q">ขั้นถัดไป</p>' + axBar(opts.map((x) => axBtn({ tone: "info", icon: CV_ICO[x.k], t: label(x), sub: x.k === "keep" ? "บันทึกไว้ก่อน" : x.s, attrs: ' data-tc="nx" data-v="' + x.k + '"', pressed: st.nx === x.k })), "cf-next") + "</div>" +
      when + more(topicsF + chanceF + noteF + insF) + sum + '<div class="step-nav">' + back("int") + '<button class="btn primary" type="button" data-gt="save"' + (o ? "" : " disabled") + ">บันทึก</button></div>";
  }
  // V287 · a date or time typed on the contact page is kept when the page redraws
  document.addEventListener("change", (e) => { const t = e.target; if (!t.closest || !t.closest("#tcPage") || !tcPage) return; if (t.id !== "tcDate" && t.id !== "tcTime") return; if (t.id === "tcDate") tcPage.date = t.value; else tcPage.time = t.value;
    const sm = document.querySelector("#tcPage .tc-sum"); if (sm && tcPage.int === "yes" && tcPage.nx) { const n = $("#tcNote"); if (n) tcPage.note = n.value; const tmp = document.createElement("div"); tmp.innerHTML = greetHtml(tcPage); const ns = tmp.querySelector(".tc-sum"); if (ns) sm.replaceWith(ns); } });
  // V226 · "ยังไม่สนใจตอนนี้" from the prospect page: saved at once with 1 month; the system brings the name back in the tasks
  function ocLater(p) {
    if (!p || masked(p)) return;
    const snap = JSON.stringify(S);
    try {
      recordContact(p, { meet: false, reach: "talked", out: "later", nx: "", picks: [], note: "", date: iso(addDays(TODAY, 1)), time: "10:00", months: 1, offers: [], why: [], pick: "", chance: "", early: p.listed || p.stage === STG.PROSPECT, policy: null, journey: false }, null);
      save(); render(); toast(p.status === "no" ? "ยังไม่สนใจครบ " + LATER_MAX + " ครั้ง · ปิดโอกาสการขายแล้ว" : "พักไว้แล้ว · เตือนให้ทักใหม่ " + thDate(p.snoozeUntil, { day: "numeric", month: "short", year: "numeric" }), true);
    } catch (err) { try { S = JSON.parse(snap); save(); } catch (e2) {} render(); toast("บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", true); }
  }
  // V218 · "ปฏิเสธทันที": confirm first; nothing changes on "ยกเลิก"; if saving fails, everything goes back as it was
  function confirmDecline(onOk, noWhy) {
    let busy = false;
    openDialog("ยืนยันการปิดโอกาสการขาย?", '<p class="cd-txt">คุณต้องการปิดโอกาสการขายสำหรับรายชื่อนี้ใช่หรือไม่?</p>' + (noWhy ? "" : '<p class="cd-why-l">เหตุผล <small class="muted">ไม่บังคับ</small></p><div class="mc-row cd-why">' +
      DECLINE.map((x) => '<label class="mchip"><input type="checkbox" name="cdwhy" value="' + esc(x) + '"><span>' + x + "</span></label>").join("") + "</div>"), () => {
      if (busy) return false; busy = true;
      const picks = [...dlgForm.querySelectorAll('input[name="cdwhy"]:checked')].map((i) => i.value), snap = JSON.stringify(S);
      let ok = true;
      try { if (onOk(picks) === false) ok = false; } catch (err) { ok = false; }
      if (!ok) { try { S = JSON.parse(snap); } catch (e2) {} setTimeout(() => toast("บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง · สถานะยังเหมือนเดิม", true), 150); return; }
      setTimeout(() => toast("ปิดโอกาสการขายเรียบร้อยแล้ว", true), 150);
    }, "ยืนยันปฏิเสธ");
    const sb = dlgForm.querySelector('button[type="submit"]'); if (sb) { sb.classList.remove("primary"); sb.classList.add("danger"); }
    dlgForm.classList.add("cd-dlg");
    const h2 = dlgForm.querySelector("h2"); if (h2) { h2.tabIndex = -1; setTimeout(() => h2.focus({ preventScroll: true }), 0); } // no reason looks picked at the start
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-gt]"); if (!b) return;
    const st = tcPage, box = $("#tcPage"); if (!st || st.where !== "greet" || !box) return;
    const n = box.querySelector("#tcNote"); if (n) st.note = n.value;
    const k = b.dataset.gt;
    if (k === "cancel") { st.pend = ""; st.int = ""; st.picks = []; box.innerHTML = greetHtml(st); return; }
    const top = () => { const y = box.getBoundingClientRect().top + window.scrollY - 96; if (window.scrollY > y) window.scrollTo(0, Math.max(0, y)); };
    if (k === "back") { if (b.dataset.v === "res") { st.res = ""; st.sug = null; st.date = ""; } st.int = ""; st.nx = ""; st.pend = ""; box.innerHTML = greetHtml(st); return top(); }
    if (k === "yes") { st.int = "yes"; st.nx = ""; st.date = ""; st.time = ""; box.innerHTML = greetHtml(st); return top(); }
    if (k === "no") {
      // V218 · closing the sale is confirmed in a window first
      return confirmDecline((picks) => { st.pend = ""; st.int = "no"; st.picks = picks; if (saveTc(st) === false) return false; tcPage = null; leaveGreet(); });
    }
    if (k === "later") {
      // V223 · no month to pick: the system brings the name back in today's tasks in 1 month
      if (b.classList.contains("busy")) return; b.classList.add("busy");
      st.pend = ""; st.int = "later"; st.months = 1; st.picks = [];
      const snap = JSON.stringify(S); let ok = true;
      try { if (saveTc(st) === false) ok = false; else save(); } catch (err) { ok = false; }
      if (!ok) { try { S = JSON.parse(snap); save(); } catch (e2) {} st.saving = false; st.int = ""; b.classList.remove("busy"); return toast("บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", true); }
      tcPage = null; return leaveGreet();
    }
    if (k === "save") {
      // V219 · save first; only then the name becomes a prospect and the prospect page opens (same id, history kept)
      if (b.classList.contains("busy")) return; b.classList.add("busy");
      st.pend = ""; st.int = "yes";
      const snap = JSON.stringify(S), p = st.p; let ok = true;
      try { if (saveTc(st) === false) ok = false; else save(); } catch (err) { ok = false; }
      if (!ok) { try { S = JSON.parse(snap); save(); } catch (e2) {} st.saving = false; st.int = ""; tcPage = Object.assign(st, { p: findP(p.id) || p }); b.classList.remove("busy"); render(); return toast("บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", true); }
      const back = greetBack; tcPage = null; greetId = null; greetHist = false;
      current = back === "greet" ? "home" : back === "person" ? personBack : back; // where the person page leads back to
      openPerson(p.id); personY = back === "person" ? null : greetY; return;
    }
    if (saveTc(st) === false) return;
    tcPage = null; save(); leaveGreet();
  });

  // the next steps for a prospect: suggested activities; only these move the sales journey

