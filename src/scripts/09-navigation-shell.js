  /* ---------- navigation ---------- */
  const VIEWS = [
    { id: "home", th: "หน้าหลัก", desc: "วันนี้ลุยอะไรกันดี?" },
    { id: "prospects", th: "รายชื่อ", title: "รายชื่อของฉัน", desc: "รายชื่อและผู้มุ่งหวังทั้งหมด" },
    { id: "planner", th: "คำนวณแผนงาน", desc: "ใส่เป้าหมาย FYP แล้วให้ระบบคำนวณกิจกรรมที่ต้องทำ" },
    { id: "calendar", th: "ปฏิทิน", desc: "จัดการนัดหมายและวางแผนการพบ" },
    { id: "script", th: "เครื่องมือชวนคุย", desc: "เลือกเครื่องมือที่ต้องการใช้" },
    { id: "users", th: "การใช้งาน", desc: "ใครใช้ระบบ · นับจากการบันทึกกิจกรรม", admin: true },
    { id: "rewards", th: "ของรางวัล", desc: "รางวัลที่ผู้ใช้ได้รับ การส่งมอบ และคลังของรางวัล", admin: true },
    { id: "myprize", th: "รางวัลของฉัน", nav: false }, // V357 · opened from the trophy button in the top bar, not a menu item
    { id: "surveys", th: "แบบสำรวจ", title: "แบบสำรวจมาตรฐาน", desc: "คำถามที่ตัวแทนใช้ในสำรวจความคิดเห็นด้านประกันชีวิต", admin: true }, // V361
    { id: "prodopts", th: "ทางเลือกผลิตภัณฑ์", desc: "แบบประกันและเบี้ยตัวอย่างของ Option 1–3 ตามกลุ่มลูกค้า ที่ตัวแทนเห็นในขั้นวิเคราะห์ข้อมูล", admin: true }, // V364
    { id: "boost", th: "ตั้งค่าการกระตุ้น", desc: "มีผลกับตัวแทนและ UM ทุกคน · ปีผลงาน ม.ค.–ธ.ค.", admin: true } // V354 · a page, no longer a popup
  ];
  // Admin does not sell: no names, tasks or own plan; an overview, users, rewards, the team plans instead
  // V296 · WHAM is no longer a menu (its data stays: the team home and plans count from it) · admin: ดูแผนงาน
  function viewsFor() {
    // V352 · Admin: three pages, each one job · ของรางวัล (opens first) · แผนงาน · การใช้งาน (the old overview and users pages merged)
    if (S.role === "admin") return ["rewards", "planner", "users", "surveys", "prodopts", "boost"].map((id) => Object.assign({}, VIEWS.find((v) => v.id === id), id === "planner" ? { th: "แผนงาน", title: "แผนงาน", desc: "แผนที่ผู้ใช้ทุกเขตสร้างเอง · ดูได้อย่างเดียว" } : {}));
    return VIEWS.filter((v) => !v.admin && v.nav !== false && (v.id !== "script" || S.role === "agent")); // V284 · scripts: agents only
  }
  let current = "home";
  try { const h = location.hash.slice(1), v = localStorage.getItem("aam-view2"); current = VIEWS.some((x) => x.id === h) ? h : VIEWS.some((x) => x.id === v) ? v : "home"; } catch (e) {}

  function renderChrome() {
    // V280 · the same count as the home list: one card per person (+ tasks without a person + the plan card)
    const ptc = planTasks(scope()), openT = todayTasks(scope()).filter((t) => t.status !== "done" && (!isRestToday(scope()) || t.kind === "appt"));
    const pending = openT.filter((t) => !t.prospectId).length + new Set(openT.filter((t) => t.prospectId).map((t) => t.prospectId)).size + ptc.total - ptc.done;
    const toReview = S.role === "agent" || S.role === "manager" || S.role === "tm" ? cheersFor(S.role === "agent" ? scope()[0] : me().id).length : 0; // V192 · unread cheers wait in the planner
    // "ติดตามการขาย" is a team tool: UM and Admin only
    if (current !== "person" && current !== "greet" && !(current === "myprize" && S.role !== "admin") && !viewsFor().some((v) => v.id === current)) current = "home";
    const items = viewsFor().map((v) => ({ v, cnt: v.id === "home" && pending && S.role !== "admin" && ownView() ? '<span class="cnt">' + (pending > 99 ? "99+" : pending) + "</span>" : v.id === "planner" && toReview ? '<span class="cnt">' + toReview + "</span>" : "" }));
    $("#sideNav").innerHTML = items.map(({ v, cnt }) => '<button type="button" class="navbtn" data-view="' + v.id + '"' + (v.id === navCur() ? ' aria-current="page"' : "") + ">" + ico(v.id) + "<span>" + v.th + "</span>" + cnt + "</button>").join("") +
      '<div class="side-note">Prototype พร้อมข้อมูลตัวอย่าง แสดงเฉพาะข้อมูลเชิงกิจกรรม</div>';
    $("#tabNav").style.setProperty("--tabs", items.length);
    $("#tabNav").innerHTML = items.map(({ v, cnt }) => '<button type="button" data-view="' + v.id + '"' + (v.id === navCur() ? ' aria-current="page"' : "") + ">" + ico(v.id) + "<span>" + v.th + "</span>" + cnt + "</button>").join("");
    tabH(); // V367 · the bar ย้อนกลับ / บันทึก of ขั้น 4–6 sits right above the menu, whatever its height
    const u = me();
    // V358 · gift button (was a trophy, V357) beside the name on every page (not Admin) · a green dot when a spin or a gift box waits
    prizeBtnSync();
    $("#userBox").innerHTML = "<div><b>" + esc(staffName(u)) + "</b>" + roleMenu() + "</div>";
  }
  function navCur() { return current === "person" ? personBack : current === "greet" ? (greetBack === "person" ? personBack : greetBack) : current; }
  function go(v) { current = v; try { if (v !== "person" && v !== "greet") { localStorage.setItem("aam-view2", v); localStorage.removeItem("aam-page"); } else localStorage.setItem("aam-page", JSON.stringify(v === "person" ? { v, id: personId, back: personBack } : { v, id: greetId, back: greetBack, pback: personBack, mode: recMode, meet: !!(cfPage && cfPage.meet), step: cfPage ? cfPage.step : "", task: ((tcPage && tcPage.task) || (cfPage && cfPage.task) || {}).id || "" })); } catch (e) {} render(); window.scrollTo(0, 0); }
  /* UM and Admin pick whose data to see, right under the page title */
  // one list in the order of the organisation: area → TM (only where there is one) → UM → agents
  /* V262 · one searchable picker for every team view (UM, TM, Admin): type part of a name, surname, team or area.
     With no search it lists the level that is picked and everything below it; the breadcrumb goes back up. */
  let vpOpen = false, vpQ = "", vpAct = 0;
  const vpCount = (node) => nodeAgents(node).length;
  // the kind ("เขต", "ทีม UM", "ตัวแทน" …) shows as a chip beside it, so the label is just the name
  function vpLabel(node) {
    if (node.startsWith("pick:")) { const L = nodeAgents(node); return L.slice(0, 3).map((a) => firstName(a)).join(", ") + (L.length > 3 ? " และอีก " + (L.length - 3) + " คน" : "") + " (" + L.length + " คน)"; }
    const nm = (n) => /^(area|team):/.test(n) ? TEAMS[n.slice(5)] : n.startsWith("tm:") || n.startsWith("um:") ? staffName(userById(n.slice(3))) : n === "all" ? "ทุกเขต" : staffName(userById(n));
    if (node === "all") return "ทุกเขต (" + TEAM_NAMES.length + " เขต · " + vpCount("all") + " คน)";
    if (isGroup(node)) return (node === rootNode() ? "ทั้ง" + (node.startsWith("um:") ? "ทีม · " : node.startsWith("tm:") ? "สายงาน · " : "") : "") + nm(node) + " (" + vpCount(node) + " คน)";
    return nm(node);
  }

  function vpKind(node) {
    if (node.startsWith("pick:")) return "หลายคน";
    if (node === "all") return "ทุกเขต"; if (/^(area|team):/.test(node)) return "เขต"; if (node.startsWith("tm:")) return "สายงาน TM"; if (node.startsWith("um:")) return "ทีม UM";
    const u = userById(node) || {}; return u.role === "manager" ? "UM" : u.role === "tm" ? "TM" : "ตัวแทน";
  }
  // V263 · nothing picked yet (= the whole scope) shows a placeholder for UM, TM; "ทั้งหมด" goes back to it
  const VP_PH = { manager: "เลือกชื่อตัวแทน", tm: "เลือกทีม หรือชื่อตัวแทน" };
  const VP_Q = { manager: "พิมพ์ชื่อหรือนามสกุลตัวแทน", tm: "พิมพ์ชื่อทีม UM หรือชื่อตัวแทน" };
  function vpRootSub() { const r = rootNode(); return (r === "all" ? "ทุกเขต" : r.startsWith("tm:") ? "สายงาน " + nodeName(r, true) : nodeName(r, true)) + " · " + vpCount(r) + " คน"; }
  // every node the role may see, in the order of the organisation (the UM/TM themself is "ของฉัน", not listed)
  function vpAll() {
    const out = [], walk = (node, depth) => { out.push({ node, depth }); nodeKids(node).forEach((k) => walk(k, depth + 1)); };
    walk(rootNode(), 0); return out.filter((x) => !(hasViewTabs() && x.node === me().id));
  }
  function vpList() {
    const all = vpAll(), q = vpQ.trim().toLowerCase();
    if (q) return [{ node: rootNode(), depth: 0 }].concat(all.filter((x) => x.node !== rootNode() && (vpLabel(x.node) + " " + vpKind(x.node)).toLowerCase().includes(q)).slice(0, 60).map((x) => ({ node: x.node, depth: 0, path: true })));
    const cur = viewNode(), base = isGroup(cur) ? cur : nodeUp(cur) || rootNode(), start = all.findIndex((x) => x.node === base);
    if (start < 0) return all;
    const d0 = all[start].depth, out = [all[start]];
    for (let k = start + 1; k < all.length && all[k].depth > d0; k++) out.push(all[k]);
    return (base !== rootNode() ? [all[0]] : []).concat(out.map((x) => ({ node: x.node, depth: x.depth - d0 + (base !== rootNode() ? 1 : 0) })));
  }
  // V283 · people in the picker are ticked (several at once) and shown with "แสดงข้อมูล"; a team or area still opens with one tap
  let vpPick = [];
  const vpPerson = (node) => !isGroup(node) && node !== rootNode();
  const vpFoot = () => '<span class="vp-n" id="vpN" aria-live="polite">' + (vpPick.length ? "เลือกแล้ว " + vpPick.length + " คน" : "แตะชื่อเพื่อเลือก ได้หลายคน") + "</span>" +
    '<button type="button" class="btn sm ghost" data-vpclear' + (vpPick.length ? "" : " disabled") + ">ล้าง</button>" + '<button type="button" class="btn sm primary" data-vpgo' + (vpPick.length ? "" : " disabled") + ">แสดงข้อมูล</button>";
  function vpRows() {
    const list = vpList(), cur = viewNode();
    vpAct = Math.min(vpAct, list.length - 1);
    const none = vpQ.trim() && list.length < 2 ? '<li class="vp-empty" role="presentation">ไม่พบชื่อที่ค้นหา · ลองพิมพ์บางส่วนของชื่อ นามสกุล ทีม หรือเขต</li>' : "";
    return list.map((x, i) => {
      if (x.node === rootNode()) return '<li role="option" id="vpo' + i + '" class="vp-opt vp-all' + (i === vpAct ? " act" : "") + '" data-vpnode="' + esc(x.node) + '" aria-selected="' + (cur === x.node) + '"><span class="vp-t"><b>ทั้งหมด</b><small>' + esc(vpRootSub()) + "</small></span>" + (cur === x.node ? ico("check") : "") + "</li>";
      const up = x.path ? nodePath(x.node).slice(0, -1).map((n) => nodeName(n)).join(" › ") : "";
      if (vpPerson(x.node)) { const on = vpPick.includes(x.node);
        return '<li role="option" id="vpo' + i + '" class="vp-opt vp-person' + (i === vpAct ? " act" : "") + '" data-vpck="' + esc(x.node) + '" aria-selected="' + on + '"><span class="vp-cb" aria-hidden="true">' + ico("check") + "</span><span class=\"vp-t\"><b>" + esc(vpLabel(x.node)) + "</b><small>" + vpKind(x.node) + (up ? " · " + esc(up) : "") + "</small></span></li>"; }
      return '<li role="option" id="vpo' + i + '" class="vp-opt' + (i === vpAct ? " act" : "") + '" data-vpnode="' + esc(x.node) + '" aria-selected="' + (x.node === cur) + '" style="--d:' + x.depth + '"><span class="vp-k">' + vpKind(x.node) + "</span><span class=\"vp-t\"><b>" + esc(vpLabel(x.node)) + "</b>" + (up ? "<small>" + esc(up) + "</small>" : "") + "</span>" + (x.node === cur ? ico("check") : "") + "</li>";
    }).join("") + none;
  }
  function viewPicker() { return '<div class="view-row">' + vpBox() + "</div>" + crumbs(); }
  function vpBox() {
    const cur = viewNode(), ph = cur === rootNode() && VP_PH[S.role];
    const face = ph ? '<span class="vp-ph">' + ph + "</span>" : '<span class="vp-k">' + vpKind(cur) + "</span><b>" + esc(vpLabel(cur)) + "</b>";
    return '<div class="vpick' + (vpOpen ? " open" : "") + '">' +
      '<button type="button" class="vp-btn" id="vpBtn" aria-haspopup="listbox" aria-expanded="' + vpOpen + '" aria-label="' + (ph ? ph + " · ตอนนี้แสดงทั้งหมด" : "เลือกมุมมองข้อมูล · ตอนนี้ " + esc(vpLabel(cur))) + '">' + face + '<span class="vp-caret" aria-hidden="true"><svg class="chev-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></span></button>' +
      (vpOpen ? '<div class="vp-pop"><input type="search" id="vpQ" class="search" role="combobox" aria-expanded="true" aria-controls="vpList" aria-autocomplete="list" autocomplete="off" placeholder="' + (VP_Q[S.role] || "ค้นหาชื่อ นามสกุล ทีม หรือเขต") + '" value="' + esc(vpQ) + '"><ul id="vpList" role="listbox" aria-label="เลือกมุมมองข้อมูล" aria-multiselectable="true">' + vpRows() + '</ul><div class="vp-foot">' + vpFoot() + "</div></div>" : "") +
      "</div>";
  }
  const vpStart = () => { const c = viewNode(); vpPick = c.startsWith("pick:") ? nodeAgents(c).map((a) => a.id) : vpPerson(c) && !(hasViewTabs() && c === me().id) ? [c] : []; };
  function vpTick(li) { const id = li.dataset.vpck, on = !vpPick.includes(id); vpPick = on ? vpPick.concat(id) : vpPick.filter((x) => x !== id); li.setAttribute("aria-selected", on); const f = $(".vp-foot"); if (f) f.innerHTML = vpFoot(); }
  function vpGo() { if (!vpPick.length) return; const ids = vpPick.filter((id) => canSee(id)); vpSet(ids.length === 1 ? ids[0] : "pick:" + ids.join(",")); }
  function vpSet(node) { vpPick = []; vpOpen = false; vpQ = ""; vpAct = 0; S.view = node === rootNode() ? "all" : node; save(); render(); }
  function vpClose(focus) { if (!vpOpen) return; vpOpen = false; vpQ = ""; vpAct = 0; render(); if (focus) { const b = $("#vpBtn"); if (b) b.focus(); } }
  document.addEventListener("click", (e) => {
    const ck = e.target.closest("[data-vpck]"); if (ck) return vpTick(ck);
    if (e.target.closest("[data-vpgo]")) return vpGo();
    if (e.target.closest("[data-vpclear]")) { vpPick = []; const l = $("#vpList"); if (l) l.innerHTML = vpRows(); const f = $(".vp-foot"); if (f) f.innerHTML = vpFoot(); return; }
    const o = e.target.closest("[data-vpnode]"); if (o) return vpSet(o.dataset.vpnode);
    if (e.target.closest("#vpBtn")) { vpOpen = !vpOpen; vpQ = ""; vpAct = 0; if (vpOpen) vpStart(); render(); const q = $("#vpQ"); if (q) q.focus(); return; }
    if (vpOpen && !e.target.closest(".vp-pop")) vpClose(false);
  });
  document.addEventListener("input", (e) => { if (e.target.id !== "vpQ") return; vpQ = e.target.value; vpAct = 0; const l = $("#vpList"); if (l) l.innerHTML = vpRows(); });
  document.addEventListener("keydown", (e) => {
    if (!vpOpen || !e.target.closest || !e.target.closest(".vpick")) return;
    const n = vpList().length;
    if (e.key === "Escape") { e.preventDefault(); return vpClose(true); }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); vpAct = (vpAct + (e.key === "ArrowDown" ? 1 : n - 1)) % Math.max(1, n); const l = $("#vpList"); if (l) { l.innerHTML = vpRows(); const a = l.querySelector(".act"); if (a) { a.scrollIntoView({ block: "nearest" }); $("#vpQ").setAttribute("aria-activedescendant", a.id); } } return; }
    if (e.key === "Enter") { e.preventDefault(); const x = vpList()[vpAct]; if (!x) return; if (vpPerson(x.node)) { const li = document.getElementById("vpo" + vpAct); if (li) vpTick(li); } else vpSet(x.node); }
  });

  // where you are, and one tap back up (hidden when already at the top of your own level)
  function crumbs() {
    const path = nodePath(viewNode()); if (path.length < 2) return "";
    return '<nav class="crumbs" aria-label="ระดับที่กำลังดู">' + path.map((node, i) => i === path.length - 1 ? "<b>" + esc(nodeName(node)) + "</b>" : '<button type="button" class="linkbtn" data-node="' + (i === 0 ? "all" : node) + '">' + esc(nodeName(node)) + "</button>").join('<span aria-hidden="true">›</span>') + "</nav>";
  }
  /* prototype-only role switch, floated at the right of the page title */
  let demoOpen = false;
  // prototype only: the role under the user's name opens a list to switch role; the demo tools sit below it
  const ROLE_SHORT = { agent: "ตัวแทน", manager: "ผู้บริหารหน่วย", tm: "ผู้อำนวยการ", admin: "ผู้ดูแลระบบ" };
  function roleMenu() {
    const um = userById(ROLE_USER.manager), tm = userById(ROLE_USER.tm);
    const roleDesc = { agent: "เห็นและจัดการข้อมูลของตนเอง", manager: um.position + " · เห็นข้อมูลตนเองและตัวแทนในสังกัด", tm: "เห็นข้อมูล UM และตัวแทนในสายงานของตนเอง (" + nodeKids("tm:" + tm.id).length + " ทีม UM)", admin: "เห็นข้อมูลทุกเขต และทุกระดับทั่วทั้งองค์กร" };
    return '<div class="demo role-menu"><button type="button" class="role-btn" id="demoFab" aria-haspopup="true" aria-expanded="' + demoOpen + '" aria-controls="demoPanel" aria-label="สิทธิ์ผู้ใช้งาน: ' + ROLE_SHORT[S.role] + ' แตะเพื่อเปลี่ยน">' + ROLE_SHORT[S.role] + ' <span class="role-caret" aria-hidden="true"><svg class="chev-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></span></button>' +
      '<div class="demo-panel" id="demoPanel"' + (demoOpen ? "" : " hidden") + '><div class="demo-head"><b>จำลองสิทธิ์ผู้ใช้งาน</b><span>สำหรับนำเสนอ Prototype เท่านั้น ระบบจริงจะใช้สิทธิ์ตามการเข้าสู่ระบบ</span></div>' +
      '<div class="demo-roles" role="group" aria-label="เลือกสิทธิ์">' + ROLES.map((r) => '<button type="button" data-role="' + r + '" aria-pressed="' + (S.role === r) + '"><b>' + ROLE_LABEL[r] + " (" + ROLE_SHORT[r] + ")" + (S.role === r ? '' : "") + "</b><small>" + roleDesc[r] + "</small></button>").join("") + "</div>" +
      '<div class="demo-tools"><div class="lbl muted">เครื่องมือจำลอง</div>' + '<button type="button" class="btn sm" data-reset>ใส่ข้อมูลตัวอย่าง</button><button type="button" class="btn sm" data-empty>ล้างข้อมูลทั้งหมด</button></div></div></div>';
  }
  // page tips removed: no "got it" bar at the top of any page
  function tipBar() {
    return "";
  }
  let phOff = false; // V315 · set by the planner while its empty first page is drawn
  function head(desc, actions) {
    const v = viewsFor().find((x) => x.id === current) || VIEWS.find((x) => x.id === current);
    // V314 · these two pages open straight on their card: no title block and no work-day button on top (the page name stays for screen readers)
    if (current === "script" || phOff) return '<h1 class="ph-none">' + (v.title || v.th) + "</h1>";
    return '<div class="page-head' + (actions && S.role === "agent" && (current === "home" || current === "planner") ? " ph-top" : current === "prospects" && actions ? " ph-two" : current === "calendar" ? " ph-cal" : "") + '"><div><h1>' + (current === "prospects" && hasViewTabs() && !myTab() ? "รายชื่อของทีม" : current === "prospects" && S.role === "admin" ? "รายชื่อในเขต" : v.title || v.th) + (v.en ? ' <small class="en">' + v.en + "</small>" : "") + "</h1><p>" + (desc || v.desc) + "</p>" + (S.role === "agent" || (current === "planner" && pDetail) || (hasViewTabs() && VT_PAGES.includes(current)) || (S.role === "admin" && current === "planner") ? "" : S.role === "admin" && ADMIN_PAGES.includes(current) ? "" : viewPicker()) + '</div><div class="head-actions">' + "" + (S.role === "admin" && current !== "boost" && current !== "surveys" && ADMIN_PAGES.includes(current) ? '<button class="btn sm" type="button" data-act="xlsx">' + ico("share") + "ส่งออก Excel</button>" : "") + (actions || "") + "</div></div>" + (S.role === "admin" && (current === "users" || (current === "rewards" && rwTab === "give")) ? '<div class="dash-filter ad-filter">' + rangePicker() + viewPicker() + "</div>" : "") + (hasViewTabs() && VT_PAGES.includes(current) && !(current === "planner" && pDetail) ? '<div class="vt-row"><div class="vt-line">' + viewTabs() + (myTab() ? "" : vpBox()) + "</div>" + (myTab() ? "" : crumbs()) + "</div>" : "") + tipBar();
  }
  // V175 · the app may stay open overnight on a phone: when it comes back on another day, it reloads for that day
  const dayCheck = () => { const d = new Date(); d.setHours(0, 0, 0, 0); if (iso(d) !== todayISO) { save(); location.reload(); } };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") dayCheck(); });
  window.addEventListener("focus", dayCheck); setInterval(dayCheck, 60000);
  const ADMIN_PAGES = ["rewards", "planner", "users", "surveys", "prodopts", "boost"];
  function prizeBtnSync() {
    const tb = $("#prizeBtn");
    if (tb) { const own = S.role === "admin" ? null : me().id, bg = own ? ((S.badges || {})[own]) || {} : {}, wait = (bg.spins || []).length + (((bg.sales || {}).boxes) || []).length;
      tb.hidden = !own; tb.setAttribute("aria-current", current === "myprize" ? "page" : "false");
      tb.setAttribute("aria-label", "รางวัลของฉัน" + (wait ? " · มีสิทธิ์รอใช้ " + wait : ""));
      tb.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + RW_ICO.gift + "</svg>" + (wait ? '<span class="pz-dot" aria-hidden="true"></span>' : ""); }
  }
  function render() {
    if (S.role === "admin" && !ADMIN_PAGES.includes(current)) current = "rewards"; // V352 · Admin has no home page
    else if (S.role !== "admin" && (current === "users" || current === "rewards" || current === "boost" || current === "prodopts")) current = "home";
    chainTasks();
    renderChrome();
    $("#main").dataset.page = current; // V362 · lets the layout differ per page on wide screens (not data-view: that name is the menu's)
    $("#main").innerHTML = { home: vHome, myprize: vMyPrize, surveys: vSurveyAdmin, prodopts: vProdOpts, prospects: vProspects, calendar: vCalendar, script: vScript, planner: vPlanner, person: vPerson, greet: vGreet, users: vUsers, rewards: vRewards, boost: vBoost }[current]();
    const own = S.role === "agent" ? "a1" : myTab() ? me().id : null;
    if (own && !document.querySelector(".celebrate")) maybeCelebrate(own);
    if (own) maybeSales(own);
    if (own && !document.querySelector(".celebrate")) maybeYearDone(own);
    if (own && !document.querySelector(".celebrate")) maybeSeasonPop(own);
    maybeWelcome(); // V364 · the first open of the day: a greeting (or the birthday card) · a celebration already on screen greets instead
    if (nbaMsg) { const m = nbaMsg; nbaMsg = ""; setTimeout(() => toast(m), 50); }
    prizeBtnSync(); // the spin/box may be added by the checks above
    navTrack();
  }
  /* V276 · the phone's back button and the browser's back button go back one page inside AAM.
     Every page change is one step; the app's own "‹ ย้อนกลับ" uses the same steps, so both always agree.
     A record page is not restored from history (its form may be stale): going back to it opens the person instead; typed notes are kept as drafts. */
  const NAV = { stack: [], i: -1, quiet: false, skip: 0 };
  function navSnap() { return { current, personId, personBack, personHist, personRec, personStv, fromTask }; }
  function navSig(x) { return [x.current === "greet" ? "person" : x.current, x.current === "person" || x.current === "greet" ? x.personId : "", x.current === "greet" ? "g" : "", x.personHist ? "h" : "", x.personRec ? "r" : "", x.personStv == null ? "" : "s" + x.personStv].join("|"); }
  function navTrack() {
    if (NAV.quiet) return;
    const sn = navSnap(), sig = navSig(sn);
    if (NAV.i >= 0 && NAV.stack[NAV.i].sig === sig) { NAV.stack[NAV.i].snap = sn; return; }
    if (NAV.i > 0 && NAV.stack[NAV.i - 1].sig === sig) { NAV.i--; NAV.stack[NAV.i].snap = sn; NAV.skip++; try { history.back(); } catch (e) { NAV.skip--; } return; } // the app's own back = one step back
    NAV.stack = NAV.stack.slice(0, NAV.i + 1); NAV.stack.push({ sig, snap: sn }); NAV.i++;
    try { if (NAV.i === 0) history.replaceState({ aam: 0 }, ""); else history.pushState({ aam: NAV.i }, ""); } catch (e) {}
  }
  window.addEventListener("popstate", (e) => {
    if (NAV.skip) { NAV.skip--; return; }
    const k = e.state && typeof e.state.aam === "number" ? e.state.aam : null;
    if (k == null || !NAV.stack[k]) return;
    // a window open on top (dialog) closes first, the page stays
    const dlgOpen = document.querySelector("dialog[open]");
    if (dlgOpen && k < NAV.i) { try { dlgOpen.close(); } catch (e2) {} try { history.pushState({ aam: NAV.i }, ""); } catch (e3) {} return; }
    NAV.i = k; const sn = NAV.stack[k].snap;
    current = sn.current === "greet" ? "person" : sn.current; personId = sn.personId; personBack = sn.personBack; personHist = sn.personHist; personRec = sn.personRec; personStv = sn.personStv; fromTask = sn.fromTask;
    if (sn.current === "greet" && !findP(personId)) current = personBack || "home";
    NAV.quiet = true;
    try { go(current); render(); window.scrollTo(0, 0); } finally { NAV.quiet = false; }
    NAV.stack[k].sig = navSig(navSnap()); NAV.stack[k].snap = navSnap();
  });
  // V367 · the height of the bottom menu as --tab-h (0 when the menu is hidden), for things that stick right above it
  function tabH() { const t = $("#tabNav"); const h = t && getComputedStyle(t).display !== "none" ? t.getBoundingClientRect().height : 0; document.documentElement.style.setProperty("--tab-h", Math.round(h) + "px"); }
  window.addEventListener("resize", () => requestAnimationFrame(tabH));
