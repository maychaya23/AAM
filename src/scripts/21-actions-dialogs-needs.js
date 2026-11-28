  /* ---------- actions on data ---------- */
  /* V275 · every stage move is told to the agent: a short message now, and a note on the sales path for the rest of the day.
     The rules that move the stage are unchanged; this only says what happened and why. */
  const MOVE_WHY = { "ลูกค้าตกลง": "ตกลงตอนบันทึกการเสนอขาย", "เข้าใจความต้องการแล้ว": "ตอบส่วนที่ 2 เข้าใจความต้องการครบ " + 3 + " ข้อ", "บันทึกการติดต่อ": "จากผลการติดต่อที่บันทึก" };
  function noteMove(p, fromLbl, toLbl, how) {
    const m = p.moved && p.moved.date === todayISO && !p.moved.ack && p.moved.to === fromLbl ? p.moved.from : fromLbl; // two moves in one save read as one
    p.moved = { from: m, to: toLbl, why: MOVE_WHY[how] || how || "", date: todayISO };
    toast("เลื่อนขั้นเป็น " + toLbl + " แล้ว" + (p.moved.why ? " · " + p.moved.why : ""));
  }
  function movedNote(p) {
    return ""; // V289 · the step change is said once, in the message when it is saved
  }
  function setStage(p, to, how) {
    to = Math.max(0, Math.min(STAGES.length - 1, to));
    if (to === p.stage) return;
    noteMove(p, p.listed ? "รายชื่อ" : STAGES[p.stage].label, STAGES[to].label, how);
    p.stage = to; p.last = todayISO;
    if (p.history) p.history.push({ st: to, start: todayISO });
    S.acts.push({ id: nid("a"), agentId: p.agentId, prospectId: p.id, kind: "stage", result: "ย้ายไปขั้น " + STAGES[to].label + (how ? " (" + how + ")" : ""), date: todayISO });
  }
  // a name becomes a prospect once the agent has talked with the person and they are interested
  function promote(p) {
    noteMove(p, "รายชื่อ", STAGES[p.stage].label, "สนใจพูดคุยต่อ");
    p.listed = false; p.last = todayISO;
    p.history = (p.history || []).concat([{ st: p.stage, start: todayISO }]);
    S.acts.push({ id: nid("a"), agentId: p.agentId, prospectId: p.id, kind: "stage", result: "เปลี่ยนจากรายชื่อเป็นผู้มุ่งหวัง", date: todayISO });
  }
  function callKind(p) { return p.listed ? "first" : p.stage === STG.PRESENT ? "follow" : p.stage === STG.ANALYZE ? "present" : "call"; }
  function hasContact(p) { return !!(p.cSaved || p.cLine || coPhone(p) || (p.know && /^0[689]\d{8}$/.test(String(p.know.phone || "").replace(/\D/g, "")))); }
  function nextStep(p) { return !hasContact(p) ? "ถัดไป: เก็บข้อมูลติดต่อ" : p.snoozeUntil > todayISO ? "พักไว้ ติดต่อใหม่ " + thDate(p.snoozeUntil) : p.lastResult === "ไม่สนใจ" ? "ยังไม่สนใจ · ติดต่อใหม่ภายหลัง" : "ถัดไป: รอการติดต่อ"; }

  /* ---------- dialogs ---------- */
  const dlg = $("#dlg"), dlgForm = $("#dlgForm");
  /* ---------- needs · offers · policies (docs/spec-needs-proposals.md) ---------- */
  const NCATS = [
    { k: "save", t: "สะสมทรัพย์", s: "เก็บเงินก้อน", icon: "board" },
    { k: "health", t: "สุขภาพ", s: "ค่ารักษา", icon: "check" },
    { k: "retire", t: "เกษียณ", s: "บำนาญ", icon: "cal" },
    { k: "protect", t: "คุ้มครองครอบครัว", s: "ถ้าขาดรายได้", icon: "team" },
    { k: "legacy", t: "ส่งต่อมรดก", s: "ให้คนข้างหลัง", icon: "shield" }
  ];
  const catName = (k) => k === "gen" ? "ความเสี่ยงที่รับได้" : (NCATS.find((c) => c.k === k) || {}).t || "";
  // the risk question is asked once, only when money is put aside (save / retire / legacy)
  const needsRisk = (n) => (n.cats || []).some((c) => c === "save" || c === "retire" || c === "legacy");
  // market data, April 2026 (KTC, Sanook citing Muang Thai Life); "consider" is our own suggestion with headroom
  const HOSP = [
    { k: "gov", t: "รพ.รัฐ", s: "ห้องพิเศษ", market: "1,500–3,500", consider: "2,000–4,000" },
    { k: "private", t: "เอกชนทั่วไป", s: "หรือต่างจังหวัด", market: "2,200–5,900", consider: "4,000–6,000" },
    { k: "mid", t: "เอกชนระดับกลาง", s: "เช่น บางปะกอก 9, ธนบุรี", market: "5,900–8,200", consider: "7,000–9,000" },
    { k: "premium", t: "เอกชนชั้นนำ", s: "เช่น กรุงเทพ, บำรุงราษฎร์", market: "9,500–14,700", consider: "10,000–15,000 ขึ้นไป" }
  ];
  const hospName = (k) => { const h = HOSP.find((x) => x.k === k); return h ? (h.t.startsWith("รพ.") ? h.t : "รพ." + h.t) : ""; };
  const HOSP_DATE = "ข้อมูลตลาด เม.ย. 2569 · ควรตรวจสอบกับโรงพยาบาล";
  // one question per screen; "say" is the line the agent reads to the customer
  const NQ = {
    save: [
      { f: "goal", say: "เก็บเงินไว้ใช้ทำอะไรคะ", o: [["edu", "การศึกษาลูก"], ["home", "ซื้อบ้าน / รถ"], ["reserve", "เงินสำรอง"], ["other", "อื่น ๆ"]] },
      { f: "term", say: "อยากได้เงินก้อนนี้คืนเมื่อไรคะ", o: [["short", "ระยะสั้น", "ไม่เกิน 10 ปี"], ["mid", "ระยะกลาง", "10–15 ปี"], ["long", "ระยะยาว", "15 ปีขึ้นไป · เบี้ยต่อปีมักถูกกว่า"]] },
      { f: "budget", say: "งบที่สบายใจต่อเดือนประมาณเท่าไรคะ", o: [["b1", "ไม่เกิน 1,000"], ["b2", "1,000–3,000"], ["b3", "3,000–5,000"], ["b4", "5,000 ขึ้นไป"]] }
    ],
    health: [
      { f: "rights", multi: true, say: "ตอนนี้มีสิทธิ์รักษาอะไรบ้างคะ", o: [["company", "สวัสดิการบริษัท"], ["sso", "ประกันสังคม"], ["gov", "บัตรทอง / ข้าราชการ"], ["own", "ประกันส่วนตัว"], ["none", "ไม่มี"]] },
      { f: "tier", say: "ปกติไปรักษาที่ไหนคะ", o: HOSP.map((h) => [h.k, h.t, h.s]) },
      { f: "style", say: "ชอบความคุ้มครองแบบไหนคะ", o: [["lump", "เหมาจ่าย", "จ่ายตามจริงในวงเงิน · เบี้ยสูงกว่า"], ["item", "แยกรายการ / จ่ายต่อครั้ง", "เบี้ยประหยัดกว่า"]] }
    ],
    retire: [
      { f: "age", say: "อยากเกษียณตอนอายุเท่าไรคะ", o: [["55", "55 ปี"], ["60", "60 ปี"], ["65", "65 ปี"]] },
      { f: "monthly", say: "หลังเกษียณอยากมีเงินใช้เดือนละเท่าไรคะ", o: [["m1", "ไม่เกิน 10,000"], ["m2", "10,000–20,000"], ["m3", "20,000–30,000"], ["m4", "30,000 ขึ้นไป"]] },
      { f: "tax", say: "สนใจลดหย่อนภาษีด้วยไหมคะ", o: [["yes", "สนใจ"], ["no", "ไม่จำเป็น"]] }
    ],
    protect: [
      { f: "dependents", multi: true, say: "มีใครพึ่งพารายได้ของคุณบ้างคะ", o: [["spouse", "คู่สมรส"], ["kids", "ลูก"], ["parents", "พ่อแม่"], ["none", "ไม่มี"]] },
      { f: "debts", multi: true, say: "มีภาระผ่อนอยู่ไหมคะ", o: [["home", "บ้าน"], ["car", "รถ"], ["none", "ไม่มี"]] },
      { f: "years", say: "ถ้าวันหนึ่งขาดรายได้ อยากให้ครอบครัวมีเงินใช้กี่ปีคะ", o: [["3", "3 ปี"], ["5", "5 ปี"], ["10", "10 ปี"]] }
    ],
    legacy: [
      { f: "to", multi: true, say: "อยากส่งต่อให้ใครคะ", o: [["kids", "ลูก / หลาน"], ["spouse", "คู่สมรส"], ["parents", "พ่อแม่"], ["charity", "การกุศล"]] },
      { f: "amount", say: "อยากให้มีเงินก้อนส่งต่อประมาณเท่าไรคะ", o: [["l1", "ไม่เกิน 1 ล้าน"], ["l2", "1–3 ล้าน"], ["l3", "3–5 ล้าน"], ["l4", "มากกว่า 5 ล้าน"]] }
    ],
    gen: [
      { f: "risk", say: "ถ้าผลตอบแทนขึ้นลงได้บ้าง รับได้แค่ไหนคะ", o: [["low", "ต้องการเงินคืนแน่นอน", "ผลตอบแทนการันตี"], ["mid", "รับขึ้นลงได้บ้าง", "เพื่อโอกาสได้มากขึ้น"], ["high", "รับขึ้นลงได้มาก", "ลงทุนระยะยาว"]] }
    ]
  };
  const label = (cat, f, v) => { const q = NQ[cat].find((x) => x.f === f), o = q && q.o.find((x) => x[0] === v); return o ? o[1] : ""; };
  const needsOf = (p) => p.needs || (p.needs = { cats: [] });
  const needsDone = (p) => !!(p.needs && p.needs.cats && p.needs.cats.length);
  // the list of screens for this person: topics first, then the questions of each chosen topic
  function nSteps(p) { const n = needsOf(p); return [{ cat: "", f: "cats" }].concat(n.cats.flatMap((c) => NQ[c].map((q) => ({ cat: c, f: q.f, q }))), needsRisk(n) ? NQ.gen.map((q) => ({ cat: "gen", f: q.f, q })) : []); }
  // a plain sentence the agent can read back to the customer
  function needsSentence(p) {
    const n = p.needs || {}, nm = pName(p).split(" ")[0], who = /^(พี่|น้อง|คุณ|ป้า|ลุง|เจ๊|น้า|อา)/.test(nm) ? nm : "คุณ" + nm, parts = [];
    if (!n.cats || !n.cats.length) return "";
    const sv = n.save || {}, hl = n.health || {}, rt = n.retire || {}, pr = n.protect || {};
    if (n.cats.includes("save")) parts.push("อยากเก็บเงินก้อน" + (sv.goal ? "ไว้ใช้" + (sv.goal === "other" ? (sv.goalOther ? " " + sv.goalOther : "") : label("save", "goal", sv.goal)) : "") + (sv.term ? " " + label("save", "term", sv.term) : "") + (sv.budget ? " งบประมาณ " + label("save", "budget", sv.budget) + " บาทต่อเดือน" : ""));
    if (n.cats.includes("health")) parts.push("ห่วงเรื่องค่ารักษา" + (hl.rights && hl.rights.length ? " ตอนนี้มี" + hl.rights.map((r) => label("health", "rights", r)).join(" และ ") : "") + (hl.tier ? " ไปรักษาที่" + hospName(hl.tier) : "") + (hl.style ? " ชอบแบบ" + label("health", "style", hl.style) : ""));
    if (n.cats.includes("retire")) parts.push("วางแผนเกษียณ" + (rt.age ? "ตอนอายุ " + rt.age : "") + (rt.monthly ? " อยากมีเงินใช้ " + label("retire", "monthly", rt.monthly) + " บาทต่อเดือน" : "") + (rt.tax === "yes" ? " และสนใจลดหย่อนภาษี" : ""));
    if (n.cats.includes("protect")) parts.push("อยากให้ครอบครัวมั่นคง" + (pr.dependents && pr.dependents.length && !pr.dependents.includes("none") ? " มี" + pr.dependents.map((x) => label("protect", "dependents", x)).join(" ") + "พึ่งพา" : "") + (pr.debts && pr.debts.length && !pr.debts.includes("none") ? " มีภาระผ่อน" + pr.debts.map((x) => label("protect", "debts", x)).join(" ") : "") + (pr.years ? " อยากให้มีเงินใช้ " + pr.years + " ปีถ้าขาดรายได้" : ""));
    const lg = n.legacy || {}, g = n.gen || {};
    if (n.cats.includes("legacy")) parts.push("อยากส่งต่อเงินก้อน" + (lg.to && lg.to.length ? "ให้" + lg.to.map((x) => label("legacy", "to", x)).join(" ") : "") + (lg.amount ? " ประมาณ " + label("legacy", "amount", lg.amount) : ""));
    if (g.risk && needsRisk(n)) parts.push(label("gen", "risk", g.risk).replace("รับขึ้นลง", "รับผลตอบแทนขึ้นลง"));
    return who + " " + parts.join(" · ");
  }
  // GOAL · TIME · MONEY · RISK · ROLE: understand the money first, then choose the tool
  const ROLE = { save: "สะสมเงินก้อน", health: "จ่ายค่ารักษา", retire: "เป็นรายได้หลังเกษียณ", protect: "แทนรายได้ให้ครอบครัว", legacy: "ส่งต่อให้คนข้างหลัง" };
  function needs5(p) {
    const n = p.needs || {}, c = n.cats || [], sv = n.save || {}, hl = n.health || {}, rt = n.retire || {}, pr = n.protect || {}, lg = n.legacy || {}, g = n.gen || {};
    const goal = [], time = [], money = [];
    if (c.includes("save")) { goal.push(sv.goal && sv.goal !== "other" ? label("save", "goal", sv.goal) : sv.goal === "other" && sv.goalOther ? "เก็บเงินไว้ " + sv.goalOther : "เก็บเงินก้อน"); if (sv.term) time.push("เก็บเงิน " + label("save", "term", sv.term)); if (sv.budget) money.push("งบ " + label("save", "budget", sv.budget) + " บาท/เดือน"); }
    if (c.includes("health")) { goal.push("ค่ารักษาพยาบาล"); const h = HOSP.find((x) => x.k === hl.tier); if (h) money.push("ค่าห้อง " + h.consider + " บาท/คืน"); }
    if (c.includes("retire")) { goal.push("เกษียณ"); if (rt.age) time.push("เกษียณอายุ " + rt.age + " ปี"); if (rt.monthly) money.push("ใช้หลังเกษียณ " + label("retire", "monthly", rt.monthly) + " บาท/เดือน"); }
    if (c.includes("protect")) { goal.push("ครอบครัวมั่นคง"); if (pr.years) time.push("ครอบครัวมีเงินใช้ " + pr.years + " ปี"); }
    if (c.includes("legacy")) { goal.push("ส่งต่อมรดก"); if (lg.amount) money.push("ส่งต่อ " + label("legacy", "amount", lg.amount)); }
    const dash = "ยังไม่ได้ถาม";
    return [
      ["เป้าหมาย", "GOAL", goal.join(" · ") || dash],
      ["ระยะเวลา", "TIME", time.join(" · ") || dash],
      ["จำนวนเงิน", "MONEY", money.join(" · ") || dash],
      ["ความเสี่ยง", "RISK", needsRisk(n) ? (g.risk ? label("gen", "risk", g.risk).replace("รับขึ้นลง", "รับผลตอบแทนขึ้นลง") : dash) : "ไม่เกี่ยว (เน้นคุ้มครอง)"],
      ["หน้าที่ของเงิน", "ROLE", c.map((k) => ROLE[k]).join(" · ") || dash]
    ];
  }
  const needs5Html = (p) => '<div class="n5"><div class="n5-h"><b>เข้าใจเงินก่อน แล้วค่อยเลือกแผน</b><small>โจทย์ของผู้มุ่งหวังมาก่อน แผนมาทีหลัง</small></div>' +
    needs5(p).map(([t, en, v]) => '<div class="n5-r"><span>' + t + " <small>" + en + '</small></span><b' + (v === "ยังไม่ได้ถาม" ? ' class="muted"' : "") + ">" + esc(v) + "</b></div>").join("") + "</div>";
  function askMore(p, k) {
    const n = needsOf(p), cat = k === "tax" ? "retire" : k;
    if (!n.cats.includes(cat)) { n.cats.push(cat); n.cats.sort((a, b) => NCATS.findIndex((c) => c.k === a) - NCATS.findIndex((c) => c.k === b)); }
    n.confirmedAt = ""; p.askMore = roundsOf(p); save();
    const steps = nSteps(p), i = steps.findIndex((x) => x.cat === cat && (k !== "tax" || x.f === "tax"));
    dlgNeeds(p, i < 0 ? 0 : i);
  }
  // points to consider: options with their trade-off, never "buy this"
  function needsTips(p) {
    const n = p.needs || {}, out = [], sv = n.save || {}, hl = n.health || {}, rt = n.retire || {}, pr = n.protect || {};
    if (!n.cats) return out;
    if (n.cats.includes("save") && sv.term === "long" && (sv.budget === "b1" || sv.budget === "b2")) out.push("แบบระยะยาวมักมีเบี้ยต่อปีต่ำกว่า เหมาะกับงบต่อเดือนที่จำกัด แต่จ่ายต่อเนื่องนานกว่า");
    if (n.cats.includes("save") && sv.term === "short") out.push("ระยะสั้นได้เงินคืนเร็ว แต่เบี้ยต่อปีสูงกว่า ควรเช็กว่างบต่อเดือนไหวต่อเนื่อง");
    const h = HOSP.find((x) => x.k === hl.tier);
    if (n.cats.includes("health") && h) out.push("รักษาที่" + hospName(h.k) + " ค่าห้องที่ควรพิจารณาประมาณ " + h.consider + " บาท/คืน (ค่าห้องตลาด " + h.market + ")" + (h.k === "gov" || h.k === "private" ? " ค่าห้องระดับนี้ก็เพียงพอ ใช้งบเพิ่มวงเงินค่ารักษาจะคุ้มกว่า" : ""));
    if (n.cats.includes("health") && hl.rights && hl.rights.length === 1 && hl.rights[0] === "company") out.push("สวัสดิการบริษัทจะหมดเมื่อเปลี่ยนงานหรือเกษียณ อาจพิจารณาแผนสุขภาพส่วนตัวเสริม");
    if (n.cats.includes("health") && hl.style === "item") out.push("แบบแยกรายการเบี้ยประหยัดกว่า แต่ส่วนที่เกินวงเงินแต่ละรายการ ผู้เอาประกันจ่ายเอง");
    if (n.cats.includes("health") && hl.style === "lump") out.push("แบบเหมาจ่ายสบายใจเรื่องค่าใช้จ่ายจริง แต่เบี้ยสูงกว่า");
    if (n.cats.includes("retire") && rt.tax === "yes") out.push("ประกันบำนาญช่วยวางแผนเกษียณ และนำไปลดหย่อนภาษีได้ตามเงื่อนไข");
    if (n.cats.includes("protect") && pr.dependents && pr.dependents.length && !pr.dependents.includes("none") && pr.debts && pr.debts.length && !pr.debts.includes("none")) out.push("ทุนคุ้มครองควรครอบคลุมภาระผ่อน และค่าใช้จ่ายครอบครัวตามจำนวนปีที่เลือก");
    const g = n.gen || {};
    if (needsRisk(n) && g.risk === "low") out.push("ต้องการเงินคืนแน่นอน แผนที่มีผลตอบแทนการันตีจะสบายใจกว่า แม้ผลตอบแทนอาจไม่สูง");
    if (needsRisk(n) && g.risk === "high") out.push("รับความผันผวนได้มาก อาจพิจารณาแบบควบการลงทุน ซึ่งผลตอบแทนไม่การันตี ควรอธิบายความเสี่ยงให้ชัด");
    if (n.cats.includes("legacy")) out.push("ทุนประกันชีวิตจ่ายตรงให้ผู้รับประโยชน์ที่ระบุไว้ ช่วยให้ส่งต่อได้ตามตั้งใจ");
    if (n.cats.length >= 2 && ((n.save || {}).budget === "b1" || (n.save || {}).budget === "b2")) out.push("ถ้างบจำกัด ลำดับที่มักพิจารณาก่อนคือ คุ้มครองครอบครัวและสุขภาพ แล้วค่อยสะสมทรัพย์");
    return out.slice(0, 3);
  }
  let nd = null;
  function dlgNeeds(p, start) {
    if (!p) return; if (masked(p)) { toast("ดูได้เฉพาะตัวแทนเจ้าของรายชื่อ"); return; }
    needsOf(p); nd = { p, i: start == null ? 0 : start };
    openDialog("ความต้องการของ" + esc(pName(p).split(" ")[0]), '<div id="ndBody">' + ndHtml() + "</div>", null);
    const acts = dlgForm.querySelector(".dlg-actions"); if (acts) acts.remove();
    dlgForm.classList.add("ct-dlg");
    dlgForm.querySelector("h2").insertAdjacentHTML("afterend", '<button type="button" class="dlg-x" data-close aria-label="ปิด">✕</button>');
  }
  function ndHtml() {
    const p = nd.p, n = needsOf(p), steps = nSteps(p), total = steps.length;
    if (nd.i >= total) return ndSummary(p);
    const st = steps[nd.i];
    const dots = '<div class="nd-dots" aria-label="ข้อ ' + (nd.i + 1) + " จาก " + total + '">' + steps.map((_, j) => "<i" + (j <= nd.i ? ' class="on"' : "") + "></i>").join("") + '</div><span class="nd-time">ใช้เวลาประมาณ 2 นาที</span>';
    const foot = '<div class="nd-foot">' + (nd.i > 0 ? '<button class="btn sm ghost" type="button" data-nd="back">ย้อนกลับ</button>' : "<span></span>") + '<button class="btn sm ghost" type="button" data-nd="notready">ยังไม่พร้อม</button></div>';
    const opt = (v, t, s, on) => '<button type="button" class="nd-opt" data-nv="' + v + '" aria-pressed="' + !!on + '"><b>' + t + "</b>" + (s ? "<small>" + s + "</small>" : "") + "</button>";
    if (st.f === "cats") return '<div class="nd-top">' + dots + '</div><p class="nd-say"><small>ถามว่า</small>“' + voice("ตอนนี้เรื่องไหนที่ห่วงอยู่บ้างคะ") + '” <span class="muted">เลือกได้หลายข้อ</span></p><div class="nd-grid">' +
      NCATS.map((c) => opt(c.k, c.t, c.s, n.cats.includes(c.k))).join("") + '</div><button class="btn primary nd-next" type="button" data-nd="next"' + (n.cats.length ? "" : " disabled") + ">ถัดไป</button>" + foot;
    const q = st.q, cur = (n[st.cat] || {})[q.f];
    return '<div class="nd-top">' + dots + '</div><div class="nd-cat">' + catName(st.cat) + '</div><p class="nd-say"><small>ถามว่า</small>“' + voice(q.say) + "”" + (q.multi ? ' <span class="muted">เลือกได้หลายข้อ</span>' : "") + '</p><div class="nd-grid">' +
      q.o.map(([v, t, s]) => opt(v, t, s, q.multi ? (cur || []).includes(v) : cur === v)).join("") + "</div>" +
      (q.f === "tier" ? '<p class="nd-note">' + HOSP_DATE + "</p>" : "") +
      (!q.multi && cur === "other" ? othField("ndg:" + p.id, "รายละเอียด", (n[st.cat] || {})[q.f + "Other"], "เช่น ทุนเปิดร้าน") + '<button class="btn primary nd-next" type="button" data-nd="othnext">ถัดไป</button>' : "") + // V364
      '<div class="nd-row2">' + (q.multi ? '<button class="btn primary nd-next" type="button" data-nd="next">ถัดไป</button>' : "") + '<button class="btn ghost" type="button" data-nd="skip">ยังไม่แน่ใจ / ข้าม</button></div>' + foot;
  }
  function ndSummary(p) {
    const tips = needsTips(p), n = p.needs;
    return '<div class="nd-sum"><div class="nd-cat">สรุปให้ผู้มุ่งหวังฟัง</div><p class="nd-sentence">' + esc(needsSentence(p)) + "</p>" + needs5Html(p) +
      (n.confirmedAt ? '<span class="chip ok">ยืนยันแล้ว ' + thDate(n.confirmedAt) + "</span>" : '<button class="btn" type="button" data-nd="confirm">' + ico("check") + "ผู้มุ่งหวังยืนยันว่าถูกต้อง</button>") +
      (tips.length ? '<div class="nd-tips"><b>ข้อควรพิจารณา</b><ul>' + tips.map((t) => "<li>" + esc(t) + "</li>").join("") + '</ul><small>ข้อมูลประกอบการพิจารณาเบื้องต้น ไม่ใช่คำแนะนำให้ซื้อแผนใด</small></div>' : "") +
      '<div class="nd-foot"><button class="btn sm ghost" type="button" data-nd="restart">แก้คำตอบ</button><button class="btn primary" type="button" data-nd="done">เสร็จ</button></div></div>';
  }
  document.addEventListener("click", (e) => {
    const el = e.target.closest("#ndBody [data-nd], #ndBody [data-nv]"); if (!el || !nd) return;
    const p = nd.p, n = needsOf(p), steps = nSteps(p), st = steps[nd.i];
    const draw = () => { const b = $("#ndBody"); if (b) b.innerHTML = ndHtml(); };
    if (el.dataset.nv != null) {
      const v = el.dataset.nv;
      if (st.f === "cats") { const i = n.cats.indexOf(v); i >= 0 ? n.cats.splice(i, 1) : n.cats.push(v); n.cats.sort((a, b) => NCATS.findIndex((c) => c.k === a) - NCATS.findIndex((c) => c.k === b)); save(); return draw(); }
      const box = n[st.cat] || (n[st.cat] = {});
      if (st.q.multi) {
        let arr = box[st.q.f] || (box[st.q.f] = []);
        if (v === "none") box[st.q.f] = arr.includes("none") ? [] : ["none"];
        else { arr = arr.filter((x) => x !== "none"); const i = arr.indexOf(v); i >= 0 ? arr.splice(i, 1) : arr.push(v); box[st.q.f] = arr; }
        save(); return draw();
      }
      box[st.q.f] = v; n.confirmedAt = ""; if (v !== "other") delete box[st.q.f + "Other"]; save(); if (v === "other") return draw(); nd.i++; return draw(); // V364 · "อื่น ๆ" waits for its words
    }
    const k = el.dataset.nd;
    if (k === "othnext") { if (othNeed("ndg:" + p.id)) return; (n[st.cat] || (n[st.cat] = {}))[st.q.f + "Other"] = othVal("ndg:" + p.id); nd.i++; save(); return draw(); } // V364
    if (k === "next" || k === "skip") { nd.i++; save(); return draw(); }
    if (k === "back") { nd.i = Math.max(0, nd.i - 1); return draw(); }
    if (k === "restart") { nd.i = 0; return draw(); }
    if (k === "confirm") { n.confirmedAt = todayISO; S.acts.push({ id: nid("a"), agentId: p.agentId, prospectId: p.id, kind: "note", result: "ผู้มุ่งหวังยืนยันสรุปความต้องการ", date: todayISO }); save(); return draw(); }
    if (k === "done") {
      nd = null;
      // talking through the needs is what "วิเคราะห์ข้อมูล" means, so the step follows by itself
      const move = needsDone(p) && !isEnded(p) && statusOf(p) !== "no" && (p.listed || p.stage === STG.PROSPECT);
      if (move) { if (p.listed) promote(p); p.status = "yes"; setStage(p, STG.ANALYZE, "คุยเรื่องความต้องการแล้ว"); save(); }
      dlg.close(); render(); return toast(move ? "บันทึกความต้องการแล้ว · " + pName(p) + " อยู่ขั้นวิเคราะห์ข้อมูล\n" + pickLine(CHEER[1]) : "บันทึกความต้องการแล้ว");
    }
    if (k === "notready") { nd = null; save(); dlg.close(); return ocLater(p); }
  });
  dlg.addEventListener("close", () => { if (nd) { nd = null; render(); } });

  // offers: what was proposed, how much, and what the customer said
  const REPLY = { yes: ["ตกลง", "ok"], adjust: ["ขอปรับแผน", "warm"], think: ["ขอคิดก่อน", "info"], no: ["ไม่เอา", "plain"] };
  const baht0 = (n) => (+n || 0).toLocaleString("th-TH");
  const offersOf = (p) => p.offers || (p.offers = []);
  const roundsOf = (p) => offersOf(p).reduce((m, o) => Math.max(m, o.round), 0);
  const ADJ_WHY = ["เบี้ยสูงไป", "อยากได้ความคุ้มครองเพิ่ม", "ขอเปรียบเทียบ", "ปรึกษาครอบครัว"];
  function offerFields(cf) {
    // the 2nd offer onwards starts from the last one: change the premium, drop a plan or add one
    const prevR = roundsOf(cf.p), prev = prevR ? offersOf(cf.p).filter((o) => o.round === prevR) : [];
    const rows = cf.offers || (cf.offers = prev.length ? prev.map((o) => ({ cat: o.cat, plan: o.plan, premium: o.premium, sum: o.sum || "", reply: "" })) : [{ cat: (needsOf(cf.p).cats || [])[0] || "", plan: "", premium: "", sum: "", reply: "" }]);
    cf.why = cf.why || [];
    const askWhy = rows.some((o) => o.reply === "adjust" || o.reply === "think");
    return '<div class="of-box"><p class="cv-q">เสนอครั้งที่ ' + (roundsOf(cf.p) + 1) + "</p>" + rows.map((o, i) =>
      '<div class="of-row" data-ofi="' + i + '">' + (rows.length > 1 ? '<div class="of-n">แผนที่ ' + (i + 1) + "</div>" : "") +
      '<div class="pf-chips">' + NCATS.map((c) => '<button type="button" class="pf-chip" data-ofcat="' + c.k + '" aria-pressed="' + (o.cat === c.k) + '">' + c.t + "</button>").join("") + "</div>" +
      '<div class="of-in"><label class="lbl">ชื่อแผน<input type="text" data-of="plan" value="' + esc(o.plan) + '" placeholder="เช่น แผนสุขภาพ A" autocomplete="off"></label><label class="lbl">เบี้ยต่อปี (บาท)<input type="text" inputmode="numeric" data-of="premium" value="' + esc(o.premium) + '" placeholder="เช่น 28,000" autocomplete="off"></label><label class="lbl">ทุนประกัน (บาท) <small class="muted">ไม่บังคับ</small><input type="text" inputmode="numeric" data-of="sum" value="' + esc(o.sum ? (+o.sum).toLocaleString("th-TH") : "") + '" placeholder="เช่น 1,000,000" autocomplete="off"></label></div>' +
      '<div class="pf-chips of-reply"><span class="lbl">ผู้มุ่งหวังตอบว่า</span>' + Object.keys(REPLY).map((k) => '<button type="button" class="pf-chip" data-ofrep="' + k + '" aria-pressed="' + (o.reply === k) + '">' + REPLY[k][0] + "</button>").join("") + "</div>" + (o.reply === "no" ? '<p class="of-hint">ไม่เป็นไร · หลังบันทึก ระบบจะแนะนำเรื่องที่ลองถามต่อได้ในหน้าของคนนี้</p>' : "") + "</div>").join("") +
      '<button type="button" class="linkbtn of-add" data-ofadd="1">+ เสนออีกแผน</button>' +
      (askWhy ? '<p class="cv-q cf-sub">เหตุผลที่ขอปรับหรือขอคิด <small>ไม่บังคับ</small></p><div class="pf-chips">' + ADJ_WHY.map((x) => '<button type="button" class="pf-chip" data-ofwhy="' + esc(x) + '" aria-pressed="' + cf.why.includes(x) + '">' + x + "</button>").join("") + "</div>" : "") + "</div>";
  }
  function pickOffer(cf, title) {
    const list = offersOf(cf.p).slice().reverse();
    if (!list.length) return '<p class="muted of-none">ยังไม่มีข้อเสนอที่บันทึกไว้ · บันทึกได้ที่ขั้น "เสนอแผนแล้ว"</p>';
    if (!cf.pick) { const y = list.find((o) => o.reply === "yes"); cf.pick = (y || list[0]).id; }
    return '<p class="cv-q">' + title + '</p><div class="of-pick">' + list.map((o) => '<button type="button" class="nd-opt" data-ofpick="' + o.id + '" aria-pressed="' + (cf.pick === o.id) + '"><b>' + esc(o.plan || catName(o.cat)) + "</b><small>" + (o.plan ? catName(o.cat) + " · " : "") + baht0(o.premium) + " บาท/ปี · รอบ " + o.round + "</small></button>").join("") + "</div>";
  }
  function policyFields(cf) {
    const picker = pickOffer(cf, "ออกกรมธรรม์จากข้อเสนอไหน"), o = offersOf(cf.p).find((x) => x.id === cf.pick);
    return picker + '<div class="of-in"><label class="lbl">ชื่อแผน<input type="text" id="poPlan" value="' + esc(o ? o.plan : "") + '" autocomplete="off"></label><label class="lbl">เบี้ยต่อปี (บาท)<input type="text" inputmode="numeric" id="poPrem" value="' + esc(o ? o.premium : "") + '" autocomplete="off"></label></div>' +
      '<div class="pf-chips"><span class="lbl">งวดชำระ</span>' + [["m", "รายเดือน"], ["q", "ราย 3 เดือน"], ["y", "รายปี"]].map(([k, t]) => '<button type="button" class="pf-chip" data-pomode="' + k + '" aria-pressed="' + ((cf.mode || "y") === k) + '">' + t + "</button>").join("") + "</div>" +
      '<div class="cf-when"><label class="lbl" for="poDel">นัดส่งมอบกรมธรรม์</label><input type="date" id="poDel" value="' + iso(addDays(TODAY, 7)) + '" min="' + todayISO + '"></div>';
  }
  // read what was typed in the offer rows before a redraw or a save
  function readOffers(cf, box) {
    (cf.offers || []).forEach((o, i) => { const r = box.querySelector('[data-ofi="' + i + '"]'); if (!r) return; o.plan = r.querySelector('[data-of="plan"]').value.trim(); o.premium = r.querySelector('[data-of="premium"]').value.replace(/[^\d]/g, ""); const sm = r.querySelector('[data-of="sum"]'); if (sm) o.sum = sm.value.replace(/[^\d]/g, ""); });
  }

