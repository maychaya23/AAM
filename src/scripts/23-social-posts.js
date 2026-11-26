  const mediaUrl = () => (cfg().mediaUrl || "").trim();
  /* V292 · สร้างสื่อประชาสัมพันธ์: the company system makes the link or picture and the agent posts it there;
     AAM only opens that system and, back here, records where it was posted (channel names only, never the link or the text) */
  const SOC_CH = [["fb", "Facebook"], ["line", "LINE"], ["ig", "Instagram"], ["tt", "TikTok"], ["other", "อื่น ๆ"]];
  const CH_SVG = {
    fb: '<path d="M15 3.5h-2.2A3.3 3.3 0 0 0 9.5 6.8V21M6.5 11h8"/>',
    line: '<path d="M12 4c4.9 0 8.8 3 8.8 6.8 0 3.7-3.9 6.7-8.8 6.7-.6 0-1.2 0-1.8-.1L6.5 20l.6-3.4C4.6 15.4 3.2 13.2 3.2 10.8 3.2 7 7.1 4 12 4z"/>',
    ig: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.8" cy="7.2" r=".7" fill="currentColor"/>',
    tt: '<path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 4c.4 2.4 2.1 4 4.5 4.2"/>',
    other: '<circle cx="6" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="18" cy="12" r="1.4" fill="currentColor"/>'
  };
  const chIco = (k, cls) => '<span class="ch-i ch-' + k + (cls ? " " + cls : "") + '" aria-hidden="true"><svg viewBox="0 0 24 24">' + (CH_SVG[k] || CH_SVG.other) + "</svg></span>";
  const chName = (k) => (SOC_CH.find((x) => x[0] === k) || [k, k])[1];
  const chNames = (a) => (a || []).map(chName).join(", ");
  // posts in a period, and how many went to each channel (one post can go to several)
  const socDone = (ids, from, to) => S.tasks.filter((t) => ids.includes(t.agentId) && t.kind === "social" && t.status === "done" && t.doneDate >= from && t.doneDate <= to);
  function socByCh(ids, from, to) { const o = { n: 0 }; SOC_CH.forEach(([k]) => (o[k] = 0)); o.none = 0; socDone(ids, from, to).forEach((t) => { o.n++; if (!(t.ch || []).length) o.none++; (t.ch || []).forEach((k) => (o[k] = (o[k] || 0) + 1)); }); return o; }
  let socTk = null, socSel = [];
  // page 1: three short steps and one main button that opens the company system
  function dlgSocial(tk) {
    if (tk.agentId !== me().id) { toast("บันทึกได้เฉพาะเจ้าของภารกิจ"); return; }
    if (tk.status === "done" || tk.out) return dlgSocRec(tk);
    socTk = tk;
    openDialog("สร้างสื่อประชาสัมพันธ์",
      '<div class="soc-start"><ol class="soc-steps"><li><i>1</i>สร้างลิงก์หรือรูปภาพในระบบของบริษัท</li><li><i>2</i>โพสต์ในช่องทางของคุณ</li><li><i>3</i>กลับมาที่นี่ บอกว่าโพสต์ที่ไหน</li></ol>' +
      '<button type="button" class="btn add-one soc-go" data-soc="go">ไปสร้างสื่อ<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg></button>' +
      '<button type="button" class="linkbtn soc-now" data-soc="rec">โพสต์แล้ว บันทึกเลย ›</button></div>' +
      '<p class="muted soc-note">ใช้เฉพาะสื่อที่บริษัทอนุมัติ · ไม่ระบุผลตอบแทนหรือเงื่อนไขของแบบประกัน</p>', null);
    const acts = dlgForm.querySelector(".dlg-actions"); if (acts) acts.remove();
  }
  // page 2: where was it posted? several channels can be picked; saved only with at least one
  function dlgSocRec(tk) {
    if (tk.agentId !== me().id) { toast("บันทึกได้เฉพาะเจ้าของภารกิจ"); return; }
    socTk = tk; socSel = (tk.ch || []).slice();
    openDialog("บันทึกการโพสต์", '<div id="socRec">' + socRecHtml() + "</div>", null);
    const acts = dlgForm.querySelector(".dlg-actions"); if (acts) acts.remove();
  }
  function socRecHtml() {
    return '<p class="cv-q">โพสต์ที่ไหนบ้าง? <small>เลือกได้หลายช่องทาง</small></p><div class="ch-grid">' +
      SOC_CH.map(([k, l]) => '<button type="button" class="ch-btn" data-soch="' + k + '" aria-pressed="' + socSel.includes(k) + '">' + chIco(k) + "<span>" + l + "</span></button>").join("") + "</div>" +
      (socSel.length ? '<div class="ch-sum" role="status"><span class="ch-dots">' + socSel.map((k) => chIco(k, "sm")).join("") + "</span><span>โพสต์แล้ว · " + chNames(socSel) + "</span></div>" : "") +
      '<div class="step-nav eq"><button class="btn" type="button" data-close>ย้อนกลับ</button><button class="btn add-one" type="button" data-soc="save"' + (socSel.length ? "" : " disabled") + ">บันทึก</button></div>";
  }
  dlgForm.addEventListener("click", (e) => {
    if (!socTk) return;
    const b = e.target.closest("[data-soc],[data-soch]"); if (!b || !dlgForm.contains(b)) return;
    const tk = socTk;
    if (b.dataset.soch) { const k = b.dataset.soch; socSel = socSel.includes(k) ? socSel.filter((x) => x !== k) : SOC_CH.map((x) => x[0]).filter((x) => x === k || socSel.includes(x)); $("#socRec").innerHTML = socRecHtml(); return; }
    const a = b.dataset.soc;
    if (a === "go") {
      const url = mediaUrl();
      if (!url) return toast("ยังไม่ได้เชื่อมระบบสร้างสื่อของบริษัท · Admin ใส่ลิงก์ได้ที่ \"ตั้งค่าการกระตุ้น\" · โพสต์แล้วกด \"โพสต์แล้ว บันทึกเลย\"");
      tk.out = todayISO; if (tk.status === "todo") tk.status = "doing"; save();
      try { window.open(url, "_blank", "noopener"); } catch (err) {}
      dlg.close(); render(); return;
    }
    if (a === "rec") return dlgSocRec(tk);
    if (a === "later") { delete tk.out; if (tk.status === "doing") tk.status = "todo"; save(); dlg.close(); render(); toast("ไว้ทำทีหลัง · ภารกิจยังอยู่ในวันนี้"); return; }
    if (a === "save" && socSel.length) {
      const at = new Date(), was = tk.status === "done";
      Object.assign(tk, { status: "done", doneDate: was ? tk.doneDate : todayISO, doneAt: was ? tk.doneAt : pad(at.getHours()) + ":" + pad(at.getMinutes()), ch: socSel.slice(), result: "โพสต์แล้ว · " + chNames(socSel) });
      delete tk.out; delete tk.prep;
      save(); dlg.close(); socTk = null; render(); toast(was ? "แก้ช่องทางแล้ว" : "บันทึกการโพสต์แล้ว");
    }
  });
  dlg.addEventListener("close", () => { socTk = null; });
  // back from the company system (another tab or app): the record page opens by itself
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || dlg.open || S.role !== "agent" && S.role !== "manager" && S.role !== "tm") return;
    const tk = S.tasks.find((t) => t.kind === "social" && t.out === todayISO && t.status !== "done" && t.agentId === me().id);
    if (tk) dlgSocRec(tk);
  });
  function copyText(txt, ok) { try { navigator.clipboard.writeText(txt).then(() => toast(ok), () => toast("คัดลอกไม่ได้ ให้กดค้างที่ข้อความเพื่อเลือก")); } catch (err) { toast("คัดลอกไม่ได้ ให้กดค้างที่ข้อความเพื่อเลือก"); } }
  // V169 · the home task "เพิ่มช่องทางติดต่อ": one name opens the contact popup straight away; several names → pick one, then the same popup
  function dlgPickContact(list) {
    list = (list || []).filter((p) => p && !masked(p)); if (!list.length) { toast("ทุกรายชื่อมีช่องทางติดต่อแล้ว"); return; }
    if (list.length === 1) return dlgContact(list[0]);
    openDialog("เพิ่มช่องทางติดต่อ", '<p class="dlg-sub">เลือกทีละคน เพิ่มเพื่อนใน LINE หรือบันทึกเบอร์ลงในเครื่อง</p><div class="pc-list">' +
      list.map((p) => '<button type="button" class="pc-row" data-id="' + p.id + '"><span class="pc-name">' + esc(pName(p)) + '</span><span class="pc-go">เพิ่มช่องทาง ›</span></button>').join("") + "</div>", null);
    dlg.classList.add("sheet");
    const c = dlgForm.querySelector(".dlg-actions [data-close]"); if (c) c.textContent = "ไว้ทีหลัง";
  }
  dlgForm.addEventListener("click", (e) => { const r = e.target.closest(".pc-row"); if (r) dlgContact(findP(r.dataset.id)); });
  function dlgContact(p) {
    if (!p) return;
    if (masked(p)) { toast("เพิ่มข้อมูลติดต่อได้เฉพาะตัวแทนเจ้าของรายชื่อ"); return; }
    ct = { p, step: "pick", t: { cSaved: !!p.cSaved, cLine: !!p.cLine } };
    openDialog("ช่องทางติดต่อ", '<div id="ctBody">' + ctHtml() + "</div>", null);
    // no bottom "close" button here: a small ✕ at the top right, and each final step closes the window itself
    const acts = dlgForm.querySelector(".dlg-actions"); if (acts) acts.remove();
    dlgForm.classList.add("ct-dlg");
    dlgForm.querySelector("h2").insertAdjacentHTML("afterend", '<button type="button" class="dlg-x" data-close aria-label="ปิด">✕</button>');
  }
  const myLineUrl = (id) => "https://line.me/ti/p/" + (id[0] === "@" ? "%40" + encodeURIComponent(id.slice(1)) : "~" + encodeURIComponent(id));
  function drawQr(text) {
    const box = $("#ctQr"); if (!box) return;
    try { const q = window.qrcode(0, "M"); q.addData(text); q.make(); box.innerHTML = q.createSvgTag(5, 8); }
    catch (err) { box.innerHTML = '<span class="ct-noqr">แสดง QR ไม่ได้ในขณะนี้<br>ใช้ปุ่ม “คัดลอกลิงก์” ส่งให้ผู้มุ่งหวังแทน</span>'; }
  }
  function ctShow(step) {
    ct.step = step; const b = $("#ctBody"); if (b) b.innerHTML = ctHtml();
    if (step === "share") { const mine = (S.myLine || {})[me().id]; if (mine && !ct.editMine) drawQr(myLineUrl(mine)); }
    const f = $("#ctMine"); if (f) f.focus();
  }
  // V284 · added today and now reachable: into today's "ติดต่อ" list straight away (one task, on top of the day's usual number)
  function readyToday(p) {
    if (!p || !p.listed || p.created !== todayISO || isEnded(p) || !hasContact(p)) return;
    if (S.tasks.some((t) => t.prospectId === p.id && t.date === todayISO && DROP_CALLS.includes(t.kind))) return;
    S.tasks.push({ id: "t" + (S.seq++), agentId: p.agentId, date: todayISO, time: "", kind: callKind(p), prospectId: p.id, title: "ติดต่อ " + p.name, sub: "เพิ่มวันนี้ · ทักได้เลย", reason: "เพิ่มวันนี้ · ทักได้เลย", status: "todo", result: "" });
  }
  function ctDone(flag, msg, keep) {
    const p = ct.p; if (!keep) p[flag] = true; readyToday(p);
    const tk = S.tasks.find((t) => t.kind === "collect" && t.prospectId === p.id && t.status !== "done");
    if (tk) { tk.status = "done"; tk.result = "เพิ่มข้อมูลติดต่อแล้ว"; tk.doneDate = todayISO; }
    if (p.listed) ensureCollect(p.agentId); // the "เพิ่มช่องทางติดต่อ" task on the home page counts down, and is done when nobody is left
    save(); dlg.close(); render(); toast(msg);
  }
  // "บันทึกรายชื่อในมือถือ": a contact card with the name only (the agent adds the number in their own phone); iOS and Android open it in Contacts
  function saveVcard(p) {
    const fn = (p.name + " (AAM)").replace(/[\r\n;]/g, " ");
    const vcf = "BEGIN:VCARD\r\nVERSION:3.0\r\nFN:" + fn + "\r\nN:" + fn + ";;;;\r\nNOTE:เพิ่มจาก AAM\r\nEND:VCARD\r\n";
    try {
      const file = new File([vcf], "contact.vcf", { type: "text/vcard" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: fn }).catch(() => {}); return; }
      const url = URL.createObjectURL(new Blob([vcf], { type: "text/vcard" })); ctLink(url, "contact.vcf"); setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (err) { toast("เปิดรายชื่อในมือถือไม่ได้ · เปิดแอปรายชื่อเอง แล้วเพิ่ม “" + fn + "”"); }
  }
  function ctLink(href, file) { const a = document.createElement("a"); a.href = href; if (file) a.download = file; else if (/^https?:/.test(href)) { a.target = "_blank"; a.rel = "noopener"; } document.body.appendChild(a); a.click(); a.remove(); }
  function dlgProspect(p, extra) { // extra (V351): { source, lws, note, done } when the name comes from สำรวจ 4 บัญชีชีวิต
    if (p && masked(p)) { toast("แก้ไขได้เฉพาะตัวแทนเจ้าของรายชื่อ"); return; }
    if (!p && !ownView()) { toast("เพิ่มรายชื่อได้เฉพาะรายชื่อของตัวเอง ในมุมมอง “ของฉัน”"); return; }
    const isNew = !p;
    p = p || { name: "", age: "", job: "", met: "", temp: "warm", stage: 0, note: "", agentId: defaultOwner() };
    openDialog(isNew ? "เพิ่มรายชื่อ" : "แก้ไขข้อมูล", (extra ? '<p class="dlg-attach"><b>แนบผลสำรวจ 4 บัญชีชีวิต</b>' + esc(extra.note.replace(/^แนบผลสำรวจ 4 บัญชีชีวิต: /, "")) + "</p>" : "") + (isNew ? '<p class="dlg-sub">นึกถึงใครได้ บันทึกชื่อไว้ก่อน เพิ่มข้อมูลทีหลังได้</p>' : "") + '<div class="form-grid">' +
      fld("ชื่อ / ชื่อเล่น", "name", '<input value="' + esc(p.name) + '" autocomplete="off" placeholder="เช่น พี่ต้อม ร้านกาแฟ">', true, true) +
      // V266 · เพศ: the same answer as "เพศ" in รู้จักผู้มุ่งหวังมากขึ้น (p.know.sex), so either place fills the other
      '<fieldset class="full met-chips sex-chips"><legend>เพศ <small>(ไม่บังคับ · แตะซ้ำเพื่อยกเลิก)</small></legend><div class="mc-row">' + KNOW_OPT.sex.map((x) => '<label class="mchip"><input type="radio" name="sex" value="' + x + '"' + ((p.know || {}).sex === x ? " checked" : "") + "><span>" + x + "</span></label>").join("") + "</div></fieldset>" +
      fld("อายุ (ปี)", "age", '<input type="number" inputmode="numeric" min="1" max="99" value="' + esc(p.age) + '" placeholder="ไม่บังคับ">') +
      // V267 · อาชีพ: a dropdown grouped like "กลุ่มอาชีพ / อาชีพ" in ส่วนที่ 1; a job typed before V267 stays as its own option
      fld("อาชีพ", "job", '<select><option value="">ไม่บังคับ · เลือกอาชีพ</option>' + (p.job && !Object.values(OCC).some((l) => l.includes(p.job)) ? '<option value="' + esc(p.job) + '" selected>' + esc(p.job) + "</option>" : "") + Object.keys(OCC).map((g) => '<optgroup label="' + esc(g) + '">' + OCC[g].map((o) => '<option value="' + esc(g + "|" + o) + '"' + (p.job === o ? " selected" : "") + ">" + esc(o === "อื่น ๆ" ? "อื่น ๆ (" + g + ")" : o) + "</option>").join("") + "</optgroup>").join("") + "</select>") +
      '<fieldset class="full met-chips"><legend>แหล่งที่มา <small>(ไม่บังคับ · แตะซ้ำเพื่อยกเลิก)</small></legend><div class="mc-row">' + MET.map((m, i) => '<label class="mchip" title="' + m + '"><input type="radio" name="met" value="' + i + '"' + (p.met === m ? " checked" : "") + "><span>" + MET_SHORT[i] + "</span></label>").join("") + "</div></fieldset>" +
      // V318 · ช่องทางติดต่อ ตั้งแต่ตอนเพิ่มรายชื่อ: ติ๊กได้เลยถ้ามีอยู่แล้ว ไม่บังคับ · ไม่เก็บเบอร์จริงไว้ในระบบ (เหมือนหน้าอื่นทุกจุด)
      (isNew ? '<fieldset class="full met-chips"><legend>ช่องทางติดต่อ <small>(ไม่บังคับ)</small></legend><div class="mc-row">' +
        '<label class="mchip"><input type="checkbox" name="cSaved"' + (p.cSaved ? " checked" : "") + '><span>บันทึกเบอร์แล้ว</span></label>' +
        '<label class="mchip"><input type="checkbox" name="cLine"' + (p.cLine ? " checked" : "") + '><span>เพิ่มเพื่อน LINE แล้ว</span></label>' +
        "</div></fieldset>" : "") +
      (isNew ? "" : fld("ระดับความสนใจ", "temp", "<select>" + optList(TEMPS, p.temp) + "</select>")) +
      fld("บันทึกเพิ่มเติม", "note", '<textarea>' + esc(p.note) + "</textarea>", true) + "</div>",
    (d) => {
      const [jg, jo] = (d.job || "").includes("|") ? d.job.split("|") : ["", d.job || ""];
      const rec = { name: isNew ? khun(d.name) : d.name, age: +d.age || "", job: jo, met: d.met != null ? MET[+d.met] : p.met || "" };
      if (d.temp) rec.temp = d.temp;
      if (isNew) {
        // added by the agent, so the company channel is always "เพิ่มรายชื่อโดยผู้ใช้"
        const np = Object.assign({ id: nid("p"), agentId: defaultOwner(), source: SOURCES[0], temp: "warm", stage: 0, listed: true, created: todayISO, addedAt: Date.now() * 1000 + S.seq, last: null, lastResult: null, note: d.note }, rec);
        if (d.sex || jg) np.know = Object.assign(d.sex ? { sex: d.sex } : {}, jg ? { occGroup: jg, occ: jo } : {});
        if (extra) { np.source = extra.source; np.lws = extra.lws; if (extra.done) extra.done(); } // V351 · added from สำรวจ 4 บัญชีชีวิต
        if (d.cSaved) np.cSaved = true; if (d.cLine) np.cLine = true; // V318 · ติ๊กได้ตั้งแต่ตอนเพิ่มรายชื่อ ไม่ต้องกลับมาเพิ่มทีหลัง
        S.prospects.push(np);
        if (d.cSaved || d.cLine) readyToday(np);
        if (!masked(np)) setTimeout(() => openPerson(np.id, true), 0);
        const at = S.tasks.find((t) => t.kind === "add" && t.date === todayISO && t.agentId === (rec.agentId || defaultOwner()));
        if (at) syncAddTask(at);
        toast("เพิ่มรายชื่อเรียบร้อยแล้ว");
      } else {
        Object.assign(p, rec, { note: cleanNote(d.note) });
        if (d.sex) knowOf(p).sex = d.sex; else if (p.know) delete p.know.sex;
        if (jg) Object.assign(knowOf(p), { occGroup: jg, occ: jo });
        const ct = S.tasks.find((t) => t.kind === "collect" && t.prospectId === p.id && t.status !== "done");
        if (ct && hasContact(p)) { ct.status = "done"; ct.result = "เพิ่มข้อมูลติดต่อแล้ว"; ct.doneDate = todayISO; }
        toast("บันทึกการแก้ไขแล้ว");
      }
    }, isNew ? "เพิ่มรายชื่อ" : "บันทึก");
  }
  function dlgEvent(p, pu) {
    const ps = S.prospects.filter(inScope).filter((x) => !isEnded(x) && statusOf(x) !== "no").sort((a, b) => a.name.localeCompare(b.name, "th"));
    evPs = ps;
    const radios = (name, list, sel) => '<div class="mc-row">' + list.map(([k, l]) => '<label class="mchip"' + (k === "phone" ? ' data-ev-phone' : "") + '><input type="radio" name="' + name + '" value="' + k + '"' + (k === sel ? " checked" : "") + "><span>" + l + "</span></label>").join("") + "</div>";
    openDialog("สร้างนัดหมาย", (p ? '<p class="dlg-sub">นัดพบ · ' + esc(pName(p)) + (isClient(p) ? " (ลูกค้าเดิม)" : "") + "</p>" : '<p class="dlg-sub">เลือกก่อนว่านัดพบผู้มุ่งหวัง/ลูกค้า หรือกิจกรรมของคุณ</p>') + '<div class="form-grid">' +
      (p ? '<input type="hidden" name="kind" value="cust"><input type="hidden" name="prospectId" value="' + p.id + '">'
        : '<fieldset class="full met-chips ev-kind"><legend>นัดอะไร</legend>' + radios("kind", [["cust", "นัดพบผู้มุ่งหวัง / ลูกค้า"], ["act", "กิจกรรม / งานบริษัท"]], "cust") + "</fieldset>" +
          '<div class="ev-sec ev-cust">' +
            (ps.length > 8 ? '<div class="field full"><label for="evFind">ค้นหารายชื่อ</label><input id="evFind" type="search" autocomplete="off" placeholder="พิมพ์บางส่วนของชื่อ" aria-describedby="evFound"><small class="muted" id="evFound"></small></div>' : "") +
            fld("นัดพบใคร", "prospectId", '<select>' + evOpts(ps, "") + "</select>", true, true).replace(" *<", "<") +
          "</div>") +
      '<div class="ev-sec ev-cust"><fieldset class="full met-chips" data-req="จุดประสงค์ในการนัดหมาย"><legend>จุดประสงค์ในการนัดหมาย</legend>' + radios("purpose", CUST_PURPOSES, pu || (p ? evSug(p) : "")) + "</fieldset></div>" +
      (p ? "" : '<div class="ev-sec ev-act" hidden><fieldset class="full met-chips" data-req="ประเภทกิจกรรม"><legend>ประเภทกิจกรรม</legend>' + radios("apurpose", ACT_PURPOSES, "") + "</fieldset>" + ownerField(defaultOwner()) + "</div>") +
      // V281 · day and time are what everyone fills; the rest is ready-filled (นัดพบ · no place · no end time) and folded under "รายละเอียดเพิ่มเติม"
      '<div class="ev-times full">' + fld("วันที่", "date", '<input type="date" value="' + (calSel >= todayISO ? calSel : todayISO) + '" min="' + todayISO + '">', false, true).replace(" *<", "<") + fld("เวลา", "time", '<input type="time" value="10:00">', false, true).replace(" *<", "<") + "</div>" +
      '<details class="full ev-more"><summary><b>รายละเอียดเพิ่มเติม</b> <small class="muted">ไม่บังคับ · รูปแบบ สถานที่ เวลาสิ้นสุด หมายเหตุ</small></summary><div class="form-grid">' +
      '<fieldset class="full met-chips"><legend>รูปแบบ</legend>' + radios("mode", Object.entries(EV_MODES), "meet") + "</fieldset>" +
      '<fieldset class="full met-chips ev-place"><legend>สถานที่ <small>(ไม่บังคับ)</small></legend><div class="ev-place-chips">' + radios("place", Object.entries(EV_PLACES), "") + "</div>" +
        '<input class="ev-place-in" name="placeNote" maxlength="60" autocomplete="off" placeholder="ระบุสถานที่ เช่น ร้านกาแฟหน้าออฟฟิศ" aria-label="ระบุสถานที่"><small class="muted ev-place-hint">ไม่ต้องใส่บ้านเลขที่</small></fieldset>' +
      fld("เวลาสิ้นสุด", "end", '<input type="time" data-after="time" data-after-msg="เวลาสิ้นสุดต้องหลังเวลาเริ่ม">') +
      '<div class="field full"><label for="f-note">หมายเหตุ <small class="muted" id="evCount">(0/250)</small></label><textarea id="f-note" name="note" maxlength="250" placeholder="รายละเอียดสำหรับการนัดครั้งนี้"></textarea></div>' +
      "</div></details></div>",
    (d) => {
      const cust = (d.kind || "cust") === "cust", px = cust ? findP(d.prospectId) : null;
      const pu = purposeOf(cust ? d.purpose : d.apurpose), mode = !cust && d.mode === "phone" ? "meet" : d.mode || "meet";
      const ev = { id: nid("e"), agentId: px ? px.agentId : d.agentId || defaultOwner(), prospectId: px ? px.id : null, date: d.date, time: d.time, end: d.end || "", type: pu[2], purpose: pu[0], mode, place: cust && mode === "meet" ? d.place || "" : "", placeNote: mode === "meet" ? (d.placeNote || "").trim() : "", note: d.note || "", title: pu[1] };
      // V250 · the same person at the same date and time is not booked twice
      if (px && S.events.some((x) => x.prospectId === px.id && x.date === ev.date && x.time === ev.time)) { toast("มีนัดกับ " + pName(px) + " วันและเวลานี้อยู่แล้ว", true); return false; }
      S.events.push(ev);
      if (px && ev.type === "review") S.tasks.filter((t) => t.kind === "review" && t.prospectId === px.id && t.status !== "done").forEach((t) => Object.assign(t, { status: "done", doneDate: todayISO, result: "นัดทบทวนแล้ว" })); // V292
      if (px) S.acts.push({ id: nid("a"), agentId: ev.agentId, prospectId: px.id, kind: "appt", result: "สร้างนัด" + evLabel(ev) + " " + thDate(ev.date, { day: "numeric", month: "short" }) + " " + ev.time + " น.", date: todayISO });
      // booked for today with a customer: it shows in today's tasks right away
      if (ev.date === todayISO && px) S.tasks.push({ id: nid("t"), agentId: ev.agentId, date: todayISO, time: ev.time, kind: "appt", eventId: ev.id, prospectId: px.id, title: "ไปพบตามนัด " + px.name, sub: ev.title, status: "todo", result: "" });
      calSel = d.date; const dt = parse(d.date); calCursor = new Date(dt.getFullYear(), dt.getMonth(), 1);
      toast("สร้างนัดหมายเรียบร้อยแล้ว");
    }, "บันทึก");
    evSync();
  }
  let evPs = [];
  /* V250 · one appointment, one record (S.events) shared by the calendar, today's tasks, the list card and the sales path */
  const evTasks = (e) => S.tasks.filter((t) => t.eventId === e.id && t.status !== "done");
  function evLog(e, txt) { if (e.prospectId) S.acts.push({ id: nid("a"), agentId: e.agentId, prospectId: e.prospectId, kind: "appt", result: txt, date: todayISO }); }
  // after a date or time changes: today's task follows the appointment (appears for today, goes away for another day)
  // V252 · phone: the day's birthdays and meetings in one list (the grid only has dots there)
  const dayHas = (ds) => S.events.filter(inScope).some((e) => e.date === ds) || calExtras().some((x) => x.date === ds && x.kind === "bday");
  function dlgDay(ds) {
    const evs = S.events.filter(inScope).filter((e) => e.date === ds).sort((a, b) => (a.time || "").localeCompare(b.time || "")), bds = calExtras().filter((x) => x.date === ds && x.kind === "bday");
    openDialog((ds === todayISO ? "วันนี้ · " : "") + thDate(ds, { weekday: "long", day: "numeric", month: "long" }),
      bds.map((x) => '<button type="button" class="day-item t-bday" data-wish="' + x.p.id + '"><span class="di-tm">🎂</span><span class="di-main"><b>' + esc(pName(x.p)) + "</b><small>วันเกิด · แตะเพื่อส่งคำอวยพร</small></span></button>").join("") +
      evs.map((e) => { const p = e.prospectId && findP(e.prospectId), st = evState(e); return '<button type="button" class="day-item t-' + e.type + '" data-evid="' + e.id + '"><span class="di-tm">' + (e.time || "") + '</span><span class="di-main"><b>' + esc(p ? pName(p) : e.title) + "</b><small>" + evLabel(e) + '</small></span><span class="chip ' + st[0] + '">' + st[1] + "</span></button>"; }).join(""), null);
  }
  function evSyncTasks(e) {
    evTasks(e).forEach((t) => { if (e.date !== todayISO || t.date !== todayISO) S.tasks = S.tasks.filter((x) => x !== t); else t.time = e.time; });
    const p = e.prospectId && findP(e.prospectId);
    if (p && e.date === todayISO && !evTasks(e).length && !evDone(e)) S.tasks.push({ id: nid("t"), agentId: e.agentId, date: todayISO, time: e.time, kind: "appt", eventId: e.id, prospectId: p.id, title: "ไปพบตามนัด " + p.name, sub: e.title, status: "todo", result: "" });
  }
  function dlgEv(e) {
    const p = e.prospectId && findP(e.prospectId), st = evState(e), done = evDone(e), ro = p && masked(p);
    openDialog("นัดหมาย " + (e.time ? e.time + " น." : ""), (p ? whoCard(p) : '<p class="dlg-sub">' + esc(e.title) + "</p>") +
      '<div class="info-grid"><div><span>วันที่</span> ' + thDate(e.date, { weekday: "long", day: "numeric", month: "long" }) + "</div><div><span>เวลา</span> " + (e.time || "-") + (e.end ? "–" + e.end : "") + " น.</div><div><span>จุดประสงค์</span> " + evLabel(e) + '</div><div><span>สถานะ</span> <span class="chip ' + st[0] + '">' + st[1] + "</span></div>" +
      (e.place || e.placeNote ? "<div><span>สถานที่</span> " + esc([EV_PLACES[e.place], e.placeNote].filter(Boolean).join(" · ")) + "</div>" : "") + (e.note ? '<div class="full"><span>หมายเหตุ</span> ' + esc(e.note) + "</div>" : "") + "</div>" +
      '<div class="ev-acts">' + (p && !ro && !done && e.date <= todayISO ? '<button class="btn primary" type="button" data-evres="' + e.id + '">บันทึกผลนัดหมาย</button>' : "") +
      (!ro && !done ? '<button class="btn" type="button" data-evedit="' + e.id + '">เลื่อน / แก้ไขนัด</button><button class="btn" type="button" data-evcancel="' + e.id + '">ยกเลิกนัด</button>' : "") +
      '<button class="btn" type="button" data-evics="' + e.id + '">' + ico("cal") + "เพิ่มลงปฏิทินในเครื่อง</button>" + (p ? '<button class="btn ghost" type="button" data-act="detail" data-id="' + p.id + '">ดูข้อมูล</button>' : "") + "</div>" +
      '<p class="muted ev-ics-note">เพิ่มลงปฏิทินในเครื่องเป็นสำเนาหนึ่งครั้ง (ไฟล์ .ics) · ถ้าเลื่อนนัดใน AAM ต้องแก้ในปฏิทินเครื่องเองด้วย</p>', null);
  }
  // V284 · "ไม่ได้พบ": the appointment is closed and a reminder to book again is set for the next work day (one function for every entry)
  function evNoShow(x) {
    const p = findP(x.prospectId); if (!p) return;
    evTasks(x).forEach((t) => { t.status = "done"; t.doneDate = todayISO; t.result = "ไม่ได้พบตามนัด"; t.chained = true; });
    evLog(x, "ไม่ได้พบตามนัด" + evLabel(x) + " " + thDate(x.date, { day: "numeric", month: "short" }) + " " + x.time + " น.");
    S.events = S.events.filter((y) => y !== x);
    if (!S.tasks.some((t) => t.prospectId === p.id && t.status !== "done" && t.reason === "ไม่ได้พบตามนัด · ทักนัดใหม่")) addCallback(p, workDayFrom(p.agentId, 1), "ไม่ได้พบตามนัด · ทักนัดใหม่");
    save(); if (dlg.open) dlg.close(); render(); toast("บันทึกว่าไม่ได้พบ · เตือนให้ทักนัดใหม่ " + thDate(workDayFrom(p.agentId, 1), { weekday: "short", day: "numeric", month: "short" }));
  }
  // V284 · from the calendar too: straight to the one meeting-result page
  function dlgEvResult(e) {
    const p = findP(e.prospectId); if (!p || masked(p)) return;
    let tk = S.tasks.find((t) => t.eventId === e.id && t.status !== "done");
    if (!tk) { tk = { id: nid("t"), agentId: e.agentId, date: e.date, time: e.time, kind: "appt", eventId: e.id, prospectId: p.id, title: "ไปพบตามนัด " + p.name, sub: e.title, status: "doing", result: "" }; S.tasks.push(tk); }
    save(); if (e.type === "review") return dlgReview(p, e, tk); // V292
    return openRec(p, tk, "cf", { meet: true, title: EV_REC[e.type] || "บันทึกผลการพบ" });
  }
  function dlgEvEdit(e) {
    const p = e.prospectId && findP(e.prospectId);
    openDialog("เลื่อน / แก้ไขนัด", (p ? whoCard(p) : '<p class="dlg-sub">' + esc(e.title) + "</p>") + '<div class="form-grid">' +
      (p ? '<fieldset class="full met-chips"><legend>จุดประสงค์ในการนัดหมาย</legend><div class="mc-row">' + CUST_PURPOSES.map(([k, l]) => '<label class="mchip"><input type="radio" name="purpose" value="' + k + '"' + (k === e.purpose ? " checked" : "") + "><span>" + l + "</span></label>").join("") + "</div></fieldset>" : "") +
      fld("วันที่", "date", '<input type="date" value="' + (e.date >= todayISO ? e.date : todayISO) + '" min="' + todayISO + '">', true, true).replace(" *<", "<") +
      '<div class="ev-times full">' + fld("เวลาเริ่ม", "time", '<input type="time" value="' + (e.time || "10:00") + '">', false, true).replace(" *<", "<") + fld("เวลาสิ้นสุด", "end", '<input type="time" value="' + (e.end || "") + '">', false, false).replace(" *<", "<") + "</div>" +
      '<div class="field full"><label for="f-note">หมายเหตุ</label><textarea id="f-note" name="note" maxlength="250">' + esc(e.note || "") + "</textarea></div></div>",
    (d) => {
      if (p && S.events.some((x) => x !== e && x.prospectId === p.id && x.date === d.date && x.time === d.time)) { toast("มีนัดกับ " + pName(p) + " วันและเวลานี้อยู่แล้ว", true); return false; }
      const was = thDate(e.date, { day: "numeric", month: "short" }) + " " + e.time;
      e.date = d.date; e.time = d.time; e.end = d.end || ""; e.note = (d.note || "").trim();
      if (p && d.purpose) { const pu = purposeOf(d.purpose); e.purpose = pu[0]; e.type = pu[2]; e.title = pu[1]; }
      const now = thDate(e.date, { day: "numeric", month: "short" }) + " " + e.time;
      if (was !== now) evLog(e, "เลื่อนนัด" + evLabel(e) + " จาก " + was + " น. เป็น " + now + " น.");
      evSyncTasks(e); calSel = e.date; const dt = parse(e.date); calCursor = new Date(dt.getFullYear(), dt.getMonth(), 1);
      toast(was !== now ? "เลื่อนนัดแล้ว · " + now + " น." : "แก้ไขนัดแล้ว");
    }, "บันทึก");
  }
  function evCancel(e) {
    const p = e.prospectId && findP(e.prospectId);
    openDialog("ยกเลิกนัดนี้?", '<p style="margin:4px 0 8px">' + (p ? esc(pName(p)) + " · " : "") + "นัด" + evLabel(e) + " " + thDate(e.date, { weekday: "short", day: "numeric", month: "short" }) + " " + e.time + " น.<br><span class=\"muted\">ระบบเก็บไว้ในประวัติว่ายกเลิกนัด</span></p>", () => {
      evTasks(e).forEach((t) => { t.status = "done"; t.doneDate = todayISO; t.result = "ยกเลิกนัด"; t.chained = true; });
      evLog(e, "ยกเลิกนัด" + evLabel(e) + " " + thDate(e.date, { day: "numeric", month: "short" }) + " " + e.time + " น.");
      S.events = S.events.filter((x) => x !== e); toast("ยกเลิกนัดเรียบร้อยแล้ว");
    }, "ยืนยันยกเลิกนัด");
  }
  function evIcs(e) {
    const p = e.prospectId && findP(e.prospectId), d = e.date.replace(/-/g, ""), t1 = (e.time || "09:00").replace(":", "") + "00", t2 = (e.end || (pad(Math.min(23, +(e.time || "09:00").slice(0, 2) + 1)) + (e.time || "09:00").slice(2))).replace(":", "") + "00";
    const nm = (p ? callName(p) || p.name : e.title) + " · " + evLabel(e);
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AAM//TH", "BEGIN:VEVENT", "UID:aam-ev-" + e.id + "@aam", "DTSTAMP:" + todayISO.replace(/-/g, "") + "T000000Z", "DTSTART:" + d + "T" + t1, "DTEND:" + d + "T" + t2, "SUMMARY:" + nm + " (AAM)", "BEGIN:VALARM", "TRIGGER:-PT60M", "ACTION:DISPLAY", "DESCRIPTION:" + nm, "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    try { const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" })); ctLink(url, "นัด " + (p ? p.name : e.title).replace(/[\\/:*?"<>|]/g, "") + ".ics"); setTimeout(() => URL.revokeObjectURL(url), 30000); } catch (err) {}
    toast("เปิดไฟล์นัดหมาย (.ics) เพื่อเพิ่มลงปฏิทินในเครื่อง");
  }
  /* V298 · อวยพรวันเกิดวันนี้ as a picture card: one full page for everyone born today (also for one person) · pick a card once
     (ฟ้าสดใส / อบอุ่น / น้ำเงินหรู) · "ส่งการ์ด" → the card with that person's name → แชร์รูป (the phone's share menu, e.g. LINE) or บันทึกรูป →
     "ส่งให้…แล้ว" · saved only when the agent says so · the picture is drawn on the phone each time and never stored · no phone number, no real logo */
  const BD_CARDS = [["sky", "ฟ้าสดใส"], ["warm", "อบอุ่น"], ["navy", "น้ำเงินหรู"]];
  const BD_WISH = ["ขอให้ปีนี้สุขภาพแข็งแรง", "มีรอยยิ้มทุกวัน"];
  let bdCard = "sky", bdOpen = null;
  const BD_COL = ["#E08A00", "#00AEEF", "#7E9C00", "#8B5CF6", "#C62828", "#0058A9"];
  const bdToday = (id) => S.prospects.filter((p) => p.agentId === id && isCustomer(p) && bdayNext(p) && bdayNext(p).days === 0 && !masked(p)).sort((a, b) => pName(a).localeCompare(pName(b), "th"));
  const bdTask = (p) => S.tasks.find((t) => t.kind === "care" && t.care === "bday" && t.prospectId === p.id && t.date === todayISO);
  const bdSent = (p) => { const t = bdTask(p); return (t && t.status === "done") || S.acts.some((a) => a.prospectId === p.id && a.kind === "wish" && a.date === todayISO); };
  const bdCh = (p) => (p.cLine ? "line" : p.cSaved || p.phone ? "phone" : "none");
  const bdLetter = (p) => (pName(p).replace(/^(คุณ|พี่|น้อง|ป้า|ลุง|เจ๊|น้า|อา)/, "").trim().replace(/^[เแโใไ]/, "").charAt(0) || "•"); // the first consonant, not a leading vowel
  const bdAv = (p, i, cls) => '<span class="bd-av' + (cls ? " " + cls : "") + '" style="background:' + BD_COL[i % BD_COL.length] + '">' + esc(bdLetter(p)) + "</span>";
  const BD_GIFT = '<svg viewBox="0 0 24 24"><path d="M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z"/></svg>';
  const bdFrom = () => firstName(me()).replace(/^คุณ/, "");
  // V337 · the agent can change 3 texts of one person's card: the name, the wish, the closing with the sender · kept on this page only (never stored)
  const bdEdit = {};
  const bdTx = (p) => Object.assign({ name: callName(p), wish: BD_WISH.join("\n"), sign: "ด้วยความปรารถนาดี · " + bdFrom() }, bdEdit[p.id] || {});
  const bdMsg = (p) => { const t = bdTx(p); return "สุขสันต์วันเกิดนะ" + t.name + " " + t.wish.replace(/\s*\n\s*/g, " ") + " " + t.sign; };
  // the card, drawn on a canvas (1080 × 1080, square for LINE) with the app's own fonts
  function bdDraw(kind, name, size, tx) {
    tx = tx || {};
    const W = 1080, c = document.createElement("canvas"); c.width = c.height = size || W;
    const x = c.getContext("2d"); x.scale(c.width / W, c.width / W);
    const D = "Anuphan, 'IBM Plex Sans Thai', sans-serif", B = "'IBM Plex Sans Thai', Anuphan, sans-serif";
    const circle = (cx, cy, r, f, a) => { x.globalAlpha = a == null ? 1 : a; x.fillStyle = f; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); x.globalAlpha = 1; };
    const fit = (t, font, px, max) => { let s = px; do { x.font = font.replace("{s}", s); s -= 4; } while (x.measureText(t).width > max && s > 40); };
    const text = (t, y, font, px, col, max) => { fit(t, font, px, max || 900); x.fillStyle = col; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(t, W / 2, y); };
    // V337 · a wish wraps by words (Thai word breaks) to at most 3 lines, the size steps down when it is long
    const wrap = (t, font, max) => { x.font = font; const words = typeof Intl !== "undefined" && Intl.Segmenter ? [...new Intl.Segmenter("th", { granularity: "word" }).segment(t)].map((w) => w.segment) : [...t]; const out = []; let cur = "";
      words.forEach((w) => { if (cur && x.measureText(cur + w).width > max) { out.push(cur.trim()); cur = w.trimStart(); } else cur += w; }); if (cur.trim()) out.push(cur.trim()); return out; };
    let k1 = "สุขสันต์วันเกิด", c1 = "#fff", cN = "#fff", cM = "#fff", cF = "rgba(255,255,255,.92)", top = 70, bot = 1010;
    if (kind === "warm") {
      x.fillStyle = "#FFF8EC"; x.fillRect(0, 0, W, W); circle(120, 990, 180, "#BCD631", 0.35); circle(990, 60, 140, "#00AEEF", 0.18);
      x.strokeStyle = "#0058A9"; x.lineWidth = 12; x.lineCap = x.lineJoin = "round"; x.fillStyle = "#fff";
      x.beginPath(); x.roundRect ? x.roundRect(390, 175, 300, 165, 30) : x.rect(390, 175, 300, 165); x.fill(); x.stroke();
      x.beginPath(); x.moveTo(390, 252); for (let i = 0; i < 4; i++) x.quadraticCurveTo(390 + i * 75 + 37, 285, 390 + (i + 1) * 75, 252); x.stroke();
      [465, 540, 615].forEach((cx) => { x.beginPath(); x.moveTo(cx, 175); x.lineTo(cx, 128); x.stroke(); x.fillStyle = "#E08A00"; x.beginPath(); x.ellipse(cx, 100, 13, 22, 0, 0, Math.PI * 2); x.fill(); });
      c1 = "#0058A9"; cN = "#C2410C"; cM = "#4F3A1A"; cF = "#6B5A3A"; top = 370; bot = 1040;
    } else if (kind === "navy") {
      x.fillStyle = "#0058A9"; x.fillRect(0, 0, W, W);
      const wave = (y1, y2, col, a) => { x.globalAlpha = a; x.fillStyle = col; x.beginPath(); x.moveTo(0, y1); x.bezierCurveTo(270, y1 - 120, 480, y2 + 90, W, y2); x.lineTo(W, W); x.lineTo(0, W); x.fill(); x.globalAlpha = 1; };
      wave(750, 690, "#00AEEF", 0.25); wave(870, 840, "#BCD631", 0.45);
      const star = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.28 : r; x.lineTo(cx + rr * Math.sin(a), cy - rr * Math.cos(a)); } x.fill(); };
      star(150, 150, 30, "#BCD631"); star(930, 180, 26, "#fff"); star(965, 330, 22, "#00AEEF"); star(110, 320, 20, "#fff");
      k1 = "Happy Birthday"; c1 = "#BCD631";
    } else {
      const g = x.createLinearGradient(0, 0, W, W); g.addColorStop(0, "#00AEEF"); g.addColorStop(1, "#0A86D6"); x.fillStyle = g; x.fillRect(0, 0, W, W);
      circle(180, 900, 210, "#0058A9", 0.25); circle(990, 990, 150, "#BCD631", 0.35);
      x.strokeStyle = "#fff"; x.lineWidth = 5; [[930, 150, 82, "#BCD631"], [800, 110, 62, "#fff"]].forEach(([cx, cy, r, f]) => { x.beginPath(); x.moveTo(cx, cy + r); x.quadraticCurveTo(cx - 25, cy + r + 90, cx + 15, cy + r + 190); x.stroke(); circle(cx, cy, r, f, f === "#fff" ? 0.9 : 1); });
      [[120, 120, "#BCD631"], [270, 200, "#fff"], [450, 90, "#0058A9"], [620, 150, "#fff"], [80, 300, "#fff"], [1000, 330, "#fff"]].forEach(([px, py, f]) => { x.save(); x.translate(px, py); x.rotate(0.5); x.fillStyle = f; x.fillRect(-12, -12, 24, 24); x.restore(); });
    }
    // V337 · every text is one block, centred across and up-down in the free space of the card
    const wishT = (tx.wish != null ? tx.wish : BD_WISH.join("\n")).trim(), sign = (tx.sign != null ? tx.sign : "ด้วยความปรารถนาดี · " + bdFrom()).trim();
    let wpx = 58, wl = [];
    for (; wpx >= 40; wpx -= 6) { wl = [].concat(...wishT.split(/\n+/).filter(Boolean).map((l) => wrap(l, "500 " + wpx + "px " + B, 900))); if (wl.length <= 3) break; }
    wl = wl.slice(0, 4);
    const rows = [[k1, "700 {s}px " + D, 76, c1, 900, 96], [name || " ", "700 {s}px " + D, 170, cN, 940, 196]].concat(wl.map((l, i) => [l, "500 {s}px " + B, wpx, cM, 900, wpx * 1.42 + (i ? 0 : 18)]));
    if (sign) rows.push([sign, "500 {s}px " + B, 38, cF, 900, 100]);
    const h = rows.reduce((a, r) => a + r[5], 0); let y = top + Math.max(0, (bot - top - h) / 2);
    rows.forEach((r, i) => { const off = i === rows.length - 1 && sign ? r[5] - 30 : r[5] / 2; text(r[0], y + off, r[1], r[2], r[3], r[4]); y += r[5]; });
    return c;
  }
  const bdImg = (kind, name, size, tx) => { try { return bdDraw(kind, name, size, tx).toDataURL("image/png"); } catch (e) { return ""; } };
  function dlgBday() {
    bdOpen = null;
    const list = bdToday(me().id); if (!list.length) return;
    const n = list.length, sent = list.filter(bdSent).length, all = sent === n;
    const prog = '<div class="bd-prog" role="progressbar" aria-valuemin="0" aria-valuemax="' + n + '" aria-valuenow="' + sent + '"><div class="bd-segs">' + list.map((p, i) => "<i" + (i < sent ? ' class="on"' : "") + "></i>").join("") + "</div><span>ส่งแล้ว " + sent + " จาก " + n + "</span></div>";
    const pick = '<section class="bd-card"><b class="bd-l">เลือกการ์ด</b><div class="bd-thumbs" role="radiogroup" aria-label="แบบการ์ด">' + BD_CARDS.map(([k, l]) => '<button type="button" class="bd-th" role="radio" aria-checked="' + (k === bdCard) + '" data-bdcard="' + k + '"><img alt="" src="' + bdImg(k, "ชื่อ", 240) + '"><span>' + l + "</span></button>").join("") + '</div><p class="muted bd-hint">ระบบใส่ชื่อของแต่ละคนบนการ์ดให้เอง</p></section>';
    const CHN = { line: "เพิ่มเพื่อน LINE แล้ว", phone: "บันทึกเบอร์แล้ว", none: "ยังไม่มีช่องทางติดต่อ" };
    const rows = list.map((p, i) => '<div class="bd-row">' + bdAv(p, i) + '<div class="bd-rt"><b>' + esc(pName(p)) + "</b><small>" + CHN[bdCh(p)] + "</small></div>" +
      (bdSent(p) ? '<span class="chip ok bd-ok">ส่งแล้ว</span>' : bdCh(p) === "none" ? '<button type="button" class="btn ghost bd-b" data-bdadd="' + p.id + '">เพิ่มช่องทาง</button>' : '<button type="button" class="btn primary bd-b" data-bdsend="' + p.id + '">ส่งการ์ด</button>') + "</div>").join("");
    const done = '<div class="bd-done">' + ico("check") + "<div><b>ส่งครบทั้ง " + n + ' คนแล้ว</b><small>ขอบคุณที่ใส่ใจคนสำคัญของคุณ · บันทึกไว้ในประวัติแล้ว</small></div></div><button type="button" class="btn primary bd-home" data-close>กลับหน้าหลัก</button>';
    openDialog("อวยพรวันเกิดวันนี้", '<p class="dlg-sub">วันนี้มีคนสำคัญเกิด ' + n + " คน · ส่งการ์ดอวยพรจากมือถือของคุณ</p>" + prog + (all ? done : pick) + '<section class="bd-card bd-list">' + rows + "</section>", null);
    const acts = dlgForm.querySelector(".dlg-actions"); if (acts) acts.remove();
    dlgForm.classList.add("bd-page");
  }
  // one person's card: share it (the phone's share menu) or save it, then say it was sent
  function dlgBdCard(p) {
    bdOpen = p.id;
    const t = bdTx(p), fld = (k, l, tag) => '<div class="field"><label for="bdtx_' + k + '">' + l + "</label>" + (tag === "ta" ? '<textarea id="bdtx_' + k + '" data-bdtx="' + k + '" rows="3" maxlength="120">' + esc(t[k]) + "</textarea>" : '<input id="bdtx_' + k + '" data-bdtx="' + k + '" maxlength="' + (k === "name" ? 30 : 60) + '" autocomplete="off" value="' + esc(t[k]) + '">') + "</div>";
    openDialog("การ์ดของ" + esc(callName(p)), '<p class="dlg-sub">แก้ข้อความบนการ์ดได้ แล้วบันทึกรูปไปส่งทาง LINE หรือแอปที่ใช้คุยกัน</p><div class="bd-big"><img id="bdBigImg" alt="การ์ดสุขสันต์วันเกิด ' + esc(t.name) + '" src="' + bdImg(bdCard, t.name, 1080, t) + '"></div>' +
      '<div class="bd-mb"><button type="button" class="btn bd-share" data-bdedit="' + p.id + '" aria-expanded="false" aria-controls="bdEditBox">แก้ไขข้อความ</button><button type="button" class="btn bd-save" data-bdsave="' + p.id + '">บันทึกรูป</button></div>' +
      '<div class="bd-edit" id="bdEditBox" hidden>' + fld("name", "ชื่อผู้รับคำอวยพร") + fld("wish", "ข้อความอวยพรวันเกิด", "ta") + fld("sign", "ข้อความลงท้ายและชื่อผู้ส่ง") +
      '<p class="muted bd-hint">การ์ดเปลี่ยนตามที่พิมพ์ทันที · ข้อความใช้กับการ์ดนี้เท่านั้น ไม่ถูกเก็บในระบบ</p><div class="bd-edit-r"><button type="button" class="linkbtn" data-bdreset="' + p.id + '">ใช้ข้อความเดิม</button><button type="button" class="btn primary" data-bdeditdone="' + p.id + '">เสร็จ</button></div></div>' +
      '<p class="muted bd-hint bd-c">ส่งแล้วกลับมากดปุ่มด้านล่าง · บนมือถือกดค้างที่รูปเพื่อบันทึกได้ด้วย</p><button type="button" class="btn bd-yes bd-full" data-bdyes="' + p.id + '">ส่งให้' + esc(callName(p)) + 'แล้ว</button>' +
      '<p class="muted bd-hint bd-c">ส่งเป็นข้อความแทน · <button type="button" class="linkbtn" data-bdcopy="' + p.id + '">คัดลอกข้อความอวยพร</button></p>', null);
    const acts = dlgForm.querySelector(".dlg-actions"); if (acts) acts.remove();
    dlgForm.classList.add("bd-page");
    const back = dlgForm.querySelector(".pg-back"); if (back) { back.removeAttribute("data-close"); back.setAttribute("data-bdback", ""); back.textContent = "‹ อวยพรวันเกิดวันนี้"; }
  }
  function bdFile(p) { const tx = bdTx(p), c = bdDraw(bdCard, tx.name, 1080, tx); return new Promise((ok) => { try { c.toBlob((b) => ok(b ? new File([b], "สุขสันต์วันเกิด " + tx.name.replace(/[\\/:*?"<>|]/g, "") + ".png", { type: "image/png" }) : null), "image/png"); } catch (e) { ok(null); } }); }
  function bdSave(p, f) { try { const u = URL.createObjectURL(f); ctLink(u, f.name); setTimeout(() => URL.revokeObjectURL(u), 30000); toast("บันทึกรูปแล้ว · แนบรูปใน LINE แล้วกลับมากด ส่งแล้ว"); } catch (e) { toast("บันทึกไม่ได้ · กดค้างที่รูปเพื่อบันทึก"); } }
  function bdMark(p) {
    const t = bdTask(p); if (t) Object.assign(t, { status: "done", doneDate: todayISO, result: "ส่งการ์ดวันเกิดแล้ว" });
    if (!S.acts.some((a) => a.prospectId === p.id && a.kind === "wish" && a.date === todayISO)) S.acts.push({ id: nid("a"), agentId: p.agentId, prospectId: p.id, kind: "wish", result: "ส่งการ์ดวันเกิดแล้ว", date: todayISO });
  }
  dlgForm.addEventListener("click", (e) => {
    if (!dlgForm.classList.contains("bd-page")) return;
    const b = e.target.closest("[data-bdcard],[data-bdsend],[data-bdadd],[data-bdedit],[data-bdeditdone],[data-bdreset],[data-bdsave],[data-bdyes],[data-bdcopy],[data-bdback]"); if (!b) return;
    e.preventDefault();
    const d = b.dataset, p = findP(d.bdsend || d.bdadd || d.bdedit || d.bdeditdone || d.bdreset || d.bdsave || d.bdyes || d.bdcopy || "");
    if (d.bdcard) { bdCard = d.bdcard; return dlgBday(); }
    if (d.bdback !== undefined) return dlgBday();
    if (!p) return;
    if (d.bdsend) return dlgBdCard(p);
    if (d.bdadd) return dlgContact(p);
    if (d.bdcopy) return copyText(bdMsg(p), "คัดลอกข้อความแล้ว · ส่งแล้วกลับมากด ส่งแล้ว");
    if (d.bdedit || d.bdeditdone) { const box = $("#bdEditBox"), btn = dlgForm.querySelector("[data-bdedit]"), open = !!d.bdedit && box.hidden; box.hidden = !open; btn.setAttribute("aria-expanded", open); if (open) { const n = $("#bdtx_name"); if (n) n.focus(); } else { const im = $("#bdBigImg"); if (im && im.scrollIntoView) im.scrollIntoView({ block: "center", behavior: "smooth" }); } return; }
    if (d.bdreset) { delete bdEdit[p.id]; const t = bdTx(p); ["name", "wish", "sign"].forEach((k) => { const el = $("#bdtx_" + k); if (el) el.value = t[k]; }); return bdRedraw(p); }
    if (d.bdsave) {
      bdFile(p).then((f) => { if (!f) return toast("สร้างรูปไม่ได้ · กดค้างที่รูปเพื่อบันทึก"); bdSave(p, f); });
      return;
    }
    if (d.bdyes) { bdMark(p); save(); toast("บันทึกแล้ว · ส่งการ์ดให้ " + pName(p) + " แล้ว"); render(); dlgBday(); }
  });
  dlg.addEventListener("close", () => { dlgForm.classList.remove("bd-page"); bdOpen = null; });
  // V337 · typing on the card page redraws the card at once (a short wait so typing stays smooth)
  let bdTimer = 0;
  const bdRedraw = (p) => { const im = $("#bdBigImg"); if (!im) return; const t = bdTx(p); im.src = bdImg(bdCard, t.name, 1080, t); im.alt = "การ์ดสุขสันต์วันเกิด " + t.name; };
  dlgForm.addEventListener("input", (e) => {
    const el = e.target.closest("[data-bdtx]"); if (!el || !bdOpen) return;
    const p = findP(bdOpen); if (!p) return;
    bdEdit[p.id] = Object.assign(bdEdit[p.id] || {}, { [el.dataset.bdtx]: el.value });
    clearTimeout(bdTimer); bdTimer = setTimeout(() => bdRedraw(p), 120);
  });
  if (document.fonts && document.fonts.load) { ["700 76px Anuphan", "500 58px 'IBM Plex Sans Thai'"].forEach((f) => document.fonts.load(f, "สุขสันต์").catch(() => {})); }
  function dlgWish(p) {
    const tk = S.tasks.find((t) => t.kind === "care" && t.care === "bday" && t.prospectId === p.id && t.date === todayISO), msg = careMsg({ care: "bday" }, p);
    openDialog("ส่งคำอวยพรวันเกิด", whoCard(p) + '<div class="ct-steps"><b>ข้อความตัวอย่าง</b><p class="care-msg">' + esc(msg) + "</p>" +
      '<div class="ev-acts"><button class="btn" type="button" data-act="copy" data-text="' + esc(msg) + '">คัดลอกข้อความ</button><a class="btn line-btn" href="https://line.me/R/msg/text/?' + encodeURIComponent(msg) + '" target="_blank" rel="noopener">ส่งทาง LINE</a></div></div>' +
      '<p class="muted ev-ics-note">ส่งจากมือถือของคุณ แล้วกด "ส่งคำอวยพรแล้ว" · ระบบไม่บันทึกเองตอนคัดลอก</p>', () => {
      if (tk) { tk.status = "done"; tk.doneDate = todayISO; tk.result = "ส่งคำอวยพรแล้ว"; }
      S.acts.push({ id: nid("a"), agentId: p.agentId, prospectId: p.id, kind: "wish", result: "ส่งคำอวยพรวันเกิดแล้ว", date: todayISO });
      toast("บันทึกแล้ว · ส่งคำอวยพรให้ " + pName(p) + " แล้ว");
    }, "ส่งคำอวยพรแล้ว");
  }
  document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches(".cal [role=button]")) { e.preventDefault(); e.target.click(); } });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-evid],[data-evres],[data-evedit],[data-evcancel],[data-evics],[data-wish],[data-sugbook],[data-sugall]"); if (!b) return;
    const ev = (id) => S.events.find((x) => x.id === id);
    if (b.dataset.sugall) { sugAll = !sugAll; return render(); }
    if (b.dataset.sugbook) { const p = findP(b.dataset.sugbook); if (p) dlgEvent(p, b.dataset.pu); return; }
    if (b.dataset.wish) { const p = findP(b.dataset.wish); if (p) { if (p.agentId === me().id && bdayNext(p) && bdayNext(p).days === 0) dlgBday(); else dlgWish(p); } return; } // V297 · today → the birthday page
    if (b.dataset.evid) { const x = ev(b.dataset.evid); if (x) dlgEv(x); return; }
    if (b.dataset.evres) { const x = ev(b.dataset.evres); if (x) dlgEvResult(x); return; }
    if (b.dataset.evedit) { const x = ev(b.dataset.evedit); if (x) dlgEvEdit(x); return; }
    if (b.dataset.evcancel) { const x = ev(b.dataset.evcancel); if (x) evCancel(x); return; }
    if (b.dataset.evics) { const x = ev(b.dataset.evics); if (x) evIcs(x); return; }
  });
  // a sensible purpose for where the person is in the sales path
  const evSug = (p) => p.listed || p.stage === STG.PROSPECT ? "first" : p.stage === STG.ANALYZE ? "needs" : p.stage === STG.PRESENT ? "present" : p.stage === STG.APPLY ? "docs" : "service";
  const evOpts = (list, sel) => '<option value="">— เลือกรายชื่อ —</option>' + list.map((x) => '<option value="' + x.id + '"' + (x.id === sel ? " selected" : "") + ">" + esc(pName(x)) + (isClient(x) ? " (ลูกค้าเดิม)" : "") + "</option>").join("");
  // show only what fits: customer vs. activity, and the place only when meeting in person
  function evSync() {
    const k = dlgForm.querySelector('input[name="kind"]:checked, input[name="kind"][type="hidden"]'); if (!k) return;
    const act = k.value === "act";
    dlgForm.querySelectorAll(".ev-cust").forEach((x) => (x.hidden = act));
    dlgForm.querySelectorAll(".ev-act").forEach((x) => (x.hidden = !act));
    const ph = dlgForm.querySelector("[data-ev-phone]"); if (ph) { ph.hidden = act; if (act && ph.querySelector("input").checked) dlgForm.querySelector('input[name="mode"][value="meet"]').checked = true; }
    const m = dlgForm.querySelector('input[name="mode"]:checked'), box = dlgForm.querySelector(".ev-place");
    if (box) box.hidden = !m || m.value !== "meet";
    dlgForm.querySelector(".ev-place-chips").hidden = act; dlgForm.querySelector(".ev-place-hint").hidden = act;
    dlgForm.querySelector(".ev-place-in").placeholder = act ? "ระบุสถานที่ เช่น สำนักงานสาขา" : "ระบุสถานที่ เช่น ร้านกาแฟหน้าออฟฟิศ";
  }
  dlgForm.addEventListener("change", (e) => {
    if (e.target.name === "mode" || e.target.name === "kind") evSync();
    if (e.target.id === "f-prospectId" && dlgForm.querySelector(".ev-cust")) { const px = findP(e.target.value), r = px && dlgForm.querySelector('input[name="purpose"][value="' + evSug(px) + '"]'); if (r) { r.checked = true; unErr({ target: r }); } }
  });
  dlgForm.addEventListener("input", (e) => {
    if (e.target.id === "f-note" && $("#evCount")) $("#evCount").textContent = "(" + e.target.value.length + "/250)";
    if (e.target.id === "evFind") {
      const q = e.target.value.trim().toLowerCase(), sel = $("#f-prospectId"), list = q ? evPs.filter((x) => pName(x).toLowerCase().includes(q)) : evPs;
      const keep = list.some((x) => x.id === sel.value) ? sel.value : list.length === 1 ? list[0].id : "";
      sel.innerHTML = evOpts(list, keep); sel.dispatchEvent(new Event("change", { bubbles: true }));
      $("#evFound").textContent = q ? (list.length ? "พบ " + list.length + " ราย" + (list.length === 1 ? " · เลือกให้แล้ว" : " · เลือกจากช่องด้านล่าง") : "ไม่พบชื่อนี้") : "";
    }
  });
  const ACT_LABEL = { call: "ติดต่อ", meet: "นัดพบ", stage: "ขั้นตอน", note: "บันทึก", notice: "ข้อมูลส่วนบุคคล", step: "อัปเดตการขาย" };
  function detailInfo(p) { // V226 · the read-only page body (was the old pop-up)
    const hist = S.acts.filter((a) => a.prospectId === p.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
    const up = S.events.filter((e) => e.prospectId === p.id && e.date >= todayISO).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    return '<div class="info-grid"><div><span>อายุ</span> ' + (p.age || "-") + " ปี</div><div><span>อาชีพ</span> " + esc(p.job || "-") + "</div><div><span>ความสนใจ</span> " + TEMPS[p.temp] + "</div>" + (p.met ? "<div><span>รู้จักจาก</span> " + esc(metWord(p.met)) + "</div>" : "") + "<div><span>เพิ่มเมื่อ</span> " + thDate(p.created, { day: "numeric", month: "short", year: "numeric" }) + "</div>" + (multi() || S.role !== "agent" ? "<div><span>ตัวแทน</span> " + esc(agentName(p.agentId)) + "</div>" : "") + (p.note ? '<div style="grid-column:1/-1"><span>หมายเหตุ</span> ' + esc(p.note) + "</div>" : "") + "</div>" +
      (p.listed ? '<div class="next-step">ยังเป็นรายชื่อ · ' + nextStep(p) + "</div>" : '<div class="next-step">ขั้นตอนการขาย: ' + (isEnded(p) ? "สิ้นสุด/ยกเลิก" : STAGES[p.stage].label) + " · เปลี่ยนได้จากการบันทึกการติดต่อ</div>") +
      (masked(p) ? '<div class="banner info">ข้อมูลส่วนบุคคลถูกปกปิดตาม PDPA เฉพาะตัวแทนเจ้าของรายชื่อที่เห็นข้อมูลครบและแก้ไขได้</div>'
        : '<div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn primary" type="button" data-dact="call" data-id="' + p.id + '">' + ico("phone") + (p.listed ? "ทักครั้งแรก" : "บันทึกการติดต่อ") + "</button>" + '<button class="btn" type="button" data-dact="event" data-id="' + p.id + '">' + ico("cal") + 'เพิ่มนัดหมาย</button><button class="btn ghost" type="button" data-dact="edit" data-id="' + p.id + '">แก้ไขข้อมูล</button></div>') +
      (up.length ? '<div><div class="lbl muted" style="font-size:15px">นัดหมายที่จะถึง</div><div class="hist">' + up.map((e) => "<div><strong>" + thDate(e.date) + " " + e.time + "</strong><span>" + evLabel(e) + "</span></div>").join("") + "</div></div>" : "") +
      '<div><div class="lbl muted" style="font-size:15px">ประวัติกิจกรรม</div><div class="hist">' + (hist.length ? hist.map((a) => "<div><strong>" + thDate(a.date) + "</strong><span>" + ACT_LABEL[a.kind] + " · " + esc(a.result) + "</span></div>").join("") : '<div><span class="muted" style="grid-column:1/-1">ยังไม่มีกิจกรรม</span></div>') + "</div></div>";
  }

  /* Admin: turn each nudge on or off for everyone, and add company campaigns */
  const CFG_ITEMS = () => [["pace", "เช็กจังหวะปีสิ้นไตรมาส", "14 วันสุดท้ายของแต่ละไตรมาส"], ["phasepop", "popup เริ่มช่วงใหม่ของปี", "ม.ค. · เม.ย. · ก.ค. · ต.ค."], ["yeardone", "popup ถึงเป้ารายปี", "ครั้งเดียวต่อปี"], ["quiet", "ป้ายไม่มีความเคลื่อนไหว 2 สัปดาห์", "แสดงเฉพาะ UM"]]
    .concat(SEASONS.slice().reverse().map((x) => ["s:" + x.k, x.t, thMD(x.from) + " – " + thMD(x.to)]));
  const thMD = (md) => thDate(TODAY.getFullYear() + "-" + md, { day: "numeric", month: "short" });
  function cfgHtml() {
    const c = cfg(), sw = (k, t, sub) => '<button type="button" class="cfg-row" data-cfg="tog" data-k="' + k + '" aria-pressed="' + isOn(k) + '"><span><b>' + t + "</b><small>" + sub + '</small></span><span class="cfg-sw" aria-hidden="true"></span></button>';
    return '<div id="cfgBody" class="cfg-page">' +
      '<div class="lbl muted cfg-h">ระบบสร้างสื่อของบริษัท <small>ปุ่ม "ไปสร้างสื่อ" ในหน้า "สร้างสื่อประชาสัมพันธ์"</small></div><div class="cfg-add"><label class="lbl">ลิงก์ (https://…)<input id="cfgMedia" type="url" inputmode="url" autocomplete="off" placeholder="https://" value="' + esc(c.mediaUrl || "") + '"></label><button class="btn primary" type="button" data-cfg="media">บันทึกลิงก์</button></div>' +
      '<div class="lbl muted cfg-h">จังหวะเป้าและทีม</div><div class="cfg-list">' + CFG_ITEMS().filter((x) => !x[0].startsWith("s:")).map(([k, t, sub]) => sw(k, t, sub)).join("") + "</div>" +
      '<div class="lbl muted cfg-h">ตามช่วงเวลาของปี <small>การ์ดในภารกิจวันนี้</small></div><div class="cfg-list">' + CFG_ITEMS().filter((x) => x[0].startsWith("s:")).map(([k, t, sub]) => sw(k, t, sub)).join("") + "</div>" +
      '<div class="lbl muted cfg-h">แคมเปญบริษัท <small>แสดงเป็นการ์ดในภารกิจวันนี้ของตัวแทนช่วงวันที่กำหนด</small></div>' +
      (c.campaigns.length ? '<div class="hist">' + c.campaigns.map((x) => "<div><strong>" + thDate(x.from) + " – " + thDate(x.to) + "</strong><span><b>" + esc(x.name) + "</b>" + (x.msg ? " · " + esc(x.msg) : "") + (x.to < todayISO ? ' <span class="chip plain">จบแล้ว</span>' : x.from <= todayISO ? ' <span class="chip ok">กำลังใช้</span>' : "") + ' <button type="button" class="linkbtn cfg-del" data-cfg="del" data-id="' + x.id + '">ลบ</button></span></div>').join("") + "</div>" : '<p class="muted" style="margin:0">ยังไม่มีแคมเปญ</p>') +
      '<div class="cfg-add"><label class="lbl">ชื่อแคมเปญ<input id="cfgName" type="text" maxlength="60" autocomplete="off" placeholder="เช่น Campaign สุขภาพดีทั้งครอบครัว"></label>' +
      '<div class="cfg-dates"><label class="lbl">เริ่ม<input id="cfgFrom" type="date" value="' + todayISO + '"></label><label class="lbl">สิ้นสุด<input id="cfgTo" type="date" value="' + iso(addDays(TODAY, 30)) + '"></label></div>' +
      '<label class="lbl">ข้อความถึงตัวแทน <small>(ไม่บังคับ)</small><input id="cfgMsg" type="text" maxlength="90" autocomplete="off" placeholder="เช่น ดูเงื่อนไขจากประกาศบริษัท"></label>' +
      '<button class="btn primary" type="button" data-cfg="add">+ เพิ่มแคมเปญ</button></div></div>';
  }
  // V354 · ตั้งค่าการกระตุ้น is Admin's fourth page (it was a popup)
  function vBoost() { return head() + '<section class="panel">' + cfgHtml() + "</section>"; }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("#main [data-cfg]"); if (!b) return;
    const c = cfg(), k = b.dataset.cfg;
    if (k === "tog") { const key = b.dataset.k; if (c.off[key]) delete c.off[key]; else c.off[key] = true; toast((isOn(key) ? "เปิด" : "ปิด") + " " + b.querySelector("b").textContent + " แล้ว"); }
    if (k === "media") { const u = $("#cfgMedia").value.trim(); if (u && !/^https:\/\/\S+\.\S+/.test(u)) { toast("ลิงก์ต้องขึ้นต้นด้วย https://"); return $("#cfgMedia").focus(); } c.mediaUrl = u; toast(u ? "บันทึกลิงก์ระบบสร้างสื่อแล้ว" : "ลบลิงก์แล้ว"); }
    if (k === "del") { c.campaigns = c.campaigns.filter((x) => x.id !== b.dataset.id); toast("ลบแคมเปญแล้ว"); }
    if (k === "add") {
      const name = $("#cfgName").value.trim(), from = $("#cfgFrom").value, to = $("#cfgTo").value, msg = $("#cfgMsg").value.trim();
      if (!name) { toast("กรุณาใส่ชื่อแคมเปญ"); return $("#cfgName").focus(); }
      if (!from || !to || to < from) { toast("วันสิ้นสุดต้องไม่ก่อนวันเริ่ม"); return $("#cfgTo").focus(); }
      c.campaigns.push({ id: nid("cp"), name, from, to, msg }); c.campaigns.sort((a, x) => a.from.localeCompare(x.from)); toast("เพิ่มแคมเปญ " + name + " แล้ว");
    }
    save(); render();
  });
