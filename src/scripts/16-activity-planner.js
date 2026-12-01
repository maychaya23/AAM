  /* ---------- Activity Planner: goal → recommended activities → monthly plan; UM sees plans automatically ---------- */
  // V190 · who owns the plan being edited: an agent's own scope; a UM or TM always edits only their own plan
  function planOwnerId() { return S.role === "manager" || S.role === "tm" ? me().id : scope()[0]; }
  // whose plans this user may open (read-only), from the real organisation, not the role name alone
  function planPeople() {
    const u = me();
    if (S.role === "manager") return AGENTS.filter((a) => a.role === "agent" && a.um === u.id).map((a) => a.id);
    if (S.role === "tm") return USERS.filter((x) => (x.role === "manager" && x.tm === u.id) || (x.role === "tm" && x.tm === u.id)).map((x) => x.id);
    if (S.role === "admin") return PLANNERS.map((x) => x.id);
    return [];
  }
  const canViewPlan = (id) => id === me().id || planPeople().includes(id);
  // TMs inside a node of the organisation (their own plans show next to the agents and UMs)
  function tmIdsIn(node) {
    if (!node || node === "all") return USERS.filter((u) => u.role === "tm").map((u) => u.id);
    if (/^(area|team):/.test(node)) return tmsIn(node.slice(5)).map((u) => u.id);
    if (node.startsWith("tm:")) return [node.slice(3)];
    return [];
  }
  let pPerson = null, pDetail = null;
  // V195 · "ดูแผน" opens the person's plan as its own page (read-only); "‹ กลับ" returns to the same list, filter and scroll
  function planDetailPage(id) {
    const u = userById(id), g = planLead(id);
    const who = u.role === "agent" ? esc(nodeName("um:" + umOf(u))) : u.role === "manager" ? "UM · " + esc(u.position || "") : "TM";
    const cheer = cheerFoot(id);
    return '<div class="pt-page">' +
      '<div class="pt-who"><div><b>' + esc(staffName(u)) + '</b><span class="muted">' + TEAMS[u.team] + " · " + who + " · ดูได้อย่างเดียว</span></div></div></div>" +
      (g ? planReadOnly(id, g, cheer) : "");
  }

  const OWN_BACK = '<button type="button" class="btn ghost sm mp-back page-back" data-gact="back">‹ แผนงานของฉัน</button>';
  function ownBack(id) { return !gStep && gView && goalsOf(id).some((x) => x.id === gView) ? OWN_BACK : ""; }
  function vPlanner() {
    if (pDetail && S.role !== "agent" && canViewPlan(pDetail.id) && planLead(pDetail.id)) return '<button type="button" class="btn ghost sm pt-back page-back" data-pact="detailBack">‹ กลับ</button>' + head("รายละเอียดแผนงาน", "") + planDetailPage(pDetail.id);
    pDetail = null;
    const role = S.role, wd = (id) => { const pl = S.plans[id], days = (pl && pl.defaultDays) || DEF_DAYS; return WD_BTN(days); }; // V315 · the work-day button stays in the page head on the plan form too
    if (role === "manager" || role === "tm") {
      const who = role === "manager" ? "ตัวแทนในทีม" : " UM ในสายงาน";
      if (!myTab()) {
        const vn = viewNode(), ppl = planPeople();
        if (!isGroup(vn)) {
          if (ppl.includes(vn)) { pPerson = vn; return head("แผนงานรายบุคคลของ" + who + " · ดูได้อย่างเดียว", "") + plannerPerson(true); }
          return head("ภาพรวมแผนงานของ" + who + " · ดูได้อย่างเดียว", "") + '<section class="panel"><p class="muted" style="margin:0">แผนงานของตัวแทนรายคนดูได้ที่ UM ของทีม · เลือก ทีม UM ในช่อง “ดูข้อมูลของ” เพื่อดูแผนของ UM</p></section>';
        }
        const inNode = nodeAgents(vn).map((a) => a.id).concat(tmIdsIn(vn));
        return head("ภาพรวมแผนงานของ" + who + " · ดูได้อย่างเดียว", "") + plannerMonitor(vn === rootNode() ? ppl : ppl.filter((id) => inNode.includes(id)), true);
      }
      const id = me().id;
      return ownBack(id) + (ownBack(id) ? "" : head("", wd(id))) + cheerBanner(id) + plannerOwn(id); // V296 · an open plan has its own page head
    }
    const ids = scope();
    if (role === "admin") return head("", "") + planOverview(ids.concat(tmIdsIn(viewNode()))); // V296 · ดูแผนงาน
    if (role !== "agent") return head("ดูแผนงานและความคืบหน้าของบุคลากรในสังกัด · ดูได้อย่างเดียว", "") + plannerMonitor(ids.concat(tmIdsIn(viewNode())));
    // V315 · the agent's empty first page opens straight on its card; the plan form and the plans keep the page head with "ตั้งค่าวันทำงาน" on the right
    phOff = !gStep && !gView && !goalsOf(ids[0]).some((x) => planYear(x) >= TODAY.getFullYear());
    const ph = ownBack(ids[0]) ? "" : head("", wd(ids[0])); phOff = false;
    return ownBack(ids[0]) + ph + cheerBanner(ids[0]) + plannerOwn(ids[0]);
  }
  // V316 · one "ตั้งค่า" button in the planner's page head opens two choices: work days and the formula
  const WD_BTN = (days) => '<button class="btn ghost wd-btn" type="button" data-act="planSet" aria-label="ตั้งค่าแผนงาน · วันทำงาน ' + daysLabel(days) + ' และสูตรคำนวณ"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg><b>ตั้งค่า</b></button>';
  document.addEventListener("click", (e) => { if (e.target.closest("[data-pawd]")) dlgWorkDays(planOwnerId()); });
  function dlgPlanSet(id) {
    const pl = S.plans[id] || {}, rt = pl.rates || aamRates(id), row = (attr, ic, t, sub) => '<button type="button" class="pa-mi" ' + attr + '><span class="pa-mic">' + ic + "</span><span><b>" + t + "</b><small>" + sub + '</small></span><span aria-hidden="true">›</span></button>';
    openDialog("ตั้งค่าแผนงาน", '<div class="pa-menu">' + row("data-pawd", ico("cal"), "วันทำงาน", daysLabel(pl.defaultDays || DEF_DAYS) + " · ทำงาน " + (pl.defaultDays || DEF_DAYS).filter(Boolean).length + " วัน") +
      row("data-gset", '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h4M8 16h2M12 16h4"/></svg>', "ปรับสูตรคำนวณ", "เสนอ 100 ครั้ง ปิดได้ " + rt.close + " ราย" + (pl.avgFyc ? " · " + baht(pl.avgFyc) + " ต่อกรมธรรม์" : "")) + "</div>", null);
  }
  // "รายบุคคล": pick one person, see their plan exactly as they do, read-only
  function plannerPerson(noPick) {
    const ppl = planPeople(); if (!ppl.length) return '<section class="panel"><p class="muted" style="margin:0">ยังไม่มีบุคลากรในสังกัด</p></section>';
    if (!ppl.includes(pPerson)) pPerson = ppl[0];
    const g = planLead(pPerson), u = userById(pPerson);
    const pick = '<div class="field pp-pick"><label for="pPersonSel">เลือกบุคคล</label><select id="pPersonSel">' + ppl.map((id) => { const x = userById(id), lg = planLead(id); return '<option value="' + id + '"' + (id === pPerson ? " selected" : "") + ">" + esc(x.name) + (x.role === "manager" ? " (UM)" : x.role === "tm" ? " (TM)" : "") + (lg ? " · " + esc(lg.name) : " · ยังไม่มีแผน") + "</option>"; }).join("") + "</select></div>";
    const cheer = ""; // V191 · cheer right where the UM looks at one person
    if (noPick) return g ? planReadOnly(pPerson, g, cheerFoot(pPerson)) : '<section class="panel"><p class="lead" style="margin:0">' + esc(staffName(u)) + " ยังไม่มีแผนงานในปีนี้</p></section>";
    return '<section class="panel">' + pick + '<div class="pp-row"><p class="muted" style="margin:0;font-size:15.5px">' + TEAMS[u.team] + (u.role === "agent" ? " · " + esc(nodeName("um:" + umOf(u))) : "") + "</p>" + cheer + "</div></section>" +
      (g ? planReadOnly(pPerson, g, cheerFoot(pPerson)) : '<section class="panel"><p class="lead" style="margin:0">' + esc(staffName(u)) + " ยังไม่มีแผนงานในปีนี้</p></section>");
  }
  function planReadOnly(id, g, foot) {
    const others = goalsOf(id).filter((x) => planYear(x) === TODAY.getFullYear() && x.id !== g.id);
    return planTrack(id, g, true, foot) +
      (others.length ? '<div class="pt-page"><section class="panel"><div class="lbl muted" style="font-size:15px;margin:0 0 8px">แผนอื่นของปีนี้</div><ul class="pt-others">' + others.map((x) => { const [tn, lb, ac] = planStatus(id, x); return "<li><b>" + esc(x.name) + '</b> <span class="chip ' + tn + '">' + lb + '</span><br><span class="muted">' + thDate(x.start, { day: "numeric", month: "short" }) + " – " + thDate(x.end, { day: "numeric", month: "short" }) + " · เป้า " + baht(x.target) + " · ทำได้ " + (x.target ? pct(ac, x.target) : 0) + "%</span></li>"; }).join("") + "</ul></section></div>" : "");
  }
  // V178 · work days of the week: one setting for this user across AAM (plans, daily tasks, months); the past is not changed
  let wdDraft = null;
  function dlgWorkDays(id) {
    const pl = S.plans[id]; wdDraft = ((pl && pl.defaultDays) || DEF_DAYS).slice();
    const draw = () => '<div class="pseg days wd-chips" role="group" aria-label="วันทำงาน">' + DAY_TH.map((x, i) => '<button type="button" data-wdd="' + i + '" aria-pressed="' + wdDraft[i] + '">' + x + "</button>").join("") + '</div><p class="muted" id="wdSum" style="margin:8px 0 0">' + daysLabel(wdDraft) + " · ทำงาน " + wdDraft.filter(Boolean).length + " วัน</p>";
    openDialog("วันทำงาน", '<p class="dlg-sub">ใช้คำนวณภารกิจรายวันและแผนทุกแผน · ปรับเฉพาะตั้งแต่วันนี้ ไม่เปลี่ยนผลงานที่ผ่านมาและเป้า FYP</p><div id="wdBody">' + draw() + "</div>", () => {
      if (!wdDraft.some(Boolean)) { toast("เลือกอย่างน้อย 1 วัน"); return false; }
      setWorkDays(id, wdDraft); toast("บันทึกวันทำงานแล้ว · ปรับกิจกรรมของแผนให้แล้ว");
    }, "บันทึก");
    dlgWorkDays.draw = draw;
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("#dlgForm [data-wdd]"); if (!b || !wdDraft) return; const i = +b.dataset.wdd; wdDraft[i] = !wdDraft[i]; $("#wdBody").innerHTML = dlgWorkDays.draw(); });
  function setWorkDays(id, days) {
    const pl = S.plans[id]; if (!pl) return;
    pl.defaultDays = days.slice();
    Object.keys(pl.months || {}).filter((mk) => mk >= MONTH0).forEach((mk) => { const mo = pl.months[mk]; mo.days = days.slice(); if (mo.status === "active") mo.history.push({ at: stamp(), text: "ปรับวันทำงานเป็น " + DAY_TH.filter((_, i) => days[i]).join(" ") }); });
    applyAll(id); topUpCalls(id);
  }
  // the last 90 days of the year: keep every step of the sales path moving at the same time
  const daysToYearEnd = () => Math.round((new Date(TODAY.getFullYear(), 11, 31) - new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate())) / 86400000) + 1;
  // the company's performance year is the calendar year: four phases, each with its own focus
  const PHASES = [
    { t: "ตั้งต้น", m: "ม.ค.–มี.ค.", focus: "ตั้งเป้าทั้งปี และเติมรายชื่อให้พร้อม" },
    { t: "ขยาย", m: "เม.ย.–มิ.ย.", focus: "หารายชื่อจากคนรอบตัว และขอรายชื่อแนะนำ" },
    { t: "เติม Pipeline", m: "ก.ค.–ก.ย.", focus: "สร้างผู้มุ่งหวังให้พอปิดการขายปลายปี" },
    { t: "90 วันสุดท้าย", m: "ต.ค.–ธ.ค.", focus: "เดินทุกขั้นไปพร้อมกัน และชวนคุยเรื่องลดหย่อนภาษี" }
  ];
  const phaseNo = () => Math.floor(TODAY.getMonth() / 3);
  function yearTime() {
    const y = TODAY.getFullYear(), total = Math.round((new Date(y + 1, 0, 1) - new Date(y, 0, 1)) / 86400000), left = daysToYearEnd();
    return { total, left, p: Math.round((total - left + 1) / total * 100) };
  }
  // one gentle nudge at a time on the home page, tied to the time of year; each shows until tapped once
  const SEASONS = [
    { k: "pre90", from: "09-15", to: "09-30", t: "อีก 90 วันสิ้นปี", d: "ผู้มุ่งหวังพอสำหรับปิดการขายปลายปีหรือยัง ลองเติมไว้ตอนนี้", btn: "ดูเส้นทาง", go: "prospects" },
    { k: "half", from: "06-15", to: "06-30", t: "ทบทวนครึ่งปี", d: "ผ่านมาครึ่งปีแล้ว ดูแผนและผลงานของคุณสักครู่", btn: "ดูแผน", go: "planner" },
    { k: "school", from: "05-01", to: "05-31", t: "ช่วงเปิดเทอม", d: "พ่อแม่หลายคนกำลังคิดเรื่องเงินการศึกษาลูก ลองชวนคุยเรื่องสะสมทรัพย์", btn: "ดูรายชื่อ", go: "prospects" },
    { k: "songkran", from: "04-01", to: "04-20", t: "สงกรานต์ เจอญาติและเพื่อน", d: "โอกาสดีที่จะเพิ่มรายชื่อ และขอรายชื่อแนะนำจากลูกค้าเดิม", btn: "ไปหน้ารายชื่อ", go: "prospects" } // V349 · was the old referral script,
  ];
  // Admin settings: which nudges are on, and company campaigns shown to every agent during their dates
  const cfg = () => S.cfg || (S.cfg = { off: {}, campaigns: [] });
  if (S.cfg) S.cfg.campaigns = S.cfg.campaigns.filter((c) => c.id !== "cp1");
  const isOn = (k) => !cfg().off[k];
  function seasonNow(id) {
    const md = todayISO.slice(5), seen = ((S.seen || {})[id]) || {};
    return SEASONS.find((x) => isOn("s:" + x.k) && md >= x.from && md <= x.to && !seen[x.k + ":" + TODAY.getFullYear()]);
  }
  const campaignsNow = () => cfg().campaigns.filter((c) => c.from <= todayISO && c.to >= todayISO);
  function campaignNow(id) { const seen = ((S.seen || {})[id]) || {}; return campaignsNow().find((c) => !seen["camp:" + c.id]); }
  // V297 · birthdays today: one bar on top of today's tasks (never hidden) · first letters, "ส่งแล้ว x จาก N", one button → the birthday page
  // counts as one task; green "อวยพรวันเกิดครบแล้ว" once every name is confirmed sent (only by the agent's own "ส่งแล้ว")
  function bdayStrip(ids) {
    if (ids.length !== 1 || ids[0] !== (S.role === "agent" ? "a1" : me().id)) return "";
    const today = bdToday(ids[0]);
    if (!today.length) return "";
    const sent = today.filter(bdSent).length, n = today.length, all = sent === n;
    // V370 · no separate button: the whole bar opens อวยพรวันเกิดวันนี้ · a face opens that person's card (one already sent opens the list)
    const avs = today.slice(0, 5).map((p, i) => '<button type="button" class="bd-avb" data-act="bdayOne" data-id="' + p.id + '" aria-label="ส่งการ์ดให้' + esc(pName(p)) + (bdSent(p) ? " (ส่งแล้ว)" : "") + '">' + bdAv(p, i, "sm") + "</button>").join("") + (n > 5 ? '<span class="bd-av sm more">+' + (n - 5) + "</span>" : "");
    if (all) return '<div class="bd-bar ok"><span class="bd-gi ok" aria-hidden="true">' + ico("check") + '</span><div class="bd-tx"><b>อวยพรวันเกิดครบแล้ว</b><small>ส่งครบ ' + n + " จาก " + n + ' คน · บันทึกลงประวัติแล้ว</small></div><button type="button" class="linkbtn bd-see" data-act="bdayPage">ดู</button></div>';
    return '<div class="bd-wrap"><div class="bd-bar bd-tap"><button type="button" class="bd-hit" data-act="bdayPage" aria-label="วันเกิดวันนี้ ' + n + " คน · ส่งแล้ว " + sent + " จาก " + n + ' · ส่งการ์ดอวยพร"></button>' +
      '<span class="bd-gi" aria-hidden="true">' + BD_GIFT + '</span><div class="bd-tx"><b>วันเกิดวันนี้ ' + n + ' คน</b><div class="bd-avs">' + avs + '</div><small>ส่งแล้ว ' + sent + " จาก " + n + ' · <span class="bd-cta">ส่งการ์ดอวยพร</span></small></div>' +
      '<span class="bd-chev" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></span></div></div>';
  }
  function seasonCard(ids) {
    if (ids.length !== 1 || ids[0] !== (S.role === "agent" ? "a1" : me().id)) return "";
    const pc = paceCard(ids[0]);
    if (pc) return tkCard("planner", "follow", pc.t, pc.d, '<button class="btn sm primary" type="button" data-act="pace" data-key="' + pc.key + '">' + pc.btn + "</button>", "");
    const cp = campaignNow(ids[0]);
    if (cp) return tkCard("board", "present", esc(cp.name), esc(cp.msg || "แคมเปญของบริษัท") + ' <span class="nw">· ถึง ' + thDate(cp.to) + "</span>", '<button class="btn sm primary" type="button" data-act="campOk" data-key="' + cp.id + '">รับทราบ</button>', "");
    const x = seasonNow(ids[0]); if (!x) return "";
    return tkCard("cal", "follow", x.t, x.d, '<button class="btn sm primary" type="button" data-act="season" data-key="' + x.k + '">' + x.btn + "</button>", "");
  }
  // year pace: FYP of the yearly goal against the share of the year gone; within 5 points counts as on pace
  const PACE_GAP = 5;
  // time used of the goal's period (or the calendar year without a goal)
  function goalTime(id) {
    const g = goalOf(id); if (!g) return yearTime();
    const total = Math.max(1, daysBetween(g.start, g.end) + 1), left = todayISO > g.end ? 0 : daysBetween(todayISO < g.start ? g.start : todayISO, g.end) + 1;
    return { total, left, p: Math.round((total - left + 1) / total * 100) };
  }
  function yearPace(id) {
    const pl = S.plans && S.plans[id]; if (!pl) return null;
    const tg = tgt(pl), act = fycNow(id), yt = goalTime(id), g = goalOf(id);
    if (!tg) return { tg: 0, act, tp: yt.p, fp: 0, state: livePlans(id).some((x) => x.start > todayISO) ? "wait" : "none" }; // V187 · a plan that starts later is not "no plan"
    const fp = pct(act, tg);
    // with a plan in use: compare the part done since the plan started with the share of the plan's time gone
    if (g && g.used) {
      const base = goalHave(id, g, iso(addDays(parse(g.used), -1))), span = Math.max(1, daysBetween(g.used, g.end) + 1), gone = todayISO > g.end ? span : Math.max(0, daysBetween(g.used, todayISO));
      const tp = Math.round(gone * 100 / span), mp = tg > base ? Math.round((act - base) * 100 / (tg - base)) : 100;
      return { tg, act, tp, fp, state: act >= tg ? "done" : mp + PACE_GAP >= tp ? "on" : "behind" };
    }
    return { tg, act, tp: yt.p, fp, state: act >= tg ? "done" : fp + PACE_GAP >= yt.p ? "on" : "behind" };
  }
  // what it takes from now: remaining FYP → meetings per week, with this agent's own rates
  function weeklyNeed(id) {
    const pl = S.plans[id], y = yearPace(id), rt = pl.rates || aamRates(id), left = Math.max(1, goalTime(id).left);
    const closes = Math.ceil(Math.max(0, y.tg - y.act) / pl.avgFyc), presents = Math.ceil(closes / (rt.close / 100)), appts = Math.ceil(presents / (rt.present / 100));
    const now = Math.round(S.events.filter((e) => e.agentId === id && e.prospectId && e.date >= iso(addDays(TODAY, -27)) && e.date <= todayISO).length / 4);
    return { need: Math.max(1, Math.ceil(appts / Math.ceil(left / 7))), now };
  }
  // the last 14 days of each quarter (or the demo switch): one look at the year pace
  const quarterEnd = () => iso(new Date(TODAY.getFullYear(), (phaseNo() + 1) * 3, 0));
  const inQuarterEnd = () => S.demoQuarter || daysBetween(todayISO, quarterEnd()) <= 13;
  function paceCard(id) {
    const key = "pace:" + TODAY.getFullYear() + ":" + phaseNo(), seen = ((S.seen || {})[id]) || {};
    if (!isOn("pace") || !inQuarterEnd() || seen[key]) return null;
    const y = yearPace(id); if (!y || y.state === "wait") return null;
    const q = "สิ้นไตรมาส " + (phaseNo() + 1);
    if (y.state === "none") return { key, t: q + " · ตั้งแผนงานไว้ดูจังหวะ", d: "ตั้งเป้า FYP ของแผน ระบบจะบอกให้ว่าเดินทันเวลาหรือไม่", btn: "ตั้งเป้า" };
    if (y.state === "done") return { key, t: q + " · ถึงเป้าหมายแล้ว", d: "ผลงาน " + baht(y.act) + " จากเป้า " + baht(y.tg) + " · ตั้งเป้าใหม่ให้ท้าทายขึ้นได้", btn: "ดูแผน" };
    if (y.state === "on") return { key, t: q + " · เดินตามจังหวะ เยี่ยมมาก", d: "ผลงาน " + y.fp + "% ของเป้าหมาย · รักษาจังหวะนี้ไว้", btn: "ดูแผน" };
    // one small step at a time: at most 2 more meetings a week than now, the full numbers stay in the planner
    const w = weeklyNeed(id), add = Math.max(1, Math.min(2, w.need - w.now));
    return { key, t: q + " · ไตรมาสหน้าลองเพิ่มนัดพบ", d: "ผลงาน " + y.fp + "% ของเป้าหมาย · ลองเพิ่มนัดพบอีก " + add + " นัดต่อสัปดาห์" + (w.now ? " (ตอนนี้ราว " + w.now + " นัด)" : ""), btn: "ดูกิจกรรม" };
  }
  // reached the yearly goal: celebrate once, then invite a new goal
  function maybeYearDone(id) {
    const y = yearPace(id); if (!y || y.state !== "done") return;
    if (!isOn("yeardone")) return;
    const key = (goalOf(id) || {}).id || String(TODAY.getFullYear()); S.yearDone = S.yearDone || {};
    if (S.yearDone[id] === key) return;
    S.badges = S.badges || {}; const b = S.badges[id] || (S.badges[id] = { shown: [], popupDay: "", quests: [] });
    if (b.popupDay === todayISO) return;
    S.yearDone[id] = key; b.popupDay = todayISO; save();
    setTimeout(() => celebrate({ medal: rwSvg("medal"), title: 'ถึงเป้าหมายแล้ว!', sub: "ผลงาน FYP <b>" + baht(y.act) + "</b> จากเป้า " + baht(y.tg), quote: "อยากไปต่อไหม ตั้งเป้าใหม่ให้ท้าทายขึ้นอีกนิด",
      prog: { p: 100, text: esc((goalOf(id) || {}).name || "") + " · เหลืออีก " + goalTime(id).left + " วัน" }, cta: "ดูแผนงานของฉัน", id, onGo: () => { gStep = null; gDraft = null; gView = null; go("planner"); } }), 60);
  }
  // a popup once at the start of each phase, for agents past the first steps; never on a day that already had one
  function maybeSeasonPop(id) {
    if (!S.plans[id] || !S.plans[id].firstStart) return; // only once the agent has started using a plan
    const key = TODAY.getFullYear() + ":" + phaseNo(); S.seasonPop = S.seasonPop || {};
    if (S.seasonPop[id] === key || !isOn("phasepop")) return;
    S.badges = S.badges || {}; const b = S.badges[id] || (S.badges[id] = { shown: [], popupDay: "", quests: [] });
    if (b.popupDay === todayISO) return;
    S.seasonPop[id] = key; b.popupDay = todayISO; save();
    const q = phaseNo(), ph = PHASES[q], yt = yearTime();
    setTimeout(() => celebrate({ medal: q + 1, title: '<span class="nw">เริ่มช่วงที่ ' + (q + 1) + ' ของปี</span> <span class="nw">· ' + ph.t + "</span>", sub: "ปีผลงาน " + thYear + " เหลืออีก <b>" + yt.left + " วัน</b>", quote: "<b>ช่วงนี้เน้น:</b> " + ph.focus, noConfetti: true,
      cta: "ดูแผนปีนี้", id, onGo: () => go("planner") }), 60);
  }
  // "set once, look every day": no plan yet → 2 short steps; a running plan → this month's progress and one "ปรับแผน" button
  // folded boxes stay open across redraws (tapping a rest day redraws the page)
  const openBoxes = {};
  /* ---------- Smart Activity Planner: set one goal → the system works backwards → monthly activities ---------- */
  // gStep "form": the plan form (new or edit) · gCalc: results shown · gView: the plan opened from "แผนงานของฉัน"
  let gStep = null, gDraft = null, gCalc = false, gView = null;
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-gset]"); if (!b) return; readGoalForm(); dlgPlanSettings(planOwnerId()); }); // V213 · straight to the settings window
  function newDraft(id) {
    const y = TODAY.getFullYear();
    // a new plan runs from today to the end of this quarter (campaigns are mostly quarterly) and never past 31 Dec
    const qEnd = iso(new Date(y, Math.floor(TODAY.getMonth() / 3) * 3 + 3, 0));
    return { kind: "own", name: "", target: 0, start: todayISO, end: qEnd, fypMode: "own", fypOwn: 0 };
  }
  // work days between two days, month by month, using the agent's work days and rest days
  function wdBetween(id, a, b) {
    if (!a || !b || a > b) return 0; const pl = S.plans[id]; let n = 0;
    for (let m = parse(a.slice(0, 8) + "01"); iso(m) <= b; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
      const mk = iso(m), mo = monthOf(id, mk); if (mo.status !== "active") mo.days = (pl.defaultDays || DEF_DAYS).slice();
      n += workDaysBetween(mo, a > mk ? a : mk, monthEnd(mk) < b ? monthEnd(mk) : b);
    }
    return n;
  }
  // FYP still to make → policies → presentations → meetings → contacts (rates between 1 and 100 %, FYP per policy above 0)
  function chainOf(id, fyp) {
    const pl = S.plans[id], rt = pl.rates || aamRates(id), avg = Math.max(1, pl.avgFyc || AVG_FYP), r = (x) => Math.min(100, Math.max(1, +x || 1)) / 100;
    const closes = fyp > 0 ? Math.ceil(fyp / avg) : 0, presents = Math.ceil(closes / r(rt.close)), appts = Math.ceil(presents / r(rt.present));
    return { closes, presents, appts, contacts: Math.ceil(appts / r(rt.appt)) };
  }
  function chainFrac(id, fyp) { const pl = S.plans[id], rt = pl.rates || aamRates(id), avg = Math.max(1, pl.avgFyc || AVG_FYP), r = (x) => Math.min(100, Math.max(1, +x || 1)) / 100, closes = Math.max(0, fyp) / avg, presents = closes / r(rt.close), appts = presents / r(rt.present); return { closes, presents, appts, contacts: appts / r(rt.appt) }; }
  // one schedule for a set of plans: per month, the FYP and the activities needed so every plan reaches its target on time
  function planSchedule(id, plans, cur) {
    const live = plans.filter((g) => g && g.end >= todayISO && (g.target || 0) > 0);
    if (!live.length) return [];
    const ramps = live.map((g) => { const st = todayISO > g.start ? todayISO : g.start; return { g, st, tot: wdBetween(id, st, g.end), need: Math.max(0, g.target - goalHave(id, g)) }; });
    const at = (r, t) => (t < r.st ? 0 : t >= r.g.end || !r.tot ? r.need : r.need * wdBetween(id, r.st, t) / r.tot);
    const first = ramps.reduce((a, r) => (r.st < a ? r.st : a), "9999"), last = ramps.reduce((a, r) => (r.g.end > a ? r.g.end : a), "");
    const out = []; let prevF = 0, prevC = chainOf(id, 0);
    for (let m = parse(first.slice(0, 8) + "01"); iso(m) <= last; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
      const mk = iso(m), to = monthEnd(mk) < last ? monthEnd(mk) : last;
      const act = ramps.filter((r) => r.st <= to && r.g.end >= mk); if (!act.length) continue;
      const from = act.reduce((a, r) => { const s0 = r.st > mk ? r.st : mk; return s0 < a ? s0 : a; }, "9999");
      let F = 0, bind = act[0]; ramps.forEach((r) => { const v = at(r, to); if (v > F) { F = v; } }); act.forEach((r) => { if (at(r, to) >= at(bind, to)) bind = r; });
      // whole numbers that add up: months in between round the running total; the last month closes on the plan's own totals
      F = Math.round(F); const fr = chainFrac(id, F), isLast = to >= last, C0 = isLast ? chainOf(id, F) : { closes: Math.round(fr.closes), presents: Math.round(fr.presents), appts: Math.round(fr.appts), contacts: Math.round(fr.contacts) };
      const C = {}; ["closes", "presents", "appts", "contacts"].forEach((k) => { C[k] = Math.max(prevC[k], C0[k]); }); const wd = wdBetween(id, from, to);
      out.push({ mk, from, to, wd, fyp: Math.max(0, F - prevF), closes: C.closes - prevC.closes, presents: C.presents - prevC.presents, appts: C.appts - prevC.appts, contacts: C.contacts - prevC.contacts, newp: NAMES_DAY * wd, gid: bind.g.id });
      prevF = F; prevC = C;
    }
    return out;
  }
  function livePlans(id, y) { return goalsOf(id).filter((g) => !g.cancelled && g.end >= todayISO && planYear(g) === (y || TODAY.getFullYear())); }
  // one plan on its own (what the plan page shows): same rules, only this plan
  function goalPlan(id, g) {
    const pl = S.plans[id], rt = pl.rates || aamRates(id), avg = pl.avgFyc || AVG_FYP, fn = fypNow(id), have = goalHave(id, g);
    const gap = Math.max(0, (g.target || 0) - have), months = planSchedule(id, [g], have), st = todayISO > g.start ? todayISO : g.start;
    const wd = wdBetween(id, st, g.end), total = chainOf(id, gap), perDay = wd ? Math.ceil(total.contacts / wd) : 0;
    return { have, gap, total, months, wd, perDay, level: !gap ? "done" : !wd ? "nowd" : perDay <= 6 ? "ok" : perDay <= 10 ? "tight" : "heavy", rt, avg, feed: fn };
  }
  // after a plan is saved, edited or cancelled, or the work days change: the shared schedule is worked out again from today.
  // Months already gone keep what they had; each plan also keeps its own month figures for its page.
  function applyAll(id) {
    const pl = S.plans[id], cur = fypNow(id).value || 0, live = livePlans(id).concat(livePlans(id, TODAY.getFullYear() + 1));
    live.forEach((g) => {
      const gp = goalPlan(id, g); g.months = g.months || {};
      Object.keys(g.months).forEach((mk) => { if (mk >= MONTH0) delete g.months[mk]; });
      gp.months.forEach((m) => { g.months[m.mk] = { fyp: m.fyp, contacts: m.contacts, appts: m.appts, presents: m.presents, closes: m.closes, newp: m.newp }; });
      if (!g.used && g.start <= todayISO) { g.base = goalHave(id, g); g.used = todayISO; }
      g.bal = MONTH0;
    });
    const sched = planSchedule(id, livePlans(id), cur).concat(planSchedule(id, livePlans(id, TODAY.getFullYear() + 1), 0)), pick = {};
    sched.forEach((m) => { pick[m.mk] = m; });
    const drive = {}; Object.keys(pl.drive || {}).forEach((mk) => { if (mk < MONTH0) drive[mk] = pl.drive[mk]; });
    Object.keys(pl.months || {}).filter((mk) => mk >= MONTH0 && !pick[mk]).forEach((mk) => { const mo = monthOf(id, mk); if (mo.status === "active" && mo.goalId) { mo.items = null; mo.status = "none"; mo.goalId = null; mo.fyp = 0; } });
    Object.keys(pick).forEach((mk) => {
      const m = pick[mk], g = goalsOf(id).find((x) => x.id === m.gid), mo = monthOf(id, mk);
      mo.items = { newp: m.newp, contacts: m.contacts, appts: m.appts, presents: m.presents, closes: m.closes }; mo.fyp = m.fyp;
      if (mo.status !== "active") { mo.status = "active"; mo.startedAt = stamp(); }
      if (mk === MONTH0 && !mo.startedOn) mo.startedOn = todayISO;
      mo.from = m.from; if (mo.goalId !== m.gid) mo.history.push({ at: stamp(), text: "ใช้แผน " + (g ? g.name : "") });
      mo.goalId = m.gid; drive[mk] = m.gid;
    });
    pl.drive = drive; if (live.length && !pl.firstStart) pl.firstStart = todayISO;
  }
  function ensureGoals() { Object.keys(S.plans || {}).forEach((id) => { const pl = S.plans[id], gs = goalsOf(id).filter((g) => !g.cancelled); if (gs.some((g) => g.end >= MONTH0 && g.bal !== MONTH0) || (gs.length && !pl.drive) || pl.v178 !== 1) { pl.v178 = 1; applyAll(id); } }); }
  // what each plan has made (FYP), and its status in a few words
  // V178 · five states: waiting to start, running, reached, ended below target, cancelled (the result counts FYP on the last day)
  function planStatus(id, g) {
    const act = goalHave(id, g), hit = g.target > 0 && act >= g.target;
    if (g.cancelled) return ["plain", "ยกเลิก", act];
    if (hit) return ["ok", "บรรลุเป้าหมาย", act];
    if (g.end < todayISO) return ["warm", "ครบกำหนด ไม่ถึงเป้าหมาย", act];
    if (g.start > todayISO) return ["info", "รอเริ่มแผน", act];
    return ["info", "กำลังดำเนินการ", act];
  }
  // the year as one figure: each month counts the biggest plan target that month, never the sum of overlapping plans
  function yearSum(id, y) {
    const gs = goalsOf(id).filter((g) => planYear(g) === y && !g.cancelled);
    // V281 · the plan with the biggest target this year, and what was sold inside that plan's period
    const top = gs.reduce((a, g) => (!a || (g.target || 0) > (a.target || 0) ? g : a), null);
    return { target: top ? top.target || 0 : 0, act: top && y === TODAY.getFullYear() ? goalHave(id, top) : 0, n: gs.length, top };
  }
  const LEVEL = { ok: ["ok", "แผนนี้ทำได้สบาย"], tight: ["", "ค่อนข้างแน่น"], done: ["ok", "ยอดขายในช่วงแผนถึงเป้าหมายแล้ว · ไม่ต้องเพิ่มกิจกรรม"], heavy: ["hot", "หนักเกินไปสำหรับช่วงเวลานี้"], nowd: ["hot", "ไม่มีวันทำงานเหลือในช่วงแผน · ปรับวันที่สิ้นสุดหรือวันทำงาน"] };
  const SEND_OFF = ["เป้าใหญ่สำเร็จได้ ด้วยการทำทีละวัน ระบบจะช่วยบอกว่าวันนี้ควรทำอะไร", "ทุกการติดต่อ คือก้าวที่ใกล้เป้าขึ้น", "เริ่มวันนี้ ดีกว่ารอวันที่พร้อม", "ค่อยๆ เดินทีละก้าว แล้วเป้าหมายจะใกล้เข้ามาเอง"];
  function goalSendOff(id, gx) {
    const g = gx || goalOf(id); if (!g) return;
    // today's one popup is this one; others wait for another day
    S.badges = S.badges || {}; (S.badges[id] = S.badges[id] || { shown: [], popupDay: "", quests: [] }).popupDay = todayISO;
    setTimeout(() => celebrate({ medal: rwSvg("star"), title: 'พร้อมลุยแล้ว! <span class="nw">' + esc(g.name) + "</span>", sub: "เป้า <b>" + baht(g.target) + "</b> · เหลืออีก " + (daysBetween(todayISO < g.start ? g.start : todayISO, g.end) + 1) + " วัน",
      quote: "<b>" + SEND_OFF[Math.floor(Math.random() * SEND_OFF.length)] + "</b>", cta: "เริ่มทำตามแผน", id, single: true, oneBtn: true,
      onGo: () => { gStep = null; gDraft = null; gView = g.id; go("planner"); window.scrollTo(0, 0); } }), 80);
  }
  // keep what was typed on screen 1 when a chip or button redraws the page
  function readGoalForm() {
    if (!gDraft) return; const n = $("#gName"), t = $("#gTarget"), e = $("#gEnd");
    if (n) gDraft.name = n.value.trim(); if (t) gDraft.target = +t.value.replace(/[^0-9]/g, "") || 0; if (e && e.value) gDraft.end = e.value;
    const st = $("#gStart"); if (st && st.value) gDraft.start = st.value;

    if (gDraft.kind === "own" && !gDraft.start) gDraft.start = todayISO;
  }
  function plannerOwn(id) {
    const g = gView && goalsOf(id).find((x) => x.id === gView);
    let body;
    if (gStep === "form" && gDraft) body = plWide() ? '<div class="pl-pair"><div class="pl-in">' + goalForm(id, false) + '</div><div class="pl-out">' + (gCalc ? goalForm(id, true) : plWait()) + "</div></div>" : goalForm(id, gCalc); // V362 · desktop: the inputs and the result side by side
    else if (g) body = planTrack(id, g);
    else { gView = null; const y = TODAY.getFullYear(); body = goalsOf(id).some((x) => planYear(x) >= y) ? yearCard(id) + monthCard(id) + myPlans(id) : planStart(id); }
    return (gStep || g ? "" : reviewCard(id)) + '<div class="home">' + body + "</div>";
  }
  // the year in one figure: FYP of all plans this year, nothing counted twice
  // V234 · "ประวัติการปรับแผน" of every plan this year sits at the top right of the year card (moved from the plan page)
  let yrHist = false;
  function yearCard(id) {
    const y = TODAY.getFullYear(), ys = yearSum(id, y), p = ys.target ? pct(ys.act, ys.target) : 0;
    const logs = goalsOf(id).filter((g) => planYear(g) >= y && (g.log || []).length).slice().reverse().flatMap((g) => g.log.slice().reverse().map((x) => ({ name: g.name, at: x.at, text: x.text })));
    if (!ys.n) return '<section class="panel yr-card"><p class="muted yr-note" style="margin:0">แผนของปีนี้จะนับรวมที่นี่</p></section>';
    return paGoal({ small: "ขายเพิ่มแล้ว ปี " + (y + 543), big: baht(ys.act), pct: p, l: p + "% ของเป้า " + baht(ys.target), r: ys.act >= ys.target ? "ถึงเป้าแล้ว" : "ขาดอีก " + baht(ys.target - ys.act) }) +
      '<details class="panel assume pa-fold" data-box="yrn"' + (openBoxes.yrn ? " open" : "") + "><summary>ที่มาของยอด" + (logs.length ? " · ประวัติการปรับแผน (" + logs.length + ")" : "") + CHEV + "</summary>" +
      '<p class="muted yr-note">ใช้แผน “' + esc(ys.top.name) + '” ที่มีเป้าสูงสุดของปีนี้ (ไม่นำหลายแผนมาบวกกัน) · นับเฉพาะ FYP ที่บริษัทบันทึกในช่วงของแผน · ' + fypSrc() + " " + baht(fypNow(id).value || 0) + " ใช้อ้างอิงเท่านั้น ไม่นำมาหักจากเป้า</p>" +
      (logs.length ? '<ul class="yr-hist">' + logs.map((x) => "<li><small>" + esc(x.at) + " · " + esc(x.name) + "</small>" + esc(x.text) + "</li>").join("") + "</ul>" : "") + "</details>";
  }
  // V167 · no plan yet: one box, one button (no year summary, no repeated "ยังไม่มีแผน")
  function planStart(id) {
    const full = false;
    return '<section class="panel plan-start"><div class="ps-ico">' + ico("planner") + "</div><h2>เริ่มวางแผนกันเลย!</h2>" +
      '<p class="lead">แค่บอกเป้าหมายที่อยากทำ ระบบจะช่วยคำนวณว่าต้องทำอะไรในแต่ละเดือน</p>' +
      '<button class="btn add-one ps-go" type="button" data-gact="new"' + (full ? " disabled" : "") + ">" + ico("plus") + "วางแผนงาน</button>" +
      "</section>";
  }
  // "แผนงานของฉัน": every plan made this year (and next year's, if any), newest first
  function myPlans(id) {
    const y = TODAY.getFullYear(), full = false;
    const all = goalsOf(id).filter((g) => planYear(g) >= y).sort((a, b) => (a.end < todayISO) - (b.end < todayISO) || (a.start < b.start ? 1 : -1));
    const card = (g) => {
      const [tone, label, act] = planStatus(id, g), p = g.target ? pct(act, g.target) : 0;
      return '<button type="button" class="mp-card' + (g.cancelled ? " off" : "") + '" data-gview="' + g.id + '"><div class="mp-top"><b class="mp-name">' + esc(g.name) + '</b><span class="chip ' + tone + '">' + label + "</span></div>" +
        '<div class="mp-goal">เป้าขายเพิ่ม <b>' + baht(g.target) + "</b> · ทำได้ <b>" + p + "%</b></div>" +
        '<div class="bar"><i style="width:' + Math.min(100, p) + '%"></i></div>' +
        '<div class="mp-foot"><span class="mp-when">' + thDate(g.start, { day: "numeric", month: "short" }) + " – " + thDate(g.end, { day: "numeric", month: "short", year: "numeric" }) + (!g.cancelled && livePlans(id).some((x) => x.id === g.id) && g.start <= todayISO ? ' · <span class="mp-now">อยู่ในภารกิจวันนี้</span>' : "") + '</span><span class="mp-go">ดูรายละเอียด ›</span></div></button>';
    };
    const now = all.filter((g) => planYear(g) === y), next = all.filter((g) => planYear(g) > y);
    return '<section class="panel"><div class="panel-head"><div><h2>แผนงานของฉัน <span class="mp-n">' + all.length + " แผน</span></h2></div></div>" +
      (now.length ? '<div class="mp-list">' + now.map(card).join("") + "</div>" : "") +
      (next.length ? '<div class="lbl muted" style="margin:14px 0 8px">ปี ' + (y + 544) + '</div><div class="mp-list">' + next.map(card).join("") + "</div>" : "") +
      '<div class="step-nav eq"><button class="btn add-one" type="button" data-gact="new"' + (full ? " disabled" : "") + ">" + ico("plus") + "วางแผนงาน</button></div>" +
      "</section>";
  }
  // one page, top to bottom: plan name → work days → period → FYP → "คำนวณแผนงาน" → the plan
  // V281 · the target is the FYP to sell on top; there is no "FYP ปัจจุบัน" field any more (the cumulative figure is never taken off)
  const QUICK_FYP = [50000, 100000, 200000, 300000];
  /* V279 · simpler plan: target FYP → until when → current FYP (filled from the company) → คำนวณ. Starts today; a name is asked only when saving.
     The calculation is the Planner's own, unchanged. */
  const qEndOf = () => iso(new Date(TODAY.getFullYear(), Math.floor(TODAY.getMonth() / 3) * 3 + 3, 0)), yEndOf = () => TODAY.getFullYear() + "-12-31", mEndOf = () => iso(new Date(TODAY.getFullYear(), TODAY.getMonth() + 1, 0));
  // V291 · "ภายในวันไหน": end of this month / quarter / year (a date shared by two keeps the longer name) or any day
  function endPick(d, yMin, yMax, wdN) {
    const opts = [];
    [[mEndOf(), "สิ้นเดือนนี้"], [qEndOf(), "สิ้นไตรมาส"], [yEndOf(), "สิ้นปี"]].forEach(([v, t]) => { if (v < todayISO || v > yMax) return; const ex = opts.find((o) => o[0] === v); if (ex) ex[1] = t; else opts.push([v, t]); });
    const custom = !opts.some((o) => o[0] === d.end);
    return '<div class="pl-q gp-end"><span class="pl-ql" id="gEndL">ภายในวันไหน</span><div class="quick">' + opts.map(([v, t]) => '<button type="button" data-gend="' + v + '" aria-pressed="' + (d.end === v) + '">' + t + " · " + thDate(v, { day: "numeric", month: "short" }) + "</button>").join("") +
      '<label class="th-date gp-endd' + (custom ? " set" : "") + '">' + ico("cal") + "<span>" + (custom ? thDate(d.end, { day: "numeric", month: "short", year: "numeric" }) : "เลือกวัน") + '</span><input id="gEnd" type="date" min="' + (todayISO > yMin ? todayISO : yMin) + '" max="' + yMax + '" value="' + d.end + '" aria-labelledby="gEndL"></label></div></div>';
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-gend]"); if (!b || !gDraft) return; readGoalForm(); gDraft.end = b.dataset.gend; render(); });
  // V291 · page 1 of 3: two questions only; the plan opens on its own page
  const gSumTxt = (t, wd) => (!wd ? "ไม่มีวันทำงานในช่วงนี้ · ปรับได้ที่ ตั้งค่า" : ""); // V327 · "มี 34 วันทำงาน (จ.–ศ.)" is gone; only the warning stays
  // V362 · from 1024px the plan's two pages (ตั้งเป้า · ดูแผน) sit side by side; phones and tablets keep the pages as before
  const plWide = () => window.innerWidth >= 1024;
  const plWait = () => '<section class="panel pl-wait"><span class="sc-ic" aria-hidden="true">' + ico("planner") + '</span><b>ผลการคำนวณจะแสดงตรงนี้</b><p class="muted">กรอกเป้าทางซ้าย แล้วกด "คำนวณแผนงาน"</p></section>';
  let plWasWide = null;
  window.addEventListener("resize", () => { const w = plWide(); if (plWasWide !== null && w !== plWasWide && current === "planner" && gStep === "form") render(); plWasWide = w; });
  function goalForm(id, withRes) {
    const d = gDraft || (gDraft = newDraft(id));
    if (withRes) return goalProposal(id);
    // an edited plan stays in its own year; a new one sits in the year it starts
    const yr = d.id ? d.start.slice(0, 4) : (d.start || todayISO).slice(0, 4), yMin = (d.id || yr > todayISO.slice(0, 4) ? yr : todayISO.slice(0, 4)) + "-01-01", yMax = yr + "-12-31";
    const wdN = wdBetween(id, d.start > todayISO ? d.start : todayISO, d.end);
    return '<section class="panel goal-form pl-form">' + (d.id ? '<div class="sec-tag gp-mode">ปรับแผน</div>' : "") + (d.id ? '<h2 class="pl-h">ปรับเป้า</h2>' : "") +
      '<div class="pl-q"><label class="pl-ql" for="gTarget">อยากขายเพิ่มเท่าไร <small>(FYP บาท)</small></label><input id="gTarget" class="goal-input" inputmode="numeric" autocomplete="off" value="' + (d.target ? d.target.toLocaleString("th-TH") : "") + '" placeholder="เช่น 100,000" aria-describedby="gTargetHint">' +
        '<div class="quick">' + QUICK_FYP.map((v) => '<button type="button" data-gq="' + v + '" aria-pressed="' + (v === d.target) + '">' + v.toLocaleString("th-TH") + "</button>").join("") + "</div>" +
        '<p class="muted fy-note" id="gTargetHint"></p></div>' +
      endPick(d, yMin, yMax, wdN) +
      '<p class="pa-sum" id="gSum" data-wd="' + wdN + '" data-days="' + daysLabel((S.plans[id] || {}).defaultDays || DEF_DAYS) + '">' + gSumTxt(d.target, wdN, daysLabel((S.plans[id] || {}).defaultDays || DEF_DAYS)) + "</p>" +
      '<div class="step-nav eq"><button class="btn" type="button" data-gact="cancel">ยกเลิก</button><button class="btn add-one" type="button" data-gact="toPlan">คำนวณแผนงาน</button></div></section>';
  }
  const CHEV = '<svg class="kn-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  /* V316 · design A for the whole menu: the goal in one blue band on top, the four activities as rows with a progress bar,
     a two-way switch inside the card (plan: ทั้งหมด / รายเดือน · tracking: เดือนนี้ / ทั้งหมด). No weekly figures anywhere; the calculation is unchanged. */
  const paGoal = (o) => '<section class="pa-goal"><small>' + o.small + '</small><b class="num">' + o.big + "</b>" + (o.pct == null ? "" : '<div class="pa-track" role="img" aria-label="ทำได้ ' + o.pct + '%"><i style="width:' + Math.min(100, o.pct) + '%"></i></div>') + '<div class="pa-grow"><span>' + o.l + "</span><b>" + o.r + "</b></div></section>";
  const PA_UNIT = { contacts: "คน", appts: "ครั้ง", presents: "ครั้ง", closes: "ราย" };
  const paActs = (get) => '<div class="pa-acts">' + GOAL_STEPS.map(([k, l, ic, cls]) => { const r = get(k), w = r.of ? Math.min(100, Math.round(r.v / r.of * 100)) : 0;
    return '<div class="pa-act"><span class="tk-ico k-' + cls + '">' + ico(ic) + '</span><span class="pa-al">' + l + '</span><strong class="num">' + fmt(r.v) + " <small>" + (r.of != null ? "/ " + fmt(r.of) : PA_UNIT[k]) + "</small></strong>" + (r.of != null ? '<div class="pa-pb" aria-hidden="true"><i class="' + (r.of && r.v >= r.of ? "done" : "") + '" style="width:' + w + '%"></i></div>' : "") + "</div>"; }).join("") + "</div>";
  const paTab = { prop: "all", track: "month" };
  const paSeg = (key, opts, on) => '<div class="pa-seg" role="group" aria-label="เลือกมุมมอง">' + opts.map(([v, t]) => '<button type="button" data-paseg="' + key + '" data-v="' + v + '" aria-pressed="' + ((on || paTab[key]) === v) + '">' + t + "</button>").join("") + "</div>";
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-paseg]"); if (!b) return; readGoalForm(); paTab[b.dataset.paseg] = b.dataset.v; const y = window.scrollY; render(); window.scrollTo(0, y); });
  const paMonths = (rows) => '<div class="pa-mrows">' + rows.map((m) => '<div class="pa-mrow"><b>' + monthName(m.mk) + '</b><strong class="num">' + baht(m.fyp) + "</strong><span>" + GOAL_STEPS.map(([k, l]) => l + " " + fmt(m[k] || 0)).join(" · ") + "</span></div>").join("") + "</div>";
  // "เดือนนี้" on the planner's first page: what was done this month against this month's plan (all running plans together, as in today's tasks)
  function monthCard(id) {
    if (!livePlans(id).length) return ""; const pr = monthProgress(id, MONTH0); if (!pr.mo.items) return "";
    return '<section class="panel pa-prog"><h2 class="pl-sh">เดือนนี้ <small>' + monthName(MONTH0) + "</small></h2>" + paActs((k) => ({ v: pr.act[k] || 0, of: pr.mo.items[k] || 0 })) + "</section>";
  }
  function goalProposal(id) {
    const d = gDraft || (gDraft = newDraft(id)), gp = goalPlan(id, d), lv = LEVEL[gp.level];
    const others = livePlans(id, +d.start.slice(0, 4)).filter((g) => g.id !== d.id), comb = others.length ? planSchedule(id, others.concat([d]), gp.have) : null;
    const rng = thDate(d.start > todayISO ? d.start : todayISO, { day: "numeric", month: "short" }) + " – " + thDate(d.end, { day: "numeric", month: "short", year: "numeric" });
    const can = d.target > 0 && gp.level !== "nowd";
    const has = gp.gap && gp.wd;
    const mrows = (comb || gp.months).filter((m) => m.wd || m.fyp);
    return '<div class="gp-res pl-res" id="gRes">' + (d.id ? '<div class="sec-tag gp-mode">ปรับแผน</div>' : "") +
      (gp.level === "done" || gp.level === "nowd" ? '<div class="banner ' + lv[0] + '"><b>' + lv[1] + "</b></div>" : "") +
      (has ? paGoal({ small: "เป้าขายเพิ่ม", big: baht(gp.gap), pct: null, l: rng, r: gp.wd + " วันทำงาน" }) +
        '<section class="panel pa-prog">' + paSeg("prop", [["all", "ทั้งหมด"], ["month", "รายเดือน"]]) +
          (paTab.prop === "month" ? paMonths(mrows) + (comb ? '<p class="muted pl-note">รวมกับแผน ' + others.map((g) => esc(g.name)).join(", ") + " แล้ว ไม่นับซ้ำ</p>" : "") : paActs((k) => ({ v: gp.total[k] || 0, of: null }))) + "</section>"
        : "") +
      '<section class="panel pl-save"><div class="field gp-name gp-name-save pa-name"><label for="gName">ตั้งชื่อแผน</label><input id="gName" maxlength="40" autocomplete="off" value="' + esc(d.name || "") + '" placeholder="เช่น พิชิต MDRT"></div>' +
      '<div class="step-nav eq gp-acts"><button class="btn gp-edit-btn" type="button" data-gact="toForm">ย้อนกลับ</button><button class="btn add-one" type="button" data-gact="use"' + (can ? "" : " disabled") + ">ใช้แผนนี้</button></div></section></div>";
  }
  const GOAL_STEPS = [["contacts", "ติดต่อ", "phone", "call", "รายชื่อ"], ["appts", "นัดพบ", "meet", "meet", "นัด"], ["presents", "เสนอขาย", "board", "present", "ครั้ง"], ["closes", "ปิดการขาย", "check", "done", "ราย"]];
  // one plan, opened from "แผนงานของฉัน": status, FYP made, and each month's plan against what was really done
  function planTrack(id, g, ro, foot) {
    const pl = S.plans[id], [tone, label, act] = planStatus(id, g), p = g.target ? pct(act, g.target) : 0, ended = g.end < todayISO, off = !!g.cancelled, live = !ended && !off;
    const gp = live ? goalPlan(id, g) : null, fn = fypNow(id);
    const st = todayISO > g.start ? todayISO : g.start, wdLeft = live ? wdBetween(id, st, g.end) : 0;
    // V178 · against the baseline: where cumulative FYP should be by today on this plan's straight path
    const bl = g.baseline, b1 = bl ? bl.at : g.used || g.start, b0 = goalHave(id, g, iso(addDays(parse(b1), -1)));
    const span = wdBetween(id, b1, g.end), gone = wdBetween(id, b1, iso(addDays(TODAY, -1))), expect = span ? b0 + (g.target - b0) * gone / span : g.target;
    const risk = planRisk(id, g);
    let lead = "";
    if (off) lead = "ยกเลิกแผนเมื่อ " + thDate(g.cancelled, { day: "numeric", month: "long", year: "numeric" }) + " · กิจกรรมที่บันทึกไว้ยังอยู่ครบ";
    else if (ended) lead = "ครบกำหนดเมื่อ " + thDate(g.end, { day: "numeric", month: "long", year: "numeric" }) + " · ประเมินจากยอดขายในช่วงแผน";
    else if (act >= g.target) lead = "บรรลุเป้าหมายแล้ว ทำต่อได้จนจบแผน";
    else if (g.start > todayISO) lead = "เริ่ม " + thDate(g.start, { day: "numeric", month: "long" }) + " · ระบบเตรียมแผนรายเดือนไว้แล้ว และจะเริ่มนับยอดขายเพิ่มตั้งแต่วันเริ่มแผน";
    else lead = ""; // V238 · "ทำตามภารกิจวันนี้ทีละวัน ระบบติดตามให้เอง" removed
    // V296 · the plan page in the same shape as the other pages: the plan's own page head → sales so far (3 tiles) → names notice
    // (its button inside) → this week → every month in one table (cards on a phone). Figures and calculation unchanged.
    const own = live && !ro && AGENTS.some((a) => a.id === id), started = g.start <= todayISO;
    const ready = S.prospects.filter((x) => x.agentId === id && active(x) && (x.listed || x.stage <= STG.PRESENT)).length;
    const more = own && gp && gp.gap ? Math.max(0, gp.total.contacts - ready) : 0;
    const when = thDate(g.start, { day: "numeric", month: "short" }) + " – " + thDate(g.end, { day: "numeric", month: "short", year: "numeric" }) + (live && wdLeft ? " · เหลือ " + wdLeft + " วันทำงาน" : "");
    const summary = paGoal({ small: "ขายเพิ่มแล้ว", big: baht(act || 0), pct: p, l: act >= g.target ? "ถึงเป้า " + baht(g.target) + " แล้ว" : "ขาดอีก " + baht(g.target - act) + " จากเป้า " + baht(g.target), r: live && wdLeft ? "เหลือ " + wdLeft + " วันทำงาน" : label }) +
      '<section class="pt-info pa-info">' +
      '<p class="muted pl-line">นับยอดตั้งแต่ ' + thDate(saleFrom(g), { day: "numeric", month: "short" }) + (ended || off ? " ถึงวันสิ้นสุดแผน" : "") + (fn.mock ? " · ยอดตัวอย่าง (รอเชื่อมระบบบริษัท)" : " · ยอดจากระบบบริษัท") + "</p>" +
      (risk ? '<div class="banner warm pt-risk"><b>มีความเสี่ยงไม่ถึงเป้าหมาย</b> · FYP ควรอยู่ที่ประมาณ ' + baht(Math.round(expect / 1000) * 1000) + (ro ? " แล้ว</div>" : ' แล้ว แนะนำคำนวณแผนใหม่ <button class="btn sm" type="button" data-gact="edit">คำนวณแผนใหม่</button></div>') : "") +
      (lead && !ro ? '<p class="lead pt-lead">' + lead + "</p>" : ro && g.start > todayISO && live ? '<p class="lead pt-lead">เริ่ม ' + thDate(g.start, { day: "numeric", month: "long" }) + "</p>" : "") + "</section>";
    // months: this plan's numbers; what was done shows under the plan that set that month, so nothing is counted twice
    const ms = []; for (let m = parse(g.start.slice(0, 8) + "01"); iso(m) <= g.end; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) ms.push(iso(m));
    const KS = ["contacts", "appts", "presents", "closes"];
    const mInfo = (mk) => {
      const it = (g.months || {})[mk], cm = mk === MONTH0, done = mk <= MONTH0, owner = (pl.drive || {})[mk], mine = !!owner, other = owner && owner !== g.id ? goalsOf(id).find((x) => x.id === owner) : null;
      const pa = done && mine ? monthProgress(id, mk).act : null;
      const pp = pa && it && mk < MONTH0 ? pct(KS.reduce((a, k) => a + Math.min(pa[k] || 0, it[k] || 0), 0), KS.reduce((a, k) => a + (it[k] || 0), 0)) : null;
      const chip = cm ? '<span class="chip info">เดือนนี้</span>' : pp != null ? '<span class="chip ' + (pp >= 100 ? "ok" : "plain") + '">' + (pp >= 100 ? "ครบตามแผน" : "ทำได้ " + pp + "%") + "</span>" : mk > MONTH0 ? '<span class="muted pl-soon">ยังไม่ถึง</span>' : "";
      const oth = other && !ended && !off ? "ภารกิจเดือนนี้รวมกับแผน " + esc(other.name) + " แล้ว · กิจกรรมนับครั้งเดียว" : "";
      const val = (k) => !it ? "–" : pa ? "<b>" + (pa[k] || 0) + "</b> / " + it[k] : '<span class="muted">เป้า</span> ' + it[k];
      return { mk, it, cm, chip, oth, val, pa };
    };
    const mi = ms.map(mInfo);
    // V316 · no weekly figures: this month against this month's plan, or everything done against the whole plan
    let week = "";
    const cur = mi.find((x) => x.cm && x.it), tab = cur && paTab.track === "month" ? "month" : "all", sumK = (k, f) => mi.reduce((a, x) => a + (f(x) || 0), 0);
    if (mi.some((x) => x.it)) week = '<section class="panel pa-prog">' + (cur ? paSeg("track", [["month", "เดือนนี้"], ["all", "ทั้งหมด"]], tab) : '<h2 class="pl-sh">ทั้งหมด</h2>') +
      '<p class="muted pa-sub">' + (tab === "month" ? monthName(MONTH0) + " · เป้าขายเพิ่ม " + baht(cur.it.fyp) : thDate(g.start, { day: "numeric", month: "short" }) + " – " + thDate(g.end, { day: "numeric", month: "short", year: "numeric" })) + "</p>" +
      paActs((k) => tab === "month" ? { v: (cur.pa || {})[k] || 0, of: cur.it[k] || 0 } : { v: sumK(k, (x) => x.pa && x.pa[k]), of: sumK(k, (x) => x.it && x.it[k]) }) +
      (tab === "month" && cur.oth ? '<p class="muted gm-x">' + cur.oth + "</p>" : "") + (foot ? '<div class="pt-foot">' + foot + "</div>" : "") + "</section>";
    else if (foot) week = '<section class="panel pt-acts-sec"><div class="pt-foot">' + foot + "</div></section>";
    // the names notice carries its own button; otherwise one button to today's tasks at the end
    const names = own && started && gp && gp.gap ? (more > 0 ? '<section class="pl-names pl-note warm"><div><b>รายชื่อรอติดต่อไม่พอ</b><span>ต้องเพิ่มอีก ' + more + ' คน เพื่อให้ติดต่อได้ตามแผน</span></div><button class="btn primary pt-go" type="button" data-gact="names">' + ico("plus") + "เพิ่มรายชื่อ</button></section>" : '<div class="banner ok pl-names"><b>รายชื่อรอติดต่อพอสำหรับแผนแล้ว</b></div>') : "";
    const goBtn = live && !ro && started && !(more > 0) ? '<div class="pt-go-wrap"><button class="btn primary pt-go" type="button" data-gact="goTasks">ไปทำภารกิจวันนี้</button></div>' : "";
    const acts = live && !ro ? "" : !ro && act < g.target ? '<div class="step-nav eq pt-acts"><button class="btn primary" type="button" data-gact="again">สร้างแผนใหม่</button></div>' : "";
    // the plan's own page head (own plans; a read-only view keeps a title line inside the page)
    const top = '<div class="page-head pt-head"><div><' + (ro ? "h2" : "h1") + ' class="mp-title">' + esc(g.name) + "</" + (ro ? "h2" : "h1") + '><p>' + when + ' <span class="chip ' + tone + '">' + label + "</span></p></div>" + (!ro && live ? '<div class="head-actions">' + WD_BTN((pl && pl.defaultDays) || DEF_DAYS) + "</div>" : "") + "</div>";
    return '<div class="pt-page pt-v296">' + top + summary + acts + names + week +
      goBtn + "</div>";
  }
  let settingsOpen = false;
  function planSettingsHtml(id) {
    const pl = S.plans[id], rt = pl.rates || aamRates(id);
    // V281 · each figure can be typed straight in (checked against its range) or nudged with −/+
    const rate = (k, label, v, unit, lo, hi) => '<div class="assume-row"><label for="rin-' + k + '">' + label + '</label><div class="stepbox"><button type="button" data-rate="' + k + '" data-d="-1" aria-label="ลด' + label + '">−</button><input id="rin-' + k + '" class="rin' + (k === "avgFyc" ? " wide" : "") + '" data-rin="' + k + '" data-min="' + lo + '" data-max="' + hi + '" inputmode="numeric" autocomplete="off" value="' + v + '" aria-describedby="rerr-' + k + '">' + '<button type="button" data-rate="' + k + '" data-d="1" aria-label="เพิ่ม' + label + '">+</button><span class="unit">' + unit + '</span></div><small class="rin-err" id="rerr-' + k + '" role="alert" hidden></small></div>';
    return '<div id="setBody"><p class="dlg-sub">ระบบใช้ 4 ค่านี้คำนวณกิจกรรมจากเป้า · พิมพ์ตัวเลขได้เลย หรือกด − / +</p><div class="assume-grid">' + rate("avgFyc", "ขายได้เฉลี่ยต่อกรมธรรม์ (FYP)", pl.avgFyc.toLocaleString("th-TH"), "บาท", 1000, 5000000) + rate("appt", "ติดต่อ 100 คน ได้นัด", rt.appt, "คน", 1, 100) + rate("present", "นัด 100 ครั้ง ได้เสนอขาย", rt.present, "ครั้ง", 1, 100) + rate("close", "เสนอ 100 ครั้ง ปิดได้", rt.close, "ราย", 1, 100) + "</div>" +
      '<div class="assume-foot"><span class="muted">' + (pl.rates ? "ใช้ค่าที่ปรับเอง" : "ค่าเริ่มต้นคำนวณจากผลงานจริงของคุณใน AAM") + "</span>" + (pl.rates || pl.avgFyc !== AVG_FYP ? '<button class="btn sm ghost" type="button" data-set="reset">ใช้ค่าจากผลงานจริง</button>' : "") + "</div></div>";
  }
  function dlgPlanSettings(id) {
    settingsOpen = true;
    openDialog("ปรับสูตรคำนวณ", planSettingsHtml(id), null);
  }
  // V184 · one rule for "at risk" on a running plan: FYP behind its straight path from the baseline (plan page and team view)
  function planRisk(id, g) {
    if (!g || g.cancelled || g.end < todayISO || g.start > todayISO) return false;
    const act = goalHave(id, g), bl = g.baseline, b1 = bl ? bl.at : g.used || g.start, b0 = goalHave(id, g, iso(addDays(parse(b1), -1)));
    const span = wdBetween(id, b1, g.end), gone = wdBetween(id, b1, iso(addDays(TODAY, -1))), expect = span ? b0 + (g.target - b0) * gone / span : g.target;
    return act < g.target && gone >= 5 && act < expect - (g.target - b0) * 0.05;
  }
  // the plan the team sees first: running now → next to start → latest of this year
  function planLead(id) {
    const y = TODAY.getFullYear(), gs = goalsOf(id).filter((g) => planYear(g) === y);
    const live = gs.filter((g) => !g.cancelled && g.end >= todayISO);
    const run = live.filter((g) => g.start <= todayISO).sort((a, b) => (a.end < b.end ? -1 : 1))[0];
    if (run) return run;
    const next = live.sort((a, b) => (a.start < b.start ? -1 : 1))[0];
    if (next) return next;
    return gs.filter((g) => !g.cancelled).sort((a, b) => (a.end < b.end ? 1 : -1))[0] || null;
  }
  function planRow(id) {
    const pl = S.plans[id] || {}, pr = monthProgress(id, MONTH0), g = planLead(id);
    const [tone, label, act0] = g ? planStatus(id, g) : ["plain", "ยังไม่มีแผน", fypNow(id).value || 0];
    const act = act0 || 0, target = g ? g.target || 0 : 0, run = !!g && !g.cancelled && g.start <= todayISO && g.end >= todayISO;
    return { id, u: userById(id), pl, g, mo: pr.mo, pr, tone, label, act, target, fp: target ? pct(act, target) : 0, run, wait: !!g && g.start > todayISO && !g.cancelled, risk: planRisk(id, g),
      n: goalsOf(id).filter((x) => planYear(x) === TODAY.getFullYear()).length };
  }
  function plannerMonitor(ids, flat) {
    const rows = ids.map(planRow);
    const n = rows.length, has = rows.filter((r) => r.g), run = rows.filter((r) => r.run), wait = rows.filter((r) => r.wait), risk = rows.filter((r) => r.risk);
    const avgFp = has.length ? Math.round(has.reduce((a, r) => a + r.fp, 0) / has.length) : 0;
    const tgtSum = has.reduce((a, r) => a + r.target, 0), nowSum = has.reduce((a, r) => a + r.act, 0);
    const tiles = '<div class="stats">' + stat("มีแผนแล้ว", has.length, "/ " + n + " คน") + stat("ยังไม่มีแผน", n - has.length, "คน") + stat("กำลังดำเนินการ", run.length, wait.length ? "· รอเริ่ม " + wait.length : "คน") + stat("ขายเพิ่มเทียบเป้า เฉลี่ย", avgFp, "%") + "</div>" +
      (has.length ? '<div class="banner' + (risk.length || n > has.length ? " warm" : " ok") + '">' + (n > has.length ? "ยังไม่มีแผน " + (n - has.length) + " คน · " : "") + "มีแผนแล้ว " + has.length + "/" + n + " คน" + (wait.length ? " · รอเริ่มแผน " + wait.length + " คน" : "") + " · " + (risk.length ? "มีความเสี่ยงไม่ถึงเป้าหมาย " + risk.length + " คน ลองชวนคุยเรื่องแผน" : run.length ? "ทุกคนที่เริ่มแผนแล้วเดินตามแผน" : "ยังไม่มีแผนที่เริ่มแล้ว") + "</div>" : "");
    const bar = (p) => '<div class="prog"><div class="bar sm"><i style="width:' + Math.min(100, p) + '%"></i></div><span class="num">' + p + "%</span></div>";
    const sm = (t) => '<br><span class="muted" style="font-size:15px">' + t + "</span>";
    const when = (g) => thDate(g.start, { day: "numeric", month: "short" }) + " – " + thDate(g.end, { day: "numeric", month: "short" });
    let body, first = flat && S.role === "tm" ? "UM" : S.role === "admin" ? "บุคลากร" : "ตัวแทน", hint = S.role === "manager" ? "แตะ \"ดูแผน\" เพื่อดูรายละเอียดและให้กำลังใจ" : "แตะ \"ดูแผน\" เพื่อดูรายละเอียด";
    const pcur = viewNode(), ptbl = isGroup(pcur) ? pcur : rootNode(), pkids = nodeKids(ptbl).filter(canSee), proot = rootNode();
    const tmSelf = ptbl.startsWith("tm:") ? rows.filter((r) => r.id === ptbl.slice(3)) : [];
    if (!flat && pkids.length && pkids.every(isGroup) && !ptbl.startsWith("um:")) {
      first = pkids[0].startsWith("area:") ? "เขต" : "TM / ทีม UM"; hint = "แตะแถวเพื่อดูระดับถัดไป";
      body = pkids.map((node) => {
        const ag = nodeAgents(node).map((a) => a.id).concat(tmIdsIn(node)), rs = rows.filter((r) => ag.includes(r.id)), hs = rs.filter((r) => r.g), rk = rs.filter((r) => r.risk).length, rn = rs.filter((r) => r.run);
        const tt = hs.reduce((a, r) => a + r.target, 0), nn = hs.reduce((a, r) => a + r.act, 0), ap = rn.length ? Math.round(rn.reduce((a, r) => a + r.pr.pct, 0) / rn.length) : 0;
        return '<tr class="agent-row" data-node="' + node + '" tabindex="0"><td><strong>' + esc(nodeName(node, true)) + "</strong>" + sm(rs.length + " คน") + "</td><td>" + baht(tt) + "</td><td>" + bar(pct(nn, tt)) + '<span class="muted" style="font-size:15px">' + baht(nn) + "</span></td>" +
          '<td><span class="chip ' + (hs.length === rs.length ? "ok" : "info") + '">มีแผน ' + hs.length + "/" + rs.length + "</span>" + (rk ? ' <span class="chip warm">เสี่ยง ' + rk + " คน</span>" : "") + "</td><td>" + (rn.length ? bar(ap) : '<span class="muted">—</span>') + "</td><td></td></tr>";
      }).join("");
    } else {
      body = rows.map(pRow).join("");
    }
    function pRow(r) {
      {
        const g = r.g, act = r.run && r.mo.items ? bar(r.pr.pct) : '<span class="muted">' + (r.wait ? "เริ่ม " + thDate(g.start, { day: "numeric", month: "short" }) : "—") + "</span>";
        return "<tr><td><strong>" + esc(staffName(r.u)) + "</strong>" + (r.u.role === "manager" ? ' <span class="chip info">UM · ' + r.u.position + "</span>" : r.u.role === "tm" ? ' <span class="chip info">TM</span>' : "") + (g ? sm(esc(g.name) + " · " + when(g) + (r.n > 1 ? " · ปีนี้ " + r.n + " แผน" : "")) : "") + "</td>" +
          "<td>" + (g ? baht(r.target) : '<span class="muted">—</span>') + "</td><td>" + (g ? bar(r.fp) : "") + '<span class="muted" style="font-size:15px">' + baht(r.act) + "</span></td>" +
          '<td><span class="chip ' + r.tone + '">' + r.label + "</span>" + (r.risk ? ' <span class="chip warm">เสี่ยงไม่ถึงเป้า</span>' : "") + "</td><td>" + act + "</td>" +
          '<td><div class="row-acts">' + (g ? '<button class="btn sm" type="button" data-pact="detail" data-id="' + r.id + '">ดูแผน</button>' : "") + "</div></td></tr>";
      }
    }
    if (tmSelf.length && !flat && pkids.length && pkids.every(isGroup)) body = tmSelf.map(pRow).join("") + body;
    return tiles + '<section class="panel"><div class="panel-head"><div><div class="sec-tag">แผนของทีม · ' + monthName(MONTH0) + "</div><h2>แผนงานและความคืบหน้า</h2></div>" + (ptbl !== proot && !flat ? '<button class="btn sm" type="button" data-node="' + (nodeUp(ptbl) === proot ? "all" : nodeUp(ptbl)) + '">‹ ' + esc(nodeName(nodeUp(ptbl))) + "</button>" : '<span class="sub">' + hint + "</span>") + '</div><div class="tbl-wrap"><table class="team"><thead><tr><th>' + first + '</th><th>เป้าขายเพิ่ม</th><th>ขายเพิ่มในช่วงแผน</th><th>สถานะแผน</th><th>กิจกรรมเดือนนี้</th><th></th></tr></thead><tbody>' + body + "</tbody></table></div>" +
      '<p class="muted" style="margin:12px 0 0;font-size:15px">ไม่ต้องส่งแผน ระบบแสดงแผนที่แต่ละคนสร้างให้เห็นอัตโนมัติ (ดูได้อย่างเดียว) · เป้าหมายรวม ' + baht(tgtSum) + " · ขายเพิ่มรวม " + baht(nowSum) + " (" + pct(nowSum, tgtSum) + "%)</p></section>";
  }
  /* V296 · ดูแผนงาน for admin (every area): one page.
     Plans the agents made themselves, read only: 4 figures · sales against the target by team/area · who has no plan yet · the plans table.
     A person with several plans counts once, by the plan that sets this month's work (planLead); plans are never added together. */
  function planOverview(ids) {
    const cur = viewNode();
    if (!isGroup(cur) && ids.length === 1) { const g = planLead(ids[0]), u = userById(ids[0]);
      return '<div class="dash-filter">' + rangePicker() + viewPicker() + "</div>" + (g ? planReadOnly(ids[0], g, "") : '<section class="panel"><p class="lead" style="margin:0">' + esc(staffName(u)) + " ยังไม่มีแผนงานในปีนี้</p></section>"); }
    const rows = ids.map(planRow), n = rows.length, has = rows.filter((r) => r.g), run = rows.filter((r) => r.run), wait = rows.filter((r) => r.wait), risk = rows.filter((r) => r.risk), none = rows.filter((r) => !r.g);
    const avgFp = has.length ? Math.round(has.reduce((a, r) => a + r.fp, 0) / has.length) : 0, tgt = has.reduce((a, r) => a + r.target, 0), now = has.reduce((a, r) => a + r.act, 0);
    const rg = curRange(), where = cur === rootNode() ? (S.role === "admin" ? "ทุกเขต" : "ในเขต") : "ใน" + nodeName(cur, true);
    const kids = nodeKids(isGroup(cur) ? cur : rootNode()).filter(canSee), grp = kids.length && kids.every(isGroup) && !cur.startsWith("um:");
    const lvl = grp ? (kids[0].startsWith("area:") ? "เขต" : "ทีม") : "คน";
    const agOf = (k) => nodeAgents(k).map((a) => a.id).concat(tmIdsIn(k)).filter((id) => ids.includes(id));
    const tl = (icon, cls, l, v, u, w, col, note) => '<div class="po-t"><span class="tk-ico ' + cls + '" aria-hidden="true">' + ico(icon) + '</span><div class="po-tx"><small>' + l + "</small><div><b class=\"num\">" + v + "</b> <span>" + u + '</span></div><div class="po-bar" aria-hidden="true"><i style="width:' + Math.min(100, w) + "%;background:" + col + '"></i></div><small class="po-n">' + note + "</small></div></div>";
    const pills = [run.length && !risk.length ? '<span class="po-pill ok">' + ico("check") + "ทุกคนที่เริ่มแผนแล้วเดินตามแผน</span>" : "", risk.length ? '<span class="po-pill warn">' + ico("user") + "ช้ากว่าแผน " + risk.length + " คน</span>" : "",
      none.length ? '<a class="po-pill warn" href="#poNone">' + ico("user") + "ยังไม่มีแผน " + none.length + " คน · ดูรายชื่อด้านล่าง</a>" : "", wait.length ? '<span class="po-pill info">รอเริ่มแผน ' + wait.length + " คน</span>" : ""].filter(Boolean).join("");
    const sum = '<section class="panel po-sum"><div class="sec-tag">ภาพรวมแผน · ถึงวันนี้</div><h2>แผนงาน' + esc(where) + '</h2><div class="po-tiles">' +
      tl("userCheck", "k-present", "มีแผนแล้ว", has.length, "/ " + n + " คน", pct(has.length, n), "var(--green)", "จาก " + n + " คน") +
      tl("user", "k-follow", "ยังไม่มีแผน", none.length, "คน", pct(none.length, n), "var(--warm)", "ชวนวางแผน") +
      tl("planner", "k-call", "กำลังดำเนินการ", run.length, "คน", pct(run.length, has.length), "var(--cyan)", wait.length ? "รอเริ่ม " + wait.length + " คน" : has.length && run.length === has.length ? "ทุกคนที่มีแผน" : "จาก " + has.length + " คนที่มีแผน") +
      tl("check", "k-meet", "ขายเพิ่มเทียบเป้า เฉลี่ย", avgFp, "%", avgFp, "var(--blue)", "เฉลี่ยของคนที่มีแผน") + "</div>" + (pills ? '<div class="po-pills">' + pills + "</div>" : "") + "</section>";
    // sales against the target, by the level below what is being looked at
    const items = grp ? kids.map((k) => { const ag = agOf(k), rs = rows.filter((r) => ag.includes(r.id)), hs = rs.filter((r) => r.g);
        return { k, name: nodeName(k, true), cnt: rs.length, has: hs.length, tgt: hs.reduce((a, r) => a + r.target, 0), act: hs.reduce((a, r) => a + r.act, 0), risk: rs.filter((r) => r.risk).length, run: rs.filter((r) => r.run).length, ag }; })
      : rows.map((r) => ({ k: r.id, person: r, name: staffName(r.u), cnt: 1, has: r.g ? 1 : 0, tgt: r.target, act: r.act, risk: r.risk ? 1 : 0, run: r.run ? 1 : 0, ag: [r.id] }));
    items.sort((a, b) => (b.has ? 1 : 0) - (a.has ? 1 : 0) || pct(b.act, b.tgt) - pct(a.act, a.tgt));
    const open = (x) => x.person ? (x.person.g ? ' data-pact="detail" data-id="' + x.k + '"' : ' data-node="' + x.k + '"') : ' data-node="' + x.k + '"';
    const bars = '<section class="panel po-bars"><div class="panel-head"><div><h2>ยอดขายเพิ่มเทียบเป้า ราย' + lvl + '</h2><div class="sub"><b>เป้ารวม ' + baht(tgt) + " · ขายเพิ่มแล้ว " + baht(now) + " (" + pct(now, tgt) + "%)</b> · เฉพาะคนที่มีแผน" + (grp ? " · แตะเพื่อดูราย" + (lvl === "เขต" ? "ทีม" : "คน") : "") + "</div></div></div>" +
      items.map((x) => { const p = pct(x.act, x.tgt);
        return '<button type="button" class="po-br"' + open(x) + '><span class="po-bn"><b>' + esc(x.name) + "</b>" + (grp ? " <small>" + x.cnt + " คน</small>" : "") + '</span><span class="po-bt" aria-hidden="true"><i style="width:' + (x.has ? Math.min(100, p) : 0) + '%"></i></span><span class="po-bv">' + (x.has ? "<b>" + p + "%</b> · " + baht(x.act) + " / " + baht(x.tgt) : '<span class="muted">ยังไม่มีแผน</span>') + "</span></button>"; }).join("") + "</section>";
    // who has no plan yet, by team (names to tap; read only, nobody makes a plan for them)
    const groups = grp ? kids.map((k) => ({ k, name: nodeName(k, true), ppl: none.filter((r) => agOf(k).includes(r.id)) })).filter((x) => x.ppl.length) : [{ k: "", name: "", ppl: none }];
    const noPlan = none.length ? '<section class="panel po-none" id="poNone"><h2>ยังไม่มีแผน ' + none.length + ' คน</h2><p class="muted">ชวนวางแผนในการประชุมทีม · แตะชื่อเพื่อดูหน้าคนนั้น · ระบบไม่สร้างแผนแทน</p><div class="po-ng">' +
      groups.map((g) => '<div class="po-g">' + (g.name ? "<b>" + esc(g.name) + " · " + g.ppl.length + " คน</b>" : "") + '<div class="cc-chips">' + g.ppl.slice(0, 8).map((r) => '<button type="button" class="dt-p" data-node="' + r.id + '">' + esc(staffName(r.u)) + "</button>").join("") +
        (g.ppl.length > 8 ? '<button type="button" class="dt-p" data-node="' + g.k + '">และอีก ' + (g.ppl.length - 8) + " คน</button>" : "") + "</div></div>").join("") + "</div></section>" : "";
    // the table: target, sales, how many have a plan, activities in the chosen dates, status
    const status = (x) => !x.has ? '<span class="chip plain">ยังไม่มีแผน</span>' : !x.person && !x.run && !x.risk ? '<span class="chip info">รอเริ่มแผน</span>' : x.risk ? '<span class="chip warm">ช้ากว่าแผน' + (x.person ? "" : " " + x.risk + " คน") + "</span>" : x.person && !x.person.run ? '<span class="chip ' + x.person.tone + '">' + x.person.label + "</span>" : '<span class="chip ok">ตามแผน</span>';
    const actsOf = (x) => { const w = workOf(x.ag, rg); return "ติดต่อ " + w.contacts + " · นัดพบ " + w.appts + "<br>เสนอขาย " + w.presents; };
    const sub = (x) => x.person ? (x.person.g ? (x.person.n > 1 ? '<span class="chip info po-n">' + x.person.n + " แผน</span> " : "") + '<small class="muted">' + (x.person.n > 1 ? "ใช้: " : "") + esc(x.person.g.name) + "</small>" : "") : "<small class=\"muted\">" + x.cnt + " คน</small>";
    const tbl = '<section class="panel po-tbl"><div class="panel-head"><div><h2>แผนงานราย' + lvl + "</h2></div>" + (cur !== rootNode() && isGroup(cur) ? '<button class="btn sm" type="button" data-node="' + (nodeUp(cur) === rootNode() || !nodeUp(cur) ? "all" : nodeUp(cur)) + '">‹ ' + esc(nodeName(nodeUp(cur) || rootNode())) + "</button>" : "") + "</div>" +
      '<div class="tbl-wrap po-tw"><table class="team"><thead><tr><th>' + (grp ? (lvl === "เขต" ? "เขต" : "TM / ทีม UM") : "ตัวแทน") + "</th><th>เป้าขายเพิ่ม</th><th>ขายเพิ่มแล้ว</th><th>มีแผน</th><th>กิจกรรม " + esc(rg.label) + "</th><th>สถานะ</th></tr></thead><tbody>" +
      items.map((x) => '<tr class="agent-row"' + open(x) + ' tabindex="0"><td><strong>' + esc(x.name) + "</strong><br>" + sub(x) + "</td><td>" + (x.has ? baht(x.tgt) : "—") + "</td><td>" + (x.has ? baht(x.act) + " (" + pct(x.act, x.tgt) + "%)" : "—") + "</td><td>" + x.has + "/" + x.cnt + '</td><td class="po-act">' + actsOf(x) + "</td><td>" + status(x) + "</td></tr>").join("") + "</tbody></table></div>" +
      '<div class="po-cards">' + items.map((x) => '<button type="button" class="po-card"' + open(x) + '><div class="po-ch"><b>' + esc(x.name) + "</b>" + status(x) + "</div>" + (x.person ? "" : '<small class="muted">' + x.cnt + " คน</small>") + (x.person && x.person.g ? '<div class="po-sub">' + sub(x) + "</div>" : "") + '<div class="po-cg"><div><small>เป้าขายเพิ่ม</small>' + (x.has ? baht(x.tgt) : "—") + "</div><div><small>ขายเพิ่มแล้ว</small>" + (x.has ? baht(x.act) : "—") + "</div><div><small>มีแผน</small>" + x.has + "/" + x.cnt + "</div><div><small>กิจกรรม</small>" + actsOf(x) + "</div></div></button>").join("") + "</div>" +
      '<p class="muted po-foot">ไม่ต้องส่งแผน ระบบแสดงแผนที่แต่ละคนสร้างเอง (ดูได้อย่างเดียว) · คนที่มีหลายแผนนับครั้งเดียว ตามแผนที่กำหนดงานเดือนนี้</p></section>';
    return '<div class="dash po">' + '<div class="dash-filter">' + rangePicker() + viewPicker() + "</div>" + sum + bars + noPlan + tbl + "</div>";
  }
  function dlgCheer(to) {
    openDialog("ส่งกำลังใจให้ " + esc(agentName(to)), '<fieldset class="opts"><legend>เลือกสติกเกอร์</legend>' + CHEERS.map(([ic, tx], i) => '<label class="opt"><input type="radio" name="cheer" value="' + i + '"' + (i === 0 ? " checked" : "") + '><span><span class="cheer-pick" aria-hidden="true">' + rwSvg(ic) + "</span> " + tx + "</span></label>").join("") + "</fieldset>" + fld("ข้อความเพิ่มเติม (ไม่บังคับ)", "note", '<input placeholder="เช่น เพิ่มรายชื่อเร็วมาก เก่งมาก">', true),
      (d) => { const [ic, tx] = CHEERS[+d.cheer || 0]; (S.cheers = S.cheers || []).push({ to, from: me().id, icon: ic, text: tx, note: d.note, date: todayISO, seen: false }); toast("ส่งกำลังใจให้ " + agentName(to) + " แล้ว"); }, "ส่งกำลังใจ");
  }

