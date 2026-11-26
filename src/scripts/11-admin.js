  /* ---------- Admin: overview, users, rewards and the Excel report (V119). Active = recorded any work in the period ---------- */
  // V296 · the admin pages use the same date range as every other page (from–to)
  let rwFilter = "wait";
  const adRange = () => curRange();
  // every day a person recorded something: names added, contacts, meetings, plan steps, posts
  function workDays() {
    const m = new Map(), add = (id, d) => { if (!id || !d) return; (m.get(id) || m.set(id, []).get(id)).push(d); };
    S.acts.forEach((a) => { if (a.kind !== "note" && a.kind !== "notice") add(a.agentId, a.date); });
    S.prospects.forEach((p) => add(p.agentId, p.created));
    S.tasks.forEach((t) => { if (t.status === "done" && t.doneDate && t.kind !== "appt") add(t.agentId, t.doneDate); });
    m.forEach((v) => v.sort());
    return m;
  }
  const activeIn = (wd, id, from, to) => (wd.get(id) || []).some((d) => d >= from && d <= to);
  const firstWork = (wd, id) => (wd.get(id) || [])[0] || "";
  const lastWork = (wd, id) => { const v = wd.get(id) || []; return v[v.length - 1] || ""; };
  // the work in a period for a set of people (no customer names anywhere)
  function workOf(ids, r) {
    const inR = (d) => d && d >= r.from && d <= r.to, ps = S.prospects.filter((p) => ids.includes(p.agentId));
    const reached = (st) => ps.filter((p) => (p.history || []).some((h) => h.st === st && inR(h.start))).length;
    const tk = S.tasks.filter((t) => ids.includes(t.agentId) && inR(t.date) && t.kind !== "add");
    return { names: ps.filter((p) => inR(p.created)).length, total: ps.length,
      contacts: S.acts.filter((a) => ids.includes(a.agentId) && isContactAct(a) && inR(a.date)).length,
      appts: S.events.filter((e) => ids.includes(e.agentId) && isMeetAppt(e) && inR(e.date)).length,
      presents: presentsIn(ids, r.from, r.to), closes: reached(3), tasksDone: tk.filter((t) => t.status === "done").length, tasks: tk.length,
      posts: S.tasks.filter((t) => ids.includes(t.agentId) && t.kind === "social" && t.status === "done" && inR(t.doneDate)).length, ch: socByCh(ids, r.from, r.to) }; // V292 · posts by channel
  }
  function monthsBack(n) { const out = []; for (let i = n - 1; i >= 0; i--) { const d = new Date(TODAY.getFullYear(), TODAY.getMonth() - i, 1), e = new Date(d.getFullYear(), d.getMonth() + 1, 0); out.push({ mk: iso(d), from: iso(d), to: iso(e) > todayISO ? todayISO : iso(e) }); } return out; }
  function usersByMonth(ids, wd, n) {
    return monthsBack(n).map((m) => {
      const act = ids.filter((id) => activeIn(wd, id, m.from, m.to)), neu = ids.filter((id) => { const f = firstWork(wd, id); return f >= m.from && f <= m.to; });
      const away = ids.filter((id) => { const f = firstWork(wd, id); return f && f < m.from && !activeIn(wd, id, m.from, m.to); });
      return { mk: m.mk, total: ids.length, active: act.length, neu: neu.length, away: away.length };
    });
  }
  // V352 · การใช้งาน = the old overview and users pages in one: numbers, six months, by level (fewest users first), how far people have come
  function vUsers() {
    const ids = scope(), wd = workDays(), r = adRange(), mo = usersByMonth(ids, wd, 6), mx = Math.max(1, ...mo.map((x) => x.active));
    const act = ids.filter((id) => activeIn(wd, id, r.from, r.to)), quiet = (a) => a.filter((id) => { const l = lastWork(wd, id); return !l || daysBetween(l, todayISO) >= 14; });
    const tiles = '<div class="stats ad-stats">' + stat("ผู้ใช้ทั้งหมด", fmt(ids.length), "คน") + stat("ใช้งานในช่วงนี้", fmt(act.length), "คน · " + pct(act.length, ids.length) + "%") +
      stat("เริ่มใช้ครั้งแรกในช่วงนี้", fmt(ids.filter((id) => { const f = firstWork(wd, id); return f >= r.from && f <= r.to; }).length), "คน") + stat("ไม่เคลื่อนไหว 14 วัน", fmt(quiet(ids).length), "คน") + "</div>";
    const byRole = [["agent", "ตัวแทน"], ["manager", "UM"]].map(([k, l]) => { const g = ids.filter((id) => userById(id).role === k), on = g.filter((id) => activeIn(wd, id, r.from, r.to)).length; return '<div class="ad-role"><b>' + l + "</b><span>" + on + "/" + g.length + " คน ใช้งาน (" + pct(on, g.length) + "%)</span></div>"; }).join("");
    const chart = '<section class="panel"><div class="panel-head"><div><div class="sec-tag">Active = บันทึกกิจกรรมอย่างน้อย 1 ครั้งในเดือน</div><h2>ผู้ใช้งานรายเดือน</h2></div></div><div class="ad-bars">' +
      mo.map((x, i) => '<div class="ad-bar' + (i === mo.length - 1 ? " cur" : "") + '"><b>' + x.active + '</b><div class="ad-track"><i style="height:' + Math.round(x.active * 100 / mx) + '%"></i></div><span>' + parse(x.mk).toLocaleDateString("th-TH", { month: "short" }) + "</span><small>" + pct(x.active, x.total) + "%</small></div>").join("") + '</div><div class="ad-roles">' + byRole + "</div></section>";
    // by level, the fewest users first; tap a row for the level below
    const cur = viewNode(), tbl = isGroup(cur) ? cur : nodeUp(cur), kids = nodeKids(tbl).filter(canSee), root = rootNode();
    const rows = kids.map((k) => {
      if (isGroup(k)) { const a = nodeAgents(k).map((x) => x.id), ac = a.filter((id) => activeIn(wd, id, r.from, r.to)).length, q = quiet(a).length, p = pct(ac, a.length);
        return { p, h: '<tr class="agent-row" data-node="' + k + '" tabindex="0"><td><strong>' + esc(nodeName(k, true)) + '</strong></td><td class="n">' + a.length + '</td><td class="n">' + ac + '</td><td><div class="prog"><div class="bar sm' + (p < 50 ? " low" : "") + '"><i style="width:' + p + '%"></i></div><span class="num">' + p + '%</span></div></td><td>' + (q ? '<span class="chip ' + (q * 2 > a.length ? "warm" : "plain") + '">' + q + " คน</span>" : "—") + "</td></tr>" }; }
      const u = userById(k), l = lastWork(wd, k), on = activeIn(wd, k, r.from, r.to);
      return { p: on ? 100 : 0, h: "<tr><td><strong>" + esc(staffName(u)) + "</strong>" + (u.role === "manager" ? ' <span class="chip info">UM</span>' : "") + '</td><td class="n">1</td><td class="n">' + (on ? 1 : 0) + '</td><td><span class="chip ' + (on ? "ok" : l && daysBetween(l, todayISO) < 14 ? "plain" : "warm") + '">' + (on ? "ใช้งาน" : l ? "ไม่ได้ใช้ในช่วงนี้" : "ยังไม่เริ่มใช้") + "</span></td><td>" + (l ? "ล่าสุด " + thDate(l) : "—") + "</td></tr>" };
    }).sort((x, y) => x.p - y.p);
    const grp = kids.every(isGroup);
    const lvl = '<section class="panel"><div class="panel-head"><div><div class="sec-tag">' + esc(r.label) + " · เรียงจากใช้งานน้อยไปมาก</div><h2>การใช้งานของ" + esc(nodeName(tbl, true)) + "</h2></div>" + (tbl !== root ? '<button class="btn sm" type="button" data-node="' + (nodeUp(tbl) === root ? "all" : nodeUp(tbl)) + '">‹ ' + esc(nodeName(nodeUp(tbl))) + "</button>" : '<span class="sub">แตะแถวเพื่อดูระดับถัดไป</span>') + "</div>" +
      '<div class="tbl-wrap"><table class="team"><thead><tr><th>' + (grp ? "ระดับ" : "ผู้ใช้") + '</th><th class="n">ผู้ใช้</th><th class="n">ใช้งาน</th><th>' + (grp ? "% ใช้งาน" : "สถานะ") + "</th><th>" + (grp ? "ไม่เคลื่อนไหว 14 วัน" : "กิจกรรมล่าสุด") + "</th></tr></thead><tbody>" + rows.map((x) => x.h).join("") + "</tbody></table></div></section>";
    // how far people have come with AAM
    const steps = [["เริ่มใช้งาน", (id) => !!firstWork(wd, id)], ["เพิ่มรายชื่อ 5 รายแรก", (id) => S.prospects.filter((p) => p.agentId === id).length >= 5], ["บันทึกการติดต่อครั้งแรก", (id) => S.acts.some((a) => a.agentId === id && a.kind === "call")],
      ["ตั้งเป้าหมาย", (id) => goalsOf(id).length > 0], ["เริ่มใช้แผน", (id) => !!(S.plans && S.plans[id] && S.plans[id].firstStart)], ["ปิดการขายรายแรก", (id) => !!(((S.badges || {})[id] || {}).sales || {}).first || S.prospects.some((p) => p.agentId === id && !p.listed && p.stage >= STG.APPLY)]];
    const adopt = '<section class="panel"><div class="panel-head"><div><div class="sec-tag">สะสมตั้งแต่เริ่มใช้ AAM</div><h2>เส้นทางการเริ่มใช้งาน</h2></div><span class="sub">ดูว่าผู้ใช้ส่วนใหญ่ติดอยู่ขั้นไหน</span></div><div class="ad-adopt">' +
      steps.map(([l, f]) => { const n = ids.filter(f).length; return '<div class="ad-step"><span>' + l + '</span><div class="bar sm"><i style="width:' + pct(n, ids.length) + '%"></i></div><b>' + n + "</b><small>/ " + ids.length + " คน (" + pct(n, ids.length) + "%)</small></div>"; }).join("") + "</div></section>";
    return head() + '<div class="home">' + tiles + chart + lvl + adopt + "</div>";
  }
  function prizeSource(z) { return typeof z.at === "number" ? "วงล้อสะสมรายชื่อ" : "กล่องของขวัญการขาย"; }
  /* V352 · ของรางวัล: two tabs · การส่งมอบ (who won what, hand it over here; the longest wait first) · คลังของรางวัล (add, edit, remove, pieces left) */
  let rwTab = "give", pzEdit = null, pzDel = false;
  function vRewards() {
    if (pzEdit) return pzForm();
    const tabs = '<div class="rw-pg-tabs" role="tablist">' + [["give", "การส่งมอบ"], ["stock", "คลังของรางวัล"]].map(([k, t]) => '<button type="button" role="tab" data-rwtab="' + k + '" aria-selected="' + (rwTab === k) + '">' + t + "</button>").join("") + "</div>";
    return head() + tabs + '<div class="home">' + (rwTab === "stock" ? pzStock() : pzGive()) + "</div>";
  }
  function pzGive() {
    const ids = scope(), r = adRange(), inR = (d) => d && d >= r.from && d <= r.to;
    const all = (S.prizes || []).filter((z) => ids.includes(z.agentId)), wait = all.filter((z) => z.status !== "given").sort((a, b) => a.date.localeCompare(b.date)), done = all.filter((z) => z.status === "given").sort((a, b) => (b.givenDate || b.date).localeCompare(a.givenDate || a.date));
    const got = all.filter((z) => inR(z.date)), given = done.filter((z) => inR(z.givenDate || z.date)), old = wait.filter((z) => daysBetween(z.date, todayISO) > 7).length;
    const tiles = '<div class="stats ad-stats rw-stats">' + stat("ได้รับในช่วงนี้", got.length, "ชิ้น") + stat("รอส่งมอบ", wait.length, "ชิ้น" + (old ? " · เกิน 7 วัน " + old : "")) + stat("ส่งมอบแล้วในช่วงนี้", given.length, "ชิ้น") + "</div>";
    const list = rwFilter === "given" ? done : rwFilter === "all" ? wait.concat(done) : wait;
    const seg = '<div class="pseg rw-tabs" role="group" aria-label="สถานะรางวัล">' + [["wait", "รอส่งมอบ " + wait.length], ["given", "ส่งแล้ว " + done.length], ["all", "ทั้งหมด " + all.length]].map(([k, t]) => '<button type="button" data-rw="' + k + '" aria-pressed="' + (rwFilter === k) + '">' + t + "</button>").join("") + "</div>";
    const rows = list.slice(0, 60).map((z) => { const u = userById(z.agentId), pz = prizeOf(z.item), d = daysBetween(z.date, todayISO);
      return '<tr><td><strong>' + esc(staffName(u)) + '</strong><span class="rw-sub">' + esc(TEAMS[u.team]) + " · " + prizeSource(z) + " " + String(prizeWhy(z)).replace(/<[^>]+>/g, "") + '</span><span class="chip ' + (z.status === "given" ? "plain" : d > 7 ? "hot" : "plain") + ' rw-age">ได้ ' + thDate(z.date) + (z.status === "given" ? "" : " · รอ " + d + " วัน") + "</span></td>" +
        '<td><span class="rw-pz">' + rwTile(z.item) + esc(pz.name) + "</span></td><td class=\"n\">" + (z.status === "given" ? '<span class="chip ok">ส่งแล้ว ' + (z.givenDate ? thDate(z.givenDate) : "") + "</span>" : '<button class="btn sm primary" type="button" data-act="prizeGiven" data-id="' + z.id + '">ส่งมอบแล้ว</button>') + "</td></tr>"; }).join("");
    return tiles + '<section class="panel"><div class="panel-head"><div><h2>รายการรางวัล</h2>' + (rwFilter === "wait" && wait.length ? '<span class="sub">ชิ้นที่รอนานที่สุดอยู่บนสุด</span>' : "") + "</div>" + seg + '</div><div class="tbl-wrap"><table class="team rw-tbl"><thead><tr><th>ผู้ได้รับ</th><th>รางวัล</th><th></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="3"><div class="empty">' + (rwFilter === "wait" ? "ไม่มีรางวัลรอส่งมอบ" : "ยังไม่มีรางวัล") + "</div></td></tr>") + "</tbody></table></div></section>";
  }
  const pzUseLbl = (k) => (PZ_USE.find((u) => u[0] === k) || [k, k])[1].replace("รางวัลครบ 100 รายชื่อ", "ครบ 100 รายชื่อ");
  function pzStock() {
    const cat = prizeCat().filter((p) => !p.off), low = cat.filter((p) => p.stock != null && p.stock > 0 && p.stock <= PZ_LOW), out = cat.filter((p) => p.stock === 0);
    const warn = low.length || out.length ? '<div class="pz-warn">' + ico("warn") + "<span>" + [low.map((p) => esc(p.name) + " เหลือ " + p.stock + " ชิ้น").join(" · "), out.length ? out.map((p) => esc(p.name)).join(" · ") + " หมดแล้ว ไม่ออกในการสุ่ม" : ""].filter(Boolean).join(" · ") + "</span></div>" : "";
    const unused = ["wheel", "gift", "grand"].filter((u) => !cat.some((p) => (p.uses || []).includes(u) && pzLeft(p)));
    const gap = unused.length ? '<div class="pz-warn">' + ico("warn") + "<span>ยังไม่มีของรางวัลสำหรับ " + unused.map(pzUseLbl).join(" · ") + (unused.includes("grand") ? "" : " · ผู้ใช้ยังเก็บสิทธิ์ไว้ได้จนกว่าจะเติม") + "</span></div>" : "";
    const row = (p) => { const tone = p.stock === 0 ? "off" : p.stock != null && p.stock <= PZ_LOW ? "low" : "";
      return '<div class="pz-it ' + tone + '"><span class="rw-ti' + (p.img ? " ph" : "") + '">' + pzVis(p) + '</span><div class="pz-n"><b>' + esc(p.name) + '</b><div class="pz-use">' + (p.uses || []).map((u) => '<span class="chip info">' + pzUseLbl(u) + "</span>").join("") + (tone === "low" ? '<span class="chip warm">ใกล้หมด</span>' : tone === "off" ? '<span class="chip plain">หมด</span>' : "") + (!(p.uses || []).length ? '<span class="chip plain">ยังไม่ได้ใช้</span>' : "") + "</div></div>" +
        '<div class="pz-st"><b>' + (p.stock == null ? "ไม่จำกัด" : p.stock + " <small>ชิ้น</small>") + "</b><small>" + (p.stock == null ? "ยังไม่ได้ใส่จำนวน · " : "คงเหลือ · ") + "แจกแล้ว " + pzGiven(p.k) + '</small></div><button type="button" class="btn sm pz-ed" data-pz="edit" data-k="' + p.k + '" aria-label="แก้ไข ' + esc(p.name) + '">' + ico("edit") + "แก้ไข</button></div>"; };
    const odds = (u, l) => { const o = pzOdds(u); return o.length ? '<div class="pz-od"><div class="sec-tag">' + l + "</div>" + o.map((x) => '<div class="pz-or"><span>' + esc(x.p.name) + '</span><div class="bar sm"><i style="width:' + x.pc + '%"></i></div><b>' + x.pc + "%</b></div>").join("") + "</div>" : ""; };
    return warn + gap + '<section class="panel"><div class="panel-head"><div><div class="sec-tag">ใช้กับทุกเขต · ตัดจำนวนทันทีเมื่อมีคนได้รับ</div><h2>คลังของรางวัล ' + cat.length + " รายการ</h2></div></div>" + '<div class="pz-list">' + cat.map(row).join("") + "</div>" +
      '<button type="button" class="pz-add" data-pz="new">' + ico("plus") + "เพิ่มของรางวัล</button></section>" +
      '<section class="panel"><div class="panel-head"><div><h2>โอกาสได้รับตอนนี้</h2><span class="sub">คิดจากจำนวนคงเหลือ · ของที่หมดไม่ออก</span></div></div>' + (odds("wheel", "วงล้อ (ครบ 25 · 50 · 75 รายชื่อ)") + odds("gift", "กล่องของขวัญ") || '<div class="empty">ยังไม่มีของรางวัลให้สุ่ม</div>') + "</section>";
  }
  // add / edit one prize: a full page (no popup) · back bottom-left, save bottom-right · remove at the end, asked once more on the page
  function pzForm() {
    const f = pzEdit, isNew = !f.k;
    const icons = PZ_ICONS.map((k) => '<button type="button" class="pz-ic" data-pz="ico" data-ico="' + k + '" aria-pressed="' + (f.ico === k) + '" aria-label="ไอคอน ' + k + '">' + rwSvg(k) + "</button>").join("");
    const uses = PZ_USE.map(([k, t, sub]) => '<button type="button" class="pz-ck" data-pz="use" data-u="' + k + '" aria-pressed="' + f.uses.includes(k) + '"><i aria-hidden="true"></i><span><b>' + t + "</b><small>" + sub + "</small></span></button>").join("");
    const other = pzGrand(), grandNote = f.uses.includes("grand") && other && other.k !== f.k ? '<p class="pz-hint warm">บันทึกแล้ว ' + esc(other.name) + " จะไม่ใช่รางวัลครบ 100 รายชื่ออีก</p>" : "";
    return '<div class="page-head"><div><h1>' + (isNew ? "เพิ่มของรางวัล" : "แก้ไขของรางวัล") + "</h1><p>" + (isNew ? "ของรางวัลใหม่ ใช้กับทุกเขต" : esc(prizeOf(f.k).name)) + '</p></div></div><div class="pz-form">' +
      '<label class="lbl" for="pzName">ชื่อของรางวัล</label><input id="pzName" maxlength="40" autocomplete="off" value="' + esc(f.name) + '" placeholder="เช่น ร่มพับ &quot;ใส่ใจ&quot;"><p class="pz-hint">ชื่อนี้ขึ้นบนวงล้อ ผลรางวัล และรางวัลของฉัน</p>' +
      '<div class="lbl">รูปของรางวัล <small class="muted">(ไม่บังคับ)</small></div><div class="pz-photo"><span class="pz-prev">' + (f.img ? '<img src="' + f.img + '" alt="รูปของรางวัล">' : rwSvg(f.ico)) + '</span><div><label class="btn" for="pzFile">' + ico("camera") + (f.img ? "เปลี่ยนรูป" : "ถ่ายรูป / เลือกรูป") + '</label><input id="pzFile" type="file" accept="image/*" hidden>' + (f.img ? '<button type="button" class="btn ghost" data-pz="noimg">ลบรูป</button>' : "") +
      '<p class="pz-hint">ระบบย่อรูปให้เอง · ไม่มีรูปจะใช้ไอคอนด้านล่าง · รูปต้องไม่มีโลโก้แบรนด์อื่น</p></div></div>' +
      '<div class="lbl">ไอคอน <small class="muted">(ใช้เมื่อไม่มีรูป)</small></div><div class="pz-ics">' + icons + "</div>" +
      '<label class="lbl" for="pzStock">จำนวนคงเหลือ</label><div class="pz-num"><button type="button" class="btn" data-pz="minus" aria-label="ลด 1">−</button><input id="pzStock" inputmode="numeric" pattern="[0-9]*" maxlength="5" value="' + (f.stock == null ? "" : f.stock) + '" placeholder="ไม่จำกัด"><button type="button" class="btn" data-pz="plus" aria-label="เพิ่ม 1">+</button><span class="muted">ชิ้น' + (isNew ? "" : " · แจกไปแล้ว " + pzGiven(f.k)) + "</span></div>" +
      '<p class="pz-hint">เติมของเพิ่ม = เพิ่มจำนวนนี้ · เหลือ 0 = ไม่ออกในการสุ่ม · เว้นว่าง = ไม่จำกัด</p>' +
      '<div class="lbl">ใช้กับ <small class="muted">(เลือกได้หลายข้อ)</small></div><div class="pz-cks">' + uses + "</div>" + grandNote +
      '<div class="sj-nav pz-foot"><button type="button" class="btn" data-pz="back">ย้อนกลับ</button><button type="button" class="btn primary" data-pz="save">บันทึก</button></div>' +
      (isNew ? "" : '<div class="pz-del">' + (pzDel ? '<p><b>ลบ ' + esc(f.name) + ' ออกจากคลัง?</b> ไม่ออกในการสุ่มอีก · ประวัติของคนที่เคยได้รับยังอยู่ครบ</p><div class="pz-dbtn"><button type="button" class="btn" data-pz="nodel">ไม่ลบ</button><button type="button" class="btn danger" data-pz="del">ยืนยันลบ</button></div>'
        : '<button type="button" class="btn danger-ghost" data-pz="ask">' + ico("trash") + "ลบของรางวัลนี้</button><p class=\"pz-hint\">ลบแล้วไม่ออกในการสุ่มอีก · ประวัติของคนที่เคยได้รับยังอยู่ครบ</p>") + "</div>") + "</div>";
  }
  const pzRead = () => { const n = $("#pzName"), st = $("#pzStock"); if (n) pzEdit.name = n.value; if (st) { const v = st.value.replace(/\D/g, ""); pzEdit.stock = v === "" ? null : Math.min(99999, +v); } };
  // a photo is made small before it is kept (longest side 400px, JPEG) so the browser's storage stays light
  function pzPhoto(file) {
    if (!file || !/^image\//.test(file.type)) return toast("เลือกไฟล์รูปภาพ");
    const rd = new FileReader();
    rd.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 400 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); pzRead(); pzEdit.img = c.toDataURL("image/jpeg", .8); render(); };
      im.onerror = () => toast("เปิดรูปนี้ไม่ได้ · ลองรูปอื่น"); im.src = rd.result; };
    rd.readAsDataURL(file);
  }
  document.addEventListener("change", (e) => { if (e.target.id === "pzFile") pzPhoto(e.target.files[0]); });
  document.addEventListener("click", (e) => {
    const t = e.target.closest("#main [data-rwtab]"); if (t) { rwTab = t.dataset.rwtab; render(); return; }
    const b = e.target.closest("#main [data-pz]"); if (!b) return;
    const a = b.dataset.pz, top = () => window.scrollTo(0, 0);
    if (a === "new") { pzEdit = { k: "", name: "", ico: "gift", img: "", stock: null, uses: ["wheel", "gift"] }; pzDel = false; render(); return top(); }
    if (a === "edit") { const p = prizeOf(b.dataset.k); pzEdit = { k: p.k, name: p.name, ico: p.ico || "gift", img: p.img || "", stock: p.stock == null ? null : p.stock, uses: (p.uses || []).slice() }; pzDel = false; render(); return top(); }
    if (!pzEdit) return;
    if (a === "back" || a === "nodel" || a === "ask") { if (a === "back") pzEdit = null; pzDel = a === "ask"; render(); if (a === "back") top(); return; }
    pzRead();
    if (a === "ico") pzEdit.ico = b.dataset.ico;
    else if (a === "use") { const u = b.dataset.u; pzEdit.uses = pzEdit.uses.includes(u) ? pzEdit.uses.filter((x) => x !== u) : pzEdit.uses.concat(u); }
    else if (a === "minus" || a === "plus") pzEdit.stock = Math.max(0, (pzEdit.stock == null ? 0 : pzEdit.stock) + (a === "plus" ? 1 : -1));
    else if (a === "noimg") pzEdit.img = "";
    else if (a === "del") { const p = prizeCat().find((x) => x.k === pzEdit.k); if (p) { p.off = true; p.uses = []; } const nm = pzEdit.name; pzEdit = null; pzDel = false; save(); render(); top(); return toast("ลบ " + nm + " ออกจากคลังแล้ว"); }
    else if (a === "save") {
      const nm = pzEdit.name.trim(); if (!nm) { toast("ใส่ชื่อของรางวัล"); const n = $("#pzName"); if (n) n.focus(); return; }
      if (pzEdit.uses.includes("grand")) prizeCat().forEach((p) => { if (p.k !== pzEdit.k) p.uses = (p.uses || []).filter((u) => u !== "grand"); });
      let p = prizeCat().find((x) => x.k === pzEdit.k);
      if (!p) { p = { k: nid("pz"), w: 10 }; prizeCat().push(p); }
      Object.assign(p, { name: nm, ico: pzEdit.ico, img: pzEdit.img, stock: pzEdit.stock, uses: pzEdit.uses.slice(), off: false });
      pzEdit = null; save(); render(); top(); return toast("บันทึก " + nm + " แล้ว");
    }
    render();
  });
  // Excel report, Admin only: the same level and period as on screen; no customer names in it
  let xlsxLib = null;
  function loadXlsx() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    return xlsxLib || (xlsxLib = new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"; sc.onload = () => ok(window.XLSX); sc.onerror = () => { xlsxLib = null; no(new Error("load")); }; document.head.appendChild(sc); }));
  }
  async function exportXlsx() {
    if (S.role !== "admin") return toast("ส่งออกรายงานได้เฉพาะ Admin");
    toast("กำลังเตรียมไฟล์ Excel…", true);
    let X; try { X = await loadXlsx(); } catch (e) { return toast("โหลดเครื่องมือสร้าง Excel ไม่ได้ ลองใหม่อีกครั้ง"); }
    const ids = scope(), r = adRange(), wd = workDays(), node = viewNode(), w = workOf(ids, r);
    const act = ids.filter((id) => activeIn(wd, id, r.from, r.to)).length;
    const lineOf = (u) => { const um = userById(umOf(u)), tm = tmOf(u) && userById(tmOf(u)); return [TEAMS[u.team], tm ? tm.name : "(ขึ้นตรงกับเขต)", um ? um.name : ""]; }; // V347 · no BDM column
    const sumRows = [["รายงาน AAM"], ["ระดับ", nodeName(node, true)], ["ช่วงเวลา", r.label + " (" + r.from + " ถึง " + r.to + ")"], ["ออกรายงานเมื่อ", todayISO], [],
      ["ผู้ใช้งานทั้งหมด (คน)", ids.length], ["ใช้งานในช่วงนี้ (คน)", act], ["% การใช้งาน", pct(act, ids.length)], [],
      ["รายชื่อใหม่", w.names], ["รายชื่อสะสม", w.total], ["เป้าหมายบริษัท (รายชื่อ)", 100 * ids.length], ["ติดต่อ (ครั้ง)", w.contacts], ["นัดพบ (นัด)", w.appts], ["เสนอขาย (ราย)", w.presents], ["ปิดการขาย (ราย)", w.closes], ["ภารกิจสำเร็จ", w.tasksDone + "/" + w.tasks], ["สร้างสื่อประชาสัมพันธ์ (ครั้ง)", w.posts]].concat(SOC_CH.map(([k, l]) => ["  โพสต์ทาง " + l + " (ครั้ง)", w.ch[k] || 0]));
    const mo = usersByMonth(ids, wd, 12);
    const moRows = [["เดือน", "ผู้ใช้ทั้งหมด", "ใช้งาน (Active)", "% ใช้งาน", "เริ่มใช้ครั้งแรก", "ไม่ได้ใช้เดือนนี้"]].concat(mo.map((x) => [monthName(x.mk), x.total, x.active, pct(x.active, x.total), x.neu, x.away]));
    const pplRows = [["เขต", "TM", "UM", "ชื่อ", "บทบาท", "สถานะ", "กิจกรรมล่าสุด", "รายชื่อสะสม", "รายชื่อใหม่", "ติดต่อ", "นัดพบ", "เสนอขาย", "ปิดการขาย", "ภารกิจสำเร็จ", "สร้างสื่อประชาสัมพันธ์"].concat(SOC_CH.map(([, l]) => "โพสต์ " + l))].concat(ids.map((id) => {
      const u = userById(id), x = workOf([id], r), l = lastWork(wd, id);
      return lineOf(u).concat([u.name, u.role === "manager" ? "UM" : "Agent", activeIn(wd, id, r.from, r.to) ? "ใช้งาน" : l ? "ไม่ได้ใช้ในช่วงนี้" : "ยังไม่เริ่มใช้", l, x.total, x.names, x.contacts, x.appts, x.presents, x.closes, x.tasksDone + "/" + x.tasks, x.posts].concat(SOC_CH.map(([k]) => x.ch[k] || 0)));
    }));
    const przRows = [["วันที่", "ชื่อ", "เขต", "ทีม UM", "ได้จาก", "เหตุผล", "รางวัล", "สถานะ", "วันที่ส่งมอบ"]].concat((S.prizes || []).filter((z) => ids.includes(z.agentId) && z.date >= r.from && z.date <= r.to).map((z) => { const u = userById(z.agentId); return [z.date, u.name, TEAMS[u.team], nodeName("um:" + umOf(u), true), prizeSource(z), String(prizeWhy(z)).replace(/<[^>]+>/g, ""), prizeOf(z.item).name, z.status === "given" ? "ส่งแล้ว" : "รอส่งมอบ", z.givenDate || ""]; }));
    const wb = X.utils.book_new(), add = (rows, name, cols) => { const ws = X.utils.aoa_to_sheet(rows); ws["!cols"] = cols.map((wch) => ({ wch })); X.utils.book_append_sheet(wb, ws, name); };
    add(sumRows, "สรุป", [28, 40]); add(moRows, "ผู้ใช้งานรายเดือน", [18, 14, 16, 10, 16, 16]); add(pplRows, "กิจกรรมรายคน", [22, 20, 20, 20, 24, 8, 16, 14, 12, 12, 10, 10, 10, 10, 12, 12]); add(przRows, "รางวัล", [12, 24, 22, 26, 20, 30, 22, 10, 12]);
    const data = new Blob([X.write(wb, { bookType: "xlsx", type: "array" })], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const filename = "AAM-report-" + todayISO + ".xlsx";
    // inside claude.ai the viewer confirms the save; opened as a plain page, the browser downloads it
    const dl = window.claude && window.claude.use ? await window.claude.use("downloads").catch(() => null) : null;
    if (dl) { try { await dl.save({ filename, data }); toast("บันทึกไฟล์ " + filename + " แล้ว"); } catch (e) { toast(e && e.code === "declined" ? "ยกเลิกการบันทึกไฟล์" : "บันทึกไฟล์ไม่ได้ในหน้านี้"); } return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(data); a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    toast("ดาวน์โหลด " + filename + " แล้ว");
  }
