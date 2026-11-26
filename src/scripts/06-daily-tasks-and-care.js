  /* ---------- system-recommended daily tasks ---------- */
  // names to add today: always 5 a day (rest days included only when the plan says it is a work day)
  const NAMES_DAY = 5;
  function namesToday(id) {
    const pl = S.plans && S.plans[id], mo = pl && pl.months && pl.months[MONTH0];
    return mo && mo.status === "active" && !isWorkDay(mo, todayISO) ? 0 : NAMES_DAY;
  }
  function recommend(agentId) {
    const mine = S.prospects.filter((p) => p.agentId === agentId && !isEnded(p));
    const out = [];
    S.events.filter((e) => e.agentId === agentId && e.date === todayISO && e.prospectId).sort((a, b) => a.time.localeCompare(b.time)).forEach((e) => {
      const p = findP(e.prospectId);
      out.push({ kind: "appt", prospectId: p.id, eventId: e.id, time: e.time, title: "ไปพบตามนัด " + p.name, sub: e.title });
    });
    const nTarget = namesToday(agentId);
    if (mine.length < 100 && nTarget > 0) out.push({ kind: "add", prospectId: null, time: "", title: "เพิ่มรายชื่อคนที่นึกถึง", sub: "อีก " + (100 - mine.length) + " รายจะถึงเป้าหมาย 100 ราย", target: nTarget });
    return out;
  }
  // a past meeting with no result: ask for 6 days; after a week it becomes a name to contact again
  function tidyAppts(id) {
    for (let i = S.tasks.length - 1; i >= 0; i--) {
      const t = S.tasks[i]; if (t.agentId !== id || t.kind !== "appt" || t.status === "done" || t.date >= todayISO) continue;
      const p = S.prospects.find((x) => x.id === t.prospectId);
      if (daysBetween(t.date, todayISO) < 7) { t.reason = "นัดเมื่อ" + thDate(t.date) + " · ได้พบไหม?"; continue; }
      S.tasks.splice(i, 1);
      if (p && !S.tasks.some((x) => x.prospectId === p.id && x.kind === "callback" && x.status !== "done"))
        S.tasks.push({ id: "t" + (S.seq++), agentId: id, date: todayISO, time: "", kind: "callback", cb: true, reason: "นัดเมื่อ" + thDate(t.date) + " ยังไม่ได้บันทึกผล", prospectId: p.id, title: "ติดต่อ " + p.name, sub: "นัดที่ไม่ได้บันทึกผล", status: "todo", result: "" });
    }
  }
  function ensureTasks() {
    AGENTS.forEach((ag) => {
      tidyAppts(ag.id);
      if (!S.tasks.some((t) => t.agentId === ag.id && t.date === todayISO && !t.cb && !CALLS.includes(t.kind)))
        recommend(ag.id).forEach((t) => S.tasks.push(Object.assign({ id: "t" + (S.seq++), agentId: ag.id, date: todayISO, status: "todo", result: "" }, t)));
      ensureCollect(ag.id);
      topUpCalls(ag.id);
      ensureSocial(ag.id);
      ensureReview(ag.id);
      ensureCare(ag.id);
    });
  }
  // names without a phone mark or LINE: one card for all of them, kept up to date through the day
  function noChannel(id) { return S.prospects.filter((p) => p.agentId === id && p.listed && !isEnded(p) && statusOf(p) !== "no" && !hasContact(p)).sort((a, b) => a.created.localeCompare(b.created)); }
  function ensureCollect(id) {
    const list = noChannel(id);
    // older one-person cards from earlier versions give way to the single card
    for (let i = S.tasks.length - 1; i >= 0; i--) { const t = S.tasks[i]; if (t.agentId === id && t.kind === "collect" && t.prospectId && t.status !== "done") S.tasks.splice(i, 1); }
    let t = S.tasks.find((x) => x.agentId === id && x.kind === "collect" && !x.prospectId && x.date === todayISO);
    if (!list.length) { if (t && t.status !== "done") { t.status = "done"; t.doneDate = todayISO; t.result = "เพิ่มช่องทางติดต่อครบแล้ว"; t.title = "เพิ่มช่องทางติดต่อครบแล้ว"; t.sub = "ทุกรายชื่อพร้อมติดต่อ"; } return; }
    if (!t) { t = { id: "t" + (S.seq++), agentId: id, date: todayISO, time: "", kind: "collect", prospectId: null, status: "todo", result: "" }; S.tasks.push(t); }
    if (t.status === "done") { t.status = "todo"; t.doneDate = ""; t.result = ""; }
    t.n = list.length; t.title = "เพิ่มช่องทางติดต่อ " + list.length + " คน";
    t.sub = "ยังไม่มีเบอร์หรือ LINE · " + list.slice(0, 3).map((p) => p.name).join(", ") + (list.length > 3 ? " และอีก " + (list.length - 3) + " คน" : "");
  }
  /* ---------- customer care after the sale: birthday (day and month only), coming life events, a check-in after 6 months ---------- */
  const LIFE = { school: ["ลูกเข้าเรียน", "เงินการศึกษาลูก"], wed: ["แต่งงาน", "คุ้มครองครอบครัว"], baby: ["มีลูก", "คุ้มครองครอบครัวและการศึกษาลูก"], home: ["ซื้อบ้าน", "คุ้มครองภาระผ่อนบ้าน"], retire: ["เกษียณ", "บำนาญและค่ารักษาหลังเกษียณ"] };
  const CARE_MAX = 6; // care contacts per customer per year
  const isCustomer = (p) => !p.listed && !isEnded(p) && p.stage >= STG.APPLY;
  const careOf = (p) => p.care || (p.care = { bday: "", events: [] });
  // next birthday as a date, and days until it (0 = today)
  function bdayNext(p) {
    const b = p.care && p.care.bday; if (!b) return null;
    let d = TODAY.getFullYear() + "-" + b; if (d < todayISO) d = (TODAY.getFullYear() + 1) + "-" + b;
    return { date: d, days: daysBetween(todayISO, d) };
  }
  const bdayRecent = (p) => { const b = p.care && p.care.bday; if (!b) return false; const d = TODAY.getFullYear() + "-" + b; return d <= todayISO && daysBetween(d, todayISO) <= 7; };
  const callName = (p) => { const nm = pName(p).split(" ")[0]; return /^(พี่|น้อง|คุณ|ป้า|ลุง|เจ๊|น้า|อา)/.test(nm) ? nm : "คุณ" + nm; };
  function careMsg(t, p) {
    const nm = callName(p);
    if (t.care === "bday") return "สุขสันต์วันเกิด" + nm + " 🎂 ขอให้มีความสุข สุขภาพแข็งแรง และสมหวังในทุกเรื่องตลอดปีนี้";
    if (t.care === "event") return "สวัสดี" + nm + " ใกล้ถึงช่วง" + LIFE[t.ev][0] + "แล้ว ยินดีด้วยล่วงหน้านะ ถ้ามีเรื่องไหนอยากให้ช่วยดู ทักมาได้เสมอ";
    return "สวัสดี" + nm + " ไม่ได้คุยกันนานเลย เป็นอย่างไรบ้าง สบายดีไหม";
  }
  /* after the policy is issued: deliver it, ask for referrals, keep in touch; never "not interested / declined" */
  const isClient = (p) => isCustomer(p) && p.stage === STG.ISSUED;
  const polLast = (p) => (p.policies || []).slice(-1)[0];
  const DELIVER_CH = ["พบด้วยตนเอง", "ส่งทางไปรษณีย์", "อื่น ๆ"];
  const AF_TOPICS = [["greet", "ทักทาย / ถามข่าว"], ["deliver", "ส่งมอบกรมธรรม์แล้ว"], ["ref", "ขอรายชื่อแนะนำแล้ว"], ["more", "สนใจความคุ้มครองเพิ่ม"], ["service", "เรื่องเคลม / บริการ"]];
  const referred = (p) => S.prospects.filter((x) => x.refBy === p.id);
  // what to do next with a customer, in order: hand over the policy, ask for referrals, then keep in touch
  function afterNext(p) {
    const pol = polLast(p);
    if (pol && !pol.delivered) return { k: "deliver", t: "ถัดไป: ส่งมอบกรมธรรม์" + (pol.deliverAt ? " (นัด " + thDate(pol.deliverAt) + ")" : "") };
    if (!p.refAsked) return { k: "ref", t: "ถัดไป: ขอรายชื่อแนะนำ" };
    const ev = ((p.care || {}).events || []).find((e) => { const d = daysBetween(todayISO, e.ym + "-01"); return e.ym + "-01" >= todayISO && d <= 62; });
    if (ev) return { k: "greet", t: LIFE[ev.k][0] + " " + thDate(ev.ym + "-01", { month: "short", year: "numeric" }) + " · ลองทักทาย" };
    return { k: "greet", t: "คุยล่าสุด " + daysTxt(daysAgo(p.last || p.created)) };
  }
  function ensureCare(id) {
    const yr = TODAY.getFullYear(), since = iso(addDays(TODAY, -365));
    S.prospects.filter((p) => p.agentId === id && isCustomer(p)).forEach((p) => {
      const mine = S.tasks.filter((t) => t.kind === "care" && t.prospectId === p.id);
      if (mine.filter((t) => t.date >= since).length >= CARE_MAX) return;
      const add = (key, care, reason, extra) => { if (mine.some((t) => t.careKey === key)) return; S.tasks.push(Object.assign({ id: "t" + (S.seq++), agentId: id, date: todayISO, time: "", kind: "care", care, careKey: key, prospectId: p.id, title: "ดูแล " + p.name, reason, status: "todo", result: "" }, extra || {})); };
      const c = p.care || {}, bn = bdayNext(p);
      if (bn && bn.days === 0) return add("bday:" + yr, "bday", "วันนี้วันเกิด");
      // a coming life event, one to two months ahead
      (c.events || []).forEach((e) => { const d = daysBetween(todayISO, e.ym + "-01"); if (e.ym + "-01" >= todayISO && d >= 30 && d <= 62) add("ev:" + e.k + ":" + e.ym, "event", LIFE[e.k][0] + " " + thDate(e.ym + "-01", { month: "short", year: "numeric" }), { ev: e.k }); });
      if (daysAgo(p.last || p.created) >= 180) add("chk:" + todayISO.slice(0, 7), "check", "ไม่ได้คุยกัน " + daysAgo(p.last || p.created) + " วัน");
    });
  }
  /* V292 · yearly policy review: on the anniversary of the first policy. From 60 days before, it becomes the customer's main step
     and a task today; once reviewed (or booked), the next year's anniversary comes next. A policy not yet handed over comes first. */
  // V305 · the reminder comes 30 days before the anniversary (user's decision); p.remind === false = the agent switched it off at hand-over
  const REVIEW_DAYS = 30;
  function reviewNext(p) {
    const iss = (p.policies || []).map((x) => x.issuedAt).filter(Boolean).sort()[0]; if (!iss) return null;
    const b = parse(iss), last = p.reviewedAt || "";
    for (let k = 1; k < 60; k++) { const d = iso(new Date(b.getFullYear() + k, b.getMonth(), b.getDate())); if (!last || iso(addDays(parse(d), -REVIEW_DAYS)) > last) return d; }
    return null;
  }
  const polHanded = (p) => { const pol = polLast(p); return !pol || !!pol.delivered; };
  const reviewDue = (p) => { const d = reviewNext(p); return !!d && polHanded(p) && p.remind !== false && daysBetween(todayISO, d) <= REVIEW_DAYS; };
  const reviewBooked = (p) => S.events.find((e) => e.prospectId === p.id && e.type === "review" && !evDone(e));
  function ensureReview(id) {
    S.prospects.filter((p) => p.agentId === id && isClient(p)).forEach((p) => {
      const open = S.tasks.find((t) => t.kind === "review" && t.prospectId === p.id && t.status !== "done");
      if (!reviewDue(p) || reviewBooked(p)) { if (open) Object.assign(open, { status: "done", doneDate: todayISO, result: reviewBooked(p) ? "นัดทบทวนแล้ว" : "ทบทวนแล้ว" }); return; }
      if (open) { open.date = todayISO; return; }
      S.tasks.push({ id: "t" + (S.seq++), agentId: id, date: todayISO, time: "", kind: "review", prospectId: p.id, title: "นัดทบทวนกรมธรรม์ " + p.name, reason: "ครบรอบ " + thDate(reviewNext(p), { day: "numeric", month: "short", year: "numeric" }), status: "todo", result: "" });
    });
  }
  // V171 · one social post a day: once posted, nothing more today; an open one moves to today instead of piling up
  function ensureSocial(id) {
    const mine = S.tasks.filter((t) => t.agentId === id && t.kind === "social");
    if (mine.some((t) => t.status === "done" && t.doneDate === todayISO)) return;
    const open = mine.find((t) => t.status !== "done");
    if (open) { if (open.date !== todayISO) { open.date = todayISO; delete open.socK; delete open.socTone; delete open.capText; delete open.prep; delete open.out; } open.title = "สร้างสื่อประชาสัมพันธ์"; return; }
    S.tasks.push({ id: "t" + (S.seq++), agentId: id, date: todayISO, time: "", kind: "social", prospectId: null, title: "สร้างสื่อประชาสัมพันธ์", reason: "", status: "todo", result: "" });
  }

  /* daily call list: today's contact goal turned into the actual people to phone, picked by plain rules */
  // newest first, the same way everywhere: the day added, then the moment added, then the running number
  const idNum = (p) => parseInt(String(p.id).replace(/\D/g, ""), 10) || 0;
  const byNewest = (a, b) => b.created.localeCompare(a.created) || (b.addedAt || 0) - (a.addedAt || 0) || idNum(b) - idNum(a);
  function callCandidates(id, taken) {
    const out = [], seen = new Set(taken);
    const push = (p, reason, backlog) => { if (seen.has(p.id)) return; seen.add(p.id); out.push({ p, reason, backlog: !!backlog }); };
    const ok = (p) => hasContact(p) && !isEnded(p) && !bdayRecent(p) && p.stage < STG.ISSUED && statusOf(p) !== "no" && p.last !== todayISO && !(p.snoozeUntil > todayISO) && !(p.lastResult === "ไม่สนใจ" && daysAgo(p.last) < 90) && !S.events.some((e) => e.prospectId === p.id && e.date >= todayISO);
    const mine = S.prospects.filter((p) => p.agentId === id && ok(p));
    const byOld = (a, b) => (a.last || a.created).localeCompare(b.last || b.created);
    const since = (p) => daysAgo(p.last || p.created);
    // V136 order: closest to a sale → names to reach quickly → new names while still warm → keeping things moving → the oldest names nobody has called yet
    const fresh = (p) => daysAgo(p.created) <= 1;
    mine.filter((p) => !p.listed && p.stage === STG.PRESENT && since(p) >= 3).sort(byOld).forEach((p) => push(p, "รอคำตอบหลังเสนอขาย " + since(p) + " วัน"));
    mine.filter((p) => (ASSIGNED.includes(p.source) || p.refBy) && !p.last).sort(byOld).forEach((p) => push(p, p.refBy ? "รายชื่อแนะนำ ยังไม่เคยทัก" : p.source));
    mine.filter((p) => p.listed && !p.last && fresh(p)).sort(byNewest).forEach((p) => push(p, "รายชื่อใหม่ " + (daysAgo(p.created) ? "เมื่อวาน" : "วันนี้") + " · ทักตอนยังจำกันได้"));
    mine.filter((p) => !p.listed && p.stage <= STG.PRESENT && curSeg(p).days >= STUCK_DAYS).sort((a, b) => curSeg(b).days - curSeg(a).days).forEach((p) => push(p, "ค้างขั้น" + STAGES[p.stage].label + " " + curSeg(p).days + " วัน"));
    mine.filter((p) => !p.listed && p.temp === "hot" && since(p) >= 7).sort(byOld).forEach((p) => push(p, "สนใจมาก · ไม่ได้คุย " + since(p) + " วัน"));
    mine.filter((p) => noReply(p.lastResult) && since(p) >= 2 && (p.noAnswer || 1) < 3).sort(byOld).forEach((p) => push(p, "ยังไม่ตอบครั้งก่อน"));
    mine.filter((p) => p.stage <= STG.ANALYZE && p.last && since(p) >= 7).sort(byOld).forEach((p) => push(p, "ไม่ได้คุย " + since(p) + " วัน"));
    mine.filter((p) => p.listed && !p.last && !fresh(p)).sort((a, b) => a.created.localeCompare(b.created)).forEach((p) => push(p, "รายชื่อเดิม ยังไม่เคยทัก · เพิ่มเมื่อ " + daysAgo(p.created) + " วันก่อน", true));
    return out;
  }
  function dailyContacts(id) {
    const pl = S.plans && S.plans[id];
    if (!pl) return DEFAULT_CALLS;
    const g = dailyGoal(id);
    if (g.dayOff) return 0;
    return g.goals ? g.goals.contacts : DEFAULT_CALLS;
  }
  const todayCalls = (id) => S.tasks.filter((t) => t.agentId === id && t.date === todayISO && CALLS.includes(t.kind));
  // keep today's list as it is; only add people when it is short (new goal, a skipped person, new names)
  // V175 · a month planned when it had no work day left has no targets; once a day in it becomes a work day, it gets its share
  function refitDays(id) {
    const mo = monthOf(id, MONTH0), sum = mo.items ? CMT.reduce((a, c) => a + (mo.items[c.k] || 0), 0) : -1;
    if (sum === 0 && workDaysBetween(mo, todayISO, monthEnd(MONTH0)) > 0 && goalOf(id)) applyAll(id);
  }
  const dayMsg = (id, work) => {
    if (!work) return "วันนี้เป็นวันพักแล้ว · เป้าแบ่งไปวันทำงานที่เหลือของเดือน";
    const dg = dailyGoal(id), c = dg && dg.goals ? dg.goals.contacts || 0 : 0;
    return c ? "วันนี้ทำงาน · ติดต่อ " + c + " ราย จัดรายชื่อให้แล้ว" : "วันนี้ทำงาน · ไม่มีเป้าติดต่อวันนี้ ทำงานที่ค้างได้เลย";
  };
  function topUpCalls(id) {
    const need = Math.min(dailyContacts(id), MAX_CALLS) - todayCalls(id).length;
    if (need <= 0) return 0;
    const sk = S.skips && S.skips[id] && S.skips[id].date === todayISO ? S.skips[id].ids : [];
    const cands = callCandidates(id, todayCalls(id).map((t) => t.prospectId).concat(sk)), add = cands.slice(0, need);
    // at least one of the oldest untouched names each day, so nobody is forgotten
    const hasOld = todayCalls(id).some((t) => /^รายชื่อเดิม/.test(t.reason || "")) || add.some((c) => c.backlog), old = cands.find((c) => c.backlog);
    if (!hasOld && old && add.length === need && need > 0) add[add.length - 1] = old;
    add.forEach((c) => S.tasks.push({ id: "t" + (S.seq++), agentId: id, date: todayISO, time: "", kind: callKind(c.p), prospectId: c.p.id, title: "ติดต่อ " + c.p.name, sub: c.reason, reason: c.reason, status: "todo", result: "" }));
    return need - add.length;
  }
  function skipToday(id, pid) {
    S.skips = S.skips || {};
    if (!S.skips[id] || S.skips[id].date !== todayISO) S.skips[id] = { date: todayISO, ids: [] };
    S.skips[id].ids.push(pid);
  }

  /* task status: stored as todo / doing / done; overdue is derived from date and time */
  const minsUntil = (hm) => { const [h, m] = hm.split(":").map(Number), d = new Date(); return h * 60 + m - (d.getHours() * 60 + d.getMinutes()); };
  const RANK = { overdue: 0, doing: 1, todo: 2, done: 3 };
  // yesterday's unfinished routine calls are re-picked by the call list instead of piling up as overdue
  // V281 · two lists: today's tasks (and anything finished today) · older unfinished tasks; nothing is removed or changed by itself
  const isTodayTask = (t) => t.date === todayISO || t.doneDate === todayISO;
  const todayTasks = (ids) => boardTasks(ids).filter(isTodayTask);
  const lateTasks = (ids) => boardTasks(ids).filter((t) => !isTodayTask(t) && t.status !== "done");
  function boardTasks(ids) { return S.tasks.filter((t) => ids.includes(t.agentId) && (t.date === todayISO || (t.date < todayISO && ((t.status !== "done" && !DROP_CALLS.includes(t.kind) && t.kind !== "add" && t.kind !== "care" && t.kind !== "collect") || t.doneDate === todayISO)))); }
  function taskState(t) {
    if (t.status === "done") return "done";
    if (t.date < todayISO || (t.time && minsUntil(t.time) < 0)) return "overdue";
    return t.status === "doing" ? "doing" : "todo";
  }
  function syncAddTask(t) {
    if (t.kind !== "add" || t.status === "done") return;
    const added = S.prospects.filter((p) => p.agentId === t.agentId && p.created === todayISO).length;
    t.progress = Math.min(added, t.target);
    if (added >= t.target) { t.status = "done"; t.doneDate = todayISO; t.result = "สำเร็จแล้ว"; } else if (added > 0) t.status = "doing";
  }
  function taskInfo(t) {
    if (t.kind === "appt") {
      // the card says what the meeting is for (นัดหมายเสนอขาย, นัดจัดทำใบคำขอ, นัดพบยืนยันตัวตน …)
      const ev = S.events.find((e) => e.id === t.eventId), pres = ev && ev.type === "present";
      return { label: ev ? evLabel(ev) : "นัดพบ", icon: pres ? "board" : "meet", cls: pres ? "present" : "meet", action: t.date < todayISO || (t.time && minsUntil(t.time) <= 30) ? "บันทึกผลการพบ" : "ดูนัดหมาย" };
    }
    // V242 · a prospect already talked to: the same Next Action as on the list card
    const tp = t.prospectId && PROSPECT_TASKS.includes(t.kind) && findP(t.prospectId), ta = tp && prospectAct(tp);
    if (ta && ta.page === "person") return { label: ta.label, icon: ta.ev ? "meet" : "phone", cls: ta.ev ? "meet" : "call", action: ta.label };
    // V249 · any contact task of someone whose application is being considered: follow the application
    const ap3 = t.prospectId && CALLS.includes(t.kind) && findP(t.prospectId); if (ap3 && !ap3.listed && ap3.stage === 3) return { label: "ติดตามการสมัคร", icon: "repeat", cls: "follow", action: "ติดตามผล" };
    // V227 · a follow-up the system set after "no reply" / "busy" is not "the customer asked to call back"
    if (t.kind === "callback" && !/นัดให้ติดต่อ|ขอให้ติดต่อ|ให้ติดต่อกลับ/.test(t.reason || "")) return { label: /ไม่ตอบ/.test(t.reason || "") ? "ลองทักอีกครั้ง" : "ติดต่ออีกครั้ง", icon: "phone", cls: "call", action: "ติดต่ออีกครั้ง" };
    return {
      call: { label: "ติดต่ออีกครั้ง", icon: "phone", cls: "call", action: "ติดต่ออีกครั้ง" },
      callback: { label: "ติดต่อกลับตามที่ผู้มุ่งหวังขอ", icon: "phone", cls: "call", action: "ติดต่อกลับ" },
      first: { label: "ทักครั้งแรก", icon: "phone", cls: "call", action: "เริ่มทักทาย" },
      collect: { label: "เพิ่มช่องทางติดต่อ", icon: "user", cls: "add", action: "เพิ่มช่องทาง" },
      present: { label: "นัดเสนอขาย", icon: "phone", cls: "call", action: "นัดเสนอขาย" },
      follow: (() => { const fp = t.prospectId && findP(t.prospectId), l = fp && fp.stage >= STG.APPLY ? "อัปเดตสถานะใบคำขอ" : "ติดตามผลการเสนอขาย"; /* V249 · the same words as the card */ return { label: l, icon: "repeat", cls: "follow", action: fp && fp.stage >= STG.APPLY ? "อัปเดตสถานะ" : "ติดตามผล" }; })(),
      add: { label: "เป้าหมาย " + (t.target || 3) + " ราย", icon: "prospects", cls: "add", action: "เพิ่มรายชื่อ" },
      care: { label: t.care === "bday" ? "อวยพรวันเกิด" : t.care === "event" ? "ดูแลก่อนเหตุการณ์สำคัญ" : "ทักทายถามข่าว", icon: "user", cls: "present", action: "บันทึกการติดต่อลูกค้า" },
      social: { label: "สร้างสื่อประชาสัมพันธ์", icon: "share", cls: "present", action: "โพสต์แล้ว" },
      review: { label: "ครบรอบกรมธรรม์ · ทบทวนประจำปี", icon: "cal", cls: "meet", action: "นัดทบทวน" },
      next: { label: t.sub || "ขั้นตอนถัดไป", icon: { meet: "meet", app: "check", deliver: "meet", present: "board" }[t.step] || "user", cls: { meet: "meet", app: "done", deliver: "meet", present: "present" }[t.step] || "add", action: "ทำต่อ" }
    }[t.kind];
  }

