  /* ---------- Home ---------- */
  let showAllTasks = false, tkTab = "all", lateOpen = false, lateAll = false;
  const LATE_SHOW = 5; // earlier tasks shown when the box opens, before "แสดงทั้งหมด"
  document.addEventListener("toggle", (e) => { if (e.target.id === "lateBox") lateOpen = e.target.open; }, true);
  // V187 · today's tasks in 5 tabs; each task sits in one group only (no double count)
  const TK_TABS = [["all", "ทั้งหมด"], ["meet", "นัดหมาย"], ["call", "ติดต่อ"], ["add", "เพิ่มรายชื่อ"]];
  function tkGroup(t) {
    if (t.kind === "appt" || t.kind === "review") return "meet";
    if (t.kind === "add" || t.kind === "collect") return "add";
    return "call"; // first, call, callback, follow, present, care, next
  }
  // order inside a tab: overdue → booked time (by time) → due today → general work with no time
  // V276 · how close the task's customer is to a sale: ปิดการขาย > เสนอขาย > วิเคราะห์ > ผู้มุ่งหวัง > รายชื่อ (customers after sale and tasks without a person: last)
  function tkNear(t) { const p = t.prospectId && findP(t.prospectId); if (!p || isEnded(p) || isClient(p)) return 0; return p.listed ? 1 : p.stage + 2; }
  function tkRank(t) {
    if (taskState(t) === "overdue") return 0;
    if (t.time) return 1;
    return ["callback", "next", "care", "follow", "present"].includes(t.kind) ? 2 : 3;
  }
  const TASK_SHOW = 5; // tasks shown on the home page before "แสดงทั้งหมด"
  function vHome() {
    const ids = scope(), ps = S.prospects.filter(inScope);
    const target = 100 * ids.length, cnt = ps.length, remain = Math.max(0, target - cnt), p = pct(cnt, target);
    const wk = iso(addDays(TODAY, -6)), wkEnd = iso(addDays(TODAY, 6));
    const monthStart = iso(new Date(TODAY.getFullYear(), TODAY.getMonth(), 1));
    const calls7 = S.acts.filter((a) => inScope(a) && a.kind === "call" && a.date >= wk).length;
    const appts7 = S.events.filter((e) => inScope(e) && e.prospectId && e.date >= todayISO && e.date <= wkEnd).length;
    const newM = ps.filter((x) => x.created >= monthStart).length;
    if (ids.length === 1 && AGENTS.some((a) => a.id === ids[0])) { ensureCollect(ids[0]); topUpCalls(ids[0]); save(); }
    else if (myTab() && S.role === "tm") { ensureCollect(ids[0]); save(); }
    const tasks = todayTasks(ids), late0 = isRestToday(ids) ? [] : lateTasks(ids);
    tasks.forEach(syncAddTask);
    const restToday = isRestToday(ids), counted = restToday ? tasks.filter((t) => t.kind === "appt") : tasks;
    // V297 · today's birthdays count as one task, done when every name is sent
    const isBd = (t) => t.kind === "care" && t.care === "bday", bdT = counted.filter(isBd), rest = counted.filter((t) => !isBd(t));
    const pt = planTasks(ids), done = rest.filter((t) => t.status === "done").length + (bdT.length && bdT.every((t) => t.status === "done") ? 1 : 0) + pt.done, total = rest.length + (bdT.length ? 1 : 0) + pt.total;

    const mini = (label, v, unit) => "<div><span>" + label + "</span><b>" + v + "</b> <small>" + unit + "</small></div>";

    const targetSlim = '<section class="panel target-slim"><div class="ts-row"><div class="ts-txt"><span class="sec-tag">เป้าหมายบริษัท</span><b>สะสมรายชื่อ ' + fmt(cnt) + " / " + fmt(target) + ' ราย</b><small class="muted">คงเหลือ ' + fmt(remain) + " ราย</small></div>" +
      (!ownView() ? "" : '<button class="btn add-one" type="button" data-act="addProspect">' + ico("plus") + "เพิ่มรายชื่อ</button>") + "</div>" +
      '<div class="bar" role="progressbar" aria-valuenow="' + p + '" aria-valuemin="0" aria-valuemax="100" aria-label="ความคืบหน้าเป้าหมายผู้มุ่งหวัง"><i style="width:' + p + '%"></i></div>' +
      // V295 · the three figures show straight away, with no "สถิติของฉัน" heading to open
      '<div class="mini-stats ts-stats">' + mini("รายชื่อใหม่เดือนนี้", fmt(newM), "ราย") + mini("การติดต่อ 7&nbsp;วันล่าสุด", fmt(calls7), "ครั้ง") + mini("นัดหมาย 7&nbsp;วันข้างหน้า", fmt(appts7), "นัด") + "</div></section>";

    const sorted = tasks.slice().sort((a, b) => RANK[taskState(a)] - RANK[taskState(b)] || a.date.localeCompare(b.date) || (a.time || "99").localeCompare(b.time || "99"));
    // recommend TASK_SHOW: the most urgent overdue task plus the next ones still on time
    const extra = (t) => t.kind === "add" || (t.kind === "care" && t.care === "bday"), main = sorted.filter((t) => !extra(t));
    const late = main.filter((t) => taskState(t) === "overdue"), onTime = main.filter((t) => taskState(t) === "doing" || taskState(t) === "todo");
    const dg = ids.length === 1 && S.plans[ids[0]] ? dailyGoal(ids[0]) : null;
    if (dg && dg.items) {
      const gap = {}; dg.items.forEach((x) => { gap[x.k] = Math.max(0, x.goal - x.done); });
      const need = (t) => ({ call: gap.contacts, first: gap.contacts, present: (gap.appts || 0) + (gap.contacts || 0), appt: gap.appts, follow: gap.presents, collect: 0 }[t.kind] || 0);
      onTime.sort((a, b) => (need(b) > 0) - (need(a) > 0));
    }
    onTime.sort((a, b) => (b.kind === "next") - (a.kind === "next")); // V168 · a step to do right now comes first
    // V175 · never hidden: overdue work, a customer's own call-back day, today's meetings and a "do it now" step
    const must = (t) => taskState(t) === "overdue" || t.kind === "callback" || t.kind === "appt" || t.kind === "next";
    const picks = late.concat(onTime.filter(must)), rest0 = onTime.filter((t) => !must(t));
    if (picks.length < TASK_SHOW) picks.push(...rest0.slice(0, TASK_SHOW - picks.length));
    if (picks.length < TASK_SHOW) picks.push(...sorted.filter(extra).slice(0, TASK_SHOW - picks.length));
    // V168 · a finished task leaves the list right away (its result stays in the history and the progress bar)
    // one card per person: the most urgent one (a meeting to record, then a call-back, then a "do it now" step, then the rest)
    const rankP = (t) => (taskState(t) === "overdue" ? 0 : 10) + ({ appt: 0, callback: 1, next: 2, review: 2 }[t.kind] ?? 3);
    const best = {}; sorted.filter((t) => t.status !== "done" && t.prospectId).forEach((t) => { const b = best[t.prospectId]; if (!b || rankP(t) < rankP(b)) best[t.prospectId] = t; });
    const open = sorted.filter((t) => t.status !== "done" && (!t.prospectId || best[t.prospectId] === t));
    // on a rest day only a meeting already booked for today stays in the list
    const ptOpen = Math.max(0, pt.total - pt.done), allN = open.length + ptOpen; // V280 · the plan card counts like every task, so all numbers agree
    const tabN = (k) => (k === "all" ? allN : open.filter((t) => tkGroup(t) === k).length);
    if (!TK_TABS.some(([k]) => k === tkTab)) tkTab = "all";
    const shown0 = restToday ? open.filter((t) => t.kind === "appt") : tkTab !== "all" ? open.filter((t) => tkGroup(t) === tkTab) : showAllTasks ? open : open.filter((t) => picks.includes(t));
    const gi = (t) => ["meet", "call", "add"].indexOf(tkGroup(t));
    const custFirst = (t) => (t.prospectId ? 0 : 1); // V280 · tasks about a customer always come before general ones
    const shown = shown0.slice().sort((a, b) => custFirst(a) - custFirst(b) || tkRank(a) - tkRank(b) || (a.time || "99").localeCompare(b.time || "99") || tkNear(b) - tkNear(a) || a.date.localeCompare(b.date) || gi(a) - gi(b));
    // V281 · work left from earlier days: one folded box under today's list, one card per person (that person's most urgent earlier task,
    // so an old meeting can still be recorded even when the same person also has a task today)
    const lb = {};
    late0.forEach((t) => { if (!t.prospectId) return; const b = lb[t.prospectId]; if (!b || rankP(t) < rankP(b) || (rankP(t) === rankP(b) && t.date > b.date)) lb[t.prospectId] = t; });
    const lateList = late0.filter((t) => !t.prospectId || lb[t.prospectId] === t)
      .sort((a, b) => (a.kind === "appt" ? 0 : 1) - (b.kind === "appt" ? 0 : 1) || b.date.localeCompare(a.date) || (a.time || "99").localeCompare(b.time || "99"));
    const lateMeet = lateList.filter((t) => t.kind === "appt"), lateRest = lateList.filter((t) => t.kind !== "appt"); // V284
    const lateMeetHtml = lateMeet.length ? '<div class="late-meet"><p class="lm-h">นัดที่ยังไม่บันทึกผล ' + lateMeet.length + ' รายการ</p><div class="tk-list">' + lateMeet.map(taskRow).join("") + "</div></div>" : "";
    const lateHtml = !lateRest.length ? lateMeetHtml : lateMeetHtml + '<details class="late-box" id="lateBox"' + (lateOpen ? " open" : "") + '><summary><span class="lb-txt"><b>งานค้างจากวันก่อน ' + lateRest.length + " รายการ" + '</b><small>แตะเพื่อดูและบันทึกผลย้อนหลัง</small></span><svg class="kn-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary>' +
      '<div class="tk-list">' + lateRest.slice(0, lateAll ? lateRest.length : LATE_SHOW).map(taskRow).join("") + "</div>" +
      (lateRest.length > LATE_SHOW ? '<div class="lb-more"><button class="btn sm ghost" type="button" data-act="toggleLate">' + (lateAll ? "แสดงน้อยลง" : "แสดงทั้งหมด " + lateRest.length + " รายการ") + "</button></div>" : "") + "</details>";
    const tabsHtml = restToday || (!open.length && !done) ? "" : '<div class="tk-tabs" role="tablist" aria-label="กลุ่มภารกิจ">' + TK_TABS.map(([k, l]) => '<button type="button" class="tk-tab" role="tab" data-tktab="' + k + '" aria-selected="' + (k === tkTab) + '">' + l + " <small>" + tabN(k) + "</small></button>").join("") + "</div>";
    // V134 · an agent's home: today's tasks say which plan they come from, and the Call Program button sits with them
    const solo = ids.length === 1 && (S.role === "agent" || myTab()), gNow = solo ? goalOf(ids[0]) : null;
    const tasksHtml = '<section class="panel tasks-box"><div class="panel-head"><div><div class="sec-tag">' + (gNow ? "ระบบแนะนำ · จากแผน " + esc(gNow.name) : "ระบบแนะนำ") + '</div><h2>ภารกิจวันนี้</h2></div>' + "</div>" +
      (restToday ? "" : '<div class="tk-prog"><div class="tk-prog-txt"><span>ลุยไปแล้ว <b>' + done + "</b> จาก " + total + ' ภารกิจ</span><span class="num">' + pct(done, total) + '%</span></div><div class="bar sm" role="progressbar" aria-valuenow="' + pct(done, total) + '" aria-valuemin="0" aria-valuemax="100" aria-label="ความคืบหน้าภารกิจวันนี้"><i style="width:' + pct(done, total) + '%"></i></div></div>') + // V228 · order: title → progress → tabs → cards of the chosen tab; the 2 system cards (plan · tax season) only under "ทั้งหมด"
      (restToday ? restBoxHome(ids[0]) + bdayStrip(ids) : bdayStrip(ids) + tabsHtml) + // V230 · birthdays sit above the tabs, on every tab
      (shown.length ? '<div class="tk-list">' + shown.map(taskRow).join("") + "</div>" : restToday ? "" : tkTab !== "all" ? '<p class="tk-empty">วันนี้ยังไม่มีภารกิจในหมวดนี้</p>' : '<div class="empty">' + (done ? "ทำครบทุกภารกิจวันนี้แล้ว · ภารกิจถัดไปดูได้ในปฏิทิน" : lateList.length ? "วันนี้ไม่มีภารกิจใหม่ · ใช้เวลานี้เคลียร์งานค้างด้านล่างได้" : "ไม่มีภารกิจสำหรับวันนี้ · เพิ่มรายชื่อใหม่ หรือดูนัดในปฏิทินได้") + "</div>") +
      (!restToday && tkTab === "all" && open.length > TASK_SHOW ? '<div style="margin-top:10px"><button class="btn sm ghost" type="button" data-act="toggleTasks">' + (showAllTasks ? "แสดงน้อยลง" : "แสดงทั้งหมด " + allN + " ภารกิจ") + "</button></div>" : "") +
      lateHtml + // V281 · always under today's list
      (!restToday && tkTab === "all" ? cmtStrip(ids) + seasonCard(ids) : "") + // V280 · planning and the topic of the season come after the customers
      // V268 · no 'ทำสำเร็จแล้ว' list: a finished task leaves the list at once; it counts in 'ลุยไปแล้ว' and stays in the history
"</section>";

    // Call Program at the top right, the same place as on the list page
    return head("", solo && S.role === "agent" ? cpBtn() : "") +
      // the company target first (unchanged), then today's tasks
      // V280 · an agent opens on today's work: meetings and who to contact come first; the company target follows as one slim bar
      // V362 · on tablet and desktop: 4 figures on top (today · meetings · left from earlier days · done), then today's work left and the rest right
      (solo ? '<div class="home home-solo">' + homeFind() + homeSum(allN, tasks.filter((t) => t.kind === "appt" && t.date === todayISO && t.status !== "done").length, lateList.length, done, total, restToday) +
        '<div class="hs-main"><div class="src-tasks">' + tasksHtml + '</div></div><div class="hs-side">' + targetSlim + prizeTease(ids[0]) + planStrip(ids[0]) + listPipe(ps, true) + "</div></div>" // V355 · the sales path also at the bottom of the home page (รายชื่อ keeps its own)
      // V282 · UM / TM team view: who needs help comes first (team table, coaching), today's work as a short summary; the task cards belong to each agent
        // V292 · UM / TM team view: one dashboard with a period (วันนี้ / เดือนนี้ / ไตรมาสนี้ / ปีนี้); the older cards stay under "ดูรายงานเพิ่ม"
        // V294 · UM / TM team view share one layout: no search, no "ดูรายงานเพิ่ม"
        : '<div class="home">' + (questUnit() ? questBar(questUnit()) : "") + teamDash(ids) + "</div>");
  }
  // V362 · tablet and desktop only (hidden on phones, which keep their layout): today's work and work left from earlier days, counted apart
  function homeSum(open, meet, late, done, total, rest) {
    const t = (cls, label, v, unit, attrs) => '<' + (attrs ? 'button type="button" ' + attrs : "div") + ' class="hs-t ' + cls + '"><span>' + label + "</span><b>" + v + "</b> <small>" + unit + "</small></" + (attrs ? "button" : "div") + ">";
    return '<div class="hs-sum" aria-label="สรุปงานวันนี้">' + t("t-today", rest ? "วันหยุด · นัดวันนี้" : "ภารกิจวันนี้ที่ยังไม่ทำ", rest ? meet : open, "รายการ") + t("t-meet", "นัดหมายวันนี้", meet, "นัด") +
      t("t-late" + (late ? " is-late" : ""), "งานค้างจากวันก่อน", late, "รายการ", late ? 'data-act="openLate"' : "") + t("t-done", "ทำแล้ววันนี้", done + " / " + total, "ภารกิจ") + "</div>";
  }
  /* ---------- V292 · team dashboard (UM / TM team view) ----------
     Asks four things in order: is the team moving (4 figures for the period) · who has not started today · who did what on the
     sales path (teams × steps, open a team to see each person) · where the names are now. Figures come only from what agents record. */
  const dashOpen = new Set(); // V296 · the period is the shared date range (rangePicker), not chips
  // V294 · the same sales path as the list page: รายชื่อ → ผู้มุ่งหวัง → วิเคราะห์ข้อมูล → เสนอขาย → ปิดการขาย → ออกกรมธรรม์ · ปฏิเสธ
  const MX_COLS = [["names", "รายชื่อ"], ["prospect", "ผู้มุ่งหวัง"], ["analyze", "วิเคราะห์ข้อมูล"], ["presents", "เสนอขาย"], ["apply", "ปิดการขาย"], ["issued", "ออกกรมธรรม์"], ["no", "ปฏิเสธ"]];
  const MX_COLOR = () => ({ names: "var(--line)", prospect: STAGES[0].color, analyze: STAGES[1].color, presents: STAGES[2].color, apply: STAGES[3].color, issued: STAGES[4].color, no: "var(--hot)" });
  // what was done in a period along the sales path: contacts and presentations as recorded, steps by the day the name reached them
  function pathCounts(ids, from, to) {
    const inW = (x) => x && x >= from && x <= to, ps = S.prospects.filter((p) => ids.includes(p.agentId)), st = (i) => ps.filter((p) => !p.listed && inW(stageStart(p, i))).length;
    return { contacts: S.acts.filter((a) => ids.includes(a.agentId) && isContactAct(a) && inW(a.date)).length, prospect: st(STG.PROSPECT), analyze: st(STG.ANALYZE), presents: presentsIn(ids, from, to), apply: st(STG.APPLY), issued: st(STG.ISSUED), names: ps.filter((p) => inW(p.created)).length, no: ps.filter((p) => statusOf(p) === "no" && inW(p.last)).length };
  }
  function dashTodayOf(id) { const rest = isRestToday([id]), tk = todayTasks([id]).filter((t) => !rest || t.kind === "appt"), n = tk.length, d = tk.filter((t) => t.status === "done").length; return { id, n, d, st: rest && !n ? "rest" : !n ? "none" : d >= n ? "done" : d ? "part" : "idle" }; }
  function teamDash(ids) {
    const people = ids.filter((id) => id !== me().id || ids.length === 1);
    const r = curRange(), c = pathCounts(people, r.from, r.to), pl = r.label;
    const head = '<div class="dash-filter">' + rangePicker() + "</div>";
    // the rows: one level below what is being looked at (area → TM → UM team → person); a person on their own is one row
    const cur = viewNode(), tbl = isGroup(cur) ? cur : nodeUp(cur) && canSee(nodeUp(cur)) ? nodeUp(cur) : rootNode();
    const kids = !isGroup(cur) && ids.length === 1 ? [ids[0]] : nodeKids(tbl).filter(canSee);
    const agOf = (k) => (isGroup(k) ? nodeAgents(k).map((a) => a.id).filter((id) => id !== me().id || ids.length === 1) : [k]);
    const short = (k) => (isGroup(k) ? nodeName(k, true) : agentName(k));
    // today (always today): not started · some done · all done, by team, and the names of who has not started
    const tod = people.map(dashTodayOf), cnt = (st) => tod.filter((x) => x.st === st).length;
    const grpOf = (id) => kids.find((k) => isGroup(k) && agOf(k).includes(id));
    const tbar = (k) => { const t = tod.filter((x) => agOf(k).includes(x.id) && x.n); const n = t.length || 1, dn = t.filter((x) => x.st === "done").length, pa = t.filter((x) => x.st === "part").length, id0 = t.filter((x) => x.st === "idle").length;
      return '<div class="dt-row"><span>' + esc(short(k)) + '</span><span class="dt-bar" role="img" aria-label="ครบ ' + dn + " บางส่วน " + pa + " ยังไม่เริ่ม " + id0 + '"><i class="dn" style="width:' + (dn / n * 100) + '%"></i><i class="pa" style="width:' + (pa / n * 100) + '%"></i><i class="id" style="width:' + (id0 / n * 100) + '%"></i></span><b' + (dn ? "" : ' class="bad"') + ">ครบ " + dn + "/" + t.length + "</b></div>"; };
    const idle = tod.filter((x) => x.st === "idle");
    const today = '<section class="panel dash-today"><div class="panel-head"><div><h2>ภารกิจวันนี้ของทีม</h2></div></div>' +
      '<div class="dt-sum"><div class="idle"><small>ยังไม่เริ่ม</small><b>' + cnt("idle") + ' คน</b></div><div class="part"><small>ทำไปบางส่วน</small><b>' + cnt("part") + ' คน</b></div><div class="done"><small>ทำครบแล้ว</small><b>' + cnt("done") + " คน</b></div></div>" +
      (kids.some(isGroup) ? '<div class="dt-rows">' + kids.filter(isGroup).map(tbar).join("") + "</div>" : "") +
      (idle.length ? '<p class="dt-h">ยังไม่เริ่ม ' + idle.length + ' คน</p><div class="dt-ppl">' + idle.map((x) => { const g = grpOf(x.id); return '<button type="button" class="dt-p" data-node="' + x.id + '">' + esc(agentName(x.id)) +  " <small>· " + x.n + " งาน" + (g ? " · ทีม" + esc(/^(tm|um):/.test(g) ? firstName(userById(g.slice(3))).replace(/^คุณ/, "") : nodeName(g)) : "") + "</small></button>"; }).join("") + "</div>" : "") + "</section>";
    // the sales path by team and person in the period: darker = more; a team opens to show its people
    // V293 · teams and people with nothing in the period come first (red), then the fewest contacts; how long since their last activity
    const tot = (v) => MX_COLS.reduce((a, [f]) => a + v[f], 0) + v.contacts;
    const lastDay = (ag) => S.acts.filter((a) => ag.includes(a.agentId) && a.kind !== "note" && a.date <= todayISO).map((a) => a.date).concat(S.prospects.filter((p) => ag.includes(p.agentId)).map((p) => p.created)).sort().pop();
    const quiet = (ag) => { const d = lastDay(ag); return d ? "ไม่มีกิจกรรม " + daysBetween(d, todayISO) + " วัน" : "ยังไม่เคยบันทึก"; };
    const rowsData = []; const kidsS = kids.map((k) => ({ k, v: pathCounts(agOf(k), r.from, r.to) })).sort((a, b) => (tot(a.v) ? 1 : 0) - (tot(b.v) ? 1 : 0) || a.v.contacts - b.v.contacts).map((x) => x.k);
    kidsS.forEach((k) => { const v = pathCounts(agOf(k), r.from, r.to); rowsData.push({ k, v, g: isGroup(k) }); if (isGroup(k) && dashOpen.has(k)) agOf(k).forEach((id) => rowsData.push({ k: id, v: pathCounts([id], r.from, r.to), sub: true })); });
    const mx = {}; MX_COLS.forEach(([f]) => (mx[f] = Math.max(1, ...rowsData.map((x) => x.v[f]))));
    const cell = (f, v) => { const q = v / mx[f]; return "<td>" + (v ? '<i class="h' + (q > 0.75 ? 4 : q > 0.45 ? 3 : q > 0.2 ? 2 : 1) + '">' + fmt(v) + "</i>" : '<i class="h0">0</i>') + "</td>"; };
    const nameCell = (x) => { const zero = !tot(x.v), q = zero ? '<small class="mx-z">' + quiet(agOf(x.k)) + "</small>" : "";
      if (x.g) return '<td><span class="mx-n"><button type="button" class="mx-tg" data-act="dashOpen" data-k="' + x.k + '" aria-expanded="' + dashOpen.has(x.k) + '" aria-label="' + (dashOpen.has(x.k) ? "ปิด" : "เปิด") + "รายคน " + esc(short(x.k)) + '"><svg class="chev-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button><button type="button" class="linkbtn mx-lk" data-node="' + x.k + '">' + esc(short(x.k)) + "</button><small>" + agOf(x.k).length + " คน</small>" + q + "</span></td>";
      return '<td><button type="button" class="linkbtn mx-lk" data-node="' + x.k + '">' + esc(short(x.k)) + "</button>" + q + "</td>"; };
    const matrix = '<section class="panel dash-mx"><div class="panel-head"><div><h2>กิจกรรมตามเส้นทางการขาย · ' + pl + "</h2></div></div>" +
      '<div class="mx-wrap"><table class="mx"><thead><tr><th scope="col">' + (kids.some(isGroup) ? "ทีม / ตัวแทน" : "ตัวแทน") + "</th>" + MX_COLS.map(([f, l]) => '<th scope="col" style="--stage:' + MX_COLOR()[f] + '">' + l + "</th>").join("") + "</tr></thead><tbody>" +
      rowsData.map((x) => '<tr class="' + (x.g ? "mx-g" : x.sub ? "mx-s" : "mx-a") + (tot(x.v) ? "" : " mx-need") + '">' + nameCell(x) + MX_COLS.map(([f]) => cell(f, x.v[f])).join("") + "</tr>").join("") +
      (kids.length > 1 ? '<tr class="mx-t"><td>รวม<small class="mx-rt">% ไปต่อ</small></td>' + MX_COLS.map(([f], i) => { const pf = i > 1 && i < 6 ? MX_COLS[i - 1][0] : null; return "<td><b>" + fmt(c[f]) + "</b>" + (pf && c[pf] ? '<small class="mx-rt">' + pct(c[f], c[pf]) + "%</small>" : "") + "</td>"; }).join("") + "</tr>" : "") + "</tbody></table></div>" +
      '<p class="muted dash-note">จำนวนที่เข้าแต่ละขั้นในช่วงนี้ · % = ไปต่อจากช่องก่อนหน้า</p></section>';
    // where the names are now (not tied to the period)
    const ps = S.prospects.filter((p) => people.includes(p.agentId) && active(p)), stk = [["รายชื่อรอติดต่อ", ps.filter((p) => p.listed).length, "#9DB0C2"]].concat(STAGES.map((s2, i) => [s2.label, ps.filter((p) => !p.listed && p.stage === i).length, s2.color]));
    const sMax = Math.max(1, ...stk.map((x) => x[1]));
    const stock = '<section class="panel dash-stock"><div class="panel-head"><div><h2>รายชื่อในแต่ละขั้นตอนนี้</h2></div></div><div class="sk-rows">' +
      stk.map(([l, n, col]) => '<div class="sk-r"><span>' + l + '</span><span class="sk-t"><i style="width:' + Math.round(n / sMax * 100) + "%;background:" + col + '"></i></span><b class="num">' + n + "</b></div>").join("") + "</div></section>";
    return '<div class="dash">' + head + matrix + today + stock + coachCard(people) + "</div>";
  }
  // one line that links the plan to today: which plan, how far, and what is left this month
  function planStrip(id) {
    const g = goalOf(id);
    // no plan running: the "วางแผนงาน" card in today's tasks already says it, so nothing here
    if (!g) return "";
    if (!g) { const next = goalsOf(id).filter((x) => x.start > todayISO).sort((a, b) => a.start < b.start ? -1 : 1)[0];
      return '<section class="panel plan-strip"><div class="ps-txt"><b>' + (next ? esc(next.name) + " · เริ่ม " + thDate(next.start, { day: "numeric", month: "short" }) : "ยังไม่มีแผนงาน") + '</b><span class="muted">' + (next ? "ภารกิจวันนี้ใช้ค่าพื้นฐาน (Call Program)" : "ตั้งเป้า FYP ระบบช่วยคำนวณว่าแต่ละวันต้องทำเท่าไร") + '</span></div><button class="btn sm" type="button" data-act="openPlan">' + (next ? "ดูแผน" : "สร้างแผน") + "</button></section>"; }
    const act = goalHave(id, g), p = g.target ? pct(act, g.target) : 0, pr = monthProgress(id, MONTH0), mo = pr.mo;
    const left = mo.items ? Math.max(0, mo.items.contacts - pr.act.contacts) : 0;
    return '<section class="panel plan-strip"><div class="ps-txt"><b>' + esc(g.name) + ' <span class="ps-p">' + p + '%</span></b><div class="bar"><i style="width:' + Math.min(100, p) + '%"></i></div><span class="muted">' + baht(act) + " จาก " + baht(g.target) + (mo.items ? " · เดือนนี้ติดต่ออีก " + left + " ราย" : "") + '</span></div><button class="btn sm" type="button" data-act="openPlan">ดูแผน</button></section>';
  }
  // "make this month's plan" and "review the plan" count as today's tasks: shown while open, counted done once finished today
  // a rest day in a running plan: only meetings already booked for today count as tasks
  const isRestToday = (ids) => ids.length === 1 && !!S.plans && !!S.plans[ids[0]] && monthOf(ids[0], MONTH0).status === "active" && !!(dailyGoal(ids[0]) || {}).dayOff;
  function planTasks(ids) {
    if (ids.length !== 1 || !S.plans[ids[0]] || ids[0] !== (S.role === "agent" ? "a1" : me().id)) return { total: 0, done: 0 };
    const id = ids[0], m0 = monthOf(id, MONTH0); let total = 0, done = 0;
    if (m0.status !== "active") total++; else if (m0.startedOn === todayISO) { total++; done++; }
    if (reviewMonthFor(id)) total++; else if (m0.reviewedOn === todayISO) { total++; done++; }
    return { total, done };
  }
  // a rest day: say so, and show what the next work day already holds (meetings, contact-backs, birthdays)
  function nextWorkDay(id) {
    for (let i = 1; i <= 14; i++) { const d = iso(addDays(TODAY, i)), mo = monthOf(id, d.slice(0, 8) + "01"); if (isWorkDay(mo, d)) return d; }
    return iso(addDays(TODAY, 1));
  }
  // V183 · one line: rest today · next work day · a button to work today (that day's appointments show in the calendar and as tasks that morning)
  function restBoxHome(id) {
    const d = nextWorkDay(id);
    return '<div class="rest-box rest-1"><span>🏖️ <b>วันนี้วันหยุดของคุณ</b> · <span class="nw">วันทำงานถัดไป ' + thDate(d, { weekday: "short", day: "numeric", month: "short" }) + "</span></span>" +
      '<button class="btn sm" type="button" data-act="workToday">วันนี้ทำงาน</button></div>';
  }
  function cmtStrip(ids) {
    if (ids.length !== 1 || !S.plans[ids[0]]) return "";
    const id = ids[0], g = dailyGoal(id);
    const calls = todayCalls(id), cDone = calls.filter((t) => t.status === "done").length, want = Math.min(dailyContacts(id), MAX_CALLS);
    const bits = [];
    let btn = "";
    if (g.dayOff && monthOf(id, MONTH0).status === "active") return "";
    else {
      if (g.items && g.items.length) bits.push("เป้าวันนี้: " + g.items.map((x) => x.label + " <b>" + x.done + "/" + x.goal + "</b>" + (x.done >= x.goal ? "" : "")).join(" · "));
      else if (g.items) bits.push("ทำครบตามแผนเดือนนี้แล้ว");
      else if (want) bits.push('<span class="nw">เป้าวันนี้: ติดต่อ <b>' + cDone + "/" + want + "</b> คน</span>");
      if (!g.items) { bits.push("ยังไม่ได้วางแผนเดือนนี้"); btn = '<button class="btn sm" type="button" data-act="startPlan">ไปวางแผน</button>'; }
      else btn = '<button class="btn sm ghost" type="button" data-act="openPlan">ดูแผน</button>';
    }
    // a running plan on a normal work day needs no card: today's tasks below are already built from it
    if (g.items && !g.dayOff && !reviewMonthFor(id)) return "";
    if (reviewMonthFor(id)) { bits.push("ถึงเวลาทบทวนแผนเดือนนี้"); btn = '<button class="btn sm" type="button" data-act="openReview">ทบทวนแผน</button>'; }
    // no plan this month yet: first time sets the yearly goal; after that the month's plan is already prepared
    // no plan sets this month: point to a plan that starts later, or invite one
    const gl = goalOf(id) || goalsOf(id).filter((x) => x.start > todayISO).sort((a, b) => a.start < b.start ? -1 : 1)[0], ended = null;
    if (!g.items && !g.dayOff && !reviewMonthFor(id)) {
      const btn = (l) => '<button class="btn sm primary" type="button" data-act="startPlan">' + l + "</button>";
      if (gl && !gl.used) return tkCard("planner", "meet", "ดูแผนที่ระบบแนะนำ", "ตั้งเป้าหมาย " + esc(gl.name) + " แล้ว · กด \"ใช้แผนนี้\" เพื่อเริ่ม", btn("ดูแผน"), "");
      if (gl && gl.start > todayISO) return tkCard("planner", "meet", esc(gl.name), "เริ่ม " + thDate(gl.start, { day: "numeric", month: "long" }) + " · ระบบเตรียมแผนไว้แล้ว", btn("ดูแผน"), "");
      if (ended) return tkCard("planner", "meet", "จบเป้าหมาย " + esc(ended.name) + " · ตั้งเป้าหมายใหม่", "ได้ " + baht(ended.actual) + " จากเป้า " + baht(ended.target) + " (" + pct(ended.actual, ended.target) + "%)", btn("ตั้งเป้าหมาย"), "");
      return tkCard("planner", "meet", "คำนวณแผนงาน", "ตั้งเป้าหมายระบบช่วยคิดแผนและแบ่งเป็นรายเดือนให้", btn("ไปวางแผน"), "");
    }
    const title = g.dayOff ? "วันนี้เป็นวันพักตามแผน" : reviewMonthFor(id) ? "ทบทวนแผนเดือนนี้" : "เป้าวันนี้ตามแผน";
    const detail = bits.filter((x) => x !== title && x !== "ถึงเวลาทบทวนแผนเดือนนี้" && x !== "ยังไม่ได้วางแผนเดือนนี้" && x !== "วันนี้เป็นวันพักตามแผน").join(" · ") || "ระบบไม่จัดรายชื่อให้ติดต่อวันนี้";
    return tkCard("planner", "meet", title, detail, btn.replace('btn sm ghost"', 'btn sm primary"').replace('class="btn sm"', 'class="btn sm primary"'), "");
  }
  function stat(label, v, unit) { return '<div class="stat"><div class="stat-label">' + label + '</div><div class="stat-value">' + v + " <small>" + unit + "</small></div></div>"; }
  function personRow(p) {
    return '<div class="row">' + avatar(p) + '<button type="button" class="linkbtn" data-act="detail" data-id="' + p.id + '"><div class="r-name">' + esc(pName(p)) + '</div><div class="r-sub">' + (multi() ? esc(agentName(p.agentId)) + " · " : "") + (p.last ? "ติดต่อล่าสุด " + thDate(p.last) : "ยังไม่เคยติดต่อ") + '</div></button>' + (p.listed ? '<span class="chip plain">รอติดต่อ</span>' : '<span class="chip ' + p.temp + '">' + TEMPS[p.temp] + "</span>") + "</div>";
  }
  function tkCard(icon, cls, title, detail, btn, state) {
    return '<div class="tk-card' + (state ? " " + state : "") + '"><div class="tk-ico k-' + cls + '">' + ico(icon) + '</div><div class="tk-card-body"><div class="tk-card-title">' + title + '</div><div class="tk-card-detail">' + detail + "</div></div>" + btn + "</div>";
  }
  function taskRow(t) {
    const st = taskState(t), k = taskInfo(t), p = t.prospectId && findP(t.prospectId);
    if (t.kind === "add") {
      const btnA = st === "done" ? '<button class="btn sm ghost" type="button" data-view="prospects">ดูรายชื่อ</button>' : '<button class="btn sm primary" type="button" data-act="doTask" data-id="' + t.id + '">' + k.action + "</button>";
      return tkCard(k.icon, k.cls, esc(say(t.title)), (st === "done" ? '<span class="chip ok">สำเร็จแล้ว</span> ' : (st === "overdue" ? '<span class="tk-late">เลยกำหนด</span> · ' : "") + '<span class="nw">เป้าหมาย ' + t.target + ' ราย</span> · ') + '<span class="nw">เพิ่มแล้ว <b>' + (t.progress || 0) + "/" + t.target + "</b> ราย</span>", btnA, st);
    }
    const when = t.date < todayISO ? (t.date === iso(addDays(TODAY, -1)) ? "เมื่อวาน" : thDate(t.date)) + (t.time ? " " + t.time + " น." : "") : t.time ? t.time + " น." : "";
    const m = t.time && t.date === todayISO ? minsUntil(t.time) : null;
    const soon = (st === "todo" || st === "doing") && m != null && m <= 60 ? '<span class="tk-soon">อีก ' + m + " นาที</span>" : "";
    // a finished task only says it is done; the details of the result live on the person's page
    const note = st === "done" ? "" : t.kind === "add" ? "เพิ่มแล้ว " + (t.progress || 0) + "/" + t.target + " ราย" : t.result ? t.result : "";
    const title = p ? '<button type="button" class="linkbtn tk-title" data-act="detail" data-id="' + p.id + '" title="' + esc(say(t.sub)) + '">' + esc(pName(p)) + "</button>" : '<span class="tk-title">' + esc(say(t.title)) + "</span>";
    const btn = st === "done" ? (p ? '<button class="btn sm ghost" type="button" data-act="detail" data-id="' + p.id + '">ดูข้อมูล</button>' : '<button class="btn sm ghost" type="button" data-view="prospects">ดูรายชื่อ</button>') : '<button class="btn sm primary" type="button" data-act="doTask" data-id="' + t.id + '">' + k.action + "</button>";
    return '<div class="tk ' + st + '"><div class="tk-ico k-' + k.cls + '" title="' + k.label + '">' + ico(k.icon) + '</div><div class="tk-body"><div class="tk-line">' + title + "</div>" +
      '<div class="tk-meta">' + (st === "done" ? '<span class="chip ok">' + ico("check") + "สำเร็จแล้ว</span>" : when ? '<span class="tk-time">' + when + "</span>" : "") + "<span>" + (t.kind === "collect" && t.sub ? esc(say(t.sub)) : k.label) + "</span>" + (st === "overdue" ? '<span class="tk-late">เลยกำหนด</span>' : "") + soon /* V229 · the light-blue reason badge is no longer shown on today's cards (t.reason is still kept and used) */ + (note ? "<span>· " + esc(say(note)) + "</span>" : "") + (multi() ? "<span>· " + esc(agentName(t.agentId)) + "</span>" : "") + "</div></div>" + btn + "</div>";
  }


