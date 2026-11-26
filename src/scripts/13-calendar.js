  /* ---------- Calendar ---------- */
  let calCursor = new Date(TODAY.getFullYear(), TODAY.getMonth(), 1), calSel = todayISO;
  // the calendar shows everything with a date: meetings, "contact back" days, customers' birthdays and the plan's rest days
  // V250 · the calendar shows only what has a date and time (meetings) and customers' birthdays; call-backs stay in today's tasks
  function calExtras() {
    const out = [], ids = scope(), own = ids.length === 1 && !masked({ agentId: ids[0] });
    if (own) S.prospects.filter((p) => p.agentId === ids[0] && isCustomer(p) && p.care && p.care.bday).forEach((p) => { [-1, 0, 1].forEach((k) => out.push({ date: (calCursor.getFullYear() + k) + "-" + p.care.bday, kind: "bday", p, label: "วันเกิด", sub: "" })); });
    // V305 · เตือนครบรอบทบทวน: worked out from the policy (nothing stored) · 30 days before and on the anniversary · gone once a review is booked · never counted as a meeting
    if (own) S.prospects.filter((p) => p.agentId === ids[0] && isClient(p) && !masked(p) && polHanded(p) && p.remind !== false && !reviewBooked(p)).forEach((p) => {
      const nx = reviewNext(p); if (!nx) return;
      out.push({ date: iso(addDays(parse(nx), -REVIEW_DAYS)), kind: "rv", p, nx, label: "ใกล้ครบรอบทบทวน" }, { date: nx, kind: "rv", p, nx, label: "ครบรอบกรมธรรม์" });
    });
    return out;
  }
  function restDay(ds) {
    const ids = scope(); if (ids.length !== 1) return false;
    const pl = S.plans && S.plans[ids[0]], mo = pl && pl.months && pl.months[ds.slice(0, 8) + "01"];
    return !!(mo && mo.status === "active" && !isWorkDay(mo, ds));
  }
  function vCalendar() {
    // V252 · calendar on the left (about 60%), "แนะนำนัดหมาย" on the right (about 40%); no separate "today" lists — meetings and birthdays are tapped in the calendar itself
    const evs = S.events.filter(inScope), ex = calExtras(), own = scope().length === 1;
    const evsOn = (ds) => evs.filter((e) => e.date === ds).sort((a, b) => (a.time || "").localeCompare(b.time || ""));
    const bdOn = (ds) => ex.filter((x) => x.date === ds && x.kind === "bday"), rvOn = (ds) => ex.filter((x) => x.date === ds && x.kind === "rv");
    // what sits in a day: birthdays (tap = ส่งคำอวยพร) and meetings (tap = details, บันทึกผลนัดหมาย, เลื่อน, ยกเลิก)
    const items = (ds) => bdOn(ds).map((x) => '<span class="ev t-bday" role="button" tabindex="0" data-wish="' + x.p.id + '">🎂 ' + esc(pName(x.p).split(" ")[0]) + "</span>")
      .concat(rvOn(ds).map((x) => '<span class="ev t-remind" title="' + x.label + '">' + ico("bell") + esc(pName(x.p).split(" ")[0]) + "</span>"))
      .concat(evsOn(ds).map((e) => { const p = e.prospectId && findP(e.prospectId), late = evState(e)[1] === "ค้างบันทึกผล";
        return '<span class="ev t-' + e.type + (late ? " late" : "") + '" role="button" tabindex="0" data-evid="' + e.id + '" title="' + esc(evLabel(e) + (late ? " · ค้างบันทึกผล" : "")) + '"><b>' + (e.time || "") + "</b>" + esc(p ? pName(p).split(" ")[0] : e.title) + "</span>"; }));
    const cell = (d, out, limit) => { const ds = iso(d), it = items(ds), rest = restDay(ds);
      return '<div class="day' + (out ? " out" : "") + (ds === todayISO ? " today" : "") + (rest ? " rest" : "") + '" data-day="' + ds + '" aria-pressed="' + (ds === calSel) + '" role="button" tabindex="0" aria-label="' + thDate(ds, { day: "numeric", month: "long" }) + " " + it.length + ' รายการ"><span class="d">' + d.getDate() + (rest ? ' <span class="rest-tag">พัก</span>' : "") + "</span>" +
        it.slice(0, limit).join("") + (it.length > limit ? '<span class="ev-more">+' + (it.length - limit) + " รายการ</span>" : "") +
        '<span class="ev-dots">' + bdOn(ds).map(() => '<i class="t-bday"></i>').join("") + rvOn(ds).map(() => '<i class="t-remind"></i>').join("") + evsOn(ds).slice(0, 5).map((e) => '<i class="t-' + e.type + '"></i>').join("") + (it.length ? "<b>" + it.length + "</b>" : "") + "</span></div>"; };
    let grid = "", title = "";
    const dows = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"].map((d) => '<div class="dow">' + d + "</div>").join("");
    {
      const y = calCursor.getFullYear(), mo = calCursor.getMonth(), first = new Date(y, mo, 1), start = addDays(first, -first.getDay());
      title = first.toLocaleDateString("th-TH", { month: "long", year: "numeric" });
      let cells = dows;
      for (let i = 0; i < 42; i++) { const d = addDays(start, i); if (i === 35 && d.getMonth() !== mo) break; cells += cell(d, d.getMonth() !== mo, 2); }
      grid = '<div class="cal">' + cells + "</div>";
    }
    const legend = '<div class="g-legend cal-legend">' + [["meet", "นัดพบ"], ["present", "เสนอขาย / สมัคร"], ["call", "ติดตาม"], ["deliver", "ส่งมอบ / บริการ"], ["team", "ประชุม / อบรม"]].map(([k, l]) => '<span><i class="lg t-' + k + '"></i>' + l + "</span>").join("") + (own ? '<span><i class="lg t-bday"></i>วันเกิด</span><span><i class="lg t-remind"></i>เตือนครบรอบ</span><span><i class="lg t-rest"></i>วันพักในแผน</span>' : "") + '<span><i class="lg t-late"></i>ค้างบันทึกผล</span></div>';
    const cal = '<section class="panel cal-panel"><div class="cal-head"><h2>' + title + '</h2><div class="cal-ctl">' +
      '<div class="cal-nav"><button class="btn sm" type="button" data-cal="-1" aria-label="ก่อนหน้า">‹</button><button class="btn sm" type="button" data-cal="0">วันนี้</button><button class="btn sm" type="button" data-cal="1" aria-label="ถัดไป">›</button></div></div></div>' +
      grid + legend + '<p class="muted cal-tip">แตะนัดหมายเพื่อดูรายละเอียดและบันทึกผล · แตะ 🎂 เพื่อส่งคำอวยพร</p></section>';
    // V323 · the date line beside "เพิ่มนัดหมาย" is gone (the "วันนี้" card below already shows today's date)
    return head("", '<button class="btn primary cal-add" type="button" data-act="addEvent">' + ico("plus") + "เพิ่มนัดหมาย</button>") +
      '<div class="grid-wide cal-layout">' + cal + '<div class="stack">' + todayCard(evs, ex) + (own ? suggestBox() : "") + "</div></div>";
  }
  // V254 · "วันนี้": whose birthday it is and which meetings are on today, with the action for each
  // V256 · "วันนี้" uses the same card as "ภารกิจวันนี้" (tkCard + the .src-tasks style): icon left, name and details, one button on the right
  function todayCard(evs, ex) {
    const bds = ex.filter((x) => x.date === todayISO && x.kind === "bday"), today = evs.filter((e) => e.date === todayISO).sort((a, b) => (a.time || "").localeCompare(b.time || ""));
    const bdCard = (x) => { const tk = S.tasks.find((t) => t.kind === "care" && t.care === "bday" && t.prospectId === x.p.id && t.date === todayISO), done = (tk && tk.status === "done") || S.acts.some((a) => a.prospectId === x.p.id && a.kind === "wish" && a.date === todayISO);
      return tkCard("user", "present", esc(pName(x.p)), "วันเกิดวันนี้ 🎂", done ? '<button class="btn sm ghost" type="button" disabled>ส่งแล้ว</button>' : '<button class="btn sm primary" type="button" data-wish="' + x.p.id + '">ส่งคำอวยพร</button>', done ? "done" : ""); };
    const apCard = (e) => { const p = e.prospectId && findP(e.prospectId), done = evDone(e), canRec = p && !done && !masked(p), pres = e.type === "present";
      return tkCard(pres ? "board" : "meet", pres ? "present" : "meet", esc(p ? pName(p) : e.title), (e.time ? "<b>" + e.time + " น.</b> · " : "") + evLabel(e) + (done ? " · บันทึกผลแล้ว" : ""),
        canRec ? '<button class="btn sm primary" type="button" data-evres="' + e.id + '">บันทึกผล</button>' : '<button class="btn sm ghost" type="button" data-evid="' + e.id + '">ดูนัด</button>', done ? "done" : ""); };
    // V305 · การ์ดเตือน: every customer whose review is within 30 days and not booked yet (green bar + bell; not a meeting)
    const own = scope().length === 1 && !masked({ agentId: scope()[0] });
    const rvs = own ? S.prospects.filter((p) => p.agentId === scope()[0] && isClient(p) && !masked(p) && reviewDue(p) && !reviewBooked(p)).sort((a, b) => reviewNext(a).localeCompare(reviewNext(b))) : [];
    const rvCard = (p) => { const nx = reviewNext(p), left = daysBetween(todayISO, nx);
      return tkCard("bell", "review", esc(pName(p)), "เตือน · " + (left > 0 ? "ครบรอบทบทวน " + thDate(nx, { day: "numeric", month: "short", year: "numeric" }) + " · อีก " + left + " วัน" : left === 0 ? "ครบรอบกรมธรรม์วันนี้" : "เลยครบรอบมา " + -left + " วัน"),
        '<button class="btn sm lc-review" type="button" data-act="nowGo" data-k="review" data-id="' + p.id + '">นัดทบทวน</button>', "rv"); };
    const n = bds.length + today.length + rvs.length;
    return '<section class="panel td-box src-tasks"><div class="panel-head"><div><h2>วันนี้ · ' + thDate(todayISO, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + '</h2><div class="sub">' + (n ? [bds.length ? "วันเกิด " + bds.length + " คน" : "", today.length ? "นัดหมาย " + today.length + " นัด" : "", rvs.length ? "เตือนครบรอบ " + rvs.length + " คน" : ""].filter(Boolean).join(" · ") : "ไม่มีวันเกิดและนัดหมายวันนี้") + "</div></div></div>" +
      rvs.map(rvCard).join("") + bds.map(bdCard).join("") + today.map(apCard).join("") + "</section>";
  }
  let sugAll = false; // V255 · the calendar is monthly only
  // an appointment's state, from what is already recorded (no separate status field)
  function evDone(e) { return S.tasks.some((t) => t.eventId === e.id && t.status === "done") || (e.prospectId && S.acts.some((a) => a.prospectId === e.prospectId && a.kind === "meet" && a.date === e.date)); }
  function evState(e) {
    if (!e.prospectId) return e.date < todayISO ? ["plain", "ผ่านแล้ว"] : ["plain", "กิจกรรม"];
    if (evDone(e)) return ["ok", "บันทึกผลแล้ว"];
    if (e.date < todayISO) return ["hot", "ค้างบันทึกผล"];
    if (e.date === todayISO) return (e.time && minsUntil(e.time) <= 0) ? ["warm", "ถึงเวลานัด"] : ["info", "วันนี้"];
    return ["plain", "รอวันนัด"];
  }
  /* 3 · who to book next, read from where each prospect really is in the sales path (no new statuses):
     ผู้มุ่งหวัง ยังไม่เคยพบ → นัดพบแนะนำตัว · พบแล้ว → นัดสำรวจความต้องการ · วิเคราะห์ข้อมูล ข้อมูลยังไม่พอ → นัดเก็บข้อมูลเพิ่มเติม / พอแล้ว → นัดเสนอแผน
     เสนอขาย รอคำตอบ → นัดติดตามผลการเสนอขาย · ลูกค้าตกลง → นัดดำเนินการสมัคร · ออกกรมธรรม์ ยังไม่ส่งมอบ → นัดส่งมอบกรมธรรม์
     never: names not yet talked to, parked or declined, anyone with a meeting still ahead */
  function apptSuggest() {
    const id = scope()[0], out = [];
    S.prospects.filter((p) => p.agentId === id && !masked(p) && !p.listed && !isEnded(p) && statusOf(p) === "yes" && !(p.snoozeUntil > todayISO)).forEach((p) => {
      if (S.events.some((e) => e.prospectId === p.id && e.date >= todayISO)) return;
      const met = touches(p).some((x) => x.kind === "meet"), days = daysAgo(p.last || p.created);
      let s = null;
      if (isClient(p)) { const pol = polLast(p); if (pol && !pol.delivered) s = { rank: 1, t: "นัดส่งมอบกรมธรรม์", why: "ออกกรมธรรม์แล้ว · ยังไม่ได้ส่งมอบ", pu: "service" }; }
      else if (p.stage === STG.APPLY) { if (!(p.policies || []).length) s = { rank: 2, t: "นัดดำเนินการสมัคร", why: "ตกลงแล้ว · นัดเซ็นใบคำขอ / ส่งเอกสาร", pu: "app" }; }
      else if (p.stage === STG.PRESENT) { { const lo = offersOf(p).slice(-1)[0]; if (lo && (lo.reply === "think" || lo.reply === "adjust")) s = { rank: 3, t: "นัดติดตามผลการเสนอขาย", why: "เสนอขายแล้ว · ผู้มุ่งหวัง" + (lo.reply === "think" ? "ขอคิดก่อน" : "ขอปรับแผน"), pu: "present" }; } }
      else if (p.stage === STG.ANALYZE) s = recList(p).length ? { rank: 3.5, t: "นัดเสนอแผน", why: "ข้อมูลพร้อม · ระบบแนะนำ " + recList(p).length + " เรื่อง", pu: "present" } : { rank: 4, t: "นัดเก็บข้อมูลเพิ่มเติม", why: "วิเคราะห์ข้อมูล · ข้อมูลยังไม่พอให้ระบบแนะนำ", pu: "needs" };
      else if (p.stage === STG.PROSPECT) s = met ? { rank: 5, t: "นัดสำรวจความต้องการ", why: "พบกันแล้ว · ยังไม่ได้คุยเรื่องความต้องการ", pu: "needs" } : { rank: 6, t: "นัดพบแนะนำตัว", why: "สนใจแล้ว · ยังไม่เคยพบกัน", pu: "first" };
      if (!s) return;
      const heat = p.temp === "hot" || p.chance === "high" ? -0.3 : p.chance === "low" ? 0.3 : 0;
      out.push(Object.assign(s, { p, score: s.rank + heat + Math.min(days, 60) / 600 }));
    });
    return out.sort((a, b) => a.score - b.score);
  }
  function suggestBox() {
    const all = apptSuggest(), list = sugAll ? all : all.slice(0, 4);
    return '<section class="panel sug-box"><div class="panel-head"><div><h2>แนะนำนัดหมาย</h2><div class="sub">จากขั้นตอนการขายของแต่ละคน · เรียงตามความพร้อม</div></div>' + (all.length ? '<span class="chip info">' + all.length + " คน</span>" : "") + "</div>" +
      (all.length ? '<div class="sug-list">' + list.map((x) => { const [bc, bt0] = cardBadge(x.p), bt = bt0.replace(" ✓", ""); // V259 · calendar: "ลูกค้า" without the tick
        return '<article class="lcard lc-tap" data-act="detail" data-id="' + x.p.id + '"><div class="lc-top"><button type="button" class="linkbtn lc-name" data-act="detail" data-id="' + x.p.id + '">'  + esc(pName(x.p)) + '</button><span class="chip ' + bc + '">' + bt + "</span></div>" +
          '<div class="lc-info">' + ico("cal") + "<span>" + x.why + "</span></div>" +
          '<button class="btn lc-btn" type="button" data-sugbook="' + x.p.id + '" data-pu="' + x.pu + '">' + x.t + "</button></article>"; }).join("") + "</div>" +
        (all.length > 4 ? '<button type="button" class="linkbtn sug-all" data-sugall="1">' + (sugAll ? "ย่อรายการ" : "ดูคำแนะนำทั้งหมด (" + all.length + ")") + "</button>" : "")
        : '<p class="muted td-none">ตอนนี้ทุกคนที่พร้อมมีนัดแล้ว หรือยังไม่ถึงขั้นที่ควรนัด</p>') + "</section>";
  }


