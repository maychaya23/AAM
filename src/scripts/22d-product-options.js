  /* ---------- V364 · ทางเลือกผลิตภัณฑ์ (ขั้น 3 วิเคราะห์ข้อมูล) ----------
     Each need the system recommends has 3 options, one per customer group: Option 1 Mass · Option 2 Upper Mass · Option 3 HNW.
     The group comes from รายได้ครอบครัวต่อปี (part 2; รายได้ต่อปี when it is missing) and its option is highlighted.
     The agent ticks up to 3 options to present; "นำเสนอ N แผน" opens ขั้น 4 with those plans filled in.
     The plans, cover and premiums are SAMPLE figures: Admin changes them on the page "ทางเลือกผลิตภัณฑ์" (S.prodOpts) ---------- */
  const PO_SEGS = [["mass", "Mass", "Option 1", "พื้นฐาน"], ["upper", "Upper Mass", "Option 2", "แนะนำ"], ["hnw", "HNW", "Option 3", "ครบที่สุด"]];
  const PO_NEEDS = [["health", "สุขภาพ"], ["fam", "รายได้ครอบครัว"], ["retire", "เกษียณ"], ["edu", "การศึกษา"], ["save", "ออมเงิน"], ["tax", "ลดหย่อนภาษี"], ["acc", "อุบัติเหตุ"]];
  const PO_MAX = 3; // plans to present side by side (ขั้น 4)
  // sample options · pcat = the product category of ขั้น 4 · cover = what it pays · sum = ทุนประกัน · prem = เบี้ยโดยประมาณต่อปี
  const PO_DEF = {
    health: [{ pcat: "health", plan: "บีแอลเอ แฮปปี้ เฮลธ์ พรีเมียร์", cover: "ค่ารักษา 1 ล้านบาท/ปี · ห้องเดี่ยวมาตรฐาน", sum: 1000000, prem: 18000 },
      { pcat: "health", plan: "บีแอลเอ แฮปปี้ เฮลธ์ พรีเมียร์ + สัญญาเพิ่มเติม แฮปปี้ ซีไอ", cover: "ค่ารักษา 5 ล้านบาท/ปี · โรคร้ายแรง 500,000", sum: 5000000, prem: 36000 },
      { pcat: "health", plan: "บีแอลเอ แฮปปี้ เฮลธ์ พรีเมียร์ + บีแอลเอ ลองไลฟ์แคร์ 99", cover: "ค่ารักษา 30 ล้านบาท/ปี · โรคร้ายแรง 2,000,000", sum: 30000000, prem: 98000 }],
    fam: [{ pcat: "life", plan: "ห่วงรัก สุดคุ้ม", cover: "คุ้มครองชีวิต 500,000", sum: 500000, prem: 12000 },
      { pcat: "life", plan: "ห่วงรัก พรีเมียร์ 99/20", cover: "คุ้มครองชีวิต 2,000,000 ถึงอายุ 99", sum: 2000000, prem: 35000 },
      { pcat: "life", plan: "ห่วงรัก พรีเมียร์ 9901 (มีเงินปันผล)", cover: "คุ้มครองชีวิต 10,000,000 · มีเงินปันผล", sum: 10000000, prem: 150000 }],
    retire: [{ pcat: "retire", plan: "บีแอลเอ เพนชั่น 888", cover: "บำนาญปีละ 30,000 ตั้งแต่อายุ 60", sum: 300000, prem: 24000 },
      { pcat: "retire", plan: "บีแอลเอ เพนชั่น แอนด์ แคร์ 888", cover: "บำนาญปีละ 100,000 · คุ้มครองชีวิตระหว่างทาง", sum: 1000000, prem: 60000 },
      { pcat: "retire", plan: "แฮปปี้ เพนชั่น (มีเงินปันผล)", cover: "บำนาญปีละ 300,000 · มีเงินปันผล", sum: 3000000, prem: 200000 }],
    edu: [{ pcat: "edu", plan: "บีแอลเอ ปันสุข 80/20", cover: "ทุนการศึกษา 200,000", sum: 200000, prem: 20000 },
      { pcat: "edu", plan: "กรุงเทพ สมาร์ท คิดส์", cover: "ทุนการศึกษา 500,000 ตามช่วงชั้น", sum: 500000, prem: 48000 },
      { pcat: "edu", plan: "กรุงเทพ สมาร์ท คิดส์", cover: "ทุนการศึกษา 2,000,000 ตามช่วงชั้น", sum: 2000000, prem: 180000 }],
    save: [{ pcat: "save", plan: "บีแอลเอ เซฟวิ่ง 168", cover: "ออมระยะสั้น ทุน 100,000", sum: 100000, prem: 20000 },
      { pcat: "save", plan: "บีแอลเอ เซฟวิ่ง แอนด์ แคร์ 168", cover: "ออม + คุ้มครอง ทุน 500,000", sum: 500000, prem: 100000 },
      { pcat: "save", plan: "เพรสทีจ เซฟวิ่ง 12/6", cover: "ออมเงินก้อนใหญ่ ทุน 2,000,000", sum: 2000000, prem: 400000 }],
    tax: [{ pcat: "save", plan: "บีแอลเอ เซฟวิ่ง 168", cover: "ลดหย่อนภาษีได้ตามเบี้ยที่จ่าย", sum: 100000, prem: 20000 },
      { pcat: "retire", plan: "บีแอลเอ เพนชั่น 888", cover: "ลดหย่อนเพิ่มในหมวดบำนาญ", sum: 500000, prem: 60000 },
      { pcat: "save", plan: "เพรสทีจ เซฟวิ่ง 12/6", cover: "ลดหย่อนเต็มสิทธิ์ 100,000", sum: 2000000, prem: 400000 }],
    acc: [{ pcat: "pa", plan: "พีเอ อุ่นใจรัก", cover: "อุบัติเหตุ 200,000", sum: 200000, prem: 1500 },
      { pcat: "pa", plan: "ประกันภัยอุบัติเหตุส่วนบุคคล (PA)", cover: "อุบัติเหตุ 1,000,000 · ค่ารักษา 50,000", sum: 1000000, prem: 4500 },
      { pcat: "pa", plan: "ประกันภัยอุบัติเหตุส่วนบุคคล (PA)", cover: "อุบัติเหตุ 5,000,000 · ค่ารักษา 200,000", sum: 5000000, prem: 15000 }]
  };
  const poOpts = (need) => { const o = ((S.prodOpts || {})[need]); return o && o.length === 3 ? o : PO_DEF[need] || []; };
  // the customer group from the yearly family income (or own income)
  function poSeg(p) {
    const inc = knowVal(p, "famInc") || knowVal(p, "income"), i = KNOW_OPT.income.indexOf(inc);
    return i < 0 ? "" : i <= 1 ? "mass" : i <= 3 ? "upper" : "hnw";
  }
  const poSegName = (k) => (PO_SEGS.find((x) => x[0] === k) || [])[1] || "";
  const poMoney = (v) => (+v ? (+v).toLocaleString("th-TH") : "—");
  let poNeed = null; // the need shown (per page visit)
  // the section under the recommendations on ขั้น 3 · picks live in sfAn.pick ("need:0".."need:2")
  function poSection(p, rs) {
    const needs = rs.map((r) => r[0]).filter((k) => PO_DEF[k]);
    if (!needs.length) return "";
    if (!sfAn.pick) sfAn.pick = [];
    if (!needs.includes(poNeed)) poNeed = needs[0];
    const seg = poSeg(p), title = (k) => (rs.find((r) => r[0] === k) || [])[1] || (PO_NEEDS.find((x) => x[0] === k) || [])[1];
    const card = (o, i) => { const sg = PO_SEGS[i], id = poNeed + ":" + i, on = sfAn.pick.includes(id), best = sg[0] === seg;
      return '<div class="po-opt' + (best ? " best" : "") + (on ? " on" : "") + '">' + (best ? '<span class="po-best">ตรงกับกลุ่มลูกค้า</span>' : "") +
        '<div class="po-h"><b>' + sg[2] + " · " + sg[3] + '</b><span class="po-seg ' + sg[0] + '">' + sg[1] + "</span></div>" +
        '<p class="po-plan">' + esc(o.plan) + "</p><dl><dt>ความคุ้มครอง</dt><dd>" + esc(o.cover || "—") + "</dd><dt>ทุนประกัน</dt><dd>" + poMoney(o.sum) + "</dd><dt>เบี้ยโดยประมาณ</dt><dd><b>" + poMoney(o.prem) + "</b> บาท/ปี</dd></dl>" +
        '<button type="button" class="po-pick" data-sf="popick" data-v="' + id + '" aria-pressed="' + on + '"><span class="po-box" aria-hidden="true">' + (on ? "✓" : "") + "</span>เลือกไปนำเสนอ</button></div>"; };
    const n = sfAn.pick.length;
    return '<div class="po-sec" id="poSec"><p class="sf-qt">2. ทางเลือกผลิตภัณฑ์</p>' +
      '<p class="po-segl">กลุ่มลูกค้า: ' + (seg ? '<span class="po-seg ' + seg + '">' + poSegName(seg) + "</span> <small class=\"muted\">จากรายได้" + (knowVal(p, "famInc") ? "ครอบครัว " + esc(knowVal(p, "famInc")) : " " + esc(knowVal(p, "income"))) + " บาท/ปี</small>" : '<small class="muted">ยังไม่มีรายได้ครอบครัว · กรอกในส่วนที่ 2 ระบบจะบอกทางเลือกที่ตรงกลุ่มลูกค้า</small>') + "</p>" +
      (needs.length > 1 ? '<div class="pf-chips po-needs">' + needs.map((k) => '<button type="button" class="pf-chip" data-sf="poneed" data-v="' + k + '" aria-pressed="' + (k === poNeed) + '">' + esc(title(k)) + (sfAn.pick.some((x) => x.startsWith(k + ":")) ? " ✓" : "") + "</button>").join("") + "</div>" : "") +
      '<div class="po-grid">' + poOpts(poNeed).map(card).join("") + "</div>" +
      '<p class="po-note">ตัวเลขเป็นตัวอย่างประกอบการเปรียบเทียบ · เบี้ยจริงขึ้นกับอายุ เพศ และการพิจารณารับประกัน' + (n ? " · เลือกแล้ว " + n + " จาก " + PO_MAX + " แผน" : " · เลือกได้สูงสุด " + PO_MAX + " แผน") + "</p></div>";
  }
  // the picks as ขั้น 4 rows
  function poRows() {
    return (sfAn && sfAn.pick || []).map((id) => { const [k, i] = id.split(":"), o = poOpts(k)[+i]; if (!o) return null;
      const items = (sfPc(o.pcat) || {}).items || [];
      return { pcat: o.pcat, cat: "", plan: o.plan, own: !items.includes(o.plan), premium: o.prem ? String(o.prem) : "", sum: o.sum ? String(o.sum) : "", reply: "", from: "Option " + (+i + 1) + " · " + poSegName(PO_SEGS[+i][0]) }; }).filter(Boolean);
  }
  /* Admin · ทางเลือกผลิตภัณฑ์: the 3 options of each need (plan · cover · sum · premium) */
  let poEd = null;
  function vProdOpts() {
    if (!poEd || !PO_DEF[poEd.need]) poEd = { need: "health" };
    const k = poEd.need, os = poOpts(k), custom = !!((S.prodOpts || {})[k]);
    const row = (o, i) => '<fieldset class="po-ed"><legend>' + PO_SEGS[i][2] + ' · <span class="po-seg ' + PO_SEGS[i][0] + '">' + PO_SEGS[i][1] + "</span></legend>" +
      '<div class="form-grid"><div class="field full"><label for="po_plan' + i + '">แบบประกัน</label><input id="po_plan' + i + '" data-po="plan" data-i="' + i + '" maxlength="120" value="' + esc(o.plan) + '"></div>' +
      '<div class="field full"><label for="po_cover' + i + '">ความคุ้มครอง (ข้อความสั้น)</label><input id="po_cover' + i + '" data-po="cover" data-i="' + i + '" maxlength="80" value="' + esc(o.cover || "") + '"></div>' +
      '<div class="field"><label for="po_sum' + i + '">ทุนประกัน (บาท)</label><input id="po_sum' + i + '" data-po="sum" data-i="' + i + '" inputmode="numeric" value="' + (+o.sum || "") + '"></div>' +
      '<div class="field"><label for="po_prem' + i + '">เบี้ยโดยประมาณต่อปี (บาท)</label><input id="po_prem' + i + '" data-po="prem" data-i="' + i + '" inputmode="numeric" value="' + (+o.prem || "") + '"></div></div></fieldset>';
    return head() + '<div class="home po-admin"><section class="panel"><div class="panel-head"><div><h2>ทางเลือกผลิตภัณฑ์ตามกลุ่มลูกค้า</h2><span class="sub">ตัวแทนเห็นในขั้นวิเคราะห์ข้อมูล · Mass ไม่เกิน 500,000 · Upper Mass 500,001–3,000,000 · HNW มากกว่า 3,000,000 บาท/ปี (รายได้ครอบครัว)</span></div></div>' +
      '<div class="pf-chips po-needs">' + PO_NEEDS.map(([n, t]) => '<button type="button" class="pf-chip" data-poed="need" data-v="' + n + '" aria-pressed="' + (n === k) + '">' + t + "</button>").join("") + "</div>" +
      (custom ? "" : '<p class="po-note">ตอนนี้เป็นตัวเลขตัวอย่าง · แก้ให้ตรงกับแบบประกันและเบี้ยจริง แล้วกดบันทึก</p>') +
      os.map(row).join("") + '<div class="step-nav"><button class="btn" type="button" data-poed="reset"' + (custom ? "" : " disabled") + '>คืนค่าตัวอย่าง</button><button class="btn primary" type="button" data-poed="save">บันทึก</button></div></section></div>';
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-poed]"); if (!b || current !== "prodopts") return;
    const k = b.dataset.poed;
    if (k === "need") { poEd.need = b.dataset.v; return render(); }
    if (k === "reset") { if (S.prodOpts) delete S.prodOpts[poEd.need]; save(); render(); return toast("คืนค่าตัวอย่างแล้ว"); }
    if (k === "save") {
      const os = poOpts(poEd.need).map((o) => Object.assign({}, o)), num = (v) => +String(v || "").replace(/[^0-9]/g, "") || 0;
      document.querySelectorAll("[data-po]").forEach((el) => { const o = os[+el.dataset.i]; if (!o) return; const f = el.dataset.po; o[f] = f === "sum" || f === "prem" ? num(el.value) : el.value.trim(); });
      const bad = os.findIndex((o) => !o.plan); if (bad >= 0) { const el = $("#po_plan" + bad); if (el) el.focus(); return toast("กรอกชื่อแบบประกันให้ครบทั้ง 3 ทางเลือก"); }
      S.prodOpts = S.prodOpts || {}; S.prodOpts[poEd.need] = os; save(); render(); return toast("บันทึกทางเลือกผลิตภัณฑ์แล้ว");
    }
  });
