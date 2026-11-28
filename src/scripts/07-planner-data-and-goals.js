  /* ---------- Activity Planner data (FYP goals appear only in the planner menu) ---------- */
  const thYear = TODAY.getFullYear() + 543;
  const CMT = [
    { k: "newp", label: "เพิ่มรายชื่อใหม่", unit: "ราย", icon: "prospects", cls: "add" },
    { k: "contacts", label: "ติดต่อ", unit: "รายชื่อ", icon: "phone", cls: "call" },
    { k: "appts", label: "นัดพบ", unit: "นัด", icon: "meet", cls: "meet" },
    { k: "presents", label: "เสนอขาย", unit: "ครั้ง", icon: "board", cls: "present" },
    { k: "closes", label: "ปิดการขาย", unit: "กรมธรรม์", icon: "check", cls: "done" }
  ];
  const baht = (n) => "฿" + Math.round(n).toLocaleString("th-TH");
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const stamp = () => { const d = new Date(); return thDate(todayISO) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes()) + " น."; };
  const tgt = (pl) => (driveOf(pl) ? driveOf(pl).target : (pl.targets || {})[pl.period]) || 0;
  const AVG_FYP = 50000; // default FYP per policy (the training example uses 50,000 per case)

  function periodRange(pl) {
    if (pl.period === "year") return { start: TODAY.getFullYear() + "-01-01", end: TODAY.getFullYear() + "-12-31", label: "ปี " + thYear };
    return { start: iso(new Date(TODAY.getFullYear(), TODAY.getMonth(), 1)), end: iso(new Date(TODAY.getFullYear(), TODAY.getMonth() + 1, 0)), label: "เดือน" + TODAY.toLocaleDateString("th-TH", { month: "long", year: "numeric" }) };
  }
  // FYP to date = customers closed (stage-change dates) during the period × average FYP per policy
  // FYP to date is typed in by the agent for each period
  function fycNow(id) { const pl = S.plans[id]; return driveOf(pl) ? goalFyp(id) : (pl.actual && pl.actual[pl.period]) || 0; }
  // used once to give the mock agents a starting figure: closes in WHAM during the period × average FYP
  function mockFyc(id) {
    const pl = S.plans[id], r = periodRange(pl);
    const closes = S.prospects.filter((p) => { const d = p.agentId === id && p.stage >= STG.APPLY && stageStart(p, 3); return d && d >= r.start && d <= todayISO; }).length;
    return closes * pl.avgFyc + (pl.period === "year" ? pl.yearBase : 0);
  }
  // default conversion rates come from the agent's own AAM activity in the last 90 days
  function aamRates(id) {
    const since = iso(addDays(TODAY, -90));
    const calls = S.acts.filter((a) => a.agentId === id && a.kind === "call" && a.date >= since);
    // Planner rule, kept exactly as it is (do not switch to act.code: the plan figures must not change)
    const booked = calls.filter((a) => /นัด/.test(a.result || "")).length;
    const ps = S.prospects.filter((p) => p.agentId === id);
    const n1 = ps.filter((p) => p.stage >= STG.ANALYZE).length, n2 = ps.filter((p) => p.stage >= STG.PRESENT).length, n3 = ps.filter((p) => p.stage >= STG.APPLY).length;
    // too little history (e.g. a new agent): use the company's standard rates instead
    if (calls.length < 20 || n2 < 5) return { appt: 30, present: 60, close: 30 };
    return { appt: clamp(Math.round(booked / Math.max(1, calls.length) * 100 / 5) * 5, 15, 60), present: clamp(Math.round(n2 / Math.max(1, n1) * 100 / 5) * 5, 40, 90), close: clamp(Math.round(n3 / Math.max(1, n2) * 100 / 5) * 5, 20, 70) };
  }
  // work backwards from the remaining FYP to the activities needed, then spread them over the weeks left
  // work backwards from the FYP this month needs to the activities for the whole month
  function suggest(id, mk) {
    mk = mk || MONTH0;
    const pl = S.plans[id], r = periodRange(pl), rates = pl.rates || aamRates(id), mo = monthOf(id, mk);
    const now = fycNow(id), remaining = Math.max(0, tgt(pl) - now);
    const daysLeft = Math.max(1, Math.round((parse(r.end) - TODAY) / 86400000) + 1);
    const from = mk === MONTH0 ? todayISO : mk, workDays = workDaysBetween(mo, from, monthEnd(mk)) || 1;
    const monthsLeft = pl.period === "year" ? 12 - parse(mk).getMonth() : 1;
    // starting part-way through this month: plan only the working days left; the rest of the year carries the difference
    const fullDays = workDaysBetween(mo, mk, monthEnd(mk)) || 1, share = mk === MONTH0 && parse(from).getDate() > 3 ? Math.min(1, workDays / fullDays) : 1;
    const need = pl.period === "year" ? (monthsLeft > 1 ? remaining * share / (monthsLeft - 1 + share) : remaining * share) : mk === MONTH0 ? remaining : tgt(pl);
    const closes = Math.ceil(need / pl.avgFyc);
    const presents = Math.ceil(closes / (rates.close / 100));
    const appts = Math.ceil(presents / (rates.present / 100));
    const contacts = Math.ceil(appts / (rates.appt / 100));
    const waiting = S.prospects.filter((p) => p.agentId === id && p.stage === STG.PROSPECT && p.lastResult !== "ไม่สนใจ").length;
    const items = { newp: Math.max(0, Math.ceil(contacts / 2) - waiting), contacts, appts, presents, closes };
    if (need <= 0) Object.assign(items, { newp: Math.ceil(10 * share), contacts: Math.ceil(40 * share), appts: Math.ceil(12 * share), presents: Math.ceil(6 * share), closes: Math.ceil(2 * share) });
    // keep building toward the company's 100-name target
    if (S.prospects.filter((p) => p.agentId === id).length < 100) items.newp = Math.max(items.newp, Math.ceil(20 * share));
    const perDay = {}; CMT.forEach((c) => { perDay[c.k] = Math.round(items[c.k] / workDays * 10) / 10; });
    const part = share < 1 ? { workDays, fullDays, lastMonth: monthsLeft <= 1, gap: monthsLeft <= 1 ? Math.max(0, remaining - need) : 0 } : null;
    return { r, rates, now, remaining, need, daysLeft, workDays, waiting, items, perDay, mk, part };
  }
  /* monthly plan: one plan per month, working days remembered for the next month, progress read from AAM */
  const MONTH0 = iso(new Date(TODAY.getFullYear(), TODAY.getMonth(), 1)), MONTH1 = iso(new Date(TODAY.getFullYear(), TODAY.getMonth() + 1, 1));
  const monthEnd = (mk) => { const d = parse(mk); return iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)); };
  const monthName = (mk) => parse(mk).toLocaleDateString("th-TH", { month: "long", year: "numeric" });
  const monthShort = (mk) => parse(mk).toLocaleDateString("th-TH", { month: "short" });
  const DEF_DAYS = [true, true, true, true, true, false, false]; // Mon–Fri by default (V125); the agent can change it
  const daysLabel = (days) => { const d = days || DEF_DAYS, on = d.map((x, i) => (x ? i : -1)).filter((i) => i >= 0); const run = on.length > 1 && on.every((v, i) => !i || v === on[i - 1] + 1); return run ? DAY_TH[on[0]] + ".–" + DAY_TH[on[on.length - 1]] + "." : on.map((i) => DAY_TH[i]).join(" "); };
  const DAY_TH = ["จ", "อ", "พ", "พฤ", "ศ", "ส", "อา"];
  const ZERO = { newp: 0, contacts: 0, appts: 0, presents: 0, closes: 0 };
  function monthOf(id, mk) {
    const pl = S.plans[id]; pl.months = pl.months || {};
    return pl.months[mk] || (pl.months[mk] = { items: null, status: "none", days: (pl.defaultDays || DEF_DAYS).slice(), off: [], on: [], history: [] });
  }
  // a plan counts from the day it starts (mid-month for this month, the 1st for a later month)
  const planFrom = (mo, mk) => mo.from || (mk === MONTH0 ? (mk > todayISO ? mk : todayISO) : mk);
  function isWorkDay(mo, d) { if (mo.off.includes(d)) return false; if (mo.on.includes(d)) return true; return mo.days[(parse(d).getDay() + 6) % 7]; }
  function workDaysBetween(mo, from, to) { let n = 0; for (let d = parse(from); iso(d) <= to; d = addDays(d, 1)) if (isWorkDay(mo, iso(d))) n++; return n; }
  // the same counting everywhere (planner, today's goal, dashboards, Admin), V125
  const MEET_PURPOSES = ["first", "needs", "newc", "oldc"];
  const isMeetAppt = (e) => !!e.prospectId && (e.purpose ? MEET_PURPOSES.includes(e.purpose) : e.type === "meet");
  const isContactAct = (a) => a.kind === "call" || a.kind === "meet";
  // เสนอขาย is counted when the presentation is recorded ("เสนอแผนแล้ว" / a round of offers), not when it is booked (V126)
  function presentsIn(ids, from, to) {
    let n = 0;
    S.prospects.forEach((p) => {
      if (!ids.includes(p.agentId)) return;
      const days = new Set((p.offers || []).filter((o) => o.date >= from && o.date <= to).map((o) => o.round + "|" + o.date));
      const dates = new Set((p.offers || []).filter((o) => o.date >= from && o.date <= to).map((o) => o.date));
      (p.history || []).forEach((h) => { if (h.st === 2 && h.start >= from && h.start <= to && !dates.has(h.start)) days.add("s|" + h.start); });
      n += days.size;
    });
    return n;
  }
  function actRange(id, from, end) {
    if (from > end) return Object.assign({}, ZERO);
    const inW = (d) => d && d >= from && d <= end;
    return {
      newp: S.prospects.filter((p) => p.agentId === id && inW(p.created)).length,
      contacts: S.acts.filter((a) => a.agentId === id && isContactAct(a) && inW(a.date)).length,
      appts: S.events.filter((e) => e.agentId === id && isMeetAppt(e) && inW(e.date)).length,
      presents: presentsIn([id], from, end),
      closes: S.prospects.filter((p) => p.agentId === id && p.stage >= STG.APPLY && inW(stageStart(p, 3))).length
    };
  }
  // month to date: what was planned, what is done, and what the plan expects by today
  function monthProgress(id, mk) {
    const mo = monthOf(id, mk), end = monthEnd(mk), upto = todayISO < end ? todayISO : end, from = planFrom(mo, mk);
    const total = workDaysBetween(mo, from, end) || 1, passed = from > todayISO ? 0 : workDaysBetween(mo, from, upto);
    const act = actRange(id, from, upto);
    const plan = mo.items ? CMT.reduce((a, c) => a + mo.items[c.k], 0) : 0, got = mo.items ? CMT.reduce((a, c) => a + Math.min(act[c.k], mo.items[c.k]), 0) : 0;
    const expect = Math.round(plan * passed / total);
    return { mo, act, total, passed, plan, got, pct: plan ? pct(got, plan) : 0, onPace: plan ? got >= expect : false, expect };
  }
  const DAILY = [["contacts", "ติดต่อ"], ["appts", "นัดพบ"], ["presents", "เสนอขาย"], ["newp", "รายชื่อใหม่"]];
  function dailyGoal(id) {
    const pl = S.plans[id]; if (!pl) return null;
    const mo = monthOf(id, MONTH0);
    // rest days come from a running plan; with no plan yet every day is a normal day
    if (mo.status !== "active") return { status: mo.status };
    if (!isWorkDay(mo, todayISO)) return { status: mo.status, dayOff: true, items: [] };
    const left = workDaysBetween(mo, todayISO, monthEnd(MONTH0)) || 1;
    const from = planFrom(mo, MONTH0), yest = iso(addDays(TODAY, -1)), before = yest >= from ? actRange(id, from, yest) : ZERO, today = actRange(id, todayISO, todayISO);
    const goals = {}; DAILY.forEach(([k]) => { goals[k] = Math.max(0, Math.ceil((mo.items[k] - before[k]) / left)); });
    const items = DAILY.map(([k, label]) => ({ k, label, goal: goals[k], done: today[k] })).filter((x) => x.goal > 0);
    return { status: mo.status, items, goals };
  }

  function ensurePlans() {
    if (!S.plans) S.plans = {};
    const r = rng(77);
    PLANNERS.forEach((ag) => {
      if (!S.plans[ag.id]) {
        const pl = S.plans[ag.id] = { period: "month", campaign: "c1", targets: { month: 0, year: 0, campaign: 0 }, avgFyc: AVG_FYP, yearBase: 200000 + Math.floor(r() * 40) * 10000, rates: null, step: ag.id === "a1" ? 1 : 3, months: {}, defaultDays: DEF_DAYS.slice() };
        // targets sit a little above what each agent has already made, so every demo agent still has work to plan
        const gap = 20000 + Math.floor(r() * 5) * 10000;
        pl.actual = { month: mockFyc(ag.id) };
        pl.period = "year"; pl.actual.year = mockFyc(ag.id); pl.period = "month";
        pl.targets.month = Math.ceil((fycNow(ag.id) + gap) / 10000) * 10000;
        pl.period = "year"; pl.targets.year = Math.ceil((fycNow(ag.id) + gap * 6) / 100000) * 100000;
        pl.period = "month";
        pl.targets = { month: 0, year: 0, campaign: 0 }; pl.actual = { month: 0, year: 0 }; pl.step = 1;
      }
      const pl = S.plans[ag.id];
      // one yearly goal for everyone; an older monthly goal becomes a yearly one
      if (pl.period !== "year") { if (!pl.targets.year && pl.targets.month) pl.targets.year = pl.targets.month * 12; pl.period = "year"; }
      if (pl.months && pl.months[MONTH0]) return;
      const st = "none";
      const mo = monthOf(ag.id, MONTH0);
      mo.status = st;
      if (st === "none") return;
      const sg = suggest(ag.id, MONTH1);
      mo.items = {}; CMT.forEach((c) => { mo.items[c.k] = Math.max(c.k === "closes" ? 1 : 0, Math.round(sg.items[c.k] * (0.3 + r() * 0.4))); });
      mo.history.push({ at: thDate(iso(addDays(parse(MONTH0), 1))) + " 08:30 น.", text: "สร้างแผนจากระบบแนะนำ" });
      if (st === "draft") return;
      mo.startedAt = thDate(iso(addDays(parse(MONTH0), 1))) + " 09:00 น."; mo.from = iso(addDays(parse(MONTH0), 1));
      mo.history.push({ at: mo.startedAt, text: "เริ่มใช้แผนเดือนนี้" });
      if (r() < 0.4) { const before = mo.items.contacts; mo.items.contacts = before + 10; mo.history.push({ at: thDate(iso(addDays(parse(MONTH0), 10))) + " 18:10 น.", text: "ปรับแผน: ติดต่อผู้มุ่งหวัง " + before + " → " + mo.items.contacts }); }
    });
  }

  let S;
  function load() { try { const old = Object.keys(localStorage).filter((k) => k.startsWith("aam-state-") && k !== STORE_KEY); old.forEach((k) => localStorage.removeItem(k)); if (old.length) localStorage.removeItem("aam-view2"); } catch (e) {} try { const raw = localStorage.getItem(STORE_KEY); if (raw) return JSON.parse(raw); } catch (e) {} return null; }
  /* V276 · a save that fails is never silent: a banner stays until saving works again, and "saved" messages are not shown meanwhile */
  let saveFail = false;
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); if (saveFail) { saveFail = false; saveBanner(); toast("บันทึกข้อมูลได้แล้ว ข้อมูลครบถ้วน"); } return true; }
    catch (e) { if (!saveFail) { saveFail = true; saveBanner(); } return false; }
  }
  function saveBanner() {
    let b = document.getElementById("saveFail");
    if (!saveFail) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("div"); b.id = "saveFail"; b.setAttribute("role", "alert"); document.body.appendChild(b); }
    b.innerHTML = '<div><b>บันทึกข้อมูลไม่สำเร็จ</b><span>สิ่งที่ทำหลังจากนี้ยังไม่ถูกเก็บในเครื่อง อย่าเพิ่งปิดหรือรีเฟรชหน้านี้ · พื้นที่เก็บข้อมูลของเบราว์เซอร์อาจเต็ม หรือเปิดแบบไม่ระบุตัวตนอยู่</span></div><button class="btn" type="button" id="saveRetry">ลองบันทึกอีกครั้ง</button>';
    b.querySelector("#saveRetry").onclick = () => { if (!save()) toast("ยังบันทึกไม่ได้ ลองปิดแท็บอื่นหรือเพิ่มพื้นที่ในเครื่อง แล้วกดอีกครั้ง"); };
  }
  // the yearly goal and FYP belong to one calendar year; on 1 January they are kept as history and start again at zero
  /* ---------- one main goal at a time: a name, an FYP amount and an end date ---------- */
  /* ---------- Plans (V130): up to 5 plans a year, each inside one calendar year; deleting does not give the slot back ---------- */
  // V279 · no limit on the number of plans (was 5 a year)
  const goalsOf = (id) => (S.plans && S.plans[id] && S.plans[id].goals) || [];
  const planYear = (g) => +g.start.slice(0, 4);
  const madeIn = (id, y) => (((S.plans[id] || {}).made || {})[y]) || 0;
  // the plan that sets this month's work: the one that needs the most FYP this month (plans are never added together)
  const driveOf = (pl, mk) => { const gid = pl && (pl.drive || {})[mk || MONTH0]; return (gid && (pl.goals || []).find((g) => g.id === gid)) || null; };
  const goalOf = (id) => driveOf(S.plans && S.plans[id]);
  // FYP comes from the company system; in the prototype it is the policies issued in AAM (premium per year) plus a starting figure for the sample agents
  function sysFyp(id, from, to) {
    const pl = S.plans && S.plans[id]; let sum = (pl && pl.mockFyp) || 0;
    S.prospects.filter((p) => p.agentId === id).forEach((p) => (p.policies || []).forEach((po) => {
      if (po.issuedAt >= from && po.issuedAt <= to) sum += (+String(po.premium || "").replace(/[^0-9]/g, "")) || (pl && pl.avgFyc) || AVG_FYP;
    }));
    return sum;
  }
