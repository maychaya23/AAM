  /* ---------- V361 · สำรวจความคิดเห็นด้านประกันชีวิต (its own code: nothing here touches สำรวจ 4 บัญชีชีวิต) ----------
     S.surveys   = the questionnaires: owner "company" (Admin edits; agents read and copy) or an agent id (that agent's own)
                   { id, owner, title, desc, from?, upd, qs: [{ id, text, type: "one" | "multi" | "text", opts: [{ t, need: [category…], w?, talk? }] }] }
     S.surveyRes = one survey with one person { id, surveyId, agentId, prospectId, title, qs (a copy, so later edits never change a result), ans, cur, status: "draft" | "done", started, updated, done }
     The analysis reads only the answers given: a need comes from the options the person picked (each option may point to one of the 8 company categories);
     nothing is suggested when too few questions were answered. */
  const SV_CATS = ["คุ้มครองชีวิต", "สะสมทรัพย์", "เพื่อการศึกษา", "เตรียมเกษียณ (บำนาญ)", "คุ้มครองอุบัติเหตุ", "คุ้มครองทุพพลภาพ", "คุ้มครองสุขภาพ", "คุ้มครองโรคร้าย"];
  const SV_TYPES = [["one", "เลือกคำตอบเดียว"], ["multi", "เลือกได้หลายข้อ"], ["text", "กรอกข้อความ"]];
  const O = (t, need, w, talk) => ({ t, need: need ? [].concat(need) : [], ...(w ? { w } : {}), ...(talk ? { talk } : {}) });
  const SV_STD = () => [
    { id: "q1", text: "คุณมีความคิดเห็นอย่างไรเกี่ยวกับประกันชีวิต", type: "one", opts: [O("จำเป็น ควรมีติดตัว", "", 0, "เห็นความสำคัญอยู่แล้ว ชวนคุยต่อเรื่องแผนที่เหมาะกับตัวเอง"), O("มีไว้ก็ดี แต่ยังไม่รีบ", "", 0, "ยังไม่เห็นความเร่งด่วน ชวนคุยเรื่องความเสี่ยงที่เกิดขึ้นได้จริง"), O("ไม่ค่อยเชื่อมั่น", "", 0, "ยังไม่เชื่อมั่น ควรฟังเหตุผลก่อน แล้วเล่าตัวอย่างการเคลมจริง"), O("ยังไม่เคยศึกษา", "", 0, "ยังไม่เคยศึกษา เริ่มจากอธิบายประเภทประกันแบบง่าย ๆ")] },
    { id: "q2", text: "ปัจจุบันคุณมีประกันชีวิตอยู่แล้วหรือไม่", type: "one", opts: [O("มีแล้ว และคิดว่าพอ", "", 0, "มีความคุ้มครองแล้ว ชวนทบทวนว่าทุนประกันยังพอกับภาระตอนนี้ไหม"), O("มีแล้ว แต่อาจยังไม่พอ", "คุ้มครองชีวิต"), O("มีแค่สวัสดิการจากที่ทำงาน", "คุ้มครองชีวิต", 0, "พึ่งสวัสดิการที่ทำงาน ความคุ้มครองจะหมดเมื่อเปลี่ยนงานหรือเกษียณ"), O("ยังไม่มี", "คุ้มครองชีวิต", 2)] },
    { id: "q3", text: "คุณให้ความสำคัญกับการวางแผนการเงินด้านใดมากที่สุด", type: "one", opts: [O("ปกป้องครอบครัว", "คุ้มครองชีวิต"), O("ค่ารักษาพยาบาล", "คุ้มครองสุขภาพ"), O("การศึกษาของลูก", "เพื่อการศึกษา"), O("เกษียณอย่างสบาย", "เตรียมเกษียณ (บำนาญ)"), O("ออมเงินให้งอกเงย", "สะสมทรัพย์"), O("ลดหย่อนภาษี", "สะสมทรัพย์", 0, "สนใจลดหย่อนภาษี ชวนคุยเรื่องสิทธิ์ลดหย่อนเบี้ยประกัน")] },
    { id: "q4", text: "หากเจ็บป่วยกะทันหัน คุณมีความพร้อมด้านค่าใช้จ่ายมากน้อยเพียงใด", type: "one", opts: [O("พร้อมมาก มีเงินสำรองและประกันสุขภาพ"), O("พอได้ แต่ถ้าป่วยหนักอาจไม่พอ", "คุ้มครองโรคร้าย"), O("พึ่งสวัสดิการ / ประกันสังคมเป็นหลัก", "คุ้มครองสุขภาพ", 0, "พึ่งประกันสังคมเป็นหลัก ชวนคุยเรื่องห้องพักและค่ารักษาที่ต้องจ่ายเพิ่ม"), O("ยังไม่พร้อม", ["คุ้มครองสุขภาพ", "คุ้มครองโรคร้าย"], 2)] },
    { id: "q5", text: "หากขาดรายได้ ครอบครัวสามารถดำเนินชีวิตต่อไปได้นานเท่าไร", type: "one", opts: [O("น้อยกว่า 6 เดือน", ["คุ้มครองชีวิต", "คุ้มครองทุพพลภาพ"], 2), O("6 เดือน – 1 ปี", ["คุ้มครองชีวิต", "คุ้มครองทุพพลภาพ"]), O("1 – 3 ปี", "คุ้มครองทุพพลภาพ"), O("มากกว่า 3 ปี"), O("ไม่มีใครพึ่งพารายได้ของฉัน")] },
    { id: "q6", text: "คุณได้เตรียมเงินสำหรับวัยเกษียณไว้แล้วหรือไม่", type: "one", opts: [O("เตรียมไว้พอแล้ว"), O("เริ่มเตรียมแล้ว แต่ยังไม่พอ", "เตรียมเกษียณ (บำนาญ)"), O("ยังไม่ได้เริ่ม", "เตรียมเกษียณ (บำนาญ)", 2), O("พึ่งบำนาญ / กองทุนจากที่ทำงาน", "", 0, "พึ่งเงินจากที่ทำงาน ชวนคำนวณว่าพอใช้จ่ายหลังเกษียณไหม")] },
    { id: "q7", text: "ปัจจุบันคุณมีภาระทางการเงินหรือบุคคลที่ต้องดูแลหรือไม่", type: "multi", opts: [O("บุตร", ["เพื่อการศึกษา", "คุ้มครองชีวิต"]), O("บิดามารดา", "คุ้มครองชีวิต"), O("คู่สมรส", "คุ้มครองชีวิต"), O("หนี้บ้าน / คอนโด", "คุ้มครองชีวิต", 0, "มีหนี้บ้าน ชวนคุยเรื่องทุนประกันที่ครอบคลุมหนี้"), O("หนี้รถ / หนี้อื่น ๆ", "คุ้มครองชีวิต"), O("ไม่มี")] },
    { id: "q8", text: "คุณสนใจประกันชีวิตประเภทใด", type: "multi", opts: SV_CATS.map((c) => O(c, c)).concat([O("ยังไม่แน่ใจ", "", 0, "ยังไม่แน่ใจประเภทประกัน ชวนเล่าตัวอย่างแผนที่คนวัยเดียวกันเลือก")]) },
    { id: "q9", text: "คุณมีงบประมาณสำหรับการวางแผนประกันชีวิตเท่าไร", type: "one", opts: [O("ไม่เกิน 1,000 บาท/เดือน"), O("1,001–3,000 บาท/เดือน"), O("3,001–5,000 บาท/เดือน"), O("มากกว่า 5,000 บาท/เดือน"), O("ยังไม่ได้กำหนด", "", 0, "ยังไม่ได้กำหนดงบ ชวนดูว่าเบี้ยต่อเดือนเท่าไรที่สบายใจ")] },
    { id: "q10", text: "อะไรคือปัจจัยสำคัญในการตัดสินใจซื้อประกันชีวิตของคุณ", type: "multi", opts: [O("ความคุ้มครองครบถ้วน", "", 0, "ให้ความสำคัญกับความคุ้มครอง อธิบายสิ่งที่คุ้มครองและไม่คุ้มครองให้ชัด"), O("เบี้ยเหมาะกับงบ", "", 0, "ห่วงเรื่องเบี้ย เตรียมแผนเบี้ยหลายระดับให้เลือก"), O("ผลตอบแทน / เงินคืน", "สะสมทรัพย์", 0, "สนใจผลตอบแทน เตรียมตารางเงินคืนให้ดู"), O("ความน่าเชื่อถือของบริษัท", "", 0, "ให้ความสำคัญกับความน่าเชื่อถือ เล่าประวัติและความมั่นคงของบริษัท"), O("เคลมง่าย บริการดี", "", 0, "ห่วงเรื่องการเคลม อธิบายขั้นตอนการเคลมให้เห็นภาพ"), O("มีตัวแทนดูแลต่อเนื่อง", "", 0, "อยากได้คนดูแลต่อเนื่อง เล่าว่าจะดูแลหลังการขายอย่างไร")] }
  ];
  // the sample questionnaires: the company's two, and one an agent made from a copy (only added when there are none yet; nothing else changes)
  function ensureSurveys() {
    if (!Array.isArray(S.surveys)) {
      const short = SV_STD().filter((q) => ["q2", "q3", "q4", "q6", "q9"].includes(q.id)).map((q) => Object.assign({}, q, { id: "s" + q.id }));
      const mine = SV_STD().filter((q) => ["q1", "q2", "q7", "q8"].includes(q.id)).map((q) => Object.assign({}, q, { id: "m" + q.id }));
      mine.push({ id: "mq5", text: "ลูก ๆ อายุเท่าไร และอยากให้เรียนถึงระดับไหน", type: "text", opts: [] }, { id: "mq6", text: "ถ้าต้องเลือกหนึ่งเรื่องให้ลูก คุณอยากเตรียมเรื่องใดก่อน", type: "one", opts: [O("ทุนการศึกษา", "เพื่อการศึกษา", 2), O("ค่ารักษาพยาบาลของลูก", "คุ้มครองสุขภาพ"), O("เงินก้อนเมื่อลูกโต", "สะสมทรัพย์")] });
      S.surveys = [
        { id: "svstd", owner: "company", title: "สำรวจความคิดเห็นด้านประกันชีวิต", desc: "คำถามมาตรฐาน 10 ข้อ ใช้เปิดบทสนทนาและสำรวจความต้องการ", upd: iso(addDays(TODAY, -40)), qs: SV_STD() },
        { id: "svshort", owner: "company", title: "สำรวจสั้น 5 ข้อ", desc: "ใช้ตอนเวลาน้อย เช่น คุยครั้งแรกหรือคุยทางโทรศัพท์", upd: iso(addDays(TODAY, -25)), qs: short },
        { id: "svmine1", owner: "a1", from: "svstd", title: "ครอบครัวมือใหม่", desc: "ปรับจากแบบมาตรฐาน สำหรับคุยกับพ่อแม่ลูกเล็ก", upd: iso(addDays(TODAY, -12)), qs: mine }
      ];
    }
    if (!Array.isArray(S.surveyRes)) {
      S.surveyRes = [];
      const P = (n) => S.prospects.find((p) => p.agentId === "a1" && p.demo && p.name === n);
      const sv = (id) => S.surveys.find((x) => x.id === id);
      const add = (name, sid, ans, daysAgo, done, cur) => { const p = P(name), s = sv(sid); if (!p || !s) return;
        const at = iso(addDays(TODAY, -daysAgo));
        S.surveyRes.push({ id: "sr" + (S.surveyRes.length + 1), surveyId: s.id, agentId: "a1", prospectId: p.id, title: s.title, qs: JSON.parse(JSON.stringify(s.qs)), ans, cur: cur || 0, status: done ? "done" : "draft", started: at, updated: at, ...(done ? { done: at } : {}) }); };
      // คุณบอส: two surveys (the history shows both) · คุณโต้ง: a different set of answers · คุณนุ่น: stopped halfway · ป้าหน่อย (a customer): the short one · คุณแบงค์: the agent's own
      add("คุณบอส ที่ทำงานเก่า", "svshort", { sq2: "มีแค่สวัสดิการจากที่ทำงาน", sq3: "ปกป้องครอบครัว", sq4: "พอได้ แต่ถ้าป่วยหนักอาจไม่พอ", sq6: "ยังไม่ได้เริ่ม", sq9: "ยังไม่ได้กำหนด" }, 45, true);
      add("คุณบอส ที่ทำงานเก่า", "svstd", { q1: "จำเป็น ควรมีติดตัว", q2: "มีแค่สวัสดิการจากที่ทำงาน", q3: "ปกป้องครอบครัว", q4: "พึ่งสวัสดิการ / ประกันสังคมเป็นหลัก", q5: "6 เดือน – 1 ปี", q6: "เริ่มเตรียมแล้ว แต่ยังไม่พอ", q7: ["บุตร", "คู่สมรส", "บิดามารดา"], q8: ["คุ้มครองสุขภาพ", "เตรียมเกษียณ (บำนาญ)"], q9: "3,001–5,000 บาท/เดือน", q10: ["ความคุ้มครองครบถ้วน", "เคลมง่าย บริการดี"] }, 6, true);
      add("คุณโต้ง บริษัทขนส่ง", "svstd", { q1: "มีไว้ก็ดี แต่ยังไม่รีบ", q2: "ยังไม่มี", q3: "การศึกษาของลูก", q4: "ยังไม่พร้อม", q5: "น้อยกว่า 6 เดือน", q6: "ยังไม่ได้เริ่ม", q7: ["บุตร", "หนี้รถ / หนี้อื่น ๆ"], q8: ["เพื่อการศึกษา", "คุ้มครองอุบัติเหตุ"], q9: "1,001–3,000 บาท/เดือน", q10: ["เบี้ยเหมาะกับงบ"] }, 3, true);
      add("คุณนุ่น ร้านขนม", "svstd", { q1: "ยังไม่เคยศึกษา", q2: "ยังไม่มี", q3: "ออมเงินให้งอกเงย" }, 1, false, 3);
      add("ป้าหน่อย ข้างบ้าน", "svshort", { sq2: "มีแล้ว และคิดว่าพอ", sq3: "เกษียณอย่างสบาย", sq4: "พร้อมมาก มีเงินสำรองและประกันสุขภาพ", sq6: "พึ่งบำนาญ / กองทุนจากที่ทำงาน", sq9: "ไม่เกิน 1,000 บาท/เดือน" }, 10, true);
      add("คุณแบงค์ วิศวกร", "svmine1", { mq1: "จำเป็น ควรมีติดตัว", mq2: "มีแล้ว แต่อาจยังไม่พอ", mq7: ["บุตร", "คู่สมรส", "หนี้บ้าน / คอนโด"], mq8: ["เพื่อการศึกษา", "คุ้มครองชีวิต"], mq5: "ลูกสาว 4 ขวบ อยากให้เรียนจบปริญญาโท", mq6: "ทุนการศึกษา" }, 2, true);
    }
  }
  const svMine = () => (S.surveys || []).filter((x) => x.owner === me().id);
  const svCompany = () => (S.surveys || []).filter((x) => x.owner === "company");
  const svCanEdit = (s) => !!s && (S.role === "admin" ? s.owner === "company" : s.owner === me().id);
  const svResOf = (pid) => (S.surveyRes || []).filter((r) => r.prospectId === pid).sort((a, b) => (b.updated || "").localeCompare(a.updated || ""));
  const svAnswered = (r, q) => { const a = r.ans[q.id]; return Array.isArray(a) ? a.length > 0 : !!(a && String(a).trim()); };
  const svCount = (r) => r.qs.filter((q) => svAnswered(r, q)).length;
  // the people an agent can survey: their own names that are not declined
  const svPeople = () => S.prospects.filter((p) => p.agentId === me().id && !masked(p) && statusOf(p) !== "no" && !isEnded(p));

  /* ----- the analysis: only from the answers given ----- */
  function svAnalyze(r) {
    const score = {}, why = {}, talk = [], text = [];
    r.qs.forEach((q) => {
      const a = r.ans[q.id]; if (!svAnswered(r, q)) return;
      if (q.type === "text") { text.push([q.text, String(a).trim()]); return; }
      [].concat(a).forEach((v) => { const o = (q.opts || []).find((x) => x.t === v); if (!o) return;
        (o.need || []).forEach((c) => { score[c] = (score[c] || 0) + (o.w || 1); (why[c] = why[c] || []).push(v); });
        if (o.talk) talk.push(o.talk); });
    });
    const choiceQs = r.qs.filter((q) => q.type !== "text"), answered = choiceQs.filter((q) => svAnswered(r, q)).length;
    const enough = answered >= Math.min(4, choiceQs.length) && answered >= Math.ceil(choiceQs.length / 2);
    const needs = Object.keys(score).sort((a, b) => score[b] - score[a] || SV_CATS.indexOf(a) - SV_CATS.indexOf(b)).map((c) => ({ c, n: score[c], why: Array.from(new Set(why[c])) }));
    const recs = enough ? needs.filter((x) => x.n >= 2).slice(0, 3) : [];
    const missing = r.qs.filter((q) => !svAnswered(r, q)).map((q) => q.text);
    return { needs, recs, talk: Array.from(new Set(talk)), text, missing, enough, answered, total: choiceQs.length };
  }

  /* ----- pages ----- */
  let svPage = null, svFrom = null, svEd = null, svQ = null, svDel = "";
  const svHead = (t, d) => '<div class="page-head"><div><h1>' + t + "</h1>" + (d ? "<p>" + d + "</p>" : "") + "</div></div>";
  const svNav = (back, btn) => '<div class="step-nav sj-nav"><button class="btn sj-back" type="button" data-sv="' + back + '">ย้อนกลับ</button>' + (btn || "") + "</div>";
  const svDate = (d) => d ? thDate(d, { day: "numeric", month: "short", year: "2-digit" }) : "";
  function vOpinion() {
    const pg = (svPage || {}).pg || "home";
    if (pg === "pick") return svPickPage();
    if (pg === "who") return svWhoPage();
    if (pg === "run") return svRunPage();
    if (pg === "result") return svResultPage();
    if (pg === "view") return svViewPage();
    if (pg === "list") return svListPage();
    if (pg === "edit") return svEditPage();
    if (pg === "q") return svQPage();
    if (pg === "save") return svSavePage();
    if (pg === "drafts") return svDraftsPage();
    if (pg === "lib") return svHomePage();
    // V370 · "home" = the tool's front: question 1 of a fresh survey (who is optional, picked on the same page)
    if (!svRes() || svPage.pg !== "run") svFresh(svLastSid);
    return svPage.pg === "run" ? svRunPage() : svHomePage();
  }
  function svResRow(r) {
    const p = findP(r.prospectId), n = svCount(r);
    return '<button type="button" class="sv-row" data-sv="' + (r.status === "draft" ? "resume" : "result") + '" data-id="' + r.id + '"><span><b>' + esc(p ? pName(p) : r.prospectId ? "รายชื่อที่ไม่มีแล้ว" : "ยังไม่ได้เลือกคน") + "</b><small>" + esc(r.title) + " · " + svDate(r.updated) + "</small></span>" +
      (r.status === "draft" ? '<span class="chip warm">ทำต่อ · ' + n + "/" + r.qs.length + "</span>" : '<span class="chip ok">เสร็จแล้ว</span>') + "</button>";
  }
  // V370 · the questionnaires (the company's and the agent's own): was the tool's front page; drafts moved to the bar on the front, results to each person's page
  function svHomePage() {
    const svRow = (s, own) => '<div class="sv-srow"><div><b>' + esc(s.title) + '</b><small class="muted">' + s.qs.length + " ข้อ" + (s.desc ? " · " + esc(s.desc) : "") + "</small></div>" +
      '<div class="sv-sbtn">' + (own ? '<button class="btn ghost-btn" type="button" data-sv="edit" data-id="' + s.id + '">แก้ไข</button>' : '<button class="btn ghost-btn" type="button" data-sv="view" data-id="' + s.id + '">ดูคำถาม</button><button class="btn ghost-btn" type="button" data-sv="copy" data-id="' + s.id + '">คัดลอกไปปรับใช้</button>') + "</div></div>";
    return SV_TOP + svHead("แบบสำรวจทั้งหมด", "แบบของบริษัทใช้ได้ทันที · สร้างหรือคัดลอกไปปรับเป็นแบบของคุณเองได้") + '<div class="home sv-page">' +
      '<section class="panel"><div class="panel-head"><div><h2>แบบสำรวจของบริษัท</h2><span class="sub">แก้ไขไม่ได้ · คัดลอกไปปรับใช้เป็นของตัวเองได้</span></div></div>' + svCompany().map((s) => svRow(s, false)).join("") + "</section>" +
      '<section class="panel"><div class="panel-head"><div><h2>แบบสำรวจของฉัน</h2></div></div>' + (svMine().length ? svMine().map((s) => svRow(s, true)).join("") : '<p class="muted sv-hint">ยังไม่มี · สร้างใหม่หรือคัดลอกจากแบบของบริษัท</p>') +
      '<button class="btn sv-add" type="button" data-sv="new">+ สร้างแบบสำรวจของฉัน</button></section></div>';
  }
  const SV_TOP = '<button type="button" class="btn ghost sm page-back sc-back" data-sv="home">‹ สำรวจความคิดเห็น</button>';
  const svMyDrafts = () => (S.surveyRes || []).filter((r) => r.agentId === me().id && r.status === "draft" && (!r.prospectId || findP(r.prospectId))).sort((a, b) => (b.updated || "").localeCompare(a.updated || ""));
  function svDraftsPage() {
    const d = svMyDrafts(); if (!d.length) { svFresh(svLastSid); return svRunPage(); }
    return SV_TOP + svHead("ทำค้างไว้ " + d.length + " รายการ", "แตะเพื่อทำต่อจากข้อที่ค้างไว้") + '<div class="home sv-page"><section class="panel">' + d.map(svResRow).join("") + "</section></div>";
  }
  // V370 · a fresh survey: nothing is saved until the first answer (or ถัดไป) · the person is optional and can be picked on the page
  let svNew = null, svLastSid = "svstd";
  const svList = () => svCompany().concat(svMine());
  function svFresh(sid, pid) {
    const s = svList().find((x) => x.id === sid) || svList()[0]; if (!s) { svNew = null; svPage = { pg: "lib" }; return; }
    svLastSid = s.id;
    const d = pid && svResOf(pid).find((x) => x.status === "draft" && x.surveyId === s.id);
    if (d) { svNew = null; svPage = { pg: "run", rid: d.id }; return; }
    svNew = { id: "new", surveyId: s.id, agentId: me().id, prospectId: pid || null, title: s.title, qs: JSON.parse(JSON.stringify(s.qs)), ans: {}, cur: 0, status: "draft", started: todayISO, updated: todayISO };
    svPage = { pg: "run", rid: "new" };
  }
  function svKeep(r) { // the first answer turns a fresh survey into a saved draft
    if (r !== svNew) return r;
    const x = Object.assign({}, svNew, { id: nid("sr"), started: todayISO }); S.surveyRes.push(x); svNew = null; svPage.rid = x.id; return x;
  }
  // recent names for the quick chips: the agent's own, latest contact first
  const svRecent = (n) => svPeople().slice().sort((a, b) => String(b.last || b.created || "").localeCompare(String(a.last || a.created || ""))).slice(0, n || 3);
  const svFind = (q) => { q = (q || "").trim().toLowerCase(); return svPeople().filter((p) => !q || pName(p).toLowerCase().includes(q)).sort((a, b) => (isCustomer(b) - isCustomer(a)) || pName(a).localeCompare(pName(b), "th")); };
  function svWhoBox(r) { // the "คุยกับใคร" card on the front (not when the survey was opened from a person's page)
    const p = r.prospectId && findP(r.prospectId), fresh = r === svNew && !svCount(r) && !r.cur;
    const kind = (x) => isCustomer(x) ? "ลูกค้า" : x.listed ? "รายชื่อ" : STAGES[x.stage].label;
    let h = '<section class="panel sv-who-card"><div class="sv-wh"><b>คุยกับใคร</b><span class="chip plain">ไม่บังคับ</span></div>';
    if (p) h += '<div class="sv-picked"><span class="sv-pav" aria-hidden="true">' + esc(pName(p).replace(/^คุณ|^พี่|^น้อง|^ป้า|^ลุง/, "").trim().charAt(0)) + '</span><span class="sv-pn"><b>' + esc(pName(p)) + "</b><small>" + kind(p) + "</small></span>" +
      '<button type="button" class="btn icon-btn sv-x" data-sv="unwho" aria-label="ไม่เลือก ' + esc(pName(p)) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
    else h += '<div class="field sv-qf"><label for="svQ" class="sr-only">ค้นหาผู้มุ่งหวังหรือลูกค้า</label><input id="svQ" type="search" autocomplete="off" value="' + esc(svPage.q || "") + '" placeholder="ค้นหาผู้มุ่งหวังหรือลูกค้า"></div>' +
      '<div class="sv-who" id="svWho">' + svWhoHtml() + "</div>";
    h += "</section>";
    if (fresh) { const s = svList(), d = svMyDrafts();
      // which questionnaire (only before the first answer) · the questionnaires themselves one tap away
      h += '<div class="sv-sbar">' + (s.length > 1 ? '<label for="svSid" class="sr-only">แบบสำรวจ</label><select id="svSid">' + s.map((x) => '<option value="' + x.id + '"' + (x.id === r.surveyId ? " selected" : "") + ">" + esc(x.title) + " · " + x.qs.length + " ข้อ" + (x.owner === "company" ? "" : " (ของฉัน)") + "</option>").join("") + "</select>" : "") +
        '<button type="button" class="linkbtn sv-lib" data-sv="lib">จัดการแบบสำรวจ</button></div>';
      if (d.length) h = '<button type="button" class="sv-draftbar" data-sv="' + (d.length === 1 ? "resume" : "drafts") + '"' + (d.length === 1 ? ' data-id="' + d[0].id + '"' : "") + "><span>ทำค้างไว้ " + d.length + " รายการ" + (d.length === 1 ? " · " + esc(d[0].prospectId && findP(d[0].prospectId) ? pName(findP(d[0].prospectId)) : "ยังไม่ได้เลือกคน") + " ข้อ " + (svCount(d[0])) + "/" + d[0].qs.length : "") + "</span><b>ทำต่อ ›</b></button>" + h;
    }
    return h;
  }
  function svWhoHtml() { // search results on the front (only while typing) or on the save page (the whole list)
    const save = svPage.pg === "save", q = (svPage.q || "").trim(), all = svFind(q);
    if (!save && !q) { const rc = svRecent(); return rc.length ? '<div class="sv-chips">' + rc.map((x) => '<button type="button" class="sv-chip" data-sv="pickWho" data-id="' + x.id + '">' + esc(pName(x)) + "</button>").join("") + "</div>" : ""; }
    if (save && !q) return svWhoList(svRecent(8), all.length, "saveWho"); // the save page: the latest names first, the rest by search
    return svWhoList(all.slice(0, save ? 40 : 6), all.length, save ? "saveWho" : "pickWho");
  }
  // V370 · the last question answered and no one picked yet: whose result is this (a new name, or one of the agent's own)
  function svSavePage() {
    const r = svRes(); if (!r) { svFresh(svLastSid); return svRunPage(); }
    return svHead("บันทึกผลนี้ให้ใคร", esc(r.title) + " · ตอบ " + svCount(r) + " จาก " + r.qs.length + " ข้อ") + '<div class="home sv-page"><section class="panel sv-form">' +
      '<button class="btn primary sv-newp" type="button" data-sv="saveNew">+ เพิ่มรายชื่อใหม่</button>' +
      '<p class="sf-qt">หรือเลือกจากรายชื่อของคุณ</p><div class="field"><label for="svQ">ค้นหาชื่อ</label><input id="svQ" type="search" autocomplete="off" value="' + esc(svPage.q || "") + '" placeholder="พิมพ์ชื่อ"></div>' +
      '<div class="sv-who" id="svWho">' + svWhoHtml() + '</div><p class="muted sv-hint">ผลสำรวจเก็บไว้ในหน้ารายละเอียดของคนที่เลือก</p>' + svNav("savePrev") + "</section></div>";
  }
  function svDone(r) {
    r.status = "done"; r.done = todayISO; r.updated = todayISO; save();
    const p = findP(r.prospectId); svPage = { pg: "result", rid: r.id }; render(); window.scrollTo(0, 0);
    toast(p ? "บันทึกผลสำรวจไว้กับ " + pName(p) + " แล้ว" : "บันทึกผลสำรวจแล้ว", true);
  }
  // step 1 of a new survey: which questionnaire
  function svPickPage() {
    const p = svPage.pid && findP(svPage.pid), opt = (s) => sfOpt("svpick", s.id, esc(s.title), s.qs.length + " ข้อ · " + (s.owner === "company" ? "ของบริษัท" : "ของฉัน"), svPage.sid === s.id).replace('data-sf="svpick"', 'data-sv="svpick"');
    return svHead("เลือกแบบสำรวจ", p ? "สำรวจกับ " + esc(pName(p)) : "") + '<div class="home sv-page"><section class="panel sv-form">' +
      '<p class="sf-qt">1. แบบสำรวจของบริษัท</p><div class="sv-opts">' + svCompany().map(opt).join("") + "</div>" +
      (svMine().length ? '<p class="sf-qt">2. แบบสำรวจของฉัน</p><div class="sv-opts">' + svMine().map(opt).join("") + "</div>" : "") +
      svNav("pickBack", '<button class="btn primary sf-go" type="button" data-sv="pickGo"' + (svPage.sid ? "" : " disabled") + ">" + (p ? "เริ่มสำรวจ" : "ถัดไป") + "</button>") + "</section></div>";
  }
  // step 2: who (search the agent's own names; one with this survey left halfway carries on from there)
  function svWhoPage() {
    const q = (svPage.q || "").trim().toLowerCase(), all = svPeople();
    const list = all.filter((p) => !q || pName(p).toLowerCase().includes(q)).sort((a, b) => (isCustomer(b) - isCustomer(a)) || pName(a).localeCompare(pName(b), "th")).slice(0, 40);
    return svHead("เลือกผู้มุ่งหวังหรือลูกค้า", esc((S.surveys.find((s) => s.id === svPage.sid) || {}).title || "")) + '<div class="home sv-page"><section class="panel sv-form">' +
      '<div class="field"><label for="svQ">ค้นหาชื่อ</label><input id="svQ" type="search" autocomplete="off" value="' + esc(svPage.q || "") + '" placeholder="พิมพ์ชื่อ"></div>' +
      '<div class="sv-who" id="svWho">' + svWhoList(list, all.length) + "</div>" + svNav("whoBack") + "</section></div>";
  }
  function svWhoList(list, n, key) {
    if (!list.length) return '<p class="muted sv-hint">ไม่พบชื่อนี้ในรายชื่อของคุณ</p>';
    return list.map((p) => { const d = svResOf(p.id).find((r) => r.status === "draft" && r.surveyId === svPage.sid);
      return '<button type="button" class="sv-row" data-sv="' + (key || "who") + '" data-id="' + p.id + '"><span><b>' + esc(pName(p)) + "</b><small>" + (isCustomer(p) ? "ลูกค้า" : p.listed ? "รายชื่อ" : STAGES[p.stage].label) + (svResOf(p.id).length ? " · สำรวจแล้ว " + svResOf(p.id).filter((r) => r.status === "done").length + " ครั้ง" : "") + "</small></span>" +
        (d ? '<span class="chip warm">ทำต่อ ' + svCount(d) + "/" + d.qs.length + "</span>" : "") + "</button>"; }).join("") + (n > list.length ? '<p class="muted sv-hint">แสดง ' + list.length + " จาก " + n + " รายชื่อ · พิมพ์ชื่อเพื่อค้นหา</p>" : "");
  }
  function svStart(pid, sid) {
    const p = findP(pid), s = S.surveys.find((x) => x.id === sid); if (!p || !s || masked(p)) return;
    let r = svResOf(pid).find((x) => x.status === "draft" && x.surveyId === sid);
    if (!r) { r = { id: nid("sr"), surveyId: s.id, agentId: me().id, prospectId: p.id, title: s.title, qs: JSON.parse(JSON.stringify(s.qs)), ans: {}, cur: 0, status: "draft", started: todayISO, updated: todayISO }; S.surveyRes.push(r); save(); }
    svPage = { pg: "run", rid: r.id }; render(); window.scrollTo(0, 0);
  }
  function svRunPage() {
    const r = svRes(); if (!r) { svFresh(svLastSid); return svPage.pg === "run" && svRes() ? svRunPage() : svHomePage(); }
    const front = !svFrom; // opened from the tool (not from a person's page)
    const p = findP(r.prospectId), i = Math.min(r.cur || 0, r.qs.length - 1), q = r.qs[i], a = r.ans[q.id], last = i === r.qs.length - 1;
    const on = (t) => Array.isArray(a) ? a.includes(t) : a === t;
    const body = q.type === "text" ? '<div class="field"><label for="svText">คำตอบ</label><textarea id="svText" rows="4" maxlength="400">' + esc(a || "") + '</textarea><small class="muted">ไม่บันทึกเลขบัตรประชาชน เบอร์โทร หรือข้อมูลสุขภาพ</small></div>'
      : '<div class="sv-opts' + (q.opts.length > 4 ? " sv-2" : "") + '">' + q.opts.map((o) => '<button type="button" class="sf-opt" data-sv="ans" data-v="' + esc(o.t) + '" aria-pressed="' + on(o.t) + '"><span><b>' + esc(o.t) + "</b></span></button>").join("") + "</div>";
    return (front ? '<button type="button" class="btn ghost sm page-back sc-back" data-sc="hub">‹ เครื่องมือชวนคุย</button>' : "") + svHead(esc(r.title), !front && p ? "กับ " + esc(pName(p)) : "") + '<div class="home sv-page">' + (front ? svWhoBox(r) : "") + '<section class="panel sv-form sv-run">' +
      '<p class="sv-prog">ข้อ ' + (i + 1) + " จาก " + r.qs.length + '</p><div class="sv-bar" aria-hidden="true"><i style="width:' + Math.round((i + 1) / r.qs.length * 100) + '%"></i></div>' +
      '<p class="sf-qt">' + (i + 1) + ". " + esc(q.text) + "</p>" + (q.type === "multi" ? '<p class="muted sf-hint">เลือกได้หลายข้อ</p>' : "") + body +
      (r === svNew ? "" : '<button class="linkbtn sv-later" type="button" data-sv="later">บันทึกไว้ทำต่อ</button>') +
      svNav("prev", '<button class="btn primary sf-go" type="button" data-sv="next">' + (last ? (r.prospectId ? "ดูผลสรุป" : "บันทึกผล") : "ถัดไป") + "</button>") + "</section></div>";
  }
  function svResultPage() {
    const r = svRes(); if (!r || r === svNew) { svPage = { pg: "lib" }; return svHomePage(); }
    const p = findP(r.prospectId), an = svAnalyze(r), li = (t) => "<li>" + t + "</li>";
    const needs = an.needs.length ? "<ul class=\"sv-list\">" + an.needs.slice(0, 5).map((x) => li("<b>" + esc(x.c) + "</b> · ตอบว่า " + x.why.map((w) => "“" + esc(w) + "”").join(", "))).join("") + "</ul>" : '<p class="muted sv-hint">คำตอบที่ได้ยังไม่ชี้ไปที่ความต้องการด้านใดชัดเจน</p>';
    const talk = an.talk.concat(an.text.map(([qq, t]) => "“" + qq + "” ตอบว่า " + t)).concat(an.missing.length ? ["ยังไม่ได้คุย " + an.missing.length + " เรื่อง: " + an.missing.slice(0, 3).join(" · ") + (an.missing.length > 3 ? " …" : "")] : []);
    const recs = an.recs.length ? an.recs.map((x) => '<div class="kn-r"><div><b>' + esc(x.c) + '</b><span class="muted">จากคำตอบ ' + x.why.map((w) => "“" + esc(w) + "”").join(", ") + "</span></div></div>").join("")
      : '<p class="muted sv-hint">' + (an.enough ? "คำตอบยังไม่พอจะแนะนำประเภทประกันได้ชัด · ชวนคุยต่อในประเด็นด้านบนก่อน" : "ข้อมูลยังไม่พอแนะนำประเภทประกัน · ตอบแล้ว " + an.answered + " จาก " + an.total + " ข้อ") + "</p>";
    const all = r.qs.map((q, i) => "<li><b>" + (i + 1) + ". " + esc(q.text) + "</b><span>" + (svAnswered(r, q) ? esc([].concat(r.ans[q.id]).join(", ")) : '<span class="muted">ไม่ได้ตอบ</span>') + "</span></li>").join("");
    return svHead("ผลสรุปการสำรวจ", esc(r.title) + (p ? " · " + esc(pName(p)) : "") + " · " + svDate(r.done || r.updated)) + '<div class="home sv-page">' +
      '<section class="panel"><p class="sf-qt">1. สรุปความต้องการ</p>' + needs + "</section>" +
      '<section class="panel"><p class="sf-qt">2. ประเด็นที่ควรชวนคุยต่อ</p>' + (talk.length ? '<ul class="sv-list">' + talk.map((t) => li(esc(t))).join("") + "</ul>" : '<p class="muted sv-hint">ไม่มี</p>') + "</section>" +
      '<section class="panel"><p class="sf-qt">3. ประเภทประกันที่เหมาะสมเบื้องต้น</p><div class="kn-recs">' + recs + '</div><p class="muted sv-hint">ผลนี้คิดจากคำตอบในแบบสำรวจเท่านั้น ใช้เป็นจุดเริ่มคุย ไม่ใช่ข้อสรุปการขาย</p></section>' +
      '<section class="panel"><details class="sv-all"><summary>คำตอบทั้งหมด (' + svCount(r) + "/" + r.qs.length + ')</summary><ol class="sv-ans">' + all + "</ol></details></section>" +
      (p ? '<button class="btn sv-add" type="button" data-sv="toPerson" data-id="' + p.id + '">ดูหน้ารายละเอียด ' + esc(pName(p)) + "</button>" : "") + svNav("resBack") + "</div>";
  }
  function svViewPage() {
    const s = S.surveys.find((x) => x.id === svPage.sid); if (!s) { svPage = { pg: "lib" }; return svHomePage(); }
    return svHead(esc(s.title), "แบบสำรวจของบริษัท · ดูได้อย่างเดียว") + '<div class="home sv-page"><section class="panel"><ol class="sv-ans">' + s.qs.map((q) => "<li><b>" + esc(q.text) + "</b><span>" + (SV_TYPES.find((x) => x[0] === q.type) || [])[1] + (q.opts && q.opts.length ? " · " + q.opts.map((o) => esc(o.t)).join(" / ") : "") + "</span></li>").join("") + "</ol>" +
      '<button class="btn sv-add" type="button" data-sv="copy" data-id="' + s.id + '">คัดลอกไปปรับใช้</button></section>' + svNav("lib") + "</div>";
  }
  /* ----- editing a questionnaire (the agent's own, or Admin: the company's) ----- */
  function svEditOpen(s) { svEd = s ? JSON.parse(JSON.stringify(s)) : { id: "", owner: S.role === "admin" ? "company" : me().id, title: "", desc: "", qs: [] }; svDel = ""; svPage = Object.assign({}, svPage, { pg: "edit" }); }
  function svEditPage() {
    const qs = svEd.qs, row = (q, i) => '<div class="sv-qrow"><div class="sv-qt"><b>' + (i + 1) + ". " + esc(q.text) + '</b><small class="muted">' + (SV_TYPES.find((x) => x[0] === q.type) || [])[1] + (q.opts && q.opts.length ? " · " + q.opts.length + " ตัวเลือก" : "") + "</small></div>" +
      '<div class="sv-qbtn"><button class="btn icon-btn" type="button" data-sv="up" data-v="' + i + '" aria-label="เลื่อนข้อ ' + (i + 1) + ' ขึ้น"' + (i ? "" : " disabled") + '><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg></button>' +
      '<button class="btn icon-btn" type="button" data-sv="down" data-v="' + i + '" aria-label="เลื่อนข้อ ' + (i + 1) + ' ลง"' + (i < qs.length - 1 ? "" : " disabled") + '><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>' +
      '<button class="btn ghost-btn" type="button" data-sv="qedit" data-v="' + i + '">แก้ไข</button>' +
      '<button class="btn ghost-btn sv-del" type="button" data-sv="qdel" data-v="' + i + '">' + (svDel === "q" + i ? "ยืนยันลบ" : "ลบ") + "</button></div></div>";
    const ok = svEd.title.trim() && qs.length;
    return svHead(svEd.id ? "แก้ไขแบบสำรวจ" : "สร้างแบบสำรวจ", svEd.owner === "company" ? "แบบสำรวจของบริษัท · ตัวแทนทุกคนเห็นและใช้ได้" : "แบบสำรวจของฉัน · เห็นเฉพาะคุณ") + '<div class="home sv-page"><section class="panel sv-form">' +
      '<div class="field"><label for="svTitle">ชื่อแบบสำรวจ <span class="req" aria-hidden="true">*</span></label><input id="svTitle" maxlength="60" autocomplete="off" value="' + esc(svEd.title) + '"></div>' +
      '<div class="field"><label for="svDesc">คำอธิบายสั้น ๆ</label><input id="svDesc" maxlength="100" autocomplete="off" value="' + esc(svEd.desc || "") + '"></div>' +
      '<p class="sf-qt">คำถาม ' + qs.length + " ข้อ</p>" + (qs.length ? qs.map(row).join("") : '<p class="muted sv-hint">ยังไม่มีคำถาม</p>') +
      '<button class="btn sv-add" type="button" data-sv="qnew">+ เพิ่มคำถาม</button>' +
      (svEd.id ? '<button class="btn danger-ghost sv-delall" type="button" data-sv="sdel">' + (svDel === "all" ? "ยืนยันลบแบบสำรวจนี้ (ผลที่ทำไปแล้วยังอยู่)" : "ลบแบบสำรวจนี้") + "</button>" : "") +
      svNav("editBack", '<button class="btn primary sf-go" type="button" data-sv="esave"' + (ok ? "" : " disabled") + ">บันทึก</button>") + "</section></div>";
  }
  function svQPage() {
    const q = svQ.q, choice = q.type !== "text", okOpts = q.opts.filter((o) => o.t.trim()).length >= 2, ok = q.text.trim() && (!choice || okOpts);
    return svHead(svQ.i < 0 ? "เพิ่มคำถาม" : "แก้ไขคำถามข้อ " + (svQ.i + 1)) + '<div class="home sv-page"><section class="panel sv-form">' +
      '<div class="field"><label for="svQText">คำถาม <span class="req" aria-hidden="true">*</span></label><textarea id="svQText" rows="2" maxlength="150">' + esc(q.text) + "</textarea></div>" +
      '<p class="sf-qt">รูปแบบคำตอบ</p><div class="sf-row3">' + SV_TYPES.map(([k, t]) => '<button type="button" class="sf-opt" data-sv="qtype" data-v="' + k + '" aria-pressed="' + (q.type === k) + '"><span><b>' + t + "</b></span></button>").join("") + "</div>" +
      (choice ? '<p class="sf-qt">ตัวเลือก <small class="muted">อย่างน้อย 2 ตัวเลือก</small></p>' + q.opts.map((o, i) => '<div class="sv-orow" data-oi="' + i + '"><input type="text" maxlength="60" autocomplete="off" aria-label="ตัวเลือกที่ ' + (i + 1) + '" data-svo="t" value="' + esc(o.t) + '">' +
          '<select data-svo="need" aria-label="ชี้ความต้องการด้าน"><option value="">ไม่ชี้ความต้องการ</option>' + SV_CATS.map((c) => '<option' + ((o.need || [])[0] === c ? " selected" : "") + ">" + c + "</option>").join("") + "</select>" +
          '<button class="btn icon-btn" type="button" data-sv="odel" data-v="' + i + '" aria-label="ลบตัวเลือกที่ ' + (i + 1) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>').join("") +
        '<button class="btn sv-add" type="button" data-sv="onew">+ เพิ่มตัวเลือก</button><p class="muted sv-hint">"ชี้ความต้องการ" ใช้ในผลสรุป: ถ้าผู้ตอบเลือกตัวเลือกนี้ ระบบนับเป็นความต้องการด้านนั้น</p>' : "") +
      svNav("qBack", '<button class="btn primary sf-go" type="button" data-sv="qok"' + (ok ? "" : " disabled") + ">ตกลง</button>") + "</section></div>";
  }
  function svEditSave() {
    if (!svEd || !svEd.title.trim() || !svEd.qs.length) return;
    const ex = svEd.id && S.surveys.find((x) => x.id === svEd.id);
    if (ex && !svCanEdit(ex)) return toast("แก้ไขแบบสำรวจนี้ไม่ได้");
    const rec = { title: svEd.title.trim(), desc: (svEd.desc || "").trim(), qs: svEd.qs, upd: todayISO };
    if (ex) Object.assign(ex, rec); else S.surveys.push(Object.assign({ id: nid("sv"), owner: svEd.owner, ...(svEd.from ? { from: svEd.from } : {}) }, rec));
    save(); svEd = null; toast("บันทึกแบบสำรวจแล้ว", true); svAfterEdit();
  }
  const svAfterEdit = () => { svPage = { pg: "lib" }; render(); window.scrollTo(0, 0); };
  const svRes = () => (svPage || {}).rid === "new" ? svNew : (S.surveyRes || []).find((x) => x.id === (svPage || {}).rid);
  function svReadText() { const t = $("#svText"), r = svRes(); if (t && r) { const v = t.value.trim(); if (piiFound(v).length) toast("ข้อความมีข้อมูลที่ไม่ควรบันทึก ระบบปิดไว้ให้แล้ว"); r.ans[r.qs[r.cur].id] = maskPII(v); } }
  function svBackTo() { // the way out of a survey: back to where it was opened (the person page or the tool)
    if (svFrom && svFrom.pid && findP(svFrom.pid)) {
      if (svFrom.list && svPage && svPage.pg !== "list") { svPage = { pg: "list", pid: svFrom.pid }; render(); return window.scrollTo(0, 0); } // a survey opened from a name goes back to that name's survey list first
      const id = svFrom.pid, v = svFrom.view; svFrom = null; svPage = null; scTool = null;
      if (v === "greet" && greetId === id) { go("greet"); return window.scrollTo(0, 0); }
      return openPerson(id);
    }
    svPage = { pg: "home" }; render(); window.scrollTo(0, 0);
  }
  // from the person page: start (pick the questionnaire) · carry on · see a result
  function svOpenFor(pid, k, rid) {
    const p = findP(pid); if (!p || masked(p) || S.role !== "agent") return;
    if (!(svFrom && svFrom.pid === pid)) svFrom = { pid, view: current }; // where to come back to: the person page, or the sales-path page (its form stays as it was)
    if (k === "list") svFrom.list = true;
    scTool = "opin"; svPage = k === "res" ? { pg: "result", rid } : k === "run" ? { pg: "run", rid } : k === "list" ? { pg: "list", pid } : { pg: "pick", pid, sid: "" };
    go("script"); window.scrollTo(0, 0);
  }
  // the sales-path pages of a name (steps 1–6): one line under the name opens its survey history
  function svLink(p) {
    if (S.role !== "agent" || masked(p) || statusOf(p) === "no" || isEnded(p)) return "";
    const rs = svResOf(p.id), done = rs.filter((r) => r.status === "done").length, draft = rs.length - done;
    return '<button type="button" class="sv-link" data-svp="list" data-pid="' + p.id + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + SC_ICO.opin + "</svg><span>แบบสำรวจความคิดเห็น · " +
      (rs.length ? "ทำแล้ว " + done + " ครั้ง" + (draft ? " · ค้าง " + draft : "") : "ยังไม่เคยทำ") + '</span><svg class="sv-lgo" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>';
  }
  function svListPage() {
    const p = findP(svPage.pid); if (!p) { svPage = { pg: "lib" }; return svHomePage(); }
    return svHead("แบบสำรวจความคิดเห็น", esc(pName(p))) + '<div class="home sv-page">' + svCard(p) + svNav("resBack") + "</div>";
  }
  function svCard(p) {
    if (S.role !== "agent" || masked(p) || statusOf(p) === "no" || isEnded(p)) return "";
    const rs = svResOf(p.id);
    return '<section class="panel sv-pcard"><div class="panel-head"><div><h2>สำรวจความคิดเห็นด้านประกันชีวิต</h2>' + (rs.length ? '<span class="sub">ทำแล้ว ' + rs.filter((r) => r.status === "done").length + " ครั้ง</span>" : "") + "</div></div>" +
      (rs.length ? rs.map((r) => '<button type="button" class="sv-row" data-svp="' + (r.status === "draft" ? "run" : "res") + '" data-pid="' + p.id + '" data-id="' + r.id + '"><span><b>' + esc(r.title) + "</b><small>" + svDate(r.updated) + (r.status === "done" ? " · " + (svAnalyze(r).needs.slice(0, 2).map((x) => x.c).join(", ") || "ดูผลสรุป") : "") + "</small></span>" +
        (r.status === "draft" ? '<span class="chip warm">ทำต่อ ' + svCount(r) + "/" + r.qs.length + "</span>" : '<span class="chip ok">เสร็จแล้ว</span>') + "</button>").join("") : '<p class="muted sv-hint">ยังไม่เคยทำแบบสำรวจ</p>') +
      '<button class="btn sv-add" type="button" data-svp="new" data-pid="' + p.id + '">เริ่มสำรวจ</button></section>';
  }

  document.addEventListener("click", (e) => {
    const pb = e.target.closest("[data-svp]"); if (pb && (current === "person" || current === "greet" || current === "script")) return svOpenFor(pb.dataset.pid, pb.dataset.svp, pb.dataset.id);
    const b = e.target.closest("[data-sv]"); if (!b || !(current === "script" || current === "surveys")) return;
    const k = b.dataset.sv, v = b.dataset.v, id = b.dataset.id, re = () => { render(); };
    if (k === "hub") { scTool = null; svPage = null; return re(); }
    if (k === "home") { svPage = { pg: "home" }; svFrom = null; re(); return window.scrollTo(0, 0); }
    if (k === "lib") { svPage = { pg: "lib" }; re(); return window.scrollTo(0, 0); }
    if (k === "drafts") { svPage = { pg: "drafts" }; re(); return window.scrollTo(0, 0); }
    // V370 · who, on the front: a quick chip or a search result · one with this survey left halfway carries on from there
    if (k === "pickWho" || k === "unwho") { const r = svRes(); if (!r) return;
      if (k === "unwho") { r.prospectId = null; if (r !== svNew) save(); svPage.q = ""; return re(); }
      const p = findP(id); if (!p) return;
      const d = svResOf(id).find((x) => x.status === "draft" && x.surveyId === r.surveyId && x !== r);
      if (d) { if (r !== svNew && !svCount(r)) S.surveyRes = S.surveyRes.filter((x) => x !== r); svNew = null; svPage = { pg: "run", rid: d.id }; save(); re(); window.scrollTo(0, 0); return toast(pName(p) + " ทำแบบนี้ค้างไว้ · ทำต่อจากข้อ " + ((d.cur || 0) + 1)); }
      r.prospectId = id; svPage.q = ""; if (r !== svNew) save(); return re(); }
    if (k === "saveWho") { const r = svRes(); if (!r || !findP(id)) return; r.prospectId = id; return svDone(r); }
    if (k === "savePrev") { svPage = { pg: "run", rid: svPage.rid }; re(); return window.scrollTo(0, 0); }
    if (k === "saveNew") { const r = svRes(); if (!r) return;
      return dlgProspect(null, { label: "แนบผลสำรวจความคิดเห็น", note: r.title + " · ตอบ " + svCount(r) + " จาก " + r.qs.length + " ข้อ", stay: true,
        done: (np) => { r.prospectId = np.id; setTimeout(() => { scTool = "opin"; svPage = { pg: "run", rid: r.id }; if (current !== "script") go("script"); svDone(r); }, 0); } }); }
    if (k === "start") { svPage = { pg: "pick", sid: "" }; svFrom = null; return re(); }
    if (k === "svpick") { svPage.sid = v; return re(); }
    if (k === "pickBack") return svBackTo();
    if (k === "pickGo") { if (!svPage.sid) return; if (svPage.pid) return svStart(svPage.pid, svPage.sid); svPage.pg = "who"; svPage.q = ""; re(); return window.scrollTo(0, 0); }
    if (k === "whoBack") { svPage.pg = "pick"; return re(); }
    if (k === "who") return svStart(id, svPage.sid);
    if (k === "resume") { svNew = null; svPage = { pg: "run", rid: id }; svFrom = null; re(); return window.scrollTo(0, 0); }
    if (k === "result") { svPage = { pg: "result", rid: id }; svFrom = null; return re(); }
    if (k === "view") { svPage = { pg: "view", sid: id }; return re(); }
    if (k === "toPerson") { svFrom = null; svPage = null; scTool = null; return openPerson(id); }
    if (k === "resBack") return svBackTo();
    if (k === "copy") { const s = S.surveys.find((x) => x.id === id); if (!s) return; svEditOpen(null); Object.assign(svEd, { title: "สำเนา · " + s.title, desc: s.desc || "", qs: JSON.parse(JSON.stringify(s.qs)), from: s.id }); toast("คัดลอกแล้ว · ปรับแก้แล้วกดบันทึก"); return re(); }
    if (k === "new") { svEditOpen(null); return re(); }
    if (k === "edit") { const s = S.surveys.find((x) => x.id === id); if (!svCanEdit(s)) return toast("แก้ไขแบบสำรวจนี้ไม่ได้"); svEditOpen(s); re(); return window.scrollTo(0, 0); }
    // running a survey (each answer is saved at once, so it can always be carried on)
    let r = svRes();
    if (r && ["ans", "next", "prev", "later"].includes(k)) {
      if (k === "prev" && r === svNew && !r.cur) return svBackTo(); // nothing saved yet
      r = svKeep(r);
      const q = r.qs[r.cur];
      if (k === "ans") { if (q.type === "multi") { const a = [].concat(r.ans[q.id] || []); r.ans[q.id] = a.includes(v) ? a.filter((x) => x !== v) : a.concat([v]); } else r.ans[q.id] = r.ans[q.id] === v ? "" : v; }
      if (q.type === "text") svReadText();
      r.updated = todayISO;
      if (k === "next") { if (r.cur < r.qs.length - 1) r.cur++; else if (!r.prospectId) { save(); svPage = { pg: "save", rid: r.id, q: "" }; re(); return window.scrollTo(0, 0); } else { r.status = "done"; r.done = todayISO; svPage = { pg: "result", rid: r.id }; save(); render(); window.scrollTo(0, 0); return toast("บันทึกผลสำรวจแล้ว", true); } }
      if (k === "prev") { if (r.cur > 0) r.cur--; else { save(); return svBackTo(); } }
      save();
      if (k === "later") { toast("บันทึกไว้แล้ว · กลับมาทำต่อได้", true); return svBackTo(); }
      re(); if (k !== "ans") window.scrollTo(0, 0); return;
    }
    // editing
    if (!svEd) return;
    const tt = $("#svTitle"), dd = $("#svDesc"); if (tt) svEd.title = tt.value; if (dd) svEd.desc = dd.value;
    if (k === "up" || k === "down") { const i = +v, j = k === "up" ? i - 1 : i + 1; if (j < 0 || j >= svEd.qs.length) return; [svEd.qs[i], svEd.qs[j]] = [svEd.qs[j], svEd.qs[i]]; svDel = ""; return re(); }
    if (k === "qdel") { if (svDel !== "q" + v) { svDel = "q" + v; return re(); } svEd.qs.splice(+v, 1); svDel = ""; return re(); }
    if (k === "sdel") { if (svDel !== "all") { svDel = "all"; return re(); } const ex = S.surveys.find((x) => x.id === svEd.id); if (ex && svCanEdit(ex)) { S.surveys = S.surveys.filter((x) => x !== ex); save(); toast("ลบแบบสำรวจแล้ว · ผลที่ทำไปแล้วยังอยู่ในประวัติ", true); } svEd = null; return svAfterEdit(); }
    if (k === "editBack") { svEd = null; return svAfterEdit(); }
    if (k === "esave") return svEditSave();
    if (k === "qnew") { svQ = { i: -1, q: { id: nid("q"), text: "", type: "one", opts: [O(""), O("")] } }; svPage.pg = "q"; re(); return window.scrollTo(0, 0); }
    if (k === "qedit") { svQ = { i: +v, q: JSON.parse(JSON.stringify(svEd.qs[+v])) }; svPage.pg = "q"; re(); return window.scrollTo(0, 0); }
    if (!svQ) return;
    svReadQ();
    if (k === "qtype") { svQ.q.type = v; if (v !== "text" && svQ.q.opts.length < 2) svQ.q.opts = svQ.q.opts.concat([O(""), O("")]).slice(0, Math.max(2, svQ.q.opts.length)); return re(); }
    if (k === "onew") { svQ.q.opts.push(O("")); return re(); }
    if (k === "odel") { svQ.q.opts.splice(+v, 1); return re(); }
    if (k === "qBack") { svQ = null; svPage.pg = "edit"; return re(); }
    if (k === "qok") {
      const q = svQ.q; q.text = q.text.trim(); if (q.type === "text") q.opts = []; else q.opts = q.opts.filter((o) => o.t.trim()).map((o) => Object.assign(o, { t: o.t.trim() }));
      if (!q.text || (q.type !== "text" && q.opts.length < 2)) return;
      if (svQ.i < 0) svEd.qs.push(q); else svEd.qs[svQ.i] = q;
      svQ = null; svPage.pg = "edit"; re(); return window.scrollTo(0, 0);
    }
  });
  function svReadQ() {
    if (!svQ) return; const t = $("#svQText"); if (t) svQ.q.text = t.value;
    document.querySelectorAll(".sv-orow").forEach((row) => { const o = svQ.q.opts[+row.dataset.oi]; if (!o) return; o.t = row.querySelector('[data-svo="t"]').value; const n = row.querySelector('[data-svo="need"]').value; o.need = n ? [n] : []; });
  }
  document.addEventListener("input", (e) => {
    if (e.target.id === "svQ" && svPage && (svPage.pg === "run" || svPage.pg === "save")) { svPage.q = e.target.value; const box = $("#svWho"); if (box) box.innerHTML = svWhoHtml(); return; }
    if (e.target.id === "svQ" && svPage) { svPage.q = e.target.value; const all = svPeople(), q = svPage.q.trim().toLowerCase(), list = all.filter((p) => !q || pName(p).toLowerCase().includes(q)).sort((a, b) => (isCustomer(b) - isCustomer(a)) || pName(a).localeCompare(pName(b), "th")).slice(0, 40); const box = $("#svWho"); if (box) box.innerHTML = svWhoList(list, all.length); return; }
    if (e.target.id === "svTitle" || e.target.id === "svDesc") { if (svEd) { svEd.title = $("#svTitle").value; svEd.desc = ($("#svDesc") || {}).value || ""; const b = document.querySelector('[data-sv="esave"]'); if (b) b.disabled = !(svEd.title.trim() && svEd.qs.length); } return; }
    if (svQ && (e.target.id === "svQText" || e.target.closest(".sv-orow"))) { svReadQ(); const q = svQ.q, ok = q.text.trim() && (q.type === "text" || q.opts.filter((o) => o.t.trim()).length >= 2); const b = document.querySelector('[data-sv="qok"]'); if (b) b.disabled = !ok; }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "svSid" && svPage && current === "script") { const r = svRes(); svFresh(e.target.value, r && r.prospectId); return render(); } // V370 · which questionnaire, before the first answer
    if (svQ && e.target.closest(".sv-orow")) svReadQ(); });

  /* ----- Admin: แบบสำรวจมาตรฐาน (the company's questionnaires) ----- */
  function vSurveyAdmin() {
    if (svPage && (svPage.pg === "edit" || svPage.pg === "q") && svEd) return svPage.pg === "q" ? svQPage() : svEditPage();
    svPage = { pg: "home" };
    return head() + '<div class="home sv-page"><section class="panel"><div class="panel-head"><div><h2>แบบสำรวจของบริษัท ' + svCompany().length + " ชุด</h2><span class=\"sub\">ตัวแทนใช้ได้ทุกคน · แก้ไม่ได้ แต่คัดลอกไปปรับใช้ได้</span></div></div>" +
      svCompany().map((s) => { const used = (S.surveyRes || []).filter((r) => r.surveyId === s.id).length;
        return '<div class="sv-srow"><div><b>' + esc(s.title) + '</b><small class="muted">' + s.qs.length + " ข้อ · ใช้แล้ว " + used + " ครั้ง · แก้ไขล่าสุด " + svDate(s.upd) + '</small></div><div class="sv-sbtn"><button class="btn ghost-btn" type="button" data-sv="edit" data-id="' + s.id + '">แก้ไข</button></div></div>'; }).join("") +
      '<button class="btn sv-add" type="button" data-sv="new">+ สร้างแบบสำรวจของบริษัท</button></section></div>';
  }
