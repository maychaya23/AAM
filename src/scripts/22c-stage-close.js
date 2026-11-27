  /* ---------- V360 · ขั้น 5 ปิดการขาย and ขั้น 6 ออกกรมธรรม์: their own pages on the sales path, the same design as steps 1–4
     (path at the top · numbered sections · ย้อนกลับ left, the main button right).
     Step 5 keeps only the status of each application as the company reports it (no application keying).
     Step 6: the policy, how it is handed over, and the care after the sale. ---------- */
  let sfAp = null, sfIs = null;
  const AP_OPTS = [["received", "รับใบคำขอแล้ว", "ส่งเข้าบริษัทแล้ว"], ["docs", "รอเอกสารเพิ่ม", "บริษัทขอเอกสาร"], ["review", "รอพิจารณา", "บริษัทกำลังพิจารณา"],
    ["approved", "อนุมัติแล้ว", "รอออกกรมธรรม์"], ["issued", "ออกกรมธรรม์แล้ว", "ไปขั้นออกกรมธรรม์"], ["declined", "ไม่อนุมัติ / ยกเลิก", "ปิดการขายไม่สำเร็จ"]];
  const AP_WHY = ["ไม่ผ่านการพิจารณา", "ผู้มุ่งหวังขอยกเลิก"];
  const AP_TASKS = ["ติดตามเอกสารและการอนุมัติ", "ติดตามผลการพิจารณา"];
  const AP_DONE = ["issued", "delivered", "declined"];
  const sfPathAt = (p, cur, nx) => { const g = greetId; greetId = p.id; const h = sfPath(cur, nx); greetId = g; return h; };
  const sfHd = (p, k, inner) => '<div class="sf-hd"><div id="ppHd">' + hdHtml(p, false, "") + "</div>" + coInfo(p) + svLink(p) + "</div>" + '<div class="home pp"><div id="sfBox" data-sfk="' + k + '">' + inner + "</div></div>";
  const sfNav = (back, btn) => '<div class="step-nav sj-nav"><button class="btn sj-back" type="button" data-sf="' + back + '">ย้อนกลับ</button>' + btn + "</div>";
  const sfToggle = (key, t, s, on) => sfOpt(key, on ? "0" : "1", t, s, on);

  /* ----- ขั้น 5 ปิดการขาย ----- */
  const sfApFor = (p) => !!p && !masked(p) && !p.listed && !isEnded(p) && statusOf(p) !== "no" && p.stage === STG.APPLY;
  // each application still waiting for the company: from "ใบคำขอและกรมธรรม์", or (older records) from the agreed plans
  function sfApList(p) {
    const as = appsOf(p), live = as.filter((a) => !AP_DONE.includes(a.status));
    const L = live.map((a) => { const o = offersOf(p).find((x) => x.id === a.offerId) || {}; return { key: a.id, real: a, offerId: a.offerId, plan: a.plan || o.plan || sfPcatName(o), cat: sfPcatName(o), premium: a.premium || +o.premium || 0, appNo: a.appNo || o.appNo || "", status: a.status }; });
    if (!as.length) offersOf(p).filter((o) => o.reply === "yes").forEach((o) => L.push({ key: "o" + o.id, real: null, offerId: o.id, plan: o.plan || sfPcatName(o), cat: sfPcatName(o), premium: +o.premium || 0, appNo: o.appNo || "", status: "received" }));
    return L;
  }
  function sfApOpen(p) {
    if (current !== "greet") { greetBack = current; greetY = window.scrollY; }
    greetId = p.id; personId = p.id; greetHist = false; tc = null; tcPage = null; cfPage = null; cfDlg = null; sfL = null; sfKn = null; sfAn = null; sfPr = null; sfIs = null; if (dlg.open) dlg.close();
    recMode = "ap"; sfAp = { id: p.id, st: {}, fu: iso(addDays(TODAY, 3)), iss: todayISO, why: "", busy: false };
    go("greet"); window.scrollTo(0, 0);
  }
  function sfApState(p) {
    const L = sfApList(p), sel = (a) => sfAp.st[a.key] || a.status, has = (s) => L.some((a) => sel(a) === s);
    return { L, sel, docs: has("docs"), iss: has("issued"), allNo: L.length > 0 && L.every((a) => sel(a) === "declined") };
  }
  function sfApForm(p) {
    const s = sfApState(p); let n = 1;
    const row = (a) => '<div class="sf-pol" data-apk="' + a.key + '"><div class="sf-pol-h"><b>' + esc(a.plan || "แผนที่ตกลง") + "</b></div>" +
      '<p class="sf-mini">' + [a.cat, a.premium ? "เบี้ย " + baht0(a.premium) + " บาท/ปี" : "", a.appNo ? "ใบคำขอเลขที่ " + esc(a.appNo) : ""].filter(Boolean).join(" · ") + "</p>" +
      '<div class="sf-row2" role="group" aria-label="สถานะใบคำขอ ' + esc(a.plan || "") + '">' + AP_OPTS.map(([k, t, sub]) => sfOpt("apst", k, t, sub, s.sel(a) === k)).join("") + "</div></div>";
    let body = '<div class="sf-q"><p class="sf-qt">1. สถานะใบคำขอ</p><p class="muted sf-hint">อัปเดตตามที่บริษัทแจ้ง · ดูสถานะล่าสุดได้ใน Smart App</p>' +
      (s.L.length ? s.L.map(row).join("") : '<p class="muted sf-note">ยังไม่มีแผนที่ตกลง · กลับไปบันทึกที่ขั้นเสนอขาย</p>') +
      '<button class="btn sf-ext" type="button" data-act="bla" data-id="' + p.id + '">เข้าสู่ Smart App</button></div>';
    if (s.allNo) body += '<div class="sf-q"><p class="sf-qt">' + (++n) + '. เหตุผล <small class="muted">เลือก 1 ข้อ</small></p><div class="sf-row2">' + AP_WHY.map((x) => sfOpt("apwhy", esc(x), x, "", sfAp.why === x)).join("") + "</div>" +
      '<p class="muted sf-hint">ยืนยันแล้วรายชื่อจะอยู่ในกลุ่มปฏิเสธ และลบอัตโนมัติหลัง ' + DECLINE_KEEP + " วัน</p></div>";
    else {
      if (s.docs) body += '<div class="sf-q"><p class="sf-qt">' + (++n) + '. วันติดตามเอกสาร</p><p class="muted sf-hint">ระบบใส่ภารกิจ "ติดตามเอกสาร" ในวันที่เลือก</p><div class="pf-chips">' +
        [["1", "พรุ่งนี้"], ["3", "อีก 3 วัน"], ["7", "อีก 7 วัน"]].map(([d, t]) => '<button type="button" class="pf-chip" data-sf="apfu" data-v="' + d + '" aria-pressed="' + (sfAp.fu === iso(addDays(TODAY, +d))) + '">' + t + "</button>").join("") +
        '</div><div class="field"><label for="apFu">หรือเลือกวัน</label><input type="date" id="apFu" value="' + sfAp.fu + '" min="' + todayISO + '"></div></div>';
      if (s.iss) body += '<div class="sf-q"><p class="sf-qt">' + (++n) + '. วันที่ออกกรมธรรม์</p><div class="field"><label for="apIss">วันที่ออกกรมธรรม์</label><input type="date" id="apIss" value="' + sfAp.iss + '" max="' + todayISO + '"></div>' +
        '<p class="muted sf-hint">ใช้นับครบรอบทบทวนกรมธรรม์ทุกปี</p></div>';
    }
    const btn = s.allNo ? '<button class="btn danger sf-go" type="button" data-sf="apsave"' + (sfAp.why ? "" : " disabled") + ">ยืนยันปฏิเสธ</button>"
      : '<button class="btn primary sf-go" type="button" data-sf="apsave"' + (s.L.length && (!s.docs || sfAp.fu) ? "" : " disabled") + ">" + (s.iss ? "ไปขั้นออกกรมธรรม์" : "บันทึก") + "</button>";
    return sfPathAt(p, 4, s.iss) + '<section class="panel sf-panel sf-ap">' + body + sfNav("apback", btn) + "</section>";
  }
  const sfApPage = (p) => sfHd(p, "ap", sfApForm(p));
  const sfApDraw = (p) => { const b = $("#sfBox"); if (b) b.innerHTML = sfApForm(p); };
  function sfApSave(p) {
    if (!sfAp || sfAp.busy || masked(p)) return;
    const s = sfApState(p); if (!s.L.length || (s.allNo && !sfAp.why) || (!s.allNo && s.docs && !sfAp.fu)) return;
    sfAp.busy = true;
    const snap = JSON.stringify(S); let ok = true, issued = false;
    try {
      const as = appsOf(p);
      s.L.forEach((a) => {
        let rec = a.real; if (!rec) { rec = { id: nid("ap"), offerId: a.offerId, plan: a.plan, quote: "", appNo: a.appNo, premium: a.premium, status: "received", upd: stamp() }; as.push(rec); }
        const v = s.sel(a); if (rec.status !== v) { rec.status = v; rec.upd = stamp(); }
      });
      S.tasks.filter((t) => t.prospectId === p.id && t.status !== "done" && AP_TASKS.includes(t.reason)).forEach((t) => { t.status = "done"; t.doneDate = todayISO; t.result = "อัปเดตสถานะใบคำขอแล้ว"; });
      S.acts.push({ id: nid("a"), agentId: p.agentId, prospectId: p.id, kind: "app", result: "สถานะใบคำขอ · " + s.L.map((a) => (a.plan || "แผนที่ตกลง") + " " + appSt(s.sel(a))[1]).join(", "), date: todayISO });
      if (s.allNo) recordContact(p, { meet: false, reach: "talked", out: "no", nx: "", picks: [sfAp.why], note: "", date: todayISO, time: "", months: 1, offers: [], why: [], pick: "", chance: "", early: false, policy: null, journey: false }, null);
      else if (s.iss) {
        const iss = s.L.filter((a) => s.sel(a) === "issued"), day = sfAp.iss && sfAp.iss <= todayISO ? sfAp.iss : todayISO;
        iss.forEach((a) => { const o = offersOf(p).find((x) => x.id === a.offerId) || {}, rec = as.find((x) => x.offerId === a.offerId);
          (p.policies = p.policies || []).push({ offerId: a.offerId || "", cat: o.cat || "", plan: a.plan || "", premium: a.premium || o.premium || "", mode: "y", issuedAt: day, deliverAt: "", appId: rec ? rec.id : "" }); });
        p.agreed = iss[0].offerId || p.agreed; setStage(p, STG.ISSUED, "ออกกรมธรรม์แล้ว"); issued = true;
      } else if (s.docs) addCallback(p, sfAp.fu, "ติดตามเอกสารและการอนุมัติ");
      else addCallback(p, iso(addDays(TODAY, 3)), "ติดตามผลการพิจารณา");
      save();
    } catch (err) { ok = false; }
    if (!ok) { try { S = JSON.parse(snap); save(); } catch (e2) {} sfAp.busy = false; render(); return toast("บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", true); }
    const fu = sfAp.fu; sfAp = null;
    if (issued) { sfIsOpen(p); return toast("ออกกรมธรรม์แล้ว · บันทึกการส่งมอบกรมธรรม์ต่อได้เลย", true); }
    recMode = "tc"; leaveGreet();
    toast(s.allNo ? "ปิดโอกาสการขายเรียบร้อยแล้ว" : s.docs ? "บันทึกแล้ว · เตือนติดตามเอกสาร " + thDate(fu, { day: "numeric", month: "short" }) : "บันทึกสถานะใบคำขอแล้ว · เตือนติดตามใน 3 วัน", true);
  }

  /* ----- ขั้น 6 ออกกรมธรรม์ ----- */
  const sfIsPols = (p) => (p.policies || []).filter((x) => !x.delivered);
  const sfIsFor = (p) => !!p && !masked(p) && !p.listed && !isEnded(p) && statusOf(p) !== "no" && p.stage === STG.ISSUED && sfIsPols(p).length > 0;
  const sfIsEv = (p) => S.events.find((e) => e.prospectId === p.id && e.type === "deliver" && e.date >= todayISO);
  const sfRefOpen = (p) => S.tasks.some((t) => t.prospectId === p.id && t.status !== "done" && /ขอรายชื่อแนะนำ/.test(t.reason || ""));
  function sfIsOpen(p) {
    if (current !== "greet") { greetBack = current; greetY = window.scrollY; }
    greetId = p.id; personId = p.id; greetHist = false; tc = null; tcPage = null; cfPage = null; cfDlg = null; sfL = null; sfKn = null; sfAn = null; sfPr = null; sfAp = null; if (dlg.open) dlg.close();
    const ev = sfIsEv(p);
    recMode = "is"; sfIs = { id: p.id, mode: {}, how: ev ? "appt" : "", date: ev ? ev.date : iso(addDays(TODAY, 7)), time: ev ? ev.time || "10:00" : "10:00", remind: p.remind !== false, ref: !p.refAsked, busy: false };
    if (current === "greet") render(); else go("greet"); window.scrollTo(0, 0);
  }
  function sfIsForm(p) {
    const pols = sfIsPols(p);
    const card = (x, i) => { const m = sfIs.mode[i] || x.mode || "y";
      return '<div class="sf-pol" data-isi="' + i + '"><div class="sf-pol-h"><b>' + esc(x.plan || catName(x.cat) || "กรมธรรม์") + "</b></div>" +
        '<p class="sf-mini">' + [x.cat ? catName(x.cat) : "", x.premium ? "เบี้ย " + baht0(x.premium) + " บาท/ปี" : "", x.issuedAt ? "ออกกรมธรรม์ " + thDate(x.issuedAt, { day: "numeric", month: "short", year: "numeric" }) : ""].filter(Boolean).join(" · ") + "</p>" +
        '<p class="sf-lbl">งวดชำระ</p><div class="pf-chips">' + [["m", "รายเดือน"], ["q", "ราย 3 เดือน"], ["y", "รายปี"]].map(([k, t]) => '<button type="button" class="pf-chip" data-sf="ismode" data-v="' + k + '" aria-pressed="' + (m === k) + '">' + t + "</button>").join("") + "</div></div>"; };
    const appt = sfIs.how === "appt";
    const body = '<div class="sf-q"><p class="sf-qt">1. กรมธรรม์ที่ออก</p>' + pols.map(card).join("") + "</div>" +
      '<div class="sf-q"><p class="sf-qt">2. การส่งมอบกรมธรรม์</p><div class="sf-row3">' + [["done", "ส่งมอบแล้ว", "วันนี้"], ["appt", "นัดส่งมอบ", "เลือกวันเวลา"], ["co", "บริษัทส่งให้", "ไปรษณีย์ / อีเมล"]].map(([k, t, s]) => sfOpt("ishow", k, t, s, sfIs.how === k)).join("") + "</div>" +
      (appt ? '<div class="sf-when2"><div class="field"><label for="isDate">วันนัด</label><input type="date" id="isDate" value="' + sfIs.date + '" min="' + todayISO + '"></div><div class="field"><label for="isTime">เวลา</label><input type="time" id="isTime" value="' + sfIs.time + '"></div></div>' +
        '<p class="muted sf-hint">ลงปฏิทินเป็น "' + EV_TYPES.deliver + '"</p>' : "") + "</div>" +
      '<div class="sf-q"><p class="sf-qt">3. ดูแลต่อหลังการขาย</p><div class="sf-row2">' +
      sfToggle("isrem", "เตือนทบทวนกรมธรรม์", "ทุกปี · ก่อนครบรอบ " + REVIEW_DAYS + " วัน", sfIs.remind) +
      sfToggle("isref", "ขอรายชื่อแนะนำ", appt ? "ภารกิจหลังวันนัดส่งมอบ 1 วัน" : "ภารกิจพรุ่งนี้", sfIs.ref) + "</div></div>";
    const btn = '<button class="btn primary sf-go" type="button" data-sf="issave"' + (sfIs.how && (!appt || sfIs.date) ? "" : " disabled") + ">บันทึก</button>";
    return sfPathAt(p, 5, false) + '<section class="panel sf-panel sf-is">' + body + sfNav("isback", btn) + "</section>";
  }
  const sfIsPage = (p) => sfHd(p, "is", sfIsForm(p));
  const sfIsDraw = (p) => { const b = $("#sfBox"); if (b) b.innerHTML = sfIsForm(p); };
  function sfIsSave(p) {
    if (!sfIs || sfIs.busy || masked(p) || !sfIs.how) return;
    const pols = sfIsPols(p), how = sfIs.how; if (how === "appt" && !sfIs.date) return;
    sfIs.busy = true;
    const snap = JSON.stringify(S); let ok = true, msg = "";
    try {
      pols.forEach((x, i) => { x.mode = sfIs.mode[i] || x.mode || "y"; });
      const ev = sfIsEv(p), names = pols.map((x) => x.plan || catName(x.cat)).join(", ");
      if (how === "appt") {
        pols.forEach((x) => { x.deliverAt = sfIs.date; });
        if (ev) { ev.date = sfIs.date; ev.time = sfIs.time || "10:00"; }
        else S.events.push({ id: nid("e"), agentId: p.agentId, prospectId: p.id, date: sfIs.date, time: sfIs.time || "10:00", type: "deliver", title: EV_TYPES.deliver });
        msg = "นัดส่งมอบกรมธรรม์ " + thDate(sfIs.date, { day: "numeric", month: "short" }) + " " + (sfIs.time || "10:00") + " น.";
      } else {
        const ch = how === "done" ? "ส่งมอบด้วยตัวเอง" : "บริษัทส่งให้ (ไปรษณีย์ / อีเมล)";
        pols.forEach((x) => { x.delivered = todayISO; x.deliverCh = ch; if (!x.deliverAt) x.deliverAt = todayISO; const ap = appsOf(p).find((a) => a.id === x.appId || (x.offerId && a.offerId === x.offerId)); if (ap) { ap.status = "delivered"; ap.upd = stamp(); } });
        if (ev) {
          if (how === "done") { ev.date = todayISO; S.acts.push({ id: nid("a"), agentId: p.agentId, prospectId: p.id, kind: "meet", result: "ส่งมอบกรมธรรม์แล้ว", date: todayISO }); }
          else { evTasks(ev).forEach((t) => { t.status = "done"; t.doneDate = todayISO; t.result = "บริษัทส่งกรมธรรม์ให้"; t.chained = true; }); S.events = S.events.filter((x) => x !== ev); }
        }
        msg = how === "done" ? "ส่งมอบกรมธรรม์แล้ว" : "บริษัทส่งกรมธรรม์ให้ลูกค้า";
      }
      p.remind = !!sfIs.remind;
      if (sfIs.ref && !sfRefOpen(p)) addCallback(p, how === "appt" ? iso(addDays(parse(sfIs.date), 1)) : iso(addDays(TODAY, 1)), "ขอรายชื่อแนะนำต่อหลังส่งมอบกรมธรรม์");
      S.acts.push({ id: nid("a"), agentId: p.agentId, prospectId: p.id, kind: "app", result: "ออกกรมธรรม์แล้ว · " + names + " · " + msg, date: todayISO });
      p.last = todayISO; save();
    } catch (err) { ok = false; }
    if (!ok) { try { S = JSON.parse(snap); save(); } catch (e2) {} sfIs.busy = false; render(); return toast("บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", true); }
    sfIs = null; recMode = "tc"; greetId = null; openPerson(p.id); toast("บันทึกแล้ว · " + msg, true);
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-sf]"); if (!b || current !== "greet") return;
    const p = findP(greetId), box = $("#sfBox"); if (!p || !box) return;
    const k = b.dataset.sf, v = b.dataset.v;
    if (box.dataset.sfk === "ap" && sfAp) {
      if (k === "apback") { sfAp = null; recMode = "tc"; return leaveGreet(); }
      if (k === "apsave") return sfApSave(p);
      if (k === "apst") { const r = b.closest("[data-apk]"); if (r) sfAp.st[r.dataset.apk] = v; if (v !== "declined") sfAp.why = ""; }
      else if (k === "apwhy") sfAp.why = v;
      else if (k === "apfu") sfAp.fu = iso(addDays(TODAY, +v));
      else return;
      sfApDraw(p);
    } else if (box.dataset.sfk === "is" && sfIs) {
      if (k === "isback") { sfIs = null; recMode = "tc"; greetId = null; return openPerson(p.id); }
      if (k === "issave") return sfIsSave(p);
      if (k === "ismode") { const r = b.closest("[data-isi]"); if (r) sfIs.mode[+r.dataset.isi] = v; }
      else if (k === "ishow") sfIs.how = v;
      else if (k === "isrem") sfIs.remind = v === "1";
      else if (k === "isref") sfIs.ref = v === "1";
      else return;
      sfIsDraw(p);
    }
  });
  document.addEventListener("change", (e) => {
    if (current !== "greet") return;
    const p = findP(greetId); if (!p) return;
    if (e.target.id === "apFu" && sfAp) { sfAp.fu = e.target.value; sfApDraw(p); }
    else if (e.target.id === "apIss" && sfAp) sfAp.iss = e.target.value;
    else if (e.target.id === "isDate" && sfIs) { sfIs.date = e.target.value; sfIsDraw(p); }
    else if (e.target.id === "isTime" && sfIs) sfIs.time = e.target.value;
  });
