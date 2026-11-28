  /* ---------- roles & scope ---------- */
  const me = () => userById(ROLE_USER[S.role]);
  function visibleAgents() { return nodeAgents(rootNode()); }
  function scope() { return nodeAgents(viewNode()).map((a) => a.id); }
  /* V261 · UM and TM: one switch "ของฉัน | ภาพรวมทีม" shared by home, planner, prospects, calendar.
     S.view holds the choice, so it stays the same from page to page; "ภาพรวมทีม" remembers the last team pick (S.viewTeam). */
  const hasViewTabs = () => S.role === "manager" || S.role === "tm";
  const VT_PAGES = ["home", "planner", "prospects", "calendar"]; // V296 · no WHAM menu
  const myTab = () => hasViewTabs() && S.view === me().id;
  function viewTabs() {
    if (!hasViewTabs() || !VT_PAGES.includes(current)) return "";
    const mine = myTab();
    return '<div class="vtabs" role="tablist" aria-label="มุมมองข้อมูล">' + [["me", "กิจกรรมของฉัน", mine], ["team", "กิจกรรมของทีม", !mine]].map(([k, l, on]) => '<button type="button" role="tab" class="vtab" data-vtab="' + k + '" aria-selected="' + on + '">' + l + "</button>").join("") + "</div>";
  }
  function setViewTab(k) {
    if (k === "me") { if (S.view !== me().id) S.viewTeam = S.view; S.view = me().id; }
    else { const t = S.viewTeam; S.view = t && t !== me().id && (t === "all" || canSee(t)) ? t : "all"; }
    save();
  }
  const inScope = (x) => scope().includes(x.agentId);
  const multi = () => scope().length > 1;
  // V282 · looking at one's own work (agent; UM/TM on "ของฉัน"): the only place a name can be added (BR-03: no adding for someone else)
  const ownView = () => { const s = scope(), m = me(); return !!m && s.length === 1 && s[0] === m.id; };
  const agentName = (id) => staffName(userById(id));
  function defaultOwner() { if (S.role === "manager" || S.role === "tm") return me().id; const s = scope(); if (s.length === 1) return s[0]; const m = me(); return AGENTS.includes(m) && s.includes(m.id) ? m.id : s[0]; }

  /* ---------- icons ---------- */
  const SVG = {
    line: '<path d="M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H10l-5 4v-4.2A3 3 0 0 1 4 13z"/>',
    hist: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.5c1.9.8 3 2.8 3 5.5"/>',
    rewards: '<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1.5S9 8 12 8zM12 8c2-4 6-4 6-1.5S15 8 12 8z"/>',
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
    prospects: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6"/><path d="M19 8v6M16 11h6"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    script: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
    surveys: '<rect x="5" y="3.5" width="14" height="18" rx="2"/><path d="M9 3.5h6v3H9z"/><path d="M8.5 11.5l1.5 1.5 3-3M8.5 16.5l1.5 1.5 3-3M15 12h1.5M15 17h1.5"/>',
    prodopts: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="9.5" y="4" width="5" height="16" rx="1.5"/><rect x="16" y="4" width="5" height="16" rx="1.5"/><path d="M5.5 8h0M12 8h0M18.5 8h0"/>', // V364 · ทางเลือกผลิตภัณฑ์ (3 columns)
    wham: '<path d="M3 4h18l-7 8v6l-4 2v-8z"/>',
    planner: '<path d="M3 20h18L15 10l-3.5 5L9 12z"/><path d="M15 10V3.5"/><path d="M15 3.8l4.5 1.6L15 7"/>', // V260 · "พิชิตเป้าหมาย": a flag on the summit
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    repeat: '<path d="M13.5 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8.9"/><path d="M13.5 3L18 7.5v5.1"/><path d="M13.5 3v4.5H18"/><path d="M8 11h4M8 15h3"/><circle cx="17" cy="17" r="4.5"/><path d="M17 14.8v2.4l1.6 1.1"/>', // V269 · history: a whole page (right and bottom edges run into the clock, no gaps) with a clock
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', // V307
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>', // V305 · เตือนครบรอบ
    userPlus: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-3.9 3.1-7 7-7s7 3.1 7 7M19 8v6M16 11h6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    boost: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>', // V354 · ตั้งค่าการกระตุ้น
    warn: '<circle cx="12" cy="12" r="9.5"/><path d="M12 7.5v5.5M12 16.3v.2"/>', // V352
    camera: '<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13.5" r="3.5"/>', // V352
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
    userCheck: '<circle cx="10" cy="8" r="4"/><path d="M2 21c0-4 3.6-7 8-7 1.6 0 3 .4 4.3 1"/><path d="M15 19l2 2 4-4"/>',
    team: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6"/><circle cx="17" cy="7" r="2.5"/><path d="M17 13c2.8 0 5 1.8 5 5"/>',
    shield: '<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/><path d="M9 12l2 2 4-4"/>',
    board: '<rect x="3" y="3" width="18" height="12" rx="1.5"/><path d="M12 15v3M8 21l4-3 4 3"/><path d="M7 11l3-3 2 2 4-4"/>',
    meet: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 9h18"/><circle cx="12" cy="13.5" r="2"/><path d="M8.5 19c.6-1.8 1.9-2.6 3.5-2.6s2.9.8 3.5 2.6"/>'
  };
  const ico = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + SVG[k] + "</svg>";
  // prospects show a person; customers who have closed show a person with a check
  const avatar = (p) => '<div class="av' + (p.stage >= STG.APPLY ? " won" : "") + '" title="' + (p.stage >= STG.ISSUED ? "ลูกค้า" : "ผู้มุ่งหวัง") + '">' + ico(p.stage >= STG.APPLY ? "userCheck" : "user") + "</div>";

