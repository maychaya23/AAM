  /* ---------- event wiring ---------- */
  document.addEventListener("click", (e) => {
    const vtb = e.target.closest("[data-vtab]"); if (vtb) { setViewTab(vtb.dataset.vtab); pDetail = null; gStep = null; gDraft = null; gView = null; render(); return; }
    const tkt = e.target.closest("[data-tktab]"); if (tkt) { tkTab = tkt.dataset.tktab; showAllTasks = false; render(); const nt = document.querySelector('.tk-tab[aria-selected="true"]'); if (nt) nt.scrollIntoView({ block: "nearest", inline: "nearest" }); return; }
    const nav = e.target.closest("[data-view]"); if (nav && dlg.open && !dlg.contains(nav)) dlg.close(); // V363 · leaving a full page from the menu / logo
    if (nav) { if (nav.dataset.view === "planner") { gStep = null; gDraft = null; gCalc = false; gView = null; } if (nav.dataset.view === "script" || nav.dataset.view === "surveys") { scTool = null; svPage = null; svFrom = null; svEd = null; svQ = null; } pDetail = null; return go(nav.dataset.view); } // V182 · the menu always opens the planner's first page
    // V358 · the gift button: a spin waiting → the wheel · a gift box waiting → open it · otherwise → รางวัลของฉัน
    if (e.target.closest("#prizeBtn")) { if (dlg.open) dlg.close(); const id = me().id, bg = ((S.badges || {})[id]) || {}; if ((bg.spins || []).length) return spinWheel(id); if ((((bg.sales || {}).boxes) || []).length) return openGift(id); pDetail = null; return go("myprize"); }
    const role = e.target.closest("[data-role]");
    if (role) { demoOpen = false; S.role = role.dataset.role; S.view = role.dataset.role === "manager" || role.dataset.role === "tm" ? ROLE_USER[role.dataset.role] : "all"; S.viewTeam = "all"; save(); render(); const n = visibleAgents().length; toast("สลับเป็น " + ROLE_LABEL[S.role] + (S.role === "agent" ? ": เห็นเฉพาะข้อมูลของตนเอง" : S.role === "admin" ? ": เห็นข้อมูลทุกเขต " + TEAM_NAMES.length + " เขต " + n + " คน" : ": เห็นข้อมูล" + nodeName(rootNode(), true) + " " + n + " คน"), true); return; }
    if (e.target.closest("[data-empty]")) { const r = S.role; S = emptySeed(); S.role = r; demoOpen = false; save(); render(); return toast("ล้างข้อมูลทั้งหมดแล้ว เริ่มจากศูนย์", true); }
    if (e.target.closest("[data-reset]")) { demoReset(); toast("ใส่ข้อมูลตัวอย่างแล้ว", true); }
  });
  const setDemo = (open) => { demoOpen = open; const p = $("#demoPanel"), f = $("#demoFab"); if (p) { p.hidden = !open; f.setAttribute("aria-expanded", open); } };
  document.addEventListener("click", (e) => {
    if (e.target.closest("#demoFab")) return setDemo(!demoOpen);
    if (demoOpen && !e.target.closest(".demo")) setDemo(false);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && demoOpen) { setDemo(false); $("#demoFab").focus(); } });

  const main = $("#main");
  // V296 · the date boxes: open the device's own date picker on tap (the input is see-through on top of the Thai date)
  main.addEventListener("click", (e) => { const inp = e.target.closest("input[data-range]"); if (inp && inp.showPicker) { try { inp.showPicker(); } catch (er) {} } });
  main.addEventListener("click", (e) => {
    const rw = e.target.closest("[data-rw]"); if (rw) { rwFilter = rw.dataset.rw; render(); return; }
    const nd = e.target.closest("[data-node]");
    if (nd) { S.view = nd.dataset.node; save(); render(); return; }
    const oc = e.target.closest("[data-open]");
    if (oc && !e.target.closest("button,a")) return openPerson(oc.dataset.open);
    const hs = e.target.closest("[data-hstage]"); // V355 · home page sales path → รายชื่อ at that stage
    if (hs) { pBday = false; pFlag = ""; pq = ""; pSrc = "all"; pStage = hs.dataset.hstage; pLimit = 24; go("prospects"); render(); window.scrollTo(0, 0); return; }
    const ls = e.target.closest("[data-lstage]");
    if (ls) { pBday = false; pFlag = ""; const k = ls.dataset.lstage; pStage = pStage === k ? "all" : k; pLimit = 24; return render(); }
    const t = e.target.closest("[data-act],[data-day],[data-cal]"); if (!t) return;
    if (t.dataset.day) { if (e.target.closest("[data-evid],[data-wish]")) return; calSel = t.dataset.day; const d = parse(calSel); calCursor = new Date(d.getFullYear(), d.getMonth(), 1); render(); if (calMode === "month" && dayHas(calSel)) dlgDay(calSel); return; } // V255 · tapping a day shows its birthdays and meetings · V370 the week already shows everything, the team calendar has nothing to open
    if (t.dataset.cal) { const n = +t.dataset.cal;
      if (n === 0) { calCursor = new Date(TODAY.getFullYear(), TODAY.getMonth(), 1); calSel = todayISO; }
      else if (calMode === "week") { calSel = iso(addDays(parse(calSel), 7 * n)); const d = parse(calSel); calCursor = new Date(d.getFullYear(), d.getMonth(), 1); } // V370 · ‹ › move a week
      else { calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() + n, 1); calSel = iso(calCursor); }
      return render(); }
    const id = t.dataset.id;
    switch (t.dataset.act) {
      case "addProspect": return dlgProspect();
      case "toggleTasks": showAllTasks = !showAllTasks; return render();
      case "dashOpen": { const k = t.dataset.k; if (dashOpen.has(k)) dashOpen.delete(k); else dashOpen.add(k); return render(); }
      case "toggleLate": lateAll = !lateAll; lateOpen = true; return render();
      case "openLate": { lateOpen = true; tkTab = "all"; render(); const el = document.querySelector(".late-meet, #lateBox"); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" }); return; } // V362 · the งานค้าง figure opens that list
      case "coachAll": coachAll = !coachAll; return render();
 // V337 · the WHAM menu is gone (V296): every role with a list opens it on that stage
      case "detail": return openPerson(id);
      case "spin": return spinWheel(me().id);
      case "ubday": return ubdayEdit(t.dataset.id); // V364 · Admin sets a user's birthday (day and month)
      case "hbdCard": return hbdOpen(me().id); // V364 · the birthday card again (รางวัลของฉัน, all day on the birthday)
      case "openGift": return openGift(me().id);
      case "prizeGiven": { const z = (S.prizes || []).find((x) => x.id === id); if (z) { z.status = "given"; z.givenDate = todayISO; z.by = me().id; save(); render(); toast("บันทึกการส่งมอบ " + prizeOf(z.item).name + " ให้ " + agentName(z.agentId) + " แล้ว"); } return; }
      // the card's "บันทึกการติดต่อ" goes to that person's page, straight to the contact form (no popup)
      case "backTasks": fromTask = null; go("home"); return scrollToTasks();
      case "taskSwap": case "taskLater": {
        const tk = S.tasks.find((x) => x.id === id); if (!tk) return; const tp = findP(tk.prospectId);
        S.tasks = S.tasks.filter((x) => x !== tk); skipToday(tk.agentId, tk.prospectId);
        if (t.dataset.act === "taskLater") S.tasks.push({ id: nid("t"), agentId: tk.agentId, date: iso(addDays(TODAY, 1)), time: "", kind: "callback", cb: true, reason: "เลื่อนมาจากเมื่อวาน", prospectId: tk.prospectId, title: "ติดต่อ " + tp.name, sub: "เลื่อนมาจากเมื่อวาน", status: "todo", result: "" });
        topUpCalls(tk.agentId); fromTask = null; save(); go("home"); scrollToTasks();
        return toast(t.dataset.act === "taskLater" ? "เลื่อน " + pName(tp) + " ไปพรุ่งนี้แล้ว" : "เปลี่ยนเป็นรายชื่อถัดไปแล้ว");
      }
      case "touch": return dlgTouch(findP(id), null, t.dataset.purpose);
      case "parkP": { const p = findP(id); if (p) { parkP(p); save(); render(); } return; }
      case "planPresent": { const p = findP(id); if (p && !masked(p)) openRec(p, null, "cf", { step: "yes", journey: true, nx: "presented", present: true }); return; }
      case "followOffer": { const p = findP(id); if (p && !masked(p)) openRec(p, null, "cf"); return; }
      case "bookPresent": { const p = findP(id); if (p && !masked(p)) openRec(p, null, "cf", { step: "yes", journey: true, nx: "present", title: "นัดวันเสนอขาย" }); return; }
      case "stvNote": { stvEdit = id; render(); const t2 = $("#stvNote"); if (t2) { t2.focus(); t2.setSelectionRange(t2.value.length, t2.value.length); } return; }
      case "stvNoteCancel": { stvEdit = null; return render(); }
      case "stvNoteSave": { const a = S.acts.find((x) => x.id === id), p = a && findP(a.prospectId); if (!a || !p || masked(p)) return; a.note = cleanNote(($("#stvNote") || {}).value || ""); a.noteAt = todayISO; stvEdit = null; save(); render(); return toast("บันทึกแล้ว"); }
      case "stvKnow": { const p = findP(personId); if (!p) return; personStv = null; stvEdit = null; knowOpen = { id: p.id, g: { g1: true } }; render(); const k = $("#knowSec"); return k && window.scrollTo(0, k.getBoundingClientRect().top + window.scrollY - 80); }
      case "hdEdit": { const p = findP(id); if (!p || masked(p)) return; hdEdit = { id: p.id, name: p.name, cLine: !!p.cLine, cSaved: !!p.cSaved, ask: "" }; hdRedraw(p); const n = $("#hdName"); return n && n.focus(); }
      case "hdOff": { const p = hdEdit && findP(hdEdit.id); if (!p) return; hdEdit[t.dataset.k] = false; hdEdit.ask = ""; return hdRedraw(p); }
      case "hdGo": { const p = hdEdit && findP(hdEdit.id); if (!p) return; const k = t.dataset.k; if (k === "cLine") ctLink("https://line.me/R/nv/addFriends"); else saveVcard(p); hdEdit.ask = k; return hdRedraw(p); }
      case "hdAsk": { const p = hdEdit && findP(hdEdit.id); if (!p) return; if (t.dataset.k === "yes") hdEdit[hdEdit.ask] = true; hdEdit.ask = ""; return hdRedraw(p); }
      case "hdCancel": { const p = hdEdit && findP(hdEdit.id); hdEdit = null; return p && hdRedraw(p); }
      case "hdSave": {
        const p = hdEdit && findP(hdEdit.id); if (!p || masked(p)) return; const n = $("#hdName"), nm = ((n ? n.value : hdEdit.name) || "").trim();
        if (!nm) { if (n) { markErr(n, "กรุณาใส่ชื่อ"); n.focus(); } return; }
        const was = { name: p.name, cLine: !!p.cLine, cSaved: !!p.cSaved };
        p.name = nm; p.cLine = !!hdEdit.cLine; p.cSaved = !!hdEdit.cSaved;
        if ((p.cLine && !was.cLine) || (p.cSaved && !was.cSaved)) { const tk = S.tasks.find((x) => x.kind === "collect" && x.prospectId === p.id && x.status !== "done"); if (tk) { tk.status = "done"; tk.result = "เพิ่มช่องทางติดต่อแล้ว"; tk.doneDate = todayISO; } readyToday(p); }
        hdEdit = null; save(); hdRedraw(p); if (tcPage && tcPage.p && tcPage.p.id === p.id) tcPage.p = p; const nh = $(".nc-hint"); if (nh && hasContact(p)) nh.remove();
        return toast("บันทึกชื่อและช่องทางติดต่อแล้ว");
      }
      case "nowEv": { const ev = S.events.find((x) => x.id === id); return ev && dlgEvResult(ev); }
      case "nowMove": { const ev = S.events.find((x) => x.id === id); return ev && dlgEvEdit(ev); }
      case "nowCancel": { const ev = S.events.find((x) => x.id === id); return ev && evCancel(ev); }
      case "nowGo": {
        const p = findP(id); if (!p || masked(p)) return; personRec = false; personStv = null; const k = t.dataset.k;
        if (k === "meetBook") return openRec(p, null, "cf", { step: "yes", journey: true, nx: "meet", title: "นัดพบ" });
        if (k === "presBook") return openRec(p, null, "cf", { step: "yes", journey: true, nx: "present", title: "นัดเสนอแผน" });
        if (k === "contact") return openGreet(p, null);
        if (k === "review") return dlgEvent(p, "review"); // V292 · ทบทวนกรมธรรม์ประจำปี
        if (k === "deliver") return dlgEvent(p, "service");
        if (k === "care") return dlgAfter(p, null);
        if (k === "ref") return dlgAfter(p, { reason: "ขอรายชื่อแนะนำ" });
        return dlgOutcome(p, "yes", t.innerText.trim().split("\n")[0]); // the record page is called what the button said
      }
      case "oc": {
        const p = findP(id); if (!p) return; personRec = false; personStv = null;
        if (t.dataset.k !== "no") return dlgOutcome(p, t.dataset.k);
        return confirmDecline((picks) => { recordContact(p, { meet: false, reach: "talked", out: "no", nx: "", picks, note: "", date: iso(addDays(TODAY, 1)), time: "10:00", months: 0, offers: [], why: [], pick: "", chance: "", early: p.listed || p.stage === STG.PROSPECT, policy: null, journey: false }, null); });
      }
      case "histAll": histAll = histAll === id ? null : id; return render();
      case "bla": return dlgBla(findP(id));
      case "addContact": return dlgContact(findP(id));
      case "cpOpen": return dlgCp();
      case "planSet": return dlgPlanSet(planOwnerId());
      case "firstGo": { return openGreet(findP(id), null); }
      case "reopen": return reopenP(findP(id)); // V321 · ปฏิเสธแล้ว ลูกค้ากลับมาสนใจ: เปิดโอกาสขายใหม่ เก็บประวัติเดิมไว้
      case "greetBack": return greetExit();
      case "greetHist": { const n = $("#tcNote"); if (n && tcPage) tcPage.note = n.value; greetHist = true; render(); return window.scrollTo(0, 0); }
      case "greetHistBack": { greetHist = false; render(); return window.scrollTo(0, 0); }
      case "goNext": { const gp = findP(id); openPerson(id); return gp && isClient(gp) ? scrollToConv() : scrollToKnow(); } // V249 · a prospect's next step is in "รู้จักผู้มุ่งหวังมากขึ้น"
      case "needs": return dlgNeeds(findP(id));
      case "bdayMonth": pBday = !pBday; pFlag = ""; pLimit = 24; return render();
      case "pflag": pFlag = pFlag === t.dataset.v ? "" : t.dataset.v; pBday = false; pLimit = 24; return render(); // V307
      case "askMore": return askMore(findP(id), t.dataset.k);
      case "xlsx": return exportXlsx();
      case "campOk": { const sid = scope()[0]; S.seen = S.seen || {}; (S.seen[sid] = S.seen[sid] || {})["camp:" + t.dataset.key] = todayISO; save(); render(); return toast("รับทราบแคมเปญแล้ว"); }
      case "pace": {
        const sid = scope()[0], pl = S.plans[sid]; S.seen = S.seen || {}; (S.seen[sid] = S.seen[sid] || {})[t.dataset.key] = todayISO;
        if (pl) { gStep = null; gDraft = null; gView = null; }
        save(); return go("planner");
      }
      case "season": {
        const sid = scope()[0], x = SEASONS.find((y) => y.k === t.dataset.key); S.seen = S.seen || {}; (S.seen[sid] = S.seen[sid] || {})[x.k + ":" + TODAY.getFullYear()] = todayISO; save();
        if (x.go === "planner") { gStep = null; gDraft = null; gView = null; }
        return go(x.go);
      }
      case "logMeet": { const tk = S.tasks.find((x) => x.id === id); if (tk) { if (tk.status === "todo") tk.status = "doing"; return dlgLog(findP(tk.prospectId), tk, true); } return; }
      case "cheer": return dlgCheer(id);
      case "cheerOk": { const cid = t.dataset.id || scope()[0]; (S.cheers || []).forEach((c) => { if (c.to === cid && !c.seen) { c.seen = true; c.seenOn = todayISO; } }); save(); render(); return toast("ขอบคุณที่ตั้งใจทำงานค่ะ"); }
      case "goTasks": { scrollToTasks(); return; }
      case "startPlan": { gStep = null; gDraft = null; gView = null; return go("planner"); }
      case "openReview": { return go("planner"); }
      case "dayOff": case "workToday": {
        const sid = scope()[0], mo = monthOf(sid, MONTH0), work = t.dataset.act === "workToday";
        mo.off = mo.off.filter((x) => x !== todayISO); mo.on = mo.on.filter((x) => x !== todayISO);
        if (work) { if (!isWorkDay(mo, todayISO)) mo.on.push(todayISO); }
        else { mo.off.push(todayISO); const dropped = S.tasks.filter((x) => x.agentId === sid && x.date === todayISO && DROP_CALLS.includes(x.kind) && x.status !== "done"); S.tasks = S.tasks.filter((x) => !dropped.includes(x)); }
        refitDays(sid); if (work) topUpCalls(sid);
        save(); render(); return toast(dayMsg(sid, work));
      }
      case "openPlan": { gStep = null; gDraft = null; gView = null; return go("planner"); }
      case "psort": pSort = t.dataset.v; $("#plist").innerHTML = prospectCards(); return;
      case "moreP": pLimit += 24; $("#plist").innerHTML = prospectCards(); return;
      // V356 · ตัวกรอง (full page) · การ์ด / ตาราง (remembered) · table sort
      case "pfOpen": pfOpen = true; pfDraft = null; render(); window.scrollTo(0, 0); return;
      case "pfClear": pF = PF0(); pLimit = 24; render(); return;
      case "calMode": calMode = t.dataset.v === "week" ? "week" : "month"; try { localStorage.setItem("aam-calview", calMode); } catch (er) { /* private mode */ } if (calMode === "month") { const d = parse(calSel); calCursor = new Date(d.getFullYear(), d.getMonth(), 1); } render(); return; // V370
      case "sugView": sugView = t.dataset.v === "table" ? "table" : "card"; try { localStorage.setItem("aam-sugview", sugView); } catch (er) { /* private mode */ } sugAll = false; render(); return; // V370
      case "pView": pView = t.dataset.v === "table" ? "table" : "card"; try { localStorage.setItem("aam-pview", pView); } catch (er) { /* private mode */ } render(); return;
      case "pTSort": pTSort = pTSort.k === t.dataset.v ? { k: t.dataset.v, dir: -pTSort.dir } : { k: t.dataset.v, dir: 1 }; $("#plist").innerHTML = prospectCards(); return;
      case "addEvent": return dlgEvent();
      case "bdayPage": return dlgBday(); // V297 · อวยพรวันเกิดวันนี้
      case "doTask": {
        const tk = S.tasks.find((x) => x.id === id);
        if (tk.kind === "add") return dlgFive(Math.max(1, tk.target - (tk.progress || 0)));
        if (tk.kind === "care") return dlgAfter(findP(tk.prospectId), tk);
        if (tk.kind === "review") return dlgEvent(findP(tk.prospectId), "review"); // V292
        if (tk.kind === "collect") return tk.prospectId ? dlgContact(findP(tk.prospectId)) : dlgPickContact(noChannel(tk.agentId));
        if (tk.status === "todo") { tk.status = "doing"; save(); render(); }
        if (tk.kind === "appt") {
          // V241 · "บันทึกผลการพบ" goes straight to the record page (no in-between pop-up); "ดูนัดหมาย" still shows the meeting details
          const pt = findP(tk.prospectId), due = tk.date < todayISO || (tk.time && minsUntil(tk.time) <= 30);
          if (due && pt && !masked(pt) && !isClient(pt) && S.events.some((e) => e.id === tk.eventId)) return openRec(pt, tk, "cf", { meet: true });
          return dlgAppt(tk);
        }
        // a contact task goes to that person's page, straight to recording the contact (one flow, no separate popup)
        if (CALLS.includes(tk.kind)) return goTask(tk);
        if (tk.kind === "next") { const p = findP(tk.prospectId); if (!p) return; // V256 · each step opens its own page
          if (tk.step === "present" && !p.listed && p.stage === STG.ANALYZE) return openRec(p, tk, "cf", { step: "yes", journey: true, nx: "presented", present: true });
          if (tk.step === "meet" && !p.listed) return openRec(p, tk, "cf", { step: "yes", journey: true, nx: "meet", title: "นัดพบ" });
          openPerson(p.id); fromTask = tk.id; render(); return isClient(p) ? scrollToConv() : scrollToKnow(); }
        return dlgResult(findP(tk.prospectId), tk.kind, tk);
      }
      case "copy": {
        const txt = t.dataset.text;
        try { navigator.clipboard.writeText(txt).then(() => toast("คัดลอกแล้ว"), () => toast("คัดลอกไม่ได้ ให้กดค้างที่ข้อความเพื่อเลือก")); } catch (err) { toast("คัดลอกไม่ได้ ให้กดค้างที่ข้อความเพื่อเลือก"); }
        return;
      }
    }
  });
  main.addEventListener("keydown", (e) => { const row = e.target.closest("tr[data-node], tr[data-open]"); if (row && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); row.click(); } });
  main.addEventListener("input", (e) => {
    if (e.target.id === "pSearch") { pq = e.target.value; pLimit = 24; $("#plist").innerHTML = prospectCards(); }
    if (e.target.id === "gTarget") {
      // show the amount with commas while typing, keeping the cursor at the same digit; a typed 0 stays 0 (empty stays empty)
      const el = e.target, raw = el.value.replace(/[^0-9]/g, ""), keep = el.value.length - el.selectionStart;
      el.value = raw === "" ? "" : (+raw).toLocaleString("th-TH"); const pos = Math.max(0, el.value.length - keep); try { el.setSelectionRange(pos, pos); } catch (err) {}
      const h = $("#gTargetHint"), bad = raw !== "" && +raw === 0; if (h) { h.classList.toggle("err", bad); h.textContent = bad ? "เป้าหมายต้องมากกว่า 0 บาท" : ""; }
      const gs = $("#gSum"); if (gs) gs.innerHTML = gSumTxt(+raw || 0, +gs.dataset.wd || 0, gs.dataset.days);
    }
    // figures changed after the plan was worked out: ask for one more "คำนวณแผนงาน" before using it
    if (["gTarget", "gPrev"].includes(e.target.id) && $("#gRes")) { $("#gRes").classList.add("stale"); $(".gp-stale").hidden = false; const u = $('#gRes [data-gact="use"]'); if (u) u.disabled = true; }
    if (e.target.id === "homeFind") { homeQ = e.target.value; $("#homeFindRes").innerHTML = homeFindRes(); }
  });
  main.addEventListener("change", (e) => {
    const id = e.target.id;
    if (id === "pSort") { pSort = e.target.value; $("#plist").innerHTML = prospectCards(); const ns = $("#pSort"); if (ns) ns.focus(); return; } // V366 · เรียง is a dropdown
    if (id === "pSrc" || id === "pStage") { if (id === "pSrc") pSrc = e.target.value; if (id === "pStage") pStage = e.target.value; pLimit = 24; $("#plist").innerHTML = prospectCards(); }
    if (e.target.dataset && e.target.dataset.range) { setRange(e.target.dataset.range, e.target.value); render(); } // V296 · one date range everywhere
  });

  main.addEventListener("click", (e) => {
    if (current !== "planner") return;
    const t = e.target.closest("[data-gact],[data-gq],[data-rate],[data-pact],[data-gview]"); if (!t || t.disabled) return;
    const d = t.dataset;
    if (d.gact === "yrHist") { yrHist = !yrHist; return render(); }
    if (d.gact === "goTasks" || d.gact === "goTab") { tkTab = d.gact === "goTab" ? d.tab : "all"; showAllTasks = false; go("home"); return setTimeout(scrollToTasks, 60); }
    // FYP up to last month: switch between the system figure and one typed by hand
    if (d.pact === "myPlan") { S.view = me().id; save(); return render(); }
    if (d.pact === "detail") { if (!canViewPlan(d.id) || !planLead(d.id)) return; pDetail = { id: d.id, y: window.scrollY }; render(); return window.scrollTo(0, 0); } // V195 · a page, not a popup
    if (d.pact === "detailBack") { const y = pDetail ? pDetail.y : 0; pDetail = null; render(); return window.scrollTo(0, y); }
    if (d.pact === "settings") return dlgPlanSettings(planOwnerId());
    const id = planOwnerId(), pl = S.plans[id]; if (!pl) return;
    readGoalForm();
    // "แผนงานของฉัน": open, create, edit, delete
    const plan = gView && goalsOf(id).find((x) => x.id === gView);
    if (d.gview) { gView = d.gview; gStep = null; gDraft = null; render(); return window.scrollTo(0, 0); }
    if (d.gact === "back") { gView = null; render(); return window.scrollTo(0, 0); }
    if (d.gact === "names" && plan) return dlgFive(10, plan);
    if (d.gact === "new" || d.gact === "again") {

      gDraft = newDraft(id); if (d.gact === "again" && plan) { gDraft.name = (plan.name + " รอบใหม่").slice(0, 40); gDraft.target = plan.target; }
      gStep = "form"; gCalc = false; gView = null; render(); return window.scrollTo(0, 0);
    }
    if (d.gact === "edit" || (d.gact === "replan" && goalOf(id))) {
      const g0 = d.gact === "edit" ? plan : goalOf(id); if (!g0) return;
      const dr = Object.assign({}, g0); delete dr.months; delete dr.log; dr.baseline = { add: 1 }; // V281 · an edited plan follows the "sell on top" rule
      gDraft = dr; gStep = "form"; gCalc = true; gView = g0.id; render(); return window.scrollTo(0, 0);
    }
    if (d.gact === "del" && plan) {
      // cancel, not delete: the plan stays in the list ; recorded activities are kept
      openDialog("ยกเลิกแผน “" + esc(plan.name) + "”?", '<p class="dlg-sub">ภารกิจรายวันจะไม่ใช้แผนนี้อีก · กิจกรรมและผลงานที่บันทึกไว้ยังอยู่ครบ</p>', () => {
        plan.cancelled = todayISO; (plan.log = plan.log || []).push({ at: stamp(), text: "ยกเลิกแผน" }); applyAll(id); save(); render(); window.scrollTo(0, 0); toast("ยกเลิกแผนแล้ว");
      }, "ยกเลิกแผน");
      $('#dlgForm button[type="submit"]').classList.add("danger"); return;
    }
    if (d.gq) gDraft.target = +d.gq;
    else if (d.gact === "toPlan") {
      if (!(gDraft.target > 0)) { const tv = (($("#gTarget") || {}).value || "").replace(/[^0-9]/g, ""); toast(tv === "" ? "กรุณาใส่เป้าหมาย FYP ที่ต้องการขายเพิ่ม" : "เป้าหมาย FYP ที่ต้องการขายเพิ่มต้องมากกว่า 0 บาท"); return $("#gTarget") && $("#gTarget").focus(); }
      if (!gDraft.end || gDraft.end < todayISO) { toast("วันที่สิ้นสุดต้องไม่ก่อนวันนี้"); return $("#gEnd") && $("#gEnd").focus(); }
      if (gDraft.start && gDraft.end && gDraft.start.slice(0, 4) !== gDraft.end.slice(0, 4)) { toast("แผนต้องอยู่ภายในปีเดียวกัน · สิ้นสุดได้ถึง 31 ธ.ค."); return $("#gEnd") && $("#gEnd").focus(); }
      if (!gDraft.start || gDraft.start > gDraft.end) { toast("วันที่เริ่มต้นต้องไม่เกินวันที่สิ้นสุด"); return $("#gEnd") && $("#gEnd").focus(); }
      gCalc = true; save(); render(); window.scrollTo(0, 0); return; // V291 · the plan opens on its own page
    }
    else if (d.gact === "toForm") { gCalc = false; render(); window.scrollTo(0, 0); return; } // V291 · back to page 1
    else if (d.gact === "replan") { gStep = null; gDraft = null; gView = null; window.scrollTo(0, 0); }
    else if (d.gact === "cancel") { gStep = null; gDraft = null; gCalc = false; window.scrollTo(0, 0); }
    else if (d.gact === "use") {
      if (!gDraft.name || !gDraft.name.trim()) gDraft.name = ("เป้า " + baht(gDraft.target) + " ถึง " + thDate(gDraft.end, { day: "numeric", month: "short" })).slice(0, 40);
      const isNew = !gDraft.id, y = +gDraft.start.slice(0, 4);

      // baseline: what was worked out when "ใช้แผนนี้" was pressed, with the FYP snapshot it used; later changes are kept as history
      const gp0 = goalPlan(id, gDraft), fn0 = fypNow(id);
      const baseline = { at: todayISO, add: 1, fyp: gp0.have, src: "add", co: fn0.value, asOf: fn0.asOf, mock: !!fn0.mock, target: gDraft.target, start: gDraft.start, end: gDraft.end, total: gp0.total, months: gp0.months.map((m) => ({ mk: m.mk, fyp: m.fyp, contacts: m.contacts, appts: m.appts, presents: m.presents, closes: m.closes })) };
      ["fypMode", "fypOwn", "fypAsOf"].forEach((k) => delete gDraft[k]);
      if (isNew) {
        const g = Object.assign({}, gDraft, { id: "g" + id + Date.now().toString(36), created: todayISO, used: "", bal: "", months: {}, baseline, log: [{ at: stamp(), text: "สร้างแผน · เป้าขายเพิ่ม " + baht(gDraft.target) + " · เริ่มนับ " + thDate(gDraft.start > todayISO ? gDraft.start : todayISO, { day: "numeric", month: "short" }) }] });
        pl.goals = pl.goals || []; pl.goals.push(g); pl.made = pl.made || {}; pl.made[y] = madeIn(id, y) + 1; gView = g.id;
      } else {
        const i = pl.goals.findIndex((x) => x.id === gDraft.id);
        if (i >= 0) { const old = pl.goals[i], ch = []; if (old.target !== gDraft.target) ch.push("เป้าขายเพิ่ม " + baht(old.target) + " → " + baht(gDraft.target)); if (old.end !== gDraft.end) ch.push("สิ้นสุด " + thDate(old.end) + " → " + thDate(gDraft.end)); if (old.start !== gDraft.start) ch.push("เริ่ม " + thDate(old.start) + " → " + thDate(gDraft.start));
          pl.goals[i] = Object.assign({}, old, gDraft, { bal: "", baseline, log: (old.log || []).concat([{ at: stamp(), text: "ปรับแผน" + (ch.length ? " · " + ch.join(" · ") : " · คำนวณใหม่") }]) }); }
        gView = gDraft.id;
      }
      applyAll(id); gStep = null; gDraft = null; gCalc = false;
      if (isNew) goalSendOff(id, pl.goals[pl.goals.length - 1]);
      toast(isNew ? "บันทึกแผนงานเรียบร้อยแล้ว" : "บันทึกการแก้ไขแล้ว", true); window.scrollTo(0, 0);
    }
    else if (d.gact === "revOk") { const m0 = monthOf(id, MONTH0); m0.reviewed = true; m0.reviewedOn = todayISO; S.demoReview = false; toast("รับทราบแล้ว · เดือนหน้าระบบปรับแผนให้เอง"); }
    if (d.rate) {
      if (d.rate === "avgFyc") pl.avgFyc = clamp(pl.avgFyc + 5000 * d.d, 5000, 500000);
      else { const r = pl.rates || Object.assign({}, aamRates(id)); r[d.rate] = clamp(r[d.rate] + 5 * d.d, 5, 100); pl.rates = r; }
    }
    else if (d.pact === "resetRates") { pl.rates = null; pl.avgFyc = AVG_FYP; toast("ใช้ค่าจากผลงานจริงใน AAM แล้ว"); }
    save(); render();
  });
  main.addEventListener("change", (e) => {
    if (current !== "planner") return;
    if (e.target.id === "pPersonSel") { pPerson = e.target.value; render(); return; }
    const id = planOwnerId(), pl = S.plans[id]; if (!pl) return;
    if (e.target.id === "gEnd" || e.target.id === "gStart" || e.target.id === "gTarget") { readGoalForm(); if (e.target.id !== "gTarget") render(); }
  });
  main.addEventListener("toggle", (e) => { if (e.target.classList && e.target.classList.contains("assume")) { if (e.target.dataset.box) openBoxes[e.target.dataset.box] = e.target.open; } }, true);

  main.addEventListener("click", (e) => {
    if (current !== "person") return;
    const p = findP(personId); if (!p) return;
    const pp = e.target.closest("[data-pp]");
    if (pp) { if (pp.dataset.pp === "hist") { personHist = true; render(); return window.scrollTo(0, 0); } if (pp.dataset.pp === "histBack") { personHist = false; render(); return window.scrollTo(0, 0); }
      if (pp.dataset.pp === "recBack") { personRec = false; render(); return window.scrollTo(0, personRecY); }
      if (pp.dataset.pp === "stvBack") { personStv = null; stvEdit = null; render(); return window.scrollTo(0, personStvY); }
      if (pp.dataset.pp === "back") { personHist = false; const y = personY; personY = null; go(personBack || "prospects"); if (y != null) window.scrollTo(0, y); return; } if (pp.dataset.pp === "event") return dlgEvent(p); }
    const cb = e.target.closest("[data-care]");
    if (cb) {
      const c = careOf(p);
      if (cb.dataset.care === "cal") {
        // a yearly all-day event in the agent's own calendar app, reminding the day before; AAM keeps only a mark that it was done
        const bn = bdayNext(p), d = bn.date.replace(/-/g, ""), nx = iso(addDays(parse(bn.date), 1)).replace(/-/g, ""), nm = p.name + " (AAM)";
        const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AAM//TH", "BEGIN:VEVENT", "UID:aam-bday-" + p.id + "@aam", "DTSTAMP:" + todayISO.replace(/-/g, "") + "T000000Z", "DTSTART;VALUE=DATE:" + d, "DTEND;VALUE=DATE:" + nx, "RRULE:FREQ=YEARLY", "SUMMARY:วันเกิด " + nm, "BEGIN:VALARM", "TRIGGER:-PT15H", "ACTION:DISPLAY", "DESCRIPTION:พรุ่งนี้วันเกิด " + nm, "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
        try { const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" })); ctLink(url, "วันเกิด " + p.name.replace(/[\\/:*?"<>|]/g, "") + ".ics"); setTimeout(() => URL.revokeObjectURL(url), 30000); } catch (err) {}
        c.cal = true; save(); render(); return toast("ถ้ามือถือไม่เปิดปฏิทิน ให้เพิ่มนัด \"วันเกิด " + p.name + "\" แบบซ้ำทุกปีเอง");
      }
      if (cb.dataset.care === "add") { const ym = ($("#careYm") || {}).value, k = ($("#careEv") || {}).value; if (!ym) return toast("กรุณาเลือกเดือนและปี"); c.events.push({ k, ym }); c.events.sort((a, b) => a.ym.localeCompare(b.ym)); toast("บันทึก " + LIFE[k][0] + " แล้ว"); }
      else { c.events.splice(+cb.dataset.i, 1); toast("ลบเหตุการณ์สำคัญแล้ว"); }
      save(); return render();
    }
  });
  main.addEventListener("change", (e) => {
    if (current !== "person" || (e.target.id !== "careDay" && e.target.id !== "careMon")) return;
    const p = findP(personId); if (!p) return;
    const d = +$("#careDay").value, m = +$("#careMon").value, c = careOf(p);
    if (d && m) { const max = new Date(2024, m, 0).getDate(); c.bday = pad(m) + "-" + pad(Math.min(d, max));
      const kn = p.know; if (kn && kn.dob) { kn.dob = kn.dob.slice(0, 5) + c.bday; p.age = ageFromDob(kn.dob); } // V358 · the full birthday keeps its year and takes the new day and month
      save(); toast("บันทึกวันเกิดแล้ว"); render(); }
    else if (!d && !m) { c.bday = ""; save(); render(); }
  });
  main.addEventListener("change", (e) => { if (current === "person" && e.target.id === "ppNote") { const p = findP(personId); if (p) { p.note = cleanNote(e.target.value); save(); toast("บันทึกโน้ตแล้ว"); } } });

  // V261 · a new session (sign-in) starts UM and TM at "ของฉัน"; moving between pages keeps the choice
  try { if (!sessionStorage.getItem("aam-session")) { sessionStorage.setItem("aam-session", "1"); if (S.role === "manager" || S.role === "tm") { S.view = me().id; S.viewTeam = "all"; save(); } } } catch (e) {}
  ensureUserBdays(); // V364 · before the first screen: the greeting knows whose birthday it is
  render(); try { $("#main").setAttribute("data-ok", "1"); } catch (e) {}
  // V226 · after a refresh, open the same person or record page again (where it leads back stays the same)
  (function restorePage() {
    try {
      const r = JSON.parse(localStorage.getItem("aam-page") || "null"); if (!r) return;
      const p = findP(r.id); if (!p || !inScope(p)) { localStorage.removeItem("aam-page"); return; }
      const base = (b) => b && b !== "person" && b !== "greet" && viewsFor().some((x) => x.id === b) ? b : "home";
      if (r.v === "person") { current = base(r.back); openPerson(p.id); return; }
      if (r.back === "person") { current = base(r.pback); personId = p.id; personBack = current; current = "person"; } else current = base(r.back);
      const tk = r.task ? S.tasks.find((t) => t.id === r.task && t.status !== "done") : null;
      openRec(p, tk, r.mode, { meet: r.meet, step: r.step, journey: r.step === "yes" });
    } catch (e) { try { localStorage.removeItem("aam-page"); } catch (e2) {} }
  })();
  // V337 · default: a first visit (nothing saved in this browser yet) shows the sample data, the same as the button ใส่ข้อมูลตัวอย่าง (saved data is never replaced)
  function demoReset() { demoOpen = false; const r = S.role; S = seed(); purgeContacts(); ensureStatus(); rollYear(); ensureGoals(); ensureSurveys(); ensureUserBdays(); S.role = r; save(); render(); }
  // V363 · a full page (not modal) closes with Esc like before
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && dlg.open && !dlg.matches(":modal")) { e.preventDefault(); dlg.close(); } });
  ensureSurveys(); save(); // V361 · the sample questionnaires and survey results are added once, next to the data already saved (nothing is replaced)
  if (firstVisit) setTimeout(demoReset, 0);
  // V341 · a survey link (#lw-<agent id>) opens the prospect's own page, full screen, on top of everything
  const lwsHash = () => { const m = /^#lw-([\w-]+)$/.exec(location.hash); if (m) setTimeout(() => lwsOpen(m[1]), 0); };
  lwsHash(); window.addEventListener("hashchange", lwsHash); // after the first screen, exactly as if ใส่ข้อมูลตัวอย่าง was pressed
  // V275 · test hook for tests/rules.py · only when the page is opened with ?aamtest (never in normal use)
  if (/[?&]aamtest\b/.test(location.search)) window.__aam = { get S() { return S; }, save, salesOf, openGift, findP, recordContact, upsertFollow, addCallback, smartNext, nextOpts, setStage, stageByNeeds, isEnded, purgeDeclined, purgeAt, touches, roundsOf, offersOf, chainOf, goalPlan, planSchedule, goalsOf, aamRates, todayISO, spinWheel, render, prizeCat, pzDraw,
    openPerson, masked, isClient, statusOf, STG, evDone, me, get current() { return current; }, home() { if (dlg.open) dlg.close(); sfKn = null; sfAn = null; sfL = null; recMode = "tc"; greetId = null; go("home"); } }; // V330 · no_old_forms.py
})();
