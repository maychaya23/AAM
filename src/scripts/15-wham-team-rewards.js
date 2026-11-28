  // V353 · the WHAM page (reachable only by an old link since V296) is gone; its stage-change dates stay in the data
  /* ---------- team activation: name milestones, a shared weekly team quest, cheers from the UM ---------- */
  const MILESTONES = [5, 25, 50, 75, 100];
  const CHEERS = [["star", "เยี่ยมมาก"], ["heart", "สู้ ๆ นะ"], ["medal", "ยินดีด้วย"], ["check", "ขอบคุณที่ตั้งใจ"]]; // V354 · line icons (was emoji)
  const CHEER_OLD = { "👏": "star", "💪": "heart", "🎉": "medal", "🙏": "check" }; // cheers sent before V354 keep their stored emoji; shown as the line icon
  const cheerIco = (k) => rwSvg(CHEER_OLD[k] || k);
  const QUEST_PER_PERSON = 40; // names per person per month
  const monthLabel = TODAY.toLocaleDateString("th-TH", { month: "long", year: "numeric" });
  // the team quest belongs to one UM's team: shown when the view is that team or one person in it
  function questUnit() { const v = viewNode(); return v.startsWith("um:") ? v.slice(3) : !isGroup(v) ? v : null; }
  function teamQuest(teamId) {
    const ids = AGENTS.filter((a) => umOf(a) === teamId).map((a) => a.id);
    const added = S.prospects.filter((p) => ids.includes(p.agentId) && p.created >= MONTH0);
    return { ids, goal: QUEST_PER_PERSON * ids.length, done: added.length, byMe: (id) => added.filter((p) => p.agentId === id).length };
  }
  function questBar(id) {
    const team = umOf(userById(id)), q = teamQuest(team), p = pct(q.done, q.goal), mine = q.byMe(id);
    return '<section class="panel team-quest"><div class="tq-head"><div><div class="sec-tag">ภารกิจทีมเดือนนี้ · ' + monthLabel + "</div><h2>" + esc(nodeName("um:" + team)) + " เพิ่มรายชื่อรวม " + q.goal + ' คน</h2></div><span class="tq-num"><b>' + q.done + "</b> / " + q.goal + "</span></div>" +
      '<div class="bar tq-bar" role="progressbar" aria-valuenow="' + p + '" aria-valuemin="0" aria-valuemax="100" aria-label="ความคืบหน้าภารกิจทีม"><i style="width:' + p + '%"></i></div>' +
      '<p class="muted tq-note">' + (q.done >= q.goal ? "ทีมทำภารกิจเดือนนี้สำเร็จแล้ว · " : "") + (q.ids.includes(me().id) ? "ส่วนของคุณ " + mine + " คน · " : "") + "เป้าทีมตั้งอัตโนมัติ คนละ " + QUEST_PER_PERSON + " รายชื่อต่อเดือน ทุกคนช่วยกันดันแถบเดียวกัน</p></section>";
  }
  // V192 · cheers live at the top of the planner (the menu shows how many are unread); one "ขอบคุณ" reads them all
  // V192 · a UM cheers the agents of the own team; the last one sent shows whether it was read
  function canCheer(id) { return S.role === "manager" && id !== me().id && planPeople().includes(id); }
  // V197 · the cheer button sits at the bottom of "กิจกรรมที่ต้องทำ" on a plan someone else owns
  function cheerFoot(id) { return canCheer(id) ? '<div class="pt-cheer"><button class="btn primary pp-cheer" type="button" data-act="cheer" data-id="' + id + '">ส่งกำลังใจ</button>' + cheerSent(id) + "</div>" : ""; }
  function cheerSent(id) {
    const c = (S.cheers || []).filter((x) => x.to === id && x.from === me().id).pop(); if (!c) return "";
    return '<small class="cheer-sent">ส่งแล้ว ' + thDate(c.date, { day: "numeric", month: "short" }) + " · " + (c.seen ? '<b class="ok">อ่านแล้ว</b>' : "ยังไม่อ่าน") + "</small>";
  }
  function cheersFor(id) { return (S.cheers || []).filter((c) => c.to === id && !c.seen); }
  function cheerBanner(id) {
    const list = cheersFor(id);
    if (!list.length) return "";
    return '<section class="cheer cheer-all" aria-label="กำลังใจที่ได้รับ"><div class="cheer-list">' + list.slice().reverse().map((c) => '<div class="cheer-item"><span class="cheer-st" aria-hidden="true">' + cheerIco(c.icon) + '</span><div><b>กำลังใจจาก ' + (userById(c.from) && userById(c.from).role === "tm" ? "TM " : "UM ") + esc(agentName(c.from)) + "</b> <small class=\"muted nw\">" + thDate(c.date, { day: "numeric", month: "short" }) + "</small><br>" + esc(c.text) + (c.note ? " · " + esc(c.note) : "") + "</div></div>").join("") +
      '</div><button class="btn sm" type="button" data-act="cheerOk" data-id="' + id + '">ขอบคุณ</button></section>';
  }
  // at most one full-screen celebration a day per person; each milestone and each team quest celebrates once
  /* ---------- prize wheel: a spin at 25, 50 and 75 names, a set prize at 100; prizes are handed over by Admin ---------- */
  const PRIZES = [{ k: "heart", name: 'ที่บีบมือรูปหัวใจ "ใส่ใจ"', w: 40 }, { k: "key", name: "พวงกุญแจ", w: 30 }, { k: "coffee", name: "บัตรกาแฟ", w: 20 }, { k: "cup", name: "แก้วน้ำ", w: 10 }];
  const GRAND = { k: "bag", name: 'กระเป๋าผ้า "ใส่ใจ"' }; // V300 · no certificate
  // V300 · line icons for the rewards (instead of emoji), drawn in a soft tile: orange = waiting · green = received
  const RW_ICO = { key: '<circle cx="8" cy="15" r="4.5"/><path d="M11.2 11.8L20 3M16.5 6.5l2.5 2.5M14 9l2 2"/>', heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    coffee: '<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M12 3v3"/>', cup: '<path d="M6 4h12l-1.5 16h-9zM6.5 9h11"/>', bag: '<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
    gift: '<path d="M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z"/>',
    wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M12 3v7M12 14v7M3 12h7M14 12h7M5.6 5.6l5 5M13.4 13.4l5 5M18.4 5.6l-5 5M10.6 13.4l-5 5"/>',
    medal: '<circle cx="12" cy="15" r="5"/><path d="M8.5 11L6 3h4l2 5 2-5h4l-2.5 8"/>', check: '<path d="M5 12l5 5 9-10"/>',
    // V352 · more prize icons for the catalog
    shirt: '<path d="M8 3l-5 3 2 4 2-1v12h10V9l2 1 2-4-5-3a4 4 0 0 1-8 0z"/>', umb: '<path d="M3 12a9 9 0 0 1 18 0zM12 12v7a2 2 0 0 1-4 0"/>', pen: '<path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3"/>',
    ticket: '<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10"/>', star: '<path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/>', book: '<path d="M4 4h7a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-5a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h5z"/>' };
  const rwSvg = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (RW_ICO[k] || RW_ICO.gift) + "</svg>";
  /* V352 · the prize catalog: Admin adds, edits and removes prizes, sets how many are left and what each is used for.
     stock null = not set yet (no limit; the draw keeps the old chances) · a number = pieces left, taken off the moment someone wins.
     The draw goes by pieces left; a prize with none left is not drawn. Removing a prize hides it (people who won it keep it). */
  const PZ_ICONS = ["heart", "key", "coffee", "cup", "bag", "gift", "shirt", "umb", "pen", "ticket", "star", "book"];
  const PZ_USE = [["wheel", "วงล้อ", "รายชื่อครบ 25 · 50 · 75 คน"], ["gift", "กล่องของขวัญ", "ปิดการขายรายแรก · ทำกิจกรรมครบตามแผนเดือน"], ["grand", "รางวัลครบ 100 รายชื่อ", "ได้แน่นอน ไม่สุ่ม · มีได้ 1 รายการ"]];
  const PZ_LOW = 5;
  function prizeCat() {
    if (!Array.isArray(S.prizeCat)) S.prizeCat = PRIZES.map((z) => ({ k: z.k, name: z.name, ico: z.k, img: "", stock: null, w: z.w, uses: ["wheel", "gift"] }))
      .concat([{ k: GRAND.k, name: GRAND.name, ico: "bag", img: "", stock: null, w: 0, uses: ["grand"] }]);
    return S.prizeCat;
  }
  const prizeOf = (k) => prizeCat().find((x) => x.k === k) || { k, name: "ของรางวัล", ico: "gift", img: "", uses: [] };
  const pzLeft = (p) => p.stock == null || p.stock > 0;
  const pzPool = (use) => prizeCat().filter((p) => !p.off && (p.uses || []).includes(use) && pzLeft(p));
  const pzGrand = () => prizeCat().find((p) => !p.off && (p.uses || []).includes("grand"));
  const pzGiven = (k) => (S.prizes || []).filter((z) => z.item === k).length;
  // chances: by pieces left; prizes with no number yet count as the largest number set (plenty) · none set at all = the old chances
  function pzWeights(pool) {
    const set = pool.filter((p) => p.stock != null), big = set.length ? Math.max(...set.map((p) => p.stock)) : 0;
    return pool.map((p) => ({ p, w: !set.length ? (p.w || 10) : p.stock != null ? p.stock : big }));
  }
  function pzOdds(use) { const ws = pzWeights(pzPool(use)), t = ws.reduce((a, x) => a + x.w, 0) || 1; return ws.map((x) => ({ p: x.p, pc: Math.round(x.w * 100 / t) })); }
  function pzDraw(use) {
    const ws = pzWeights(pzPool(use)); if (!ws.length) return null;
    let r = Math.random() * ws.reduce((a, x) => a + x.w, 0);
    for (const x of ws) { if (r < x.w) return x.p; r -= x.w; }
    return ws[ws.length - 1].p;
  }
  const pzTake = (p) => { if (p && p.stock != null) p.stock = Math.max(0, p.stock - 1); };
  // V358 · the wheel prizes show as emoji again (on the wheel and in every prize list): 🩵 ใส่ใจ · 🔑 พวงกุญแจ · ☕ บัตรกาแฟ · 🥤 แก้วน้ำ
  const PZ_EMO = { heart: "🩵", key: "🔑", coffee: "☕", cup: "🥤" };
  const pzIcoVis = (k) => PZ_EMO[k] ? '<span class="pz-emo" aria-hidden="true">' + PZ_EMO[k] + "</span>" : rwSvg(k);
  // the prize's picture: Admin's photo if there is one, otherwise its emoji or line icon
  const pzVis = (p, cls) => p.img ? '<img class="pz-img' + (cls ? " " + cls : "") + '" src="' + p.img + '" alt="">' : pzIcoVis(p.ico || "gift");
  const rwTile = (k, tone) => { const p = prizeCat().find((x) => x.k === k); return '<span class="rw-ti' + (tone ? " " + tone : "") + (p && p.img ? " ph" : "") + '">' + (p ? pzVis(p) : pzIcoVis(k)) + "</span>"; };
  const SPIN_AT = [25, 50, 75];
  // the wheel: one slice per prize that can still be won, repeated so the wheel has at least 6 slices
  function wheelSlots() { const pool = pzPool("wheel"); if (!pool.length) return []; const rep = Math.max(1, Math.ceil(6 / pool.length)); let out = []; for (let i = 0; i < rep; i++) out = out.concat(pool); return out; }
  // V364 · the prizes sit on the coloured slices (no white disc behind them): emoji 40 with a soft shadow, a photo keeps a thin white ring
  function wheelSvg(slots) {
    const cols = ["#00AEEF", "#0058A9", "#BCD631", "#7FD3F5"], R = 140, C = 150, A = 360 / slots.length;
    const pt = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return (C + r * Math.cos(a)).toFixed(1) + " " + (C + r * Math.sin(a)).toFixed(1); };
    return '<svg viewBox="0 0 300 300" aria-hidden="true"><defs><clipPath id="whc"><circle cx="0" cy="0" r="25"/></clipPath></defs>' + slots.map((z, i) => {
      const a0 = i * A, mid = a0 + A / 2, ci = i % 4 === 0 && i === slots.length - 1 ? 1 : i % 4, y = C - 88;
      const pic = z.img ? '<g transform="translate(' + C + " " + y + ')"><image href="' + z.img + '" x="-25" y="-25" width="50" height="50" preserveAspectRatio="xMidYMid slice" clip-path="url(#whc)"/><circle r="25" fill="none" stroke="#fff" stroke-width="2"/></g>'
        : PZ_EMO[z.ico] ? '<g transform="translate(' + C + " " + y + ')"><text class="wh-emo" y="1" text-anchor="middle" dominant-baseline="central" font-size="40">' + PZ_EMO[z.ico] + "</text></g>"
        : '<g transform="translate(' + (C - 18) + " " + (y - 18) + ') scale(1.5)" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + (RW_ICO[z.ico] || RW_ICO.gift) + "</g>";
      return '<path d="M' + C + " " + C + " L" + pt(a0, R) + " A" + R + " " + R + " 0 0 1 " + pt(a0 + A, R) + ' Z" fill="' + cols[ci] + '" stroke="#fff" stroke-width="3"/>' +
        '<g transform="rotate(' + mid + " " + C + " " + C + ')">' + pic + "</g>";
    }).join("") + '<circle cx="150" cy="150" r="26" fill="#fff" stroke="#0058A9" stroke-width="5"/></svg>';
  }
  const PRIZE_DESK = "ผู้ดูแลระบบ (Admin)"; // V345 · where a prize is collected (Admin hands prizes over) · one place to change
  function spinWheel(id) {
    const b = ((S.badges || {})[id]) || {};
    if (!b.spins || !b.spins.length || document.querySelector(".celebrate")) return;
    const el = document.createElement("div");
    el.className = "celebrate"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "วงล้อลุ้นรางวัล");
    el.innerHTML = '<canvas class="confetti" aria-hidden="true"></canvas><div class="cel-card wheel-card"><button type="button" class="cel-x" data-wh="close" aria-label="ปิด">✕</button><div class="sec-tag">ครบ ' + b.spins[0] + ' รายชื่อ</div><h2>วงล้อลุ้นรางวัล</h2><p class="cel-sub">ลุ้นรับของรางวัล ได้รางวัลทุกครั้ง</p>' +
      '<div class="wheel-wrap"><span class="wheel-pointer"></span><div class="wheel-rot"></div></div>' +
      '<div class="wheel-res" aria-live="polite"></div><div class="cel-btns"><button class="btn add-one" type="button" data-wh="spin">หมุนเลย</button></div>' +
      '<div class="wheel-legend"></div></div>';
    const slots = wheelSlots();
    if (!slots.length) { // V352 · every wheel prize is gone: the spin waits until Admin adds more
      el.querySelector(".wheel-card").innerHTML = '<button type="button" class="cel-x" data-wh="close" aria-label="ปิด">✕</button><div class="sec-tag">ครบ ' + b.spins[0] + ' รายชื่อ</div><h2>ของรางวัลหมดชั่วคราว</h2><p class="cel-sub">สิทธิ์หมุนวงล้อของคุณยังอยู่ · หมุนได้เมื่อ ' + PRIZE_DESK + ' เติมของรางวัล</p><div class="cel-btns"><button class="btn add-one" type="button" data-wh="close">เข้าใจแล้ว</button></div>';
    } else {
      el.querySelector(".wheel-rot").innerHTML = wheelSvg(slots);
      el.querySelector(".wheel-legend").innerHTML = pzPool("wheel").map((z) => '<span class="wl-i">' + pzVis(z) + esc(z.name) + "</span>").join("");
    }
    document.body.appendChild(el);
    const close = () => { el.remove(); render(); };
    el.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-wh]"); if (!btn) return;
      if (btn.dataset.wh === "close") return close();
      if (btn.dataset.wh === "add") { close(); return dlgProspect(); }
      if (btn.dataset.wh === "prizes") { close(); go("myprize"); return; }
      if (btn.dataset.wh === "again") { el.remove(); return spinWheel(id); }
      btn.disabled = true; btn.textContent = "กำลังหมุน…";
      // pick by pieces left (V352), then land on one of that prize's slices
      const win = pzDraw("wheel") || slots[0], A = 360 / slots.length;
      const hits = slots.map((z, i) => (z.k === win.k ? i : -1)).filter((i) => i >= 0), slot = hits[Math.floor(Math.random() * hits.length)];
      const deg = 360 * 6 + (360 - (slot * A + A / 2)) + (Math.random() - .5) * A * .5;
      pzTake(win);
      const rot = el.querySelector(".wheel-rot"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const at = b.spins.shift();
      S.prizes = S.prizes || []; S.prizes.push({ id: nid("z"), agentId: id, at, item: win.k, date: todayISO, status: "wait" }); save();
      const done = () => {
        // V345 · one short result layout for every spin and every prize: only the picture and the prize name change
        const card = el.querySelector(".wheel-card");
        card.querySelectorAll(".sec-tag, h2, .cel-sub, .wheel-wrap, .wheel-legend").forEach((n) => n.remove());
        el.querySelector(".wheel-res").innerHTML = '<b class="wr-hi">🎉 ยินดีด้วย!</b><div class="pz-big wr-pic">' + pzVis(win) + '</div><b class="wr-name">คุณได้รับ <span class="nw">' + win.name + '</span></b><span class="wr-where">กรุณาติดต่อรับรางวัลได้ที่ ' + PRIZE_DESK + "</span>";
        btn.outerHTML = '<button class="btn add-one" type="button" data-wh="add">เพิ่มรายชื่อต่อ</button><button class="btn ghost" type="button" data-wh="prizes">ดูรางวัลของฉัน</button>';
        card.classList.add("done");
        el.setAttribute("aria-label", "ผลรางวัล");
        if (!still) confetti(el.querySelector("canvas"));
      };
      if (still) { rot.style.transform = "rotate(" + deg + "deg)"; return done(); }
      rot.style.transform = "rotate(" + deg + "deg)";
      setTimeout(done, 4300);
    });
    el.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    (el.querySelector('[data-wh="spin"]') || el.querySelector('[data-wh="close"]')).focus();
  }
  // agent home: spins waiting, prizes won and their hand-over status, or how far the next spin is
  // the next wheel prize, shown right under the company's 100-name card
  function prizeTease(id) {
    const b = ((S.badges || {})[id]) || {};
    if ((b.spins || []).length) return "";
    const have = S.prospects.filter((p) => p.agentId === id).length, nx = SPIN_AT.concat(100).find((m) => m > have);
    return nx ? '<div class="tip prize-tease"><span>' + rwSvg("gift") + ' อีกแค่ <b>' + (nx - have) + " รายชื่อ</b> " + (nx === 100 ? (pzGrand() ? "ก็รับ" + esc(pzGrand().name) + " แล้ว!" : "ก็ครบ 100 รายชื่อแล้ว!") : "ก็ได้หมุนวงล้อแล้ว!") + "</span></div>" : "";
  }
  // V300 · รางวัลของฉัน: each reward with a line icon, where it came from, the date and its status · the road of names (25 · 50 · 75 · 100)
  // with how many more to the next one · how rewards are earned in two boxes · no stamps (V299), no certificate
  // V357 · รางวัลของฉัน is its own page (trophy button in the top bar), no longer a card on the home page
  function vMyPrize() {
    return '<div class="page-head"><div><h1>รางวัลของฉัน</h1><p>รางวัลที่ได้ สิทธิ์ที่รอใช้ และรายชื่อที่ต้องเพิ่มเพื่อรับรางวัลถัดไป</p></div></div>' +
      (isBday(me().id) ? '<section class="panel wl-hbd-bar"><div><b>สุขสันต์วันเกิดค่ะ 🎂</b><span>เปิดการ์ดอวยพรอีกครั้ง หรือบันทึกลงอัลบั้มรูป</span></div><button class="btn add-one" type="button" data-act="hbdCard">เปิดการ์ดวันเกิด</button></section>' : "") + // V364
      prizeCard(me().id, true);
  }
  function prizeCard(id, page) {
    const b = ((S.badges || {})[id]) || {}, spins = (b.spins || []).length, mine = (S.prizes || []).filter((z) => z.agentId === id);
    const sa = b.sales || { boxes: [], first: "" }, boxes = sa.boxes.length;
    if (!page && !spins && !mine.length && !boxes && !(sa.first && sa.first !== "seed")) return "";
    const have = S.prospects.filter((p) => p.agentId === id).length, nx = SPIN_AT.concat(100).find((m) => m > have);
    const badges = sa.first && sa.first !== "seed" ? '<div class="pr-row">' + rwTile("medal", "ok") + '<div class="pr-t"><b>ปิดการขายรายแรก</b><small>' + thDate(sa.first) + '</small></div><span class="chip ok">ชื่นชม</span></div>' : "";
    const rows = mine.map((z) => { const pz = prizeOf(z.item), got = z.status === "given";
      return '<div class="pr-row">' + rwTile(z.item, got ? "ok" : "wait") + '<div class="pr-t"><b>' + pz.name + "</b><small>" + [prizeWhy(z), thDate(z.date)].filter(Boolean).join(" · ") + '</small></div><span class="chip ' + (got ? "ok" : "warm") + '">' + (got ? "รับแล้ว " + thDate(z.givenDate) : "รอรับกับ Admin") + "</span></div>"; }).join("");
    const ms = SPIN_AT.concat(100), pos = (m) => m + "%";
    const road = '<div class="rw-road"><div class="rw-rh"><b>รายชื่อของฉัน ' + have + " คน</b><span>" + (nx ? "อีก " + (nx - have) + " รายชื่อ " + (nx === 100 ? (pzGrand() ? "รับ" + esc(pzGrand().name) : "ครบ 100 รายชื่อ") : "หมุนวงล้อครั้งถัดไป") : "ครบ 100 รายชื่อแล้ว") + '</span></div><div class="rw-track" role="img" aria-label="รายชื่อ ' + have + " จาก 100 คน\"><i style=\"width:" + Math.min(100, have) + '%"></i>' +
      ms.map((m) => '<span class="rw-ms' + (have >= m ? " done" : "") + (m === 100 ? " end" : "") + '" style="left:' + pos(m) + '"><em>' + (m === 100 ? rwSvg("bag") : have >= m ? rwSvg("check") : "") + "</em><small>" + m + "</small></span>").join("") + "</div></div>";
    const how = '<div class="rw-how"><div class="rw-hw">' + rwTile("gift") + '<div><b>กล่องของขวัญ</b><small>ปิดการขายรายแรก · ทำกิจกรรมครบตามแผนเดือน</small></div></div><div class="rw-hw">' + rwTile("wheel") + '<div><b>วงล้อ</b><small>รายชื่อครบ 25, 50 และ 75 คน · ' + (pzGrand() ? "ครบ 100 คนรับ" + esc(pzGrand().name) : "") + '</small></div></div></div>';
    return '<section class="panel prize rw-card"><div class="panel-head"><div>'+(page ? '<div class="sec-tag">รางวัลจากความตั้งใจ</div><h2>' + (boxes || spins ? "สิทธิ์ที่รอใช้" : "รางวัลที่ได้") + "</h2>" : '<div class="sec-tag">รางวัลจากความตั้งใจ</div><h2>รางวัลของฉัน</h2>')+'</div><div class="rw-acts">' +
      (boxes ? '<button class="btn add-one rw-b" type="button" data-act="openGift">' + rwSvg("gift") + "เปิดกล่อง (" + boxes + ")</button>" : "") +
      (spins ? '<button class="btn add-one rw-b" type="button" data-act="spin">' + rwSvg("wheel") + "หมุนวงล้อ (" + spins + ")</button>" : "") + "</div></div>" +
      (badges || rows ? '<div class="rw-list">' + badges + rows + "</div>" : "") + road + how + "</section>";
  }

  function maybeCelebrate(id) {
    S.badges = S.badges || {}; const b = S.badges[id] || (S.badges[id] = { shown: [], popupDay: "", quests: [] });
    const all = S.prospects.filter((p) => p.agentId === id);
    const count = () => all.length;
    const reached = MILESTONES.filter((m) => count(m) >= m && !b.shown.includes(m));
    const team = umOf(userById(id)), q = teamQuest(team), qKey = team + ":" + MONTH0;
    const questNew = q.done >= q.goal && q.byMe(id) > 0 && !b.quests.includes(qKey);
    if (!reached.length && !questNew) return;
    const canPop = b.popupDay !== todayISO;
    if (reached.length) {
      const m = reached[reached.length - 1], lvl = MILESTONES.indexOf(m) + 1, next = MILESTONES[lvl];
      reached.forEach((x) => { b.shown.push(x); if (SPIN_AT.includes(x)) (b.spins = b.spins || []).push(x); if (x === 100) { const gp = pzGrand(); if (gp) { pzTake(gp); S.prizes = S.prizes || []; S.prizes.push({ id: nid("z"), agentId: id, at: 100, item: gp.k, date: todayISO, status: "wait" }); } } });
      const spin = SPIN_AT.includes(m);
      // prize milestones always get their popup; the once-a-day limit is for badge-only ones
      if (!canPop && !spin && m !== 100) { save(); return toast("ปลดล็อก นักสะสมรายชื่อ ระดับ " + lvl); }
      b.popupDay = todayISO; save();
      const nc = next ? count(next) : 0;
      return setTimeout(() => celebrate({
        medal: m === 100 ? (pzGrand() ? pzVis(pzGrand()) : "100") : lvl, title: m === 100 ? "ครบเป้าหมาย 100 รายชื่อ!" : spin ? 'สุดยอด! <span class="nw">ครบ ' + m + " รายชื่อแล้ว</span>" : 'เยี่ยมมาก! <span class="nw">ปลดล็อกระดับ ' + lvl + " แล้ว</span>", sub: m === 100 ? "คุณมี " + all.length + " รายชื่อแล้ว" + (pzGrand() ? " รับ" + esc(pzGrand().name) + "กับ Admin" : "") : spin ? "<b>ความตั้งใจของคุณได้ผลแล้ว</b><br>ได้สิทธิ์หมุนวงล้อลุ้นรางวัล 1 ครั้ง" : "<b>เดือนนี้คุณช่วยทีมแล้ว " + q.byMe(id) + " ราย</b>", quote: spin ? "" : "ทุกรายชื่อ คืออีกหนึ่งก้าวของความสำเร็จร่วมกัน",
        prog: next ? { p: pct(nc, next), text: '<span class="nw">เพิ่มอีก <b>' + (next - nc) + "</b> รายชื่อ</span>" + '<span class="nw">เพื่อปลดล็อกระดับ ' + (lvl + 1) + "</span>" } : { p: 100, text: "ครบเป้าหมาย 100 รายชื่อแล้ว" },
        team: m === 100 ? "เดือนนี้คุณช่วยทีมแล้ว " + q.byMe(id) + " ราย" : "", cta: spin ? "หมุนวงล้อเลย" : m === 100 ? "ดูรางวัลของฉัน" : "เริ่มติดต่อคนแรก", id,
        onGo: spin ? () => spinWheel(id) : m === 100 ? () => go("myprize") : null
      }), 60);
    }
    b.quests.push(qKey);
    if (!canPop) { save(); return toast("ภารกิจทีมเดือนนี้สำเร็จแล้ว"); }
    b.popupDay = todayISO; save();
    setTimeout(() => celebrate({ medal: "ทีม", title: "ภารกิจทีมสำเร็จ!", sub: nodeName("um:" + team) + " เพิ่มรายชื่อครบ " + q.goal + " คนในเดือนนี้", prog: { p: 100, text: "ทุกคนช่วยกัน · ส่วนของคุณ " + q.byMe(id) + " คน" }, team: "", cta: "ไปภารกิจวันนี้", id }), 60);
  }
  /* ---------- sales rewards: a gift box for the first close, a month of the plan done, and 20 full days;
     names keep their own wheel. Gentle words along the sales path, no fanfare for every step. ---------- */
  const STAMP_BOX = 20;
  // find a customer by name from the home page, without leaving it
  const homeFind = () => '<div class="home-find"><label class="sr" for="homeFind">ค้นหารายชื่อ</label><input id="homeFind" type="search" autocomplete="off" placeholder="ค้นหารายชื่อ" value="' + esc(homeQ) + '"><div id="homeFindRes" aria-live="polite">' + homeFindRes() + "</div></div>";
  let homeQ = "";
  function homeFindRes() {
    const q = homeQ.trim().toLowerCase(); if (!q) return "";
    const list = S.prospects.filter(inScope).filter((p) => pName(p).toLowerCase().includes(q)).sort(byNewest).slice(0, 6);
    return list.length ? '<div class="rows find-rows">' + list.map(personRow).join("") + "</div>" : '<p class="muted find-none">ไม่พบชื่อ "' + esc(homeQ) + '"</p>';
  }

  const prizeWhy = (z) => typeof z.at === "number" ? "ครบ " + z.at + " รายชื่อ" : esc(z.at);
  const pickLine = (arr) => arr[(S.acts.length + todayISO.length) % arr.length];
  const CHEER = {
    0: ["เริ่มต้นได้ดีค่ะ ทุกการขายเริ่มจากการทักทายครั้งแรก", "ขอบคุณที่ให้เวลากับผู้มุ่งหวังคนนี้ค่ะ ค่อยเป็นค่อยไป"],
    1: ["ค่อยๆ ฟังว่าเขาห่วงเรื่องอะไร แผนที่ใช่จะตามมาเองค่ะ", "การเข้าใจผู้มุ่งหวังคือครึ่งทางของการช่วยเขาแล้วค่ะ"],
    2: ["ผู้มุ่งหวังเปิดใจให้เสนอขายแล้ว เก่งมากค่ะ", "อธิบายให้ชัด แล้วให้เขามีเวลาคิด ไม่ต้องรีบค่ะ"],
    3: ["อีกนิดเดียวค่ะ ช่วยเขาเตรียมเอกสารให้ครบนะคะ", "เขาไว้ใจคุณแล้ว ดูแลขั้นตอนเอกสารให้เรียบร้อยนะคะ"],
    4: ["ยินดีด้วยค่ะ ลูกค้าได้รับความคุ้มครองแล้ว", "อีกหนึ่งครอบครัวที่อุ่นใจขึ้นเพราะคุณค่ะ"],
    noanswer: ["ไม่เป็นไรค่ะ เขาอาจยังไม่สะดวก ลองใหม่วันอื่นได้", "ติดต่อไม่ได้เป็นเรื่องปกติค่ะ ระบบจะเตือนให้ลองใหม่"],
    notnow: ["ขอบคุณที่ถามตรงๆ ค่ะ คำตอบนี้ช่วยให้รู้ว่าควรใช้เวลากับใคร", "ไม่เป็นไรค่ะ บางคนแค่ยังไม่ถึงเวลา"]
  };
  // one short line after a contact: only when someone moves forward, or a kind word after a "no" or no answer
  function cheerLine(st0, p, r) {
    if (r.reach === "noanswer") return (p.noAnswer || 0) >= 2 ? pickLine(CHEER.noanswer) : "";
    if (r.out === "later" || r.out === "no") return pickLine(CHEER.notnow);
    const st1 = p.listed ? -1 : p.stage;
    return st1 > st0 && CHEER[st1] ? pickLine(CHEER[st1]) : "";
  }
  const hasClose = (id) => S.prospects.some((p) => p.agentId === id && !p.listed && (p.stage >= STG.APPLY || (p.policies || []).length));
  function salesOf(id) {
    S.badges = S.badges || {}; const b = S.badges[id] || (S.badges[id] = { shown: [], popupDay: "", quests: [] });
    // first look: what already happened before this feature counts as done, without a reward
    if (!b.sales) b.sales = { first: hasClose(id) ? "seed" : "", plans: [], stamps: [], d20: [], boxes: [] };
    return b;
  }
  function maybeSales(id) {
    const b = salesOf(id), sa = b.sales, add = [];
    if (!sa.first && hasClose(id)) { sa.first = todayISO; add.push({ key: "first", label: "ปิดการขายรายแรก" }); }
    const mo = S.plans && S.plans[id] && monthOf(id, MONTH0);
    if (mo && mo.status === "active" && mo.items && !sa.plans.includes(MONTH0)) {
      const act = monthProgress(id, MONTH0).act, need = ["contacts", "appts", "presents"].filter((k) => mo.items[k] > 0);
      if (need.length && need.every((k) => act[k] >= mo.items[k])) { sa.plans.push(MONTH0); add.push({ key: "plan", label: "ทำกิจกรรมครบตามแผน" + monthShort(MONTH0) }); }
    }
    add.forEach((x) => sa.boxes.push({ id: nid("g"), key: x.key, label: x.label, date: todayISO }));
    save();
    // the rewards card on the home page was drawn before this check; draw it again once
    if (add.length && current === "home") setTimeout(render, 0);
    if (!add.length) return;
    if (document.querySelector(".celebrate") || b.popupDay === todayISO) return setTimeout(() => toast("ได้กล่องของขวัญ · " + add[0].label + " เปิดได้ที่ปุ่มถ้วยรางวัลด้านบน"), 500);
    b.popupDay = todayISO; save();
    setTimeout(() => openGift(id, add[0].key), 80);
  }
  const GIFT_TXT = {
    first: ["ยินดีด้วย! <span class=\"nw\">ปิดการขายรายแรกได้แล้ว</span>", "ขอบคุณที่ดูแลลูกค้าจนเขาไว้ใจ นี่คือก้าวแรกของอีกหลายครอบครัวที่คุณจะได้ช่วยดูแล"],
    plan: ["ทำตามแผนเดือนนี้ <span class=\"nw\">ครบแล้ว</span>", "ติดต่อ นัดพบ และเสนอขายครบตามที่ตั้งใจไว้ ความสม่ำเสมอคือกุญแจของงานขายค่ะ"],
    d20: ["ขยันครบ " + STAMP_BOX + " วัน <span class=\"nw\">ในเดือนนี้</span>", "ทำภารกิจครบทุกข้อ " + STAMP_BOX + " วัน เก่งมากค่ะ"]
  };
  // V336 · the gift box drawn in the colours of the prize wheel (cyan · blue · green), 3D, with a lid that opens
  const GIFT_SVG = '<svg class="gb" viewBox="0 0 220 210" aria-hidden="true"><defs>' +
    '<radialGradient id="gbGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7FD3F5" stop-opacity=".9"/><stop offset=".55" stop-color="#00AEEF" stop-opacity=".25"/><stop offset="1" stop-color="#00AEEF" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="gbFront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2EC4F7"/><stop offset="1" stop-color="#0079C9"/></linearGradient>' +
    '<linearGradient id="gbSide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0068B8"/><stop offset="1" stop-color="#003F82"/></linearGradient>' +
    '<linearGradient id="gbLid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5AD2FA"/><stop offset="1" stop-color="#0090D8"/></linearGradient>' +
    '<linearGradient id="gbLidTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9BE3FC"/><stop offset="1" stop-color="#3FC0F2"/></linearGradient>' +
    '<linearGradient id="gbRib" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#A9C21F"/><stop offset=".45" stop-color="#D4EA4E"/><stop offset="1" stop-color="#9DB51A"/></linearGradient>' +
    '<linearGradient id="gbRibS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FA614"/><stop offset="1" stop-color="#6E820C"/></linearGradient></defs>' +
    '<circle class="gb-glow" cx="110" cy="112" r="100" fill="url(#gbGlow)"/>' +
    '<g class="gb-rays" stroke="#BCD631" stroke-width="5" stroke-linecap="round" opacity="0">' + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => '<line x1="110" y1="34" x2="110" y2="14" transform="rotate(' + a + ' 110 112)"/>').join("") + "</g>" +
    '<ellipse class="gb-shadow" cx="110" cy="196" rx="70" ry="9" fill="#0058A9" opacity=".18"/>' +
    '<g class="gb-all"><g class="gb-body">' +
    '<path d="M44 96 H150 V186 Q150 190 146 190 H48 Q44 190 44 186 Z" fill="url(#gbFront)"/>' +
    '<path d="M150 96 L176 82 V172 Q176 176 172 178 L150 190 Z" fill="url(#gbSide)"/>' +
    '<rect x="86" y="96" width="22" height="94" fill="url(#gbRib)"/><path d="M158 92 L168 87 V177 L158 182 Z" fill="url(#gbRibS)"/>' +
    '<path d="M52 110 H62 V180 H56 Q52 180 52 176 Z" fill="#fff" opacity=".22"/><rect x="44" y="104" width="106" height="8" fill="#003F82" opacity=".28"/></g>' +
    '<g class="gb-lid"><path d="M36 74 H158 V100 Q158 104 154 104 H40 Q36 104 36 100 Z" fill="url(#gbLid)"/>' +
    '<path d="M36 74 L62 60 H184 L158 74 Z" fill="url(#gbLidTop)"/><path d="M158 74 L184 60 V86 Q184 89 181 91 L158 104 Z" fill="url(#gbSide)"/>' +
    '<rect x="84" y="74" width="26" height="30" fill="url(#gbRib)"/><path d="M84 74 L110 60 H136 L110 74 Z" fill="#D4EA4E"/><path d="M158 82 L184 68 V80 L158 94 Z" fill="url(#gbRibS)"/>' +
    '<path d="M42 79 H150" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/><path d="M38 103 H156" stroke="#0058A9" stroke-width="2.5" opacity=".45"/>' +
    '<path d="M110 66 C 84 34, 58 44, 70 62 C 76 70, 96 68, 110 66 Z" fill="#BCD631"/><path d="M110 66 C 88 46, 72 50, 78 60 C 84 66, 98 66, 110 66 Z" fill="#8FA614"/>' +
    '<path d="M110 66 C 136 34, 164 42, 152 62 C 146 70, 124 68, 110 66 Z" fill="#BCD631"/><path d="M110 66 C 132 46, 150 50, 144 60 C 138 66, 122 66, 110 66 Z" fill="#8FA614"/>' +
    '<ellipse cx="110" cy="66" rx="12" ry="9" fill="#D4EA4E"/><ellipse cx="106" cy="63" rx="4" ry="2.5" fill="#fff" opacity=".6"/></g></g>' +
    '<g class="gb-spark" fill="#BCD631">' + [[30, 52, 1], [190, 40, .8], [196, 132, .7], [22, 140, .9]].map(([x, y, k], i) => '<g transform="translate(' + x + " " + y + ") scale(" + k + ')"><path style="animation-delay:' + i * 0.45 + 's" d="M0 -9 L2.6 -2.6 L9 0 L2.6 2.6 L0 9 L-2.6 2.6 L-9 0 L-2.6 -2.6 Z" fill="' + (i % 2 ? "#00AEEF" : "#BCD631") + '"/></g>').join("") + "</g></svg>";
  // the gift box: tap to open, get one small prize; Admin hands it over (same list as the wheel)
  function openGift(id, key) {
    const sa = salesOf(id).sales, g = sa.boxes.find((x) => !key || x.key === key) || sa.boxes[0];
    if (!g || document.querySelector(".celebrate")) return;
    const tx = GIFT_TXT[g.key] || GIFT_TXT.first;
    const el = document.createElement("div");
    el.className = "celebrate"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "กล่องของขวัญ");
    el.innerHTML = '<canvas class="confetti" aria-hidden="true"></canvas><div class="cel-card gift-card"><div class="sec-tag">' + esc(g.label) + "</div><h2>" + tx[0] + '</h2><p class="cel-sub">' + tx[1] + "</p>" +
      '<button type="button" class="gift-box" data-gf="open" aria-label="แตะเพื่อเปิดกล่องของขวัญ">' + GIFT_SVG + '<small>แตะเพื่อเปิดกล่อง</small></button>' +
      '<div class="wheel-res" aria-live="polite"></div><div class="cel-btns"><button class="btn ghost" type="button" data-gf="later">เปิดทีหลัง</button></div></div>';
    document.body.appendChild(el);
    const close = () => { el.remove(); render(); };
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) confetti(el.querySelector("canvas"));
    el.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-gf]"); if (!btn) return;
      if (btn.dataset.gf === "later" || btn.dataset.gf === "close") return close();
      if (btn.dataset.gf === "more") { el.remove(); return openGift(id); }
      if (btn.dataset.gf !== "open" || btn.disabled) return;
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      btn.disabled = true; btn.classList.add("opening"); // shake → the lid flies off → light and confetti → the prize comes out
      if (!calm) setTimeout(() => { if (el.isConnected) confetti(el.querySelector("canvas")); }, 650);
      const win = pzDraw("gift");
      if (!win) { // V352 · every gift prize is gone: the box stays for later
        btn.classList.remove("opening"); btn.disabled = false;
        el.querySelector(".wheel-res").innerHTML = "<b>ของรางวัลหมดชั่วคราว</b><span>กล่องยังอยู่กับคุณ · เปิดได้เมื่อ " + PRIZE_DESK + " เติมของรางวัล</span>";
        return;
      }
      pzTake(win);
      sa.boxes = sa.boxes.filter((x) => x !== g);
      S.prizes = S.prizes || []; S.prizes.push({ id: nid("z"), agentId: id, at: g.label, item: win.k, date: todayISO, status: "wait" }); save();
      setTimeout(() => {
        btn.outerHTML = '<div class="gb-won"><span class="gb-won-glow" aria-hidden="true"></span><span class="pz-big pz-pop">' + pzVis(win) + "</span></div>";
        el.querySelector(".wheel-res").innerHTML = '<b>คุณได้รับ ' + win.name + '</b><span>รับได้กับ Admin ของเขต</span>';
        el.querySelector(".cel-btns").innerHTML = (sa.boxes.length ? '<button class="btn add-one" type="button" data-gf="more">' + rwSvg("gift") + ' เปิดกล่องถัดไป (' + sa.boxes.length + ")</button>" : "") + '<button class="btn ' + (sa.boxes.length ? "ghost" : "add-one") + '" type="button" data-gf="close">เรียบร้อย</button>';
      }, calm ? 0 : 1300);
    });
    el.querySelector('[data-gf="open"]').focus();
  }
  function celebrate(o) {
    toastQ.length = 0; // a celebration replaces any small message still waiting
    const el = document.createElement("div");
    el.className = "celebrate"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", o.title.replace(/<[^>]+>/g, ""));
    el.innerHTML = '<canvas class="confetti" aria-hidden="true"></canvas><div class="cel-card"><div class="medal"><span>' + o.medal + "</span></div><h2>" + o.title + "</h2>" + (o.sub ? '<p class="cel-sub">' + o.sub + "</p>" : "") + (o.checks || "") + (o.quote ? '<p class="cel-quote2">' + o.quote + "</p>" : "") +
      (o.prog ? '<div class="cel-prog"><div class="bar"><i style="width:' + o.prog.p + '%"></i></div><span>' + o.prog.text + "</span></div>" : "") + (o.team ? '<p class="cel-team">' + o.team + "</p>" : "") +
      '<div class="cel-btns' + (o.oneBtn ? " one" : "") + '"><button class="btn add-one" type="button" data-cel="go">' + o.cta + "</button>" + (o.single ? "" : '<button class="btn ghost" type="button" data-cel="close">ปิด</button>') + "</div></div>";
    document.body.appendChild(el);
    const close = () => { el.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    el.addEventListener("click", (e) => { const b = e.target.closest("[data-cel]"); if (!b) return; close(); if (b.dataset.cel === "go") (o.onGo || (() => startCalling(o.id)))(); });
    el.querySelector('[data-cel="go"]').focus();
    if (!o.noConfetti && !matchMedia("(prefers-reduced-motion: reduce)").matches) confetti(el.querySelector("canvas"));
  }
  function confetti(cv) {
    const ctx = cv.getContext("2d"), W = cv.width = innerWidth, H = cv.height = innerHeight, colors = ["#00AEEF", "#0058A9", "#BCD631", "#FFFFFF", "#7FD3F5"];
    const ps = Array.from({ length: 140 }, () => ({ x: Math.random() * W, y: -20 - Math.random() * H * 0.5, w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, vy: 2 + Math.random() * 3.5, vx: -1.5 + Math.random() * 3, r: Math.random() * 6, vr: -0.2 + Math.random() * 0.4, c: colors[Math.floor(Math.random() * colors.length)] }));
    const t0 = performance.now();
    const step = (t) => {
      if (!cv.isConnected) return;
      ctx.clearRect(0, 0, W, H);
      ps.forEach((p) => { p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore(); });
      if (t - t0 < 2800) requestAnimationFrame(step); else ctx.clearRect(0, 0, W, H);
    };
    requestAnimationFrame(step);
  }
  /* today's tasks box, scrolled to sit just below the sticky top bar */
  function scrollToTasks() {
    const el = document.querySelector(".src-tasks > .tasks-box"); if (!el) return;
    const bar = document.querySelector(".top"), off = (bar ? bar.getBoundingClientRect().bottom : 0) + 12;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - off, behavior: "smooth" });
  }
  function startCalling(id) {
    if (current !== "home") go("home");
    const tk = todayCalls(id).find((t) => t.status !== "done");
    if (!tk) { scrollToTasks(); return; }
    const p = findP(tk.prospectId); dlgResult(p, tk.kind === "callback" ? callKind(p) : tk.kind, tk);
  }

  /* monthly review: in the last week of the month (or any time in demo mode) */
  function reviewMonthFor(id) {
    const pl = S.plans && S.plans[id]; if (!pl) return null;
    const mo = pl.months && pl.months[MONTH0];
    const lastWeek = daysBetween(todayISO, monthEnd(MONTH0)) <= 6;
    // a plan started in the last week is too new to review; plan next month from "เดือนหน้า" instead
    const fresh = mo && mo.startedOn && daysBetween(mo.startedOn, monthEnd(MONTH0)) <= 6;
    return mo && mo.items && mo.status === "active" && !mo.reviewed && ((lastWeek && !fresh) || S.demoReview) ? MONTH0 : null;
  }
  function reviewCard(id) {
    const mk = reviewMonthFor(id); if (!mk) return "";
    const pr = monthProgress(id, mk), mo = pr.mo;
    const rows = CMT.filter((c) => c.k !== "newp").map((c) => ({ c, plan: mo.items[c.k], got: pr.act[c.k], p: mo.items[c.k] ? pct(pr.act[c.k], mo.items[c.k]) : 100 }));
    const weak = rows.filter((x) => x.p < 100).sort((a, b) => a.p - b.p)[0];
    return '<section class="panel review-card"><div class="panel-head"><div><div class="sec-tag">สรุปเดือน</div><h2>' + monthName(mk) + " ทำได้ " + pr.pct + '% ของแผน</h2></div></div>' +
      '<div class="rv-grid">' + rows.map((x) => '<div class="rv"><span>' + x.c.label + '</span><b class="num">' + x.got + "/" + x.plan + '</b><div class="bar sm"><i style="width:' + Math.min(100, x.p) + '%"></i></div></div>').join("") + "</div>" +
      '<p class="lead" style="margin:10px 0 0">' + (weak ? "เดือนหน้าแนะนำเน้น " + weak.c.label + " · " : "ทำได้ครบทุกกิจกรรม เยี่ยมมาก · ") + "ระบบปรับแผนเดือน" + monthShort(MONTH1) + "ให้เองตามผลงานจริง</p>" +
      '<div class="step-nav eq"><button class="btn" type="button" data-gact="replan">ปรับแผน</button><button class="btn primary" type="button" data-gact="revOk">รับทราบ</button></div></section>';
  }

