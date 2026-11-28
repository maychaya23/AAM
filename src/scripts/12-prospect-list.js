  /* ---------- Prospects ---------- */
  // V296 · a client's button follows the yearly review, the same as the person page: ≤ 30 days (V305) → นัดทบทวนกรมธรรม์ (green) · booked → ดูนัดทบทวน · otherwise บันทึกการติดต่อลูกค้า
  function clientBtn(p) {
    const nx = reviewNext(p), left = nx ? daysBetween(todayISO, nx) : null, booked = S.events.some((e) => e.prospectId === p.id && e.date >= todayISO && (e.purpose === "review" || e.type === "review"));
    if (booked) return '<button class="btn lc-btn" type="button" data-act="detail" data-id="' + p.id + '">ดูนัดทบทวน</button>';
    if (nx && left <= REVIEW_DAYS && p.remind !== false) return '<button class="btn lc-btn lc-review" type="button" data-act="nowGo" data-k="review" data-id="' + p.id + '">นัดทบทวนกรมธรรม์</button>';
    // V305 · not due yet: no button (บันทึกการติดต่อลูกค้า is gone from the card), only when the review comes
    return nx ? '<div class="lc-info lc-rv">' + ico("bell") + "<span>ครบรอบทบทวน " + thDate(nx, { day: "numeric", month: "short", year: "numeric" }) + "</span></div>" : "";
  }
  let pBday = false, pFlag = ""; // V307 · pFlag: "stall" ผู้มุ่งหวังห่างหาย · "purge" จะถูกลบใน 3 วัน (moved here from the home page)
  const bdayThisMonth = (p) => isCustomer(p) && p.care && p.care.bday && p.care.bday.slice(0, 2) === pad(TODAY.getMonth() + 1);
  let pq = "", pSrc = "all", pStage = "all", pLimit = 24;
  const intGroup = (p) => ({ new: "new", yes: "yes", later: "cold", no: "no" })[statusOf(p)];
  const masked0 = () => S.role === "admin";
  function vProspects() {
    const all = S.prospects.filter(inScope);
    if (pfOpen) return pfPage(all); // V356 · ตัวกรอง is a full page
    // same Call Program button as on the home page
    // V247 · "เพิ่มรายชื่อ" moved into the Pipeline box of "เส้นทางการขาย"; Call Program stays alone at the top right
    return head("", cpBtn()) +
      listPipe(all) + srcBox(all) +
      '<div class="toolbar list-tools"><input class="search" id="pSearch" type="search" placeholder="ค้นหาชื่อ อาชีพ จังหวัด หรือชื่อคนในครอบครัว" value="' + esc(pq) + '" aria-label="ค้นหารายชื่อ">' +
      '<select class="sel" id="pSrc" aria-label="แหล่งที่มา"><option value="all">ทุกแหล่งที่มา</option>' + SOURCES.map((s) => "<option" + (pSrc === s ? " selected" : "") + ">" + s + "</option>").join("") + "</select></div>" +
      pfBar() + flagRow(all) +
      '<div id="plist">' + prospectCards(all) + "</div>";
  }
  // V307 · one row of quick filters: วันเกิดเดือนนี้ · ห่างหาย · จะถูกลบ (each only when someone is in it)
  const isStall = (p) => stallDays(p) > 0, isPurge = (p) => !!purgeAt(p) && daysBetween(todayISO, purgeAt(p)) <= PURGE_WARN;
  function flagRow(all) {
    const nb = all.some((p) => isCustomer(p) && p.care && p.care.bday) ? all.filter(bdayThisMonth).length : -1, ns = all.filter(isStall).length, np = all.filter(isPurge).length;
    const chips = (nb >= 0 ? '<button type="button" class="pf-chip" data-act="bdayMonth" aria-pressed="' + pBday + '">🎂 วันเกิดเดือนนี้ <b>' + nb + "</b> คน</button>" : "") +
      (ns ? '<button type="button" class="pf-chip fl-w" data-act="pflag" data-v="stall" aria-pressed="' + (pFlag === "stall") + '">' + ico("clock") + "ห่างหาย <b>" + ns + "</b> คน</button>" : "") +
      (np ? '<button type="button" class="pf-chip fl-h" data-act="pflag" data-v="purge" aria-pressed="' + (pFlag === "purge") + '">' + ico("trash") + "จะถูกลบ <b>" + np + "</b> คน</button>" : "");
    return chips ? '<div class="bday-row fl-row">' + chips + "</div>" : "";
  }
  // V141 · where the names came from, on the list page (tap a source to show only those names)
  function srcBox(all0) {
    // V163 · prospects only (names still waiting for confirmed interest are not counted); a source the company adds later shows up by itself
    const all = all0.filter((x) => !x.listed), srcs = SOURCES.concat([...new Set(all.map((x) => x.source))].filter((x) => x && !SOURCES.includes(x)));
    const cnt = all.length, by = srcs.map((s2) => ({ s: s2, n: all.filter((x) => x.source === s2).length })).sort((a, b) => b.n - a.n), mx = Math.max(1, ...by.map((x) => x.n));
    return '<section class="panel src-panel"><div class="panel-head"><div><h2>แหล่งที่มาของผู้มุ่งหวัง</h2><div class="sub nw">รวม ' + fmt(cnt) + " ราย · " + srcs.length + ' แหล่งที่มา</div></div></div>' +
      // V305 · view only: the rows are not buttons (filter by source stays in the "ทุกแหล่งที่มา" box below)
      by.map((x) => '<div class="src-row src-ro"><span class="lab" title="' + x.s + '">' + x.s + '</span><div class="track"><i style="width:' + (x.n / mx * 100) + '%"></i></div><span class="val"><b>' + x.n + "</b> ราย (" + pct(x.n, cnt) + "%)</span></div>").join("") + "</section>";
  }
  function listPipe(all, home) { // V355 · on the home page: tap a stage to open รายชื่อ at that stage
    const live = all.filter((x) => !x.listed && active(x));
    const sel = (k) => pStage === String(k);
    const btn = (k, label, n, sub, color, pre) => '<button type="button" class="stage' + (pre ? " pre" : "") + '"' + (color ? ' style="--stage:' + color + '"' : "") + ' ' + (home ? 'data-hstage="' + k + '">' : 'data-lstage="' + k + '" aria-pressed="' + sel(k) + '">') + '<span class="s-l">' + label + '</span><span class="s-n">' + n + '<small class="s-u">ราย</small></span>' + (sub && sub !== "ราย" ? '<span class="s-c">' + sub + "</span>" : "") + "</button>"; // V253 · "ราย" beside the number
    return '<section class="panel list-pipe"><div class="panel-head"><h2>เส้นทางการขาย</h2><span class="sub">' + (home ? "แตะขั้นตอนเพื่อดูรายชื่อ" : "แตะขั้นตอนเพื่อกรองรายชื่อด้านล่าง") + '</span></div><div class="pipe">' +
      btn("all", "ทั้งหมด", all.length, "ราย", "") +
      btn("names", "รายชื่อรอติดต่อ", all.filter((x) => x.listed && active(x)).length, "ยังไม่นับเป็นผู้มุ่งหวัง", "", true) +
      STAGES.map((st, i) => btn(i, st.label, live.filter((x) => x.stage === i).length, "ราย", st.color)).join("") +
      btn("no", "ปฏิเสธ", all.filter((x) => intGroup(x) === "no").length, "ราย", "var(--hot)") + "</div>" + pipeHint(all, live, home) + "</section>";
  }
  // one line under the sales path: the first step that is empty, and where to find people for it
  function pipeHint(all, live, home) {
    const c = (i) => live.filter((x) => x.stage === i).length, names = all.filter((x) => x.listed && active(x)).length;
    // V247 · the one "เพิ่มรายชื่อ" button of this page lives here (moved from the page top), in place of the old "ดูขั้น…" button
    const act = home || masked0() || !ownView() ? "" : '<button class="btn add-one" type="button" data-act="addProspect">' + ico("plus") + "เพิ่มรายชื่อ</button>";
    let msg, ok = false;
    if (names + c(0) < 5) msg = "รายชื่อใกล้หมด · เติมรายชื่อใหม่ไว้เสมอ";
    else if (!c(1)) msg = "ขั้นวิเคราะห์ข้อมูลยังว่าง · ลองนัดคุยกับคนที่สนใจ";
    else if (!c(2)) msg = "ขั้นเสนอขายยังว่าง · เตรียมแผนให้คนที่วิเคราะห์ข้อมูลแล้ว";
    else if (!c(3)) msg = "ยังไม่มีคนในขั้นปิดการขาย · ติดตามคนที่เสนอแผนไปแล้ว";
    else { msg = "ทุกขั้นมีคนเดินอยู่ เดินแบบนี้ต่อไปพร้อมกันทุกขั้น"; ok = true; }
    const n = daysToYearEnd();
    return '<div class="pipe-hint' + (ok ? " ok" : "") + '"><span><b>' + (ok ? "Pipeline ไม่แห้ง" : "อย่าปล่อยให้ Pipeline แห้ง") + "</b> " + msg + (n <= 90 ? ' <span class="muted">· 90 วันสุดท้าย เหลือ ' + n + " วัน</span>" : "") + "</span>" + act + "</div>";
  }
  let pSort = "new";
  // V358 · search: name and occupation, plus (own names only) province, marital status and family members' names
  const pSearchText = (p) => { const kn = (!masked(p) && p.know) || {}; return [pName(p), p.job, kn.occ, kn.occGroup, kn.prov, kn.marital].concat((kn.fam || []).map((m) => m.name), Object.values(kn.oth || {})).filter(Boolean).join(" ").toLowerCase(); };
  function prospectCards(all) {
    all = all || S.prospects.filter(inScope);
    const q = pq.trim().toLowerCase();
    // a stage shows the live deals in it (the same people its count shows); pick a status chip to see the parked or declined ones too
    const stageOk = (p) => pStage === "all" || (pStage === "no" ? intGroup(p) === "no" : (pStage === "names" ? p.listed : !p.listed && !isEnded(p) && p.stage === +pStage) && active(p));
    const list = all.filter((p) => (pBday ? bdayThisMonth(p) : pFlag === "stall" ? isStall(p) : pFlag === "purge" ? isPurge(p) : stageOk(p)) && (pSrc === "all" || p.source === pSrc) && (!q || pSearchText(p).includes(q)))
      .sort(byNewest);
    // V356 · the filters of the ตัวกรอง page: how many match, and how many could not be checked (a box not filled in)
    const base = list.length, fl = list.filter((p) => pfOk(p, pF)), miss = pfOn(pF) ? list.filter((p) => pfMiss(p, pF)).length : 0;
    list.length = 0; fl.forEach((p) => list.push(p));
    // newest first by default (the name just added is the one looked for); "ควรติดต่อก่อน" puts what needs a call today on top
    const head = '<div class="pl-head"><p class="muted" style="margin:0">' + (pfOn(pF) ? '<span class="pf-count">ตรงเงื่อนไข <b>' + list.length + "</b> จาก " + base + " ราย</span>" + (miss ? ' · <span class="pf-miss">ไม่มีข้อมูลที่ใช้กรอง ' + miss + " ราย (ไม่นับรวม)</span>" : "") + "<br>" : "") + "แสดง " + Math.min(pLimit, list.length) + " จาก " + list.length + " ราย" + (list.length !== all.length ? " (ทั้งหมด " + all.length + " ราย)" : "") + '</p><div class="pf-chips pl-sort" role="group" aria-label="เรียงรายชื่อ">' +
      [["new", "ใหม่ล่าสุด"], ["todo", "ควรติดต่อก่อน"]].map(([k, t]) => '<button type="button" class="pf-chip" data-act="psort" data-v="' + k + '" aria-pressed="' + (pSort === k) + '">' + t + "</button>").join("") + "</div></div>";
    if (!list.length) return head + '<div class="empty">' + (!all.length ? "ยังไม่มีรายชื่อ แตะ \"เพิ่มรายชื่อ\" เพื่อบันทึกคนที่นึกถึง" : "ไม่พบรายชื่อตามเงื่อนไขนี้") + "</div>";
    const ranked = pBday ? list.map((p) => { const bn = bdayNext(p), dd = TODAY.getFullYear() + "-" + p.care.bday; return { p, k: p.care.bday, inf: { rank: 0, icon: "user", text: (bn.days === 0 ? "วันนี้วันเกิด" : dd < todayISO ? "วันเกิด " + thDate(dd, { day: "numeric", month: "short" }) + " · ผ่านไปแล้ว" : "วันเกิด " + thDate(dd, { day: "numeric", month: "short" }) + " · อีก " + bn.days + " วัน"), tone: bn.days === 0 ? "now" : dd < todayISO ? "mute" : "" } }; }).sort((x, y) => x.k.localeCompare(y.k))
      : pFlag === "stall" ? list.map((p) => ({ p, inf: { rank: 0, icon: "clock", text: "ไม่ได้ติดต่อ " + stallDays(p) + " วัน · " + STAGES[p.stage].label, tone: "warn" } })).sort((x, y) => y.p.stage - x.p.stage || stallDays(y.p) - stallDays(x.p))
      : pFlag === "purge" ? list.map((p) => { const n = Math.max(0, daysBetween(todayISO, purgeAt(p))); return { p, inf: { rank: 0, icon: "trash", text: (n ? "จะถูกลบใน " + n + " วัน · " : "จะถูกลบวันนี้ · ") + thDate(purgeAt(p), { day: "numeric", month: "short" }) + " · ระบบลบให้เอง", tone: "now" } }; }).sort((x, y) => (purgeAt(x.p) < purgeAt(y.p) ? -1 : 1))
      : list.map((p) => ({ p, inf: cardInfo(p) })).sort((x, y) => pSort === "todo" ? x.inf.rank - y.inf.rank || byNewest(x.p, y.p) : byNewest(x.p, y.p));
    return head + (pView === "table" ? pTable(ranked.slice(0, pLimit)) : '<div class="plist lc-list">' + ranked.slice(0, pLimit).map((x) => listCard(x.p, x.inf)).join("") + "</div>") +
      (list.length > pLimit ? '<div style="text-align:center;margin-top:16px"><button class="btn" type="button" data-act="moreP">แสดงเพิ่มอีก ' + Math.min(24, list.length - pLimit) + " ราย</button></div>" : "");
  }

  /* ---------- V356 · ตัวกรองหลายเงื่อนไข · มุมมอง การ์ด / ตาราง ---------- */
  let pView = (() => { const wide = window.innerWidth >= 1024; try { const v = localStorage.getItem("aam-pview"); return v === "table" || v === "card" ? v : wide ? "table" : "card"; } catch (e) { return wide ? "table" : "card"; } })(); // V362 · desktop opens on the table, until the user picks a view
  const PF0 = () => ({ ageMin: "", ageMax: "", sex: [], inc: [], mar: [], kids: [], want: [] });
  let pF = PF0(), pfOpen = false, pfDraft = null, pTSort = { k: "", dir: 1 };
  const pfGroups = () => [["sex", "เพศ", ["ชาย", "หญิง"]], ["inc", "รายได้ต่อปี (บาท)", KNOW_OPT.income], ["mar", "สถานภาพ", KNOW_OPT.marital], ["kids", "บุตร", ["มีบุตร", "ไม่มีบุตร"]], ["want", "ความสนใจในผลิตภัณฑ์", KNOW_OPT.want]];
  const PF_AGES = [["", 29, "ต่ำกว่า 30"], [30, 55, "30–55"], [56, "", "56 ขึ้นไป"]];
  const pfOn = (f) => !!(f.ageMin !== "" || f.ageMax !== "" || f.sex.length || f.inc.length || f.mar.length || f.kids.length || f.want.length);
  const pfVal = (p, k) => masked(p) ? "" : k === "sex" ? knowVal(p, "sex") : k === "inc" ? knowVal(p, "income") : k === "mar" ? knowVal(p, "marital") : k === "want" ? catNow(knowVal(p, "want")) : k === "kids" ? (kidsOf(p) == null ? "" : kidsOf(p) > 0 ? "มีบุตร" : "ไม่มีบุตร") : "";
  // same group: any of the ticked · different groups: all of them
  function pfOk(p, f) {
    if (!pfOn(f)) return true;
    if (f.ageMin !== "" || f.ageMax !== "") { const a = (masked(p) ? null : ageOf(p)); if (a == null || (f.ageMin !== "" && a < +f.ageMin) || (f.ageMax !== "" && a > +f.ageMax)) return false; }
    return pfGroups().every(([k]) => { if (!f[k].length) return true; const v = pfVal(p, k); return Array.isArray(v) ? v.some((x) => f[k].includes(x)) : f[k].includes(v); });
  }
  const pfMiss = (p, f) => ((f.ageMin !== "" || f.ageMax !== "") && (masked(p) ? null : ageOf(p)) == null) || pfGroups().some(([k]) => f[k].length && (Array.isArray(pfVal(p, k)) ? !pfVal(p, k).length : !pfVal(p, k)));
  const pfAgeLbl = (f) => f.ageMin !== "" && f.ageMax !== "" ? "อายุ " + f.ageMin + "–" + f.ageMax + " ปี" : f.ageMin !== "" ? "อายุ " + f.ageMin + " ปีขึ้นไป" : "อายุไม่เกิน " + f.ageMax + " ปี";
  const filterIco = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16l-6 7.5V19l-4 1.5v-8z"/></svg>';
  const cardsIco = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>';
  const rowsIco = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
  // the row under the search box: ตัวกรอง (with how many are on) · การ์ด / ตาราง · the filters that are on, each with ✕
  function pfBar() {
    const n = (pF.ageMin !== "" || pF.ageMax !== "" ? 1 : 0) + pfGroups().reduce((a, [k]) => a + pF[k].length, 0);
    const chips = [];
    if (pF.ageMin !== "" || pF.ageMax !== "") chips.push(['data-pfx="age"', pfAgeLbl(pF)]);
    pfGroups().forEach(([k, , opts]) => pF[k].forEach((v) => chips.push(['data-pfx="' + k + '" data-v="' + esc(v) + '"', (k === "want" ? "สนใจ: " : k === "inc" ? "รายได้ " : "") + v])));
    return '<div class="pf-bar"><button type="button" class="btn pf-open" data-act="pfOpen" aria-label="ตัวกรอง' + (n ? " เปิดอยู่ " + n + " เงื่อนไข" : "") + '">' + filterIco + "ตัวกรอง" + (n ? '<span class="pf-n">' + n + "</span>" : "") + "</button>" +
      '<div class="pf-view" role="group" aria-label="มุมมองรายชื่อ"><button type="button" data-act="pView" data-v="card" aria-pressed="' + (pView === "card") + '" aria-label="แบบการ์ด">' + cardsIco + '<span>การ์ด</span></button><button type="button" data-act="pView" data-v="table" aria-pressed="' + (pView === "table") + '" aria-label="แบบตาราง">' + rowsIco + "<span>ตาราง</span></button></div></div>" +
      (chips.length ? '<div class="pf-on">' + chips.map(([a, t]) => '<button type="button" class="pf-x" ' + a + ' aria-label="เอาเงื่อนไข ' + esc(t) + ' ออก">' + esc(t) + ' <span aria-hidden="true">✕</span></button>').join("") + '<button type="button" class="linkbtn pf-clr" data-act="pfClear">ล้างทั้งหมด</button></div>' : "");
  }
  // ตัวกรอง: a full page; the button at the bottom says how many names match before going back
  function pfPage(all) {
    const f = pfDraft || (pfDraft = JSON.parse(JSON.stringify(pF)));
    const n = all.filter((p) => pfOk(p, f)).length;
    const chip = (k, v) => '<button type="button" class="pf-chip" data-pf="' + k + '" data-v="' + esc(v) + '" aria-pressed="' + f[k].includes(v) + '">' + esc(v) + "</button>";
    const ageChip = ([a, b, t]) => '<button type="button" class="pf-chip" data-pf="agep" data-a="' + a + '" data-b="' + b + '" aria-pressed="' + (String(f.ageMin) === String(a) && String(f.ageMax) === String(b)) + '">' + t + "</button>";
    return '<div class="page-head"><div><h1>ตัวกรองรายชื่อ</h1><p>เลือกได้หลายเงื่อนไข · ในหัวข้อเดียวกัน = ตรงข้อใดข้อหนึ่ง</p></div><div class="page-actions"><button type="button" class="linkbtn" data-pf="clear">ล้างทั้งหมด</button></div></div>' +
      '<section class="panel pf-page"><div class="pf-sec"><span class="lbl" id="pfAgeL">ช่วงอายุ (ปี)</span><div class="pf-age" role="group" aria-labelledby="pfAgeL"><input id="pfAgeMin" type="number" inputmode="numeric" min="1" max="99" placeholder="จาก" value="' + f.ageMin + '" aria-label="อายุตั้งแต่"><span>ถึง</span><input id="pfAgeMax" type="number" inputmode="numeric" min="1" max="99" placeholder="ถึง" value="' + f.ageMax + '" aria-label="อายุถึง"></div><div class="pf-chips">' + PF_AGES.map(ageChip).join("") + "</div></div>" +
      pfGroups().map(([k, t, opts]) => '<div class="pf-sec"><span class="lbl">' + t + '</span><div class="pf-chips">' + opts.map((v) => chip(k, v)).join("") + "</div></div>").join("") +
      '<p class="muted pf-note">ขั้นในเส้นทางการขาย แหล่งที่มา และคำค้นหา ใช้ร่วมกับตัวกรองนี้ได้ · รายชื่อที่ยังไม่ได้กรอกข้อมูลช่องนั้นจะไม่นับรวม</p></section>' +
      '<div class="step-nav sj-nav pf-foot"><button type="button" class="btn sj-back" data-pf="back">ย้อนกลับ</button><button type="button" class="btn primary sf-go" data-pf="apply" id="pfGo">ดู ' + n + " รายชื่อ</button></div>";
  }
  function pfGo(all) { const b = $("#pfGo"); if (b) b.textContent = "ดู " + all.filter((p) => pfOk(p, pfDraft)).length + " รายชื่อ"; }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("#main [data-pf], #main [data-pfx]"); if (!b) return;
    if (b.dataset.pfx) { const k = b.dataset.pfx; if (k === "age") { pF.ageMin = ""; pF.ageMax = ""; } else pF[k] = pF[k].filter((x) => x !== b.dataset.v); pLimit = 24; return render(); }
    const k = b.dataset.pf, f = pfDraft; if (!f) return;
    if (k === "back") { pfOpen = false; pfDraft = null; render(); return window.scrollTo(0, 0); }
    if (k === "apply") { const a = +f.ageMin, z = +f.ageMax; if (f.ageMin !== "" && f.ageMax !== "" && a > z) { f.ageMin = String(z); f.ageMax = String(a); } pF = f; pfOpen = false; pfDraft = null; pLimit = 24; render(); return window.scrollTo(0, 0); }
    if (k === "clear") { pfDraft = PF0(); return render(); }
    if (k === "agep") { const same = String(f.ageMin) === b.dataset.a && String(f.ageMax) === b.dataset.b; f.ageMin = same ? "" : b.dataset.a; f.ageMax = same ? "" : b.dataset.b; return render(); }
    const v = b.dataset.v, i = f[k].indexOf(v); i >= 0 ? f[k].splice(i, 1) : f[k].push(v);
    if (k === "kids" && i < 0) f.kids = [v]; // มีบุตร or ไม่มีบุตร, not both
    b.setAttribute("aria-pressed", f[k].includes(v)); if (k === "kids") document.querySelectorAll('[data-pf="kids"]').forEach((x) => x.setAttribute("aria-pressed", f.kids.includes(x.dataset.v)));
    pfGo(S.prospects.filter(inScope));
  });
  document.addEventListener("input", (e) => {
    if (!pfDraft || (e.target.id !== "pfAgeMin" && e.target.id !== "pfAgeMax")) return;
    const v = e.target.value.replace(/\D/g, "").slice(0, 2); pfDraft[e.target.id === "pfAgeMin" ? "ageMin" : "ageMax"] = v === "" ? "" : String(Math.max(1, Math.min(99, +v)));
    document.querySelectorAll('[data-pf="agep"]').forEach((x) => x.setAttribute("aria-pressed", String(pfDraft.ageMin) === x.dataset.a && String(pfDraft.ageMax) === x.dataset.b));
    pfGo(S.prospects.filter(inScope));
  });
  // แบบตาราง: one row per name · the same button as the card · tap a heading with ↕ to sort · tap a row to open, as a card does
  function pTable(rows) {
    const lastOf = (p) => p.last || p.created || "";
    const cols = [["name", "ชื่อ", (p) => pName(p)], ["stage", "ขั้น", (p) => (p.listed ? -1 : p.stage) + (statusOf(p) === "no" ? 10 : 0)], ["age", "อายุ", (p) => ageOf(p) == null ? -1 : ageOf(p)], ["last", "ติดต่อล่าสุด", lastOf]];
    if (pTSort.k) { const c = cols.find((x) => x[0] === pTSort.k); rows = rows.slice().sort((a, b) => { const x = c[2](a.p), y = c[2](b.p); return (x > y ? 1 : x < y ? -1 : 0) * pTSort.dir; }); }
    const th = (k, t) => { const c = cols.find((x) => x[0] === k); return c ? '<th scope="col"><button type="button" class="pt-sort" data-act="pTSort" data-v="' + k + '" aria-label="เรียงตาม' + t + '">' + t + ' <span aria-hidden="true">' + (pTSort.k === k ? (pTSort.dir > 0 ? "↑" : "↓") : "↕") + "</span></button></th>" : '<th scope="col">' + t + "</th>"; };
    const inc = (v) => v ? v.replace(/,000,000/g, " ล้าน").replace(/,000/g, "K").replace(/^ไม่เกิน /, "≤ ").replace(/^มากกว่า /, "> ") : "—";
    return '<div class="pt-wrap tbl-wrap"><table class="pt"><thead><tr>' + th("name", "ชื่อ") + th("stage", "ขั้น") + th("age", "อายุ") + '<th scope="col">เพศ</th><th scope="col">รายได้/ปี</th><th scope="col">ครอบครัว</th><th scope="col">สนใจ</th>' + th("last", "ติดต่อล่าสุด") + '<th scope="col"><span class="sr-only">ทำต่อ</span></th></tr></thead><tbody>' +
      rows.map(({ p, inf }) => { const so = statusOf(p), [bc, bt] = cardBadge(p), hid = masked(p), a = hid ? null : ageOf(p), kids = hid ? null : kidsOf(p), mar = hid ? "" : knowVal(p, "marital"), want = hid ? [] : catNow(knowVal(p, "want")); // V358 · a team member's name: personal data stays hidden
        return "<tr" + (so === "no" ? ' class="is-no"' : ' data-open="' + p.id + '" tabindex="0"') + '><th scope="row" class="pt-name"><b>' + esc(pName(p)) + '</b><small>' + esc(srcLabel(p)) + "</small></th>" +
          '<td><span class="chip ' + bc + '">' + bt + "</span></td><td class=\"n\">" + (a == null ? "—" : a) + "</td><td>" + ((!hid && knowVal(p, "sex")) || "—") + "</td><td>" + inc(hid ? "" : knowVal(p, "income")) + "</td>" +
          "<td>" + ([mar, kids == null ? "" : kids ? "บุตร " + kids : "ไม่มีบุตร"].filter(Boolean).join(" · ") || "—") + "</td><td>" + (want.length ? want.map((w) => w.replace(/^คุ้มครอง/, "").replace(" (บำนาญ)", "")).join(" · ") : "—") + "</td>" +
          "<td>" + (p.last ? daysTxt(daysAgo(p.last)) : "—") + '</td><td class="pt-act">' + cardBtn(p, inf, so) + "</td></tr>"; }).join("") + "</tbody></table></div>";
  }
  /* ---------- list card: who · what to know now · one button ---------- */
  const daysTxt = (n) => (n <= 0 ? "วันนี้" : n === 1 ? "เมื่อวาน" : n + " วันก่อน");
  // the one thing the agent should know about this person right now, and how urgent it is
  function cardInfo(p) {
    const so = statusOf(p), evs = S.events.filter((e) => e.prospectId === p.id && e.date >= todayISO).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const due = S.tasks.find((t) => t.prospectId === p.id && t.status !== "done" && t.date <= todayISO && (t.kind === "callback" || t.cb));
    const appt = S.tasks.find((t) => t.prospectId === p.id && t.kind === "appt" && t.date === todayISO && t.status !== "done");
    const since = daysAgo(p.last || p.created), stuck = !p.listed && active(p) && p.stage < STG.ISSUED && curSeg(p).days >= STUCK_DAYS && since >= STUCK_DAYS;
    const evTxt = (e) => (/^นัด/.test(evLabel(e)) ? "มี" : "มีนัด") + evLabel(e) + " " + (e.date === todayISO ? "วันนี้" : e.date === iso(addDays(TODAY, 1)) ? "พรุ่งนี้" : thDate(e.date, { weekday: "short", day: "numeric", month: "short" })) + " " + e.time + " น.";
    if (so === "no") return { rank: 7, icon: "", text: "ปฏิเสธ" + (p.declined && p.declined.length ? " · " + p.declined.join(", ") : "") + (p.last ? " · " + daysTxt(daysAgo(p.last)) : ""), tone: "mute" };
    if (so === "later") return { rank: 6, icon: "cal", text: "พักไว้ · ติดต่อใหม่ " + thDate(p.snoozeUntil || todayISO, { day: "numeric", month: "short" }), tone: "" };
    if (evs[0] && evs[0].date === todayISO) return { rank: 0, icon: "cal", text: evTxt(evs[0]), tone: "now", appt };
    const bn = isCustomer(p) && bdayNext(p);
    if (bn && bn.days <= 7) return { rank: bn.days === 0 ? 0.5 : 4.5, icon: "user", text: bn.days === 0 ? "วันนี้วันเกิด" : "วันเกิดอีก " + bn.days + " วัน", tone: bn.days === 0 ? "now" : "" };
    // V242 · only a call-back the customer asked for says so; a follow-up the system set says what it is (or the coming meeting)
    if (due) { const asked = /นัดให้ติดต่อ|ขอให้ติดต่อ|ให้ติดต่อกลับ/.test(due.reason || ""); return { rank: 1, icon: evs[0] && !asked ? "cal" : "phone", text: evs[0] && !asked ? evTxt(evs[0]) : due.date < todayISO ? (asked ? "ค้างติดต่อกลับตั้งแต่ " : "ค้างติดตามตั้งแต่ ") + thDate(due.date) : asked ? "ขอให้ติดต่อกลับวันนี้" : "ถึงวันติดตามวันนี้", tone: "now" }; }
    if (stuck) return { rank: 2, icon: "", text: "ไม่ได้คุยกันมา " + since + " วัน", tone: "warn" };
    if (!hasContact(p) && p.listed) return { rank: 3, icon: "phone", text: "ยังไม่ได้บันทึกเบอร์หรือ LINE", tone: "" };
    if (evs[0]) return { rank: 4, icon: "cal", text: evTxt(evs[0]), tone: "" };
    const cbNext = S.tasks.filter((t) => t.prospectId === p.id && t.status !== "done" && t.date > todayISO && (t.kind === "callback" || t.cb)).sort((a, b) => a.date.localeCompare(b.date))[0];
    if (cbNext && p.listed) return { rank: 4.2, icon: "phone", text: "ติดต่อครั้งถัดไป " + (cbNext.date === iso(addDays(TODAY, 1)) ? "พรุ่งนี้" : thDate(cbNext.date, { weekday: "short", day: "numeric", month: "short" })) + (cbNext.time ? " " + cbNext.time + " น." : ""), tone: "" };
    if (p.cpId && !touches(p).length) return { rank: 1.5, icon: "phone", text: "รับจาก Call Program " + (p.created === todayISO ? "วันนี้" : thDate(p.created, { day: "numeric", month: "short" })) + " · ยังไม่ได้โทร", tone: "now" };
    if (p.listed && !p.last) return { rank: 3, icon: "user", text: "ยังไม่เคยคุย · เพิ่ม" + (daysAgo(p.created) <= 0 ? "วันนี้" : "เมื่อ " + daysTxt(daysAgo(p.created))), tone: "" };
    if (isClient(p)) { const an = afterNext(p); return { rank: an.k === "greet" ? 5.5 : 4.6, icon: an.k === "greet" ? "" : "check", text: an.t, tone: "" }; }
    if (isCustomer(p) && p.stage === STG.APPLY) return { rank: 4.6, icon: "board", text: "ถัดไป: ติดตามเอกสาร / การอนุมัติ", tone: "" };
    const lo = (p.offers || []).slice(-1)[0];
    if (lo && !p.listed && p.stage === STG.PRESENT && (lo.reply === "think" || lo.reply === "adjust")) return { rank: 5, icon: "board", text: "เสนอ" + catName(lo.cat) + (lo.premium ? " " + baht0(lo.premium) + "/ปี" : "") + " · " + (lo.reply === "think" ? "รอคำตอบ" : "ขอปรับแผน"), tone: "" };
    if (p.chance && p.stage === STG.PROSPECT) return { rank: { high: 4.8, mid: 4.9, low: 5.1 }[p.chance], icon: "cal", text: "โอกาสเข้าพบ" + CHANCE[p.chance] + " · คุยล่าสุด " + daysTxt(since), tone: "" };
    return { rank: 5, icon: "", text: (p.lastTalk === p.last || !p.lastResult || /คุย|สนใจ/.test(p.lastResult) ? "คุยล่าสุด " : "ติดต่อล่าสุด ") + daysTxt(since) + (p.lastResult ? " · " + say(p.lastResult).replace(/^สนใจ · /, "") : ""), tone: "" };
  }
  function cardBadge(p) {
    const so = statusOf(p);
    if (so === "no") return ["hot", "ปฏิเสธ"];
    if (so === "later") return ["warm", "พักไว้"];
    if (p.listed) return ["plain", "รายชื่อใหม่"];
    if (isEnded(p)) return ["plain", "สิ้นสุด"];
    return p.stage === STG.ISSUED ? ["ok", "ลูกค้า"] : ["info", STAGES[p.stage].label];
  }
  // V341 · every card says where the name came from: one text tag (same look for every channel), then one line of what matters for that channel
  function srcLabel(p) {
    const s2 = p.source || SOURCES[0];
    if (s2 === "แบบสำรวจ 4 บัญชีชีวิต") return s2;
    if (s2 === SOURCES[1]) return p.cpId ? "Call Program" : "บริษัทส่งให้";
    if (s2 === SOURCES[2]) return "ฟอร์มส่วนตัว";
    if (s2 === SOURCES[3]) return "มอบหมายจาก UM";
    if (s2 === SOURCES[4]) return "มอบหมายจาก Admin";
    if (s2 !== SOURCES[0]) return s2;
    if (p.refBy || p.met === MET[3]) return "ลูกค้าแนะนำ";
    if (p.met === MET[0]) return "กิจกรรม";
    return "ตัวแทนเพิ่มเอง";
  }
  function srcKey(p) {
    const lowName = (k) => (LC_ACC.find((a) => a.k === k) || {}).t || "";
    if (p.lws) return "ผลสำรวจ: <b class=\"lc-lv " + ({ "ชีวิตสมดุล": "ok", "เริ่มเสียสมดุล": "w", "เสี่ยงเสียสมดุลระยะยาว": "x" }[p.lws.level] || "") + "\">" + esc(p.lws.level) + "</b>" + (p.lws.level !== "ชีวิตสมดุล" && p.lws.low && p.lws.low.length ? " · ควรเติม: " + p.lws.low.map(lowName).join(", ") : "") + (p.lws.consent === false ? ' · <b class="lc-lv x">ไม่ยินยอมให้นำเสนอ</b>' : "");
    if (p.co && p.co.product) return "สนใจ: " + esc(p.co.product);
    if (p.refBy) { const r = findP(p.refBy); return r && !masked(r) ? "แนะนำโดย <b>" + esc(pName(r)) + "</b>" : ""; }
    if (p.met && p.met !== MET[3] && p.met !== MET[4] && p.met !== MET[0]) return "พบจาก: " + esc(say(p.met).replace(/\s*\(.*\)$/, ""));
    return "";
  }
  const srcRows = (p) => { const k = srcKey(p); return '<div class="lc-src"><span class="lc-srct">' + esc(srcLabel(p)) + "</span></div>" + (k ? '<p class="lc-key">' + k + "</p>" : ""); };
  // V356 · the one button of a name, the same on its card and its table row
  function cardBtn(p, inf, so) {
    let btn = "";
    if (!masked(p) && so !== "no") {
      const B = (act, label, extra, ghost) => '<button class="btn lc-btn' + (ghost ? " ghost-btn" : "") + '" type="button" data-act="' + act + '" data-id="' + p.id + '"' + (extra || "") + ">" + label + "</button>";
      if (inf.appt) btn = '<button class="btn lc-btn" type="button" data-act="logMeet" data-id="' + inf.appt.id + '">บันทึกผลการพบ</button>';
      else if (so === "later" || p.snoozeUntil > todayISO) btn = B("goNext", "ดูข้อมูล", "", true);
      else if (p.listed) {
        if (!hasContact(p)) btn = B("addContact", "เพิ่มช่องทางติดต่อ");
        else if (!touches(p).length) btn = B("firstGo", "เริ่มทักทาย");
        else { const r = nextRec(p); btn = r.key === "retry" ? B("touch", "ลองทักอีกครั้ง", ' data-purpose="retry"') : r.key === "know" ? B("touch", "ทำความรู้จักมากขึ้น", ' data-purpose="know"') : r.key === "meet" ? B("goNext", "นัดหมาย") : r.key === "info" ? B("goNext", "เก็บข้อมูลเพิ่ม") : B("goNext", "ดูข้อมูล", "", true); }
      } else if (isClient(p)) { const pol = polLast(p); btn = pol && !pol.delivered ? B("followOffer", "ส่งมอบกรมธรรม์") : clientBtn(p); } // V360 · ขั้น 6
      else if (p.stage === STG.APPLY) btn = B("followOffer", "อัปเดตสถานะใบคำขอ"); // V360 · ขั้น 5
      else if (p.stage === STG.PRESENT) { btn = B("followOffer", "ติดตามผลการเสนอขาย"); } // V249 · the application page / the follow-up with its outcomes
      else if (p.stage === STG.ANALYZE) btn = B("followOffer", "ดูผลวิเคราะห์"); // V360 · ขั้น 3 first, then ถัดไป → เสนอขาย
      else if (prospectAct(p)) { const a = prospectAct(p); btn = a.page === "rec" ? B("touch", a.label) : B("detail", a.label); }
      else { const k = stepKey(p).key; btn = k === "touch" ? B("touch", touches(p).length ? "ติดต่ออีกครั้ง" : "ติดต่อครั้งแรก") : k === "info" || k === "analyzed" ? B("followOffer", "กรอกข้อมูลผู้มุ่งหวัง") : B("goNext", "นัดพบ"); }
    }
    return btn;
  }
  function listCard(p, inf) {
    const [bc, bt] = cardBadge(p), so = statusOf(p);
    const icons = (p.cSaved ? '<span class="lc-ic" title="บันทึกเบอร์แล้ว" aria-label="บันทึกเบอร์แล้ว">' + ico("phone") + "</span>" : "") + (p.cLine ? '<span class="lc-ic lc-ln" title="เพิ่มเพื่อน LINE แล้ว" aria-label="เพิ่มเพื่อน LINE แล้ว">' + ico("script") + "</span>" : "");
    const btn = cardBtn(p, inf, so);
    // V325 · a declined name is view only: its card does not open anything
    return '<article class="lcard' + (so === "no" ? " is-no" : "") + '"' + (so === "no" ? "" : ' data-open="' + p.id + '"') + '><div class="lc-top">' + (so === "no" ? '<b class="lc-name lc-name-ro">' + esc(pName(p)) + "</b>" : '<button type="button" class="linkbtn lc-name" data-act="detail" data-id="' + p.id + '">' + esc(pName(p)) + "</button>") + icons + '<span class="chip ' + bc + '">' + bt + "</span></div>" + srcRows(p) +
      '<div class="lc-info ' + inf.tone + '">' + (inf.icon ? ico(inf.icon) : "") + "<span>" + esc(inf.text) + "</span></div>" + (multi() ? '<div class="lc-who">ดูแลโดย ' + esc(agentName(p.agentId)) + "</div>" : "") + btn + "</article>";
  }
  // a name card: dashed outline, no sales stage yet, and the one next step to take