// last day of the previous month
  /* V178 · FYP is the agent's cumulative FYP of the calendar year, from the company system. Until the feed is connected the prototype
     uses a mock figure (clearly labelled) plus the policies issued in AAM. A failed feed is never read as ฿0: the last snapshot is used. */
  const FYP_FEED = false, FYP_MOCK_A1 = 200000;
  function fypBase(id) {
    const pl = S.plans && S.plans[id]; if (!pl) return 0;
    if (pl.coFypBase == null || pl.coFypYear !== TODAY.getFullYear()) {
      const own = Math.max(0, ...(pl.goals || []).map((g) => (g.fypMode === "own" ? +g.fypOwn || 0 : 0)));
      pl.coFypBase = id === ROLE_USER.agent ? FYP_MOCK_A1 : own || (pl.actual || {}).year || 0; pl.coFypYear = TODAY.getFullYear();
    }
    return pl.coFypBase;
  }
  // cumulative FYP of that year up to a day (the company's figure; retro adjustments it certifies show up here)
  const fypAt = (id, day) => { const y = day.slice(0, 4); return (+y === TODAY.getFullYear() ? fypBase(id) : 0) + sysFyp(id, y + "-01-01", day); };
  function fypNow(id) {
    const pl = S.plans && S.plans[id]; if (!pl) return { ok: false, value: 0, asOf: "" };
    if (S.feedDown) return pl.lastFyp ? { ok: false, value: pl.lastFyp.value, asOf: pl.lastFyp.asOf, stale: true, mock: !FYP_FEED } : { ok: false, value: null, asOf: "" };
    const v = { ok: true, value: fypAt(id, todayISO), asOf: todayISO, mock: !FYP_FEED };
    pl.lastFyp = { value: v.value, asOf: v.asOf }; return v;
  }
  const fypSrc = () => (FYP_FEED ? "FYP สะสมปีนี้จากระบบบริษัท" : "FYP สะสมปีนี้ (ข้อมูลจำลอง · รอเชื่อมระบบบริษัท)");
  /* V281 · a plan's target is the FYP the agent wants to sell ON TOP of what is already made (business decision 1). Only the FYP the
     company records inside the plan's own period counts toward it: from the later of the plan's start and the day it was saved, up to
     today (or the plan's last day). The year's cumulative FYP is never taken off the target. A plan saved before V281 keeps what its
     figures meant then (FYP made from its start); once it is edited it follows the new rule. */
  const saleFrom = (g) => { if (g.id && !(g.baseline && g.baseline.add)) return g.start; const c = g.id ? g.created || g.start : todayISO; return c > g.start ? c : g.start; };
  function fypBetween(id, from, to) {
    if (!from || !to || from > to) return 0; const y0 = to.slice(0, 4) + "-01-01";
    return Math.max(0, fypAt(id, to) - (from <= y0 ? 0 : fypAt(id, iso(addDays(parse(from), -1)))));
  }
  function goalHave(id, g, upto) { const lim = upto || todayISO; return fypBetween(id, saleFrom(g), g.end < lim ? g.end : lim); }
  const goalFyp = (id) => { const g = goalOf(id); return g ? goalHave(id, g) : 0; };
  // V130: the one goal of earlier versions becomes plan 1 in the list; sample agents get their yearly target as a plan
  function rollYear() {
    const y = TODAY.getFullYear();
    Object.keys(S.plans || {}).forEach((id) => {
      const pl = S.plans[id];
      if (!pl.goal && !pl.goals && pl.targets && pl.targets.year > 0 && (!pl.year || pl.year === y)) {
        pl.goal = { id: "g" + id + y, kind: "own", name: "แผนงานปี " + (y + 543), target: pl.targets.year, start: y + "-01-01", end: y + "-12-31", used: pl.firstStart || (pl.months && pl.months[MONTH0] && pl.months[MONTH0].status === "active" ? todayISO : ""), bal: "" };
        pl.mockFyp = (pl.actual || {}).year || 0;
      }
      pl.year = y; pl.goals = pl.goals || []; pl.made = pl.made || {};
      if (pl.goal) {
        const g = pl.goal;
        // the sample starting figure becomes the FYP already made in this plan
        if (pl.mockFyp) { const had = g.fypMode === "own" ? g.fypOwn || 0 : 0; g.fypMode = "own"; g.fypOwn = had + pl.mockFyp; g.fypAsOf = g.fypAsOf || MONTH0; pl.mockFyp = 0; }
        g.created = g.created || g.used || todayISO; g.bal = "";
        if (!pl.goals.some((x) => x.id === g.id)) { pl.goals.push(g); pl.made[planYear(g)] = (pl.made[planYear(g)] || 0) + 1; }
        delete pl.goal;
      }
      pl.ended = null;
    });
  }
  // a clean start: no names, meetings, tasks history, plans or rewards; users, teams and scripts stay
  function emptySeed() {
    const st = { role: "agent", view: "all", prospects: [], acts: [], events: [], tasks: [], seq: 1 };
    S = st; ensureTasks(); ensurePlans(); rollYear();
    return st;
  }
  const firstVisit = !load(); // V337 · a first visit opens on the sample data: the app starts empty, then loads the sample data at the end of boot (as ใส่ข้อมูลตัวอย่าง does)
  S = load() || emptySeed();
  if (!ROLES.includes(S.role)) { S.role = "agent"; S.view = ROLE_USER.agent; } // V347 · a saved BDM (removed role) opens as an agent
  S.demoQuarter = false; S.demoReview = false; // demo switches were removed from the prototype
  ensureLines(); ensureHistory(); purgeContacts(); purgeDeclined(); ensureStatus(); ensurePlans(); rollYear(); ensureGoals(); ensureTasks();
  S.tasks.forEach((t) => { if (t.kind === "add") t.title = "เพิ่มรายชื่อคนที่นึกถึง"; });
  save();

  function findP(id) { return S.prospects.find((p) => p.id === id); }
  /* PDPA masking: UM and Admin see prospects of other agents masked; the owning agent always sees full data */
  const THAI_MARK = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/;
  const maskPart = (str) => { const ch = Array.from(str); let n = Math.min(3, ch.length); while (n < ch.length && THAI_MARK.test(ch[n])) n++; return ch.slice(0, n).join("") + "XXX"; };
  const masked = (p) => S.role !== "agent" && p.agentId !== me().id;
  // V326 · a new name is saved with "คุณ" in front; a name that already starts with คุณ or a kinship word (พี่ น้อง ป้า ลุง เจ๊ น้า อา) stays as typed
  const khun = (n) => { const t = String(n || "").trim().replace(/\s+/g, " "); return !t || /^(พี่|น้อง|คุณ|ป้า|ลุง|เจ๊|น้า|อา)/.test(t) ? t : "คุณ" + t; };
  const pName = (p) => { if (!masked(p)) return p.name; const [first, ...rest] = p.name.split(" ").filter(Boolean); return maskPart(first) + (rest.length ? " " + maskPart(rest.join(" ")) : ""); };
  // PDPA: phone numbers and LINE IDs are never shown on screen; the owner gets buttons that call or add on LINE
  function contactBtns(p) {
    const parts = [p.cSaved ? '<span class="chip ok">' + ico("phone") + "บันทึกเบอร์แล้ว</span>" : "", p.cLine ? '<span class="chip ok">' + ico("line") + "เพิ่มเพื่อน LINE แล้ว</span>" : ""].filter(Boolean);
    return '<div class="contact-btns">' + (parts.length ? parts.join("") : ((p.know || {}).phone || "").trim() ? "" : '<span class="muted" style="font-size:15px">ยังไม่มีช่องทางติดต่อ</span>') + "</div>";
  }
  // LINE IDs for the mock prospects (own seed, so the rest of the mock data stays the same)
  // compliance: phone numbers and LINE IDs are not kept; earlier records keep only a "saved" mark
  /* V276 · ค้างนาน: a prospect close to a sale with no contact for too long and nothing booked ahead (no follow-up, no appointment).
     Agent: names, to act on. Manager views: counts per agent only (no customer details), to coach. */
  const STALL_DAYS = { [STG.ANALYZE]: 14, [STG.PRESENT]: 14, [STG.APPLY]: 21 };
  function stallDays(p) {
    if (!p || p.listed || isEnded(p) || isClient(p) || !(p.stage in STALL_DAYS)) return 0;
    const ahead = S.tasks.some((t) => t.prospectId === p.id && t.status !== "done" && t.date >= todayISO) || S.events.some((e) => e.prospectId === p.id && e.date >= todayISO && !e.cancelled);
    if (ahead) return 0;
    const last = p.last || stageStart(p, p.stage) || p.created, d = daysBetween(last, todayISO);
    return d >= STALL_DAYS[p.stage] ? d : 0;
  }
  // V307 · ผู้มุ่งหวังห่างหาย / รายชื่อที่จะถูกลบ live on the list page as quick filters (12 · flagRow); nothing on the home page
  // 1.4 · where each agent loses people along the way, against the company standard rates the Planner uses (read only, no plan figure changes)
  const STD_RATES = { appt: 30, present: 60, close: 30 };
  const COACH = { appt: ["ติดต่อ → นัด", "ฝึกพูดขอนัด และเลือกช่วงเวลาที่ผู้มุ่งหวังสะดวก"], present: ["นัด → เสนอขาย", "ใช้ส่วนที่ 2–3 เก็บความต้องการให้ครบก่อนนัดเสนอขาย"], close: ["เสนอขาย → ปิดการขาย", "ฝึกตอบข้อโต้แย้ง และติดตามผลภายใน 3 วันหลังเสนอ"] };
  // same threshold as aamRates (Planner): below it the Planner uses the company standard, so there is no own rate to coach on yet
  function rateData(id) {
    const since = iso(addDays(TODAY, -90)), calls = S.acts.filter((a) => a.agentId === id && a.kind === "call" && a.date >= since).length;
    return calls >= 20 && S.prospects.filter((p) => p.agentId === id && p.stage >= STG.PRESENT).length >= 5;
  }
  // V294 · one card per person who needs help (up to 3, "ดูทั้งหมด" for the rest): the main reason with an icon drawn on the same
  // 60×60 grid as the customer-answer faces (a soft circle and a small badge, no face: faces are only for customer answers),
  // the three rates against the company standard (line = standard), and one coaching tip. People with too little data share one line.
  const COACH_SHOW = 3; let coachAll = false;
  const CC_DOWN = '<path d="M48 7v8M44.5 11.5L48 15l3.5-3.5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
  const CC_INK = 'stroke="#10243A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
  const CC_ICO = {
    appt: (c, s) => '<circle cx="27" cy="33" r="22" fill="' + s + '"/><rect x="15" y="22" width="24" height="22" rx="3.5" fill="#fff" ' + CC_INK + '/><path d="M15 29h24M21 18.5v6M33 18.5v6" fill="none" ' + CC_INK + '/><path d="M23 33.5l8 7M31 33.5l-8 7" stroke="' + c + '" stroke-width="2.6" stroke-linecap="round"/><circle cx="48" cy="12" r="10" fill="' + c + '"/>' + CC_DOWN,
    present: (c, s) => '<circle cx="27" cy="33" r="22" fill="' + s + '"/><rect x="16" y="20" width="22" height="26" rx="3" fill="#fff" ' + CC_INK + '/><path d="M22 17.5h10v5H22z" fill="#fff" ' + CC_INK + '/><path d="M21 31l3 3 5-6M21 40h12" fill="none" stroke="#0058A9" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="48" cy="12" r="10" fill="' + c + '"/>' + CC_DOWN,
    close: (c, s) => '<circle cx="27" cy="33" r="22" fill="' + s + '"/><rect x="13" y="21" width="28" height="18" rx="3" fill="#fff" ' + CC_INK + '/><path d="M27 39v6M21 46h12" fill="none" ' + CC_INK + '/><path d="M18 34l5-5 4 3 8-7" fill="none" stroke="#0058A9" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="48" cy="12" r="10" fill="' + c + '"/>' + CC_DOWN,
    stall: (c, s) => '<circle cx="27" cy="33" r="22" fill="' + s + '"/><path d="M27 18l-11 6v8c0 7 5 11.5 11 13.5 6-2 11-6.5 11-13.5v-8z" fill="#fff" ' + CC_INK + '/><path d="M27 27v5l3 2" fill="none" stroke="#0058A9" stroke-width="2.6" stroke-linecap="round"/><circle cx="48" cy="12" r="10" fill="' + c + '"/><path d="M48 7.5V12l3 2" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    few: () => '<circle cx="27" cy="33" r="22" fill="#E3E8EE"/><rect x="16" y="20" width="22" height="26" rx="3" fill="#fff" stroke="#4F6378" stroke-width="2.6"/><path d="M21 28h12M21 34h8M21 40h5" stroke="#4F6378" stroke-width="2.6" stroke-linecap="round"/><circle cx="48" cy="12" r="10" fill="#7A8A9C"/><path d="M44 16l1-3.5 6-6 2.5 2.5-6 6z" fill="#fff"/>'
  };
  // the reason in a few words · what it means · the tip (the tips are the company coaching points, unchanged) · the tip's line icon
  const CC_WHY = { appt: ["ได้นัดน้อย", "ติดต่อแล้วไม่ค่อยได้นัด"], present: ["นำเสนอน้อย", "นัดแล้วยังไม่ได้เสนอขาย"], close: ["ปิดการขายน้อย", "เสนอขายแล้วยังไม่ตัดสินใจ"] };
  // V296 · tips use the system's own line icons in the same soft tile as today's tasks (design A): script · edit · board · phone
  const CC_TIP = { appt: "script", present: "edit", close: "board", stall: "phone" };
  const ccTile = (k, cls) => '<span class="tk-ico cc-ti' + (cls ? " " + cls : "") + '" aria-hidden="true">' + ico(k) + "</span>";
  const CC_TONE = { hot: ["#C62828", "#FBD5D0"], warm: ["#E08A00", "#FFE2A8"] };
  function coachCard(ids) {
    if (ids.length < 2) return "";
    const rows = ids.map((id) => {
      const r = aamRates(id), gaps = Object.keys(STD_RATES).map((k) => [k, r[k] / STD_RATES[k]]).sort((a, b) => a[1] - b[1]);
      const weak = gaps[0][1] < 1 ? gaps[0][0] : "", stall = S.prospects.filter((p) => p.agentId === id && stallDays(p)).length;
      return { id, r, weak: rateData(id) ? weak : "", few: !rateData(id), stall };
    }).filter((x) => x.id !== me().id) // V282 · the manager is not coached by their own card
      // V282 · who needs help first: a rate furthest below the company standard, then customers going quiet; too little data last
      .map((x) => Object.assign(x, { gap: x.weak ? x.r[x.weak] / STD_RATES[x.weak] : 9 }))
      .sort((a, b) => (a.few ? 1 : 0) - (b.few ? 1 : 0) || a.gap - b.gap || b.stall - a.stall);
    if (!rows.length) return "";
    // customers going quiet always show (even when the rates have too little data); too little data and nothing else → the shared line
    const need = rows.filter((x) => (!x.few && x.weak) || x.stall), few = rows.filter((x) => x.few && !x.stall), fine = rows.length - need.length - few.length;
    const CL = { appt: "ติดต่อ → นัด", present: "นัด → เสนอขาย", close: "เสนอขาย → ปิด" };
    const card = (x) => {
      const k = x.weak || "stall", tone = x.weak && x.gap <= 0.6 ? "hot" : "warm", [c, sf] = CC_TONE[tone];
      const why = x.weak ? CC_WHY[k] : ["ผู้มุ่งหวังห่างหาย " + x.stall + " ราย", "ไม่ได้ติดต่อเกิน 14 วัน"];
      const sub = x.weak ? CL[k] + " " + x.r[k] + "% · มาตรฐาน " + STD_RATES[k] + "%" : why[1];
      const bars = Object.keys(STD_RATES).map((q) => { const v = x.r[q], low = v < STD_RATES[q];
        return '<div class="cc-b' + (low ? " low" : "") + '"><div><span>' + CL[q] + "</span><b>" + v + '%</b></div><span class="cc-tr" role="img" aria-label="' + CL[q] + " " + v + "% มาตรฐาน " + STD_RATES[q] + '%"><i style="width:' + Math.min(100, v) + '%"></i><em style="left:' + STD_RATES[q] + '%"></em></span></div>'; }).join("");
      return '<article class="cc-p cc-' + tone + '"><button type="button" class="linkbtn cc-nm" data-node="' + x.id + '">' + esc(agentName(x.id)) + "</button>" +
        '<div class="cc-why"><svg viewBox="0 0 60 60" aria-hidden="true">' + CC_ICO[k](c, sf) + "</svg><div><b>" + why[0] + "</b><small>" + sub + "</small></div></div>" +
        (x.few ? '<p class="cc-st muted">อัตราการขายยังมีข้อมูลน้อย</p>' : '<div class="cc-bars">' + bars + "</div>") + (x.weak && x.stall ? '<p class="cc-st">ผู้มุ่งหวังห่างหาย ' + x.stall + " ราย</p>" : "") +
        '<p class="cc-tip">' + ccTile(CC_TIP[k]) + "<span>" + (x.weak ? COACH[k][1] : "ทักผู้มุ่งหวังที่เงียบเกิน 14 วัน และนัดขั้นต่อไป") + "</span></p></article>";
    };
    const show = need.slice(0, coachAll ? need.length : COACH_SHOW);
    return '<section class="panel coach-card"><div class="panel-head"><div><h2>จุดที่ควรโค้ช</h2><div class="sub">คนที่ควรช่วยก่อน · เทียบมาตรฐานบริษัท 90 วันล่าสุด</div></div></div>' +
      (need.length ? '<div class="cc-grid">' + show.map(card).join("") + "</div>" : fine ? '<p class="muted">ทุกคนที่มีข้อมูลพอ ทำได้ตามมาตรฐาน</p>' : "") +
      (need.length > COACH_SHOW ? '<div class="cc-more"><button class="btn sm ghost" type="button" data-act="coachAll">' + (coachAll ? "แสดงแค่ 3 คนแรก" : "ดูทั้งหมด " + need.length + " คน") + "</button></div>" : "") +
      (few.length ? '<div class="cc-few">' + ccTile("edit", "cc-ti-few") + '<div><b>ข้อมูลยังน้อย ' + few.length + ' คน</b><small>ชวนบันทึกกิจกรรมให้มากขึ้น</small></div><div class="cc-chips">' + few.map((x) => '<button type="button" class="dt-p" data-node="' + x.id + '">' + esc(agentName(x.id)) + "</button>").join("") + "</div></div>" : "") +
      '<p class="muted cc-note">' + (fine ? "ตามมาตรฐาน " + fine + " คน · " : "") + (need.some((x) => !x.few) ? "เส้นดำ = มาตรฐานบริษัท · " : "") + "ผู้มุ่งหวังห่างหาย = ตั้งแต่ขั้นวิเคราะห์ ไม่ได้ติดต่อ 14 วัน (ปิดการขาย 21 วัน)</p></section>";
  }
  // V275 · three days before, the agent sees who is about to be removed, and can open the page (nothing is removed from here)
  const PURGE_WARN = 3;
  function purgeDeclined() {
    const gone = new Set(S.prospects.filter((x) => { const d = purgeAt(x); return d && d <= todayISO; }).map((x) => x.id));
    if (!gone.size) return;
    S.prospects = S.prospects.filter((x) => !gone.has(x.id));
    S.tasks = S.tasks.filter((t) => !gone.has(t.prospectId));
    S.events = S.events.filter((e) => !gone.has(e.prospectId));
  }
  function purgeContacts() {
    S.prospects.forEach((x) => { if (x.phone) x.cSaved = true; if (x.line) x.cLine = true; x.phone = ""; x.line = ""; });
  }
  function ensureLines() {
    const MET_MOCK = ["พบจากงานกิจกรรม (Event)", "ติดต่อเข้ามาเอง (Walk-in)", "รู้จักผ่านโซเชียลมีเดีย (Social)", "ลูกค้าเก่าแนะนำ (Referral)", "ลูกค้าเก่าแนะนำ (Referral)", "อื่น ๆ"];
    const r = rng(99), pick = (a) => a[Math.floor(r() * a.length)];
    const H = ["noon", "toon", "ploy", "bank", "mint", "joy", "boss", "beer", "fon", "tan", "golf", "nan", "pam", "may", "arm", "pop", "jack", "kik", "aom", "ice", "pear", "ball", "tong", "fah"];
    const rm = rng(123);
    S.prospects.forEach((x) => { if (x.listed === undefined) x.listed = x.stage === STG.PROSPECT && x.lastResult !== "คุยแล้ว สนใจ" && x.lastResult !== "ขอโทรกลับ"; });
    S.prospects.forEach((x) => { if (x.met === undefined) x.met = rm() < 0.8 ? MET_MOCK[Math.floor(rm() * MET_MOCK.length)] : ""; });
    S.prospects.forEach((x) => { if (/^อื่น ?ๆ/.test(x.met || "") && !((x.know || {}).oth || {}).pmet) { const kn = x.know || (x.know = {}); kn.oth = Object.assign(kn.oth || {}, { pmet: "รู้จักจากชมรมถ่ายภาพ" }); } }); // V364
    S.prospects.forEach((x) => { if (x.line !== undefined) return; x.line = r() < 0.6 ? pick(["", "", "@"]) + pick(H) + pick(["", ".", "_"]) + pick(["", "", String(10 + Math.floor(r() * 89)), "bkk", "th"]) : ""; });
  }
  const nid = (p) => p + (S.seq++);
  // one message at a time: a new one waits until the current one has been read
  const toastQ = [];
  /* V223 · one toast for the whole system: light blue = done, light yellow = please check, light red = did not work; gone in 3 seconds */
  const TOAST_ICO = { ok: '<circle cx="12" cy="12" r="9.5"/><path d="M7.8 12.3l2.8 2.8 5.6-5.8"/>', warn: '<circle cx="12" cy="12" r="9.5"/><path d="M12 7.5v5.5M12 16.3v.2"/>', err: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9l6 6M15 9l-6 6"/>' };
  function toastKind(msg) {
    if (/^ยังไม่ได้|^ยังไม่มี/.test(msg)) return "warn";
    if (/ไม่สำเร็จ|ผิดพลาด|ล้มเหลว|ไม่ได้/.test(msg)) return "err";
    if (/^กรุณา|ได้เฉพาะ|ก่อนบันทึก|^เพิ่มเบอร์|เลือกวันที่ตั้งแต่|ไม่สามารถ|เกิน|สูงสุด|^ต้อง|ต้องไม่|ต้องขึ้นต้น|ต้องอยู่ภายใน|ให้ครบ|^เลือกอย่างน้อย|หมดเวลา|ดำเนินการไปแล้ว|อยู่แล้ว$|^ยกเลิกการบันทึก|^ถ้ามือถือ|^ครบ \d+ แผน|^ยังไม่สนใจครบ/.test(msg)) return "warn";
    return "ok";
  }
  function toast(msg, now) {
    const t = $("#toast");
    if (now) toastQ.length = 0; // a role switch or reset replaces whatever was waiting
    else if (t.classList.contains("show") && !t.classList.contains("act")) { if (t.textContent !== msg && !toastQ.includes(msg) && toastQ.length < 3) toastQ.push(msg); return; }
    msg = String(msg).replace(/\s*✓\s*$/, ""); // V225 · no "✓" at the end (the icon already shows it)
    let k = toastKind(msg);
    if (saveFail && k === "ok") { msg = "ยังบันทึกไม่ได้ · ดูแถบแจ้งด้านบน"; k = "err"; } // V276 · never say "saved" while saving fails
    t.classList.remove("act", "ok", "warn", "err"); t.classList.add(k);
    t.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + TOAST_ICO[k] + "</svg><span>" + esc(msg) + "</span>"; t.classList.add("show"); clearTimeout(toast._t);
    toast._t = setTimeout(() => { t.classList.remove("show"); if (toastQ.length) setTimeout(() => toast(toastQ.shift()), 350); }, 3000);
  }

