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
    recMode = "ap"; sfAp = { id: p.id, st: {}, fu: iso(addDays(TODAY, 3)), iss: todayISO, why: "", busy: false, sheet: "" };
    go("greet"); window.scrollTo(0, 0);
  }
  function sfApState(p) {
    const L = sfApList(p), sel = (a) => sfAp.st[a.key] || a.status, has = (s) => L.some((a) => sel(a) === s);
    return { L, sel, docs: has("docs"), iss: has("issued"), allNo: L.length > 0 && L.every((a) => sel(a) === "declined") };
  }
  // V367 · each plan: its card with the current status in one row (colour dot) and "อัปเดต" → a sheet with the 6 statuses and the fields each one needs
  const AP_DOT = { received: "#00AEEF", docs: "#F28C00", review: "#7A8F1F", approved: "#1E9E5A", issued: "#0058A9", declined: "#D93025" };
  const sfApDay = (d) => thDate(d, { day: "numeric", month: "short" });
  function sfApSub(st, k) {
    if (k === "docs" && sfAp.fu) return "นัดติดตามเอกสาร " + sfApDay(sfAp.fu);
    if (k === "issued" && sfAp.iss) return "ออกกรมธรรม์ " + sfApDay(sfAp.iss) + " · ไปขั้นออกกรมธรรม์";
    return (AP_OPTS.find((x) => x[0] === k) || [])[2] || "";
  }
  function sfApSheet(p, s) {
    const a = s.L.find((x) => x.key === sfAp.sheet); if (!a) return "";
    const cur = s.sel(a), i = sfLetter(p, a.offerId);
    const opts = AP_OPTS.map(([k, t, sub]) => '<button type="button" class="sf-rad" role="radio" data-sf="apst" data-v="' + k + '" aria-checked="' + (cur === k) + '"><i aria-hidden="true"></i><span><b><span class="sf-dot" style="--d:' + AP_DOT[k] + '"></span>' + t + "</b><small>" + sub + "</small></span></button>").join("");
    const more = cur === "docs" ? '<p class="sf-mini">นัดติดตามเอกสาร</p><div class="pf-chips">' + [["1", "พรุ่งนี้"], ["3", "อีก 3 วัน"], ["7", "อีก 7 วัน"]].map(([d, t]) => '<button type="button" class="pf-chip" data-sf="apfu" data-v="' + d + '" aria-pressed="' + (sfAp.fu === iso(addDays(TODAY, +d))) + '">' + t + "</button>").join("") +
        '</div><div class="field"><label for="apFu">หรือเลือกวัน</label><input type="date" id="apFu" value="' + sfAp.fu + '" min="' + todayISO + '"></div><p class="muted sf-hint">ระบบใส่ภารกิจ "ติดตามเอกสาร" ในวันที่เลือก</p>'
      : cur === "issued" ? '<div class="field"><label for="apIss">วันที่ออกกรมธรรม์</label><input type="date" id="apIss" value="' + sfAp.iss + '" max="' + todayISO + '"></div><p class="muted sf-hint">ใช้นับครบรอบทบทวนกรมธรรม์ทุกปี</p>' : "";
    return '<div class="sf-sheet-bg" data-sf="apclose"></div><div class="sf-sheet" role="dialog" aria-modal="true" aria-labelledby="apTitle" data-apk="' + a.key + '"><div class="sf-sheet-grip" aria-hidden="true"></div>' +
      '<div class="sf-sheet-h">' + (i >= 0 ? '<span class="sf-pl sf-pl' + i + '">' + SF_PLAN_L[i] + "</span>" : "") + '<b id="apTitle">สถานะใบคำขอ</b><button type="button" class="sf-x" data-sf="apclose" aria-label="ปิด">×</button></div>' +
      '<div class="sf-sheet-b"><p class="muted sf-hint sf-sheet-sub">' + esc(a.plan || "แผนที่ตกลง") + (a.appNo ? " · " + esc(a.appNo) : "") + '</p><div class="sf-rads" role="radiogroup" aria-label="สถานะใบคำขอ">' + opts + "</div>" + more + "</div>" +
      '<div class="sf-sheet-f"><button type="button" class="btn primary" data-sf="apclose"' + (cur === "docs" && !sfAp.fu ? " disabled" : "") + ">ตกลง</button></div></div>";
  }
  function sfApForm(p) {
    const s = sfApState(p);
    const row = (a) => { const st = s.sel(a), t = (AP_OPTS.find((x) => x[0] === st) || [])[1] || appSt(st)[1];
      return sfCard({ i: sfLetter(p, a.offerId), cat: a.cat, plan: a.plan, attr: ' data-apk="' + a.key + '"', mini: [a.appNo ? "ใบคำขอ " + esc(a.appNo) : "", a.premium ? "เบี้ย " + baht0(a.premium) : ""].filter(Boolean).join(" · "),
        body: '<div class="sf-st"><span class="sf-dot" style="--d:' + (AP_DOT[st] || "#00AEEF") + '"></span><span class="sf-st-t"><b>' + t + "</b><small>" + sfApSub(s, st) + '</small></span><button type="button" class="btn sm" data-sf="apopen" data-v="' + a.key + '" aria-label="อัปเดตสถานะ ' + esc(a.plan || "") + '">อัปเดต</button></div>' }); };
    let body = '<div class="sf-q"><p class="sf-qt">สถานะใบคำขอ</p><p class="muted sf-hint">อัปเดตตามที่บริษัทแจ้ง</p>' + sfSmart(p, "ดูสถานะล่าสุด") +
      (s.L.length ? '<div class="sf-plans sf-plans-1">' + s.L.map(row).join("") + "</div>" : '<p class="muted sf-note">ยังไม่มีแผนที่ตกลง · กลับไปบันทึกที่ขั้นเสนอขาย</p>') + "</div>";
    if (s.allNo) body += '<div class="sf-q"><p class="sf-qt">เหตุผล <small class="muted">เลือก 1 ข้อ</small></p><div class="sf-row2">' + AP_WHY.map((x) => sfOpt("apwhy", esc(x), x, "", sfAp.why === x)).join("") + "</div>" +
      '<p class="muted sf-hint">ยืนยันแล้วรายชื่อจะอยู่ในกลุ่มปฏิเสธ และลบอัตโนมัติหลัง ' + DECLINE_KEEP + " วัน</p></div>";
    const SHORT = { received: "รับใบคำขอ", docs: "รอเอกสาร", review: "รอพิจารณา", approved: "อนุมัติ", issued: "ออกกรมธรรม์", declined: "ไม่อนุมัติ" }, cnt = {};
    s.L.forEach((a) => { const t = SHORT[s.sel(a)] || ""; cnt[t] = (cnt[t] || 0) + 1; });
    const line = "<span>" + (s.allNo ? (sfAp.why ? "ไม่อนุมัติทั้งหมด · ปิดโอกาสขาย" : "เลือกเหตุผลก่อน ปุ่มจึงกดได้") : Object.entries(cnt).map(([t, n]) => t + " " + n).join(" · ") + (s.iss ? " · บันทึกแล้วไปขั้นออกกรมธรรม์" : "")) + "</span>";
    const btn = s.allNo ? '<button class="btn danger sf-go" type="button" data-sf="apsave"' + (sfAp.why ? "" : " disabled") + ">ยืนยันปฏิเสธ</button>"
      : '<button class="btn primary sf-go" type="button" data-sf="apsave"' + (s.L.length && (!s.docs || sfAp.fu) ? "" : " disabled") + ">บันทึก</button>";
    return sfPathAt(p, 4, s.iss) + '<section class="panel sf-panel sf-ap">' + body + sfBar(line, "apback", btn) + "</section>" + '<div id="sfSheet">' + sfApSheet(p, s) + "</div>";
  }
  const sfApPage = (p) => sfHd(p, "ap", sfApForm(p));
  const sfApDraw = (p) => { const b = $("#sfBox"); if (b) b.innerHTML = sfApForm(p); document.body.classList.toggle("sf-sheet-on", !!(sfAp && sfAp.sheet)); };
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
  // V367 · the policy card like the plan cards (letter, งวดชำระ) · delivery as a list to pick 1 · care after the sale as on/off switches
  const IS_HOW = [["done", "ส่งมอบแล้ว", "วันนี้"], ["appt", "นัดส่งมอบ", "เลือกวันเวลา · ลงปฏิทินให้"], ["co", "บริษัทส่งให้", "ไปรษณีย์ / อีเมล"]];
  function sfIsForm(p) {
    const pols = sfIsPols(p), appt = sfIs.how === "appt";
    const card = (x, i) => { const m = sfIs.mode[i] || x.mode || "y", o = offersOf(p).find((y) => y.id === x.offerId) || {};
      return sfCard({ i: sfLetter(p, x.offerId), cat: o.id ? sfPcatName(o) : x.cat ? catName(x.cat) : "", plan: x.plan || catName(x.cat) || "กรมธรรม์", attr: ' data-isi="' + i + '"',
        tag: x.issuedAt ? '<span class="sf-ok-t">ออกแล้ว ' + thDate(x.issuedAt, { day: "numeric", month: "short" }) + "</span>" : "",
        tiles: [["เบี้ยต่อปี", x.premium ? (+x.premium).toLocaleString("th-TH") : ""], ["ทุนประกัน", +o.sum ? (+o.sum).toLocaleString("th-TH") : ""]],
        body: '<p class="sf-lbl">งวดชำระ</p><div class="pf-chips sf-modes">' + [["m", "รายเดือน"], ["q", "ราย 3 เดือน"], ["y", "รายปี"]].map(([k, t]) => '<button type="button" class="pf-chip" data-sf="ismode" data-v="' + k + '" aria-pressed="' + (m === k) + '">' + t + "</button>").join("") + "</div>" }); };
    const sw = (key, t, sub, on) => '<button type="button" class="sf-sw" role="switch" data-sf="' + key + '" data-v="' + (on ? "0" : "1") + '" aria-checked="' + on + '"><span><b>' + t + "</b><small>" + sub + '</small></span><i aria-hidden="true"></i></button>';
    const body = '<div class="sf-q"><p class="sf-qt">กรมธรรม์ที่ออก</p><div class="sf-plans sf-plans-1">' + pols.map(card).join("") + "</div></div>" +
      '<div class="sf-q"><p class="sf-qt">การส่งมอบกรมธรรม์</p><div class="sf-rads" role="radiogroup" aria-label="การส่งมอบกรมธรรม์">' + IS_HOW.map(([k, t, sub]) => '<button type="button" class="sf-rad" role="radio" data-sf="ishow" data-v="' + k + '" aria-checked="' + (sfIs.how === k) + '"><i aria-hidden="true"></i><span><b>' + t + "</b><small>" + sub + "</small></span></button>").join("") + "</div>" +
      (appt ? '<div class="sf-when2"><div class="field"><label for="isDate">วันนัด</label><input type="date" id="isDate" value="' + sfIs.date + '" min="' + todayISO + '"></div><div class="field"><label for="isTime">เวลา</label><input type="time" id="isTime" value="' + sfIs.time + '"></div></div>' +
        '<p class="muted sf-hint">ลงปฏิทินเป็น "' + EV_TYPES.deliver + '"</p>' : "") + "</div>" +
      '<div class="sf-q"><p class="sf-qt">ดูแลต่อหลังการขาย</p><div class="sf-sws">' +
      sw("isrem", "เตือนทบทวนกรมธรรม์", "ทุกปี · ก่อนครบรอบ " + REVIEW_DAYS + " วัน", sfIs.remind) +
      sw("isref", "ขอรายชื่อแนะนำ", appt ? "ภารกิจหลังวันนัดส่งมอบ 1 วัน" : "ภารกิจพรุ่งนี้", sfIs.ref) + "</div></div>";
    const how = !sfIs.how ? "เลือกการส่งมอบก่อน ปุ่มจึงกดได้" : sfIs.how === "done" ? "ส่งมอบแล้ววันนี้" : sfIs.how === "co" ? "บริษัทส่งให้" : sfIs.date ? "นัดส่งมอบ " + thDate(sfIs.date, { day: "numeric", month: "short" }) + " " + (sfIs.time || "10:00") + " น." : "เลือกวันนัดก่อน";
    const line = "<span>" + how + (sfIs.how && sfIs.remind ? " · เตือนทบทวนทุกปี" : "") + "</span>";
    const btn = '<button class="btn primary sf-go" type="button" data-sf="issave"' + (sfIs.how && (!appt || sfIs.date) ? "" : " disabled") + ">บันทึก</button>";
    return sfPathAt(p, 5, false) + '<section class="panel sf-panel sf-is">' + body + sfBar(line, "isback", btn) + "</section>";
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
      if (k === "apopen") { sfAp.sheet = v; sfApDraw(p); const x = document.querySelector("#sfSheet .sf-x"); if (x) x.focus(); return; } // V367 · the status sheet
      if (k === "apclose") { const opener = sfAp.sheet; sfAp.sheet = ""; sfApDraw(p); const o = document.querySelector('[data-sf="apopen"][data-v="' + opener + '"]'); if (o) o.focus({ preventScroll: true }); return; }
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
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && current === "greet" && sfAp && sfAp.sheet) { sfAp.sheet = ""; sfApDraw(findP(greetId)); } });
  document.addEventListener("change", (e) => {
    if (current !== "greet") return;
    const p = findP(greetId); if (!p) return;
    if (e.target.id === "apFu" && sfAp) { sfAp.fu = e.target.value; sfApDraw(p); }
    else if (e.target.id === "apIss" && sfAp) sfAp.iss = e.target.value;
    else if (e.target.id === "isDate" && sfIs) { sfIs.date = e.target.value; sfIsDraw(p); }
    else if (e.target.id === "isTime" && sfIs) sfIs.time = e.target.value;
  });
