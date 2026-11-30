  /* ---------- "รู้จักผู้มุ่งหวังมากขึ้น": learned bit by bit, every field optional, never a condition for the sales path ---------- */
  const KNOW_OPT = {
    age: ["ต่ำกว่า 20 ปี", "20–40 ปี", "41–59 ปี", "60 ปีขึ้นไป"],
    marital: ["โสด", "สมรส", "หย่าร้าง", "หม้าย", "อื่น ๆ"], // V356 · + หย่าร้าง · หม้าย
    kids: ["ไม่มี", "1 คน", "2 คน", "มากกว่า 2 คน"],
    edu: ["ต่ำกว่าปริญญาตรี", "ปริญญาตรี", "สูงกว่าปริญญาตรี"],
    income: ["ไม่เกิน 300,000", "300,001–500,000", "500,001–1,000,000", "1,000,001–3,000,000", "3,000,001–5,000,000", "มากกว่า 5,000,000"], // V356 · the company's ranges
    hasLife: ["มี", "ไม่มี"],
    have: ["คุ้มครองชีวิต", "สะสมทรัพย์", "เพื่อการศึกษา", "เตรียมเกษียณ (บำนาญ)", "คุ้มครองอุบัติเหตุ", "คุ้มครองทุพพลภาพ", "คุ้มครองสุขภาพ", "คุ้มครองโรคร้าย"], // V356 · the company's 8 product groups (same as the offer form)
    title: ["นาย", "นาง", "นางสาว", "อื่น ๆ"],
    sex: ["ชาย", "หญิง"],
    moto: ["ใช้", "ไม่ใช้"]
  };
  KNOW_OPT.want = KNOW_OPT.have.concat(["อื่น ๆ"]); // V364 · สิ่งที่สนใจ: + "อื่น ๆ" with its box
  // V356 · words saved before V356 are read as today's (nothing stored is rewritten until the agent changes it)
  const CAT_OLD = { "คุ้มครองชีวิตแบบตลอดชีพ": "คุ้มครองชีวิต", "คุ้มครองอุบัติเหตุ (PA)": "คุ้มครองอุบัติเหตุ", "เพื่อการเกษียณ": "เตรียมเกษียณ (บำนาญ)" };
  const catNow = (a) => Array.from(new Set((a || []).map((x) => CAT_OLD[x] || x)));
  const INC_OLD = { "ต่ำกว่า 100,000": "ไม่เกิน 300,000", "100,000–300,000": "ไม่เกิน 300,000" }; // "300,001–600,000" · "มากกว่า 600,000" cross the new ranges: kept as they were, the agent picks again
  const FAM_REL = ["คู่สมรส", "บุตร", "บิดา", "มารดา", "พี่น้อง", "อื่น ๆ"];
  const famOf = (p) => (p.know && p.know.fam) || [];
  const memAge = (m) => m.dob ? ageFromDob(m.dob) : m.age === "" || m.age == null ? null : +m.age;
  // the prospect's age: from the birthday when there is one, otherwise the age typed in
  const ageOf = (p) => { const d = p.know && p.know.dob; const a = d ? ageFromDob(d) : null; return a != null ? a : p.age === "" || p.age == null ? null : +p.age; };
  // children: the family members marked บุตร; names saved before V356 have only "จำนวนบุตร"
  const kidsOf = (p) => { const n = famOf(p).filter((m) => m.rel === "บุตร").length; if (n) return n; const k = (p.know || {}).kids; return k === "ไม่มี" ? 0 : k === "1 คน" ? 1 : k === "2 คน" ? 2 : k === "มากกว่า 2 คน" ? 3 : null; };
  const OCC = {
    "พนักงานบริษัท / สำนักงาน": ["พนักงานออฟฟิศ", "ผู้จัดการ / หัวหน้างาน", "พนักงานขาย", "พนักงานธนาคาร / การเงิน", "อื่น ๆ"],
    "ข้าราชการ / รัฐวิสาหกิจ": ["ครู / อาจารย์", "ข้าราชการพลเรือน", "ทหาร / ตำรวจ", "พนักงานรัฐวิสาหกิจ", "อื่น ๆ"],
    "แพทย์ / พยาบาล / สาธารณสุข": ["แพทย์", "พยาบาล", "เภสัชกร", "เจ้าหน้าที่สาธารณสุข", "อื่น ๆ"],
    "ค้าขาย / ธุรกิจส่วนตัว": ["เจ้าของร้านค้า", "เจ้าของกิจการ", "ขายของออนไลน์", "แม่ค้า / พ่อค้าตลาด", "อื่น ๆ"],
    "ช่าง / แรงงาน / ขับรถ": ["ช่างเทคนิค / ช่างฝีมือ", "พนักงานโรงงาน", "ขับรถรับจ้าง / ส่งของ", "งานก่อสร้าง", "อื่น ๆ"],
    "เกษตรกร / ประมง": ["ทำนา / ทำสวน / ทำไร่", "เลี้ยงสัตว์", "ประมง", "อื่น ๆ"],
    "อาชีพอิสระ": ["ฟรีแลนซ์", "ติวเตอร์ / ครูพิเศษ", "ศิลปิน / นักออกแบบ", "อื่น ๆ"],
    "นักเรียน / นักศึกษา": ["นักเรียน", "นักศึกษา"],
    "แม่บ้าน / พ่อบ้าน / เกษียณ": ["แม่บ้าน / พ่อบ้าน", "เกษียณอายุ"]
  };
  const KNOW_LBL = { age: "ช่วงอายุ", marital: "สถานภาพ", kids: "จำนวนบุตร", edu: "การศึกษา", income: "รายได้ต่อปี (บาท)", hasLife: "มีกรมธรรม์ประกันชีวิตแล้วหรือยัง", have: "ความคุ้มครองที่มีอยู่", want: "สิ่งที่สนใจ", special: "เรื่องที่สนใจเป็นพิเศษ",
    title: "คำนำหน้าชื่อ", first: "ชื่อจริง", last: "นามสกุล", sex: "เพศ", dob: "วันเกิด", fam: "ครอบครัว", occGroup: "กลุ่มอาชีพ", occ: "อาชีพ", moto: "ขับขี่รถจักรยานยนต์", phone: "เบอร์โทรศัพท์", email: "อีเมล", prov: "จังหวัด" };
  const PROVINCES = "กรุงเทพมหานคร กระบี่ กาญจนบุรี กาฬสินธุ์ กำแพงเพชร ขอนแก่น จันทบุรี ฉะเชิงเทรา ชลบุรี ชัยนาท ชัยภูมิ ชุมพร เชียงราย เชียงใหม่ ตรัง ตราด ตาก นครนายก นครปฐม นครพนม นครราชสีมา นครศรีธรรมราช นครสวรรค์ นนทบุรี นราธิวาส น่าน บึงกาฬ บุรีรัมย์ ปทุมธานี ประจวบคีรีขันธ์ ปราจีนบุรี ปัตตานี พระนครศรีอยุธยา พะเยา พังงา พัทลุง พิจิตร พิษณุโลก เพชรบุรี เพชรบูรณ์ แพร่ ภูเก็ต มหาสารคาม มุกดาหาร แม่ฮ่องสอน ยโสธร ยะลา ร้อยเอ็ด ระนอง ระยอง ราชบุรี ลพบุรี ลำปาง ลำพูน เลย ศรีสะเกษ สกลนคร สงขลา สตูล สมุทรปราการ สมุทรสงคราม สมุทรสาคร สระแก้ว สระบุรี สิงห์บุรี สุโขทัย สุพรรณบุรี สุราษฎร์ธานี สุรินทร์ หนองคาย หนองบัวลำภู อ่างทอง อำนาจเจริญ อุดรธานี อุตรดิตถ์ อุทัยธานี อุบลราชธานี".split(" "); // V342 · 77 จังหวัด
  const KNOW_GROUPS = [
    // V202 · 1 ข้อมูลทั่วไป (the basics typed when the name was added live here) · 2 ความต้องการ · 3 ข้อมูลประกอบการวางแผน
    ["g1", "ข้อมูลทั่วไป", ["pname", "dob", "page", "phone", "email", "prov", "occGroup", "occ", "sex", "ptemp", "income", "fam"]], // V367 · การศึกษา left the form (answers already saved stay) // V356 · วันเกิด · ครอบครัว (สถานภาพ + สมาชิก) in place of สถานภาพ / จำนวนบุตร
    ["g2", "เข้าใจความต้องการ", ["hasLife", "have", "want", "head", "special"]], // V367 · ผู้อยู่ในอุปการะ and รายได้ครอบครัวต่อปี left the form (saved answers stay; ผู้อยู่ในอุปการะ already saved still counts in the analysis)
    ["g3", "ข้อมูลประกอบการวางแผน", ["pols", "finExp", "saving", "welfare"]] // V360 · รายได้ / หลักทรัพย์ต่อเดือน left the form (รายได้ต่อปี is in part 1); answers already saved stay and still count below
    // V201 · "ข้อมูลเตรียมเสนอขาย" removed from the page (data already saved stays in the record)
  ];
  const KNOW_ALL = KNOW_GROUPS.reduce((a, g) => a.concat(g[2]), []);
  const KNOW_MULTI = ["have", "want", "saving", "welfare"];
  const KN_2COL = ["income", "want", "finExp", "saving", "welfare"]; // V367 · these options sit in 2 equal columns
  // V202 · keys that live on the name itself (p.name, p.age, p.met, p.temp), shown inside "ข้อมูลทั่วไป"
  const P_KEYS = { pname: "name", page: "age", pmet: "met", ptemp: "temp" };
  Object.assign(KNOW_OPT, {
    ptemp: ["สนใจมาก", "สนใจ", "ยังไม่สนใจ"],
    sex: ["ชาย", "หญิง", "ไม่ระบุ"],
    deps: ["ไม่มี", "1–2 คน", "3–4 คน", "มากกว่า 4 คน"],
    head: ["ใช่", "ไม่ใช่"],
    famInc: KNOW_OPT.income, // V359 · รายได้ครอบครัวต่อปี: the same 6 ranges as รายได้ต่อปี · older monthly answers show as "ค่าเดิม" until picked again
    finInc: ["ต่ำกว่า 15,000", "15,000–30,000", "30,001–60,000", "60,001–100,000", "มากกว่า 100,000"],
    finExp: ["ต่ำกว่า 15,000", "15,000–30,000", "30,001–60,000", "มากกว่า 60,000"],
    saving: ["เงินฝาก", "กองทุนรวม", "หุ้น", "ทองคำ", "ประกันสะสมทรัพย์", "ยังไม่มี"],
    welfare: ["ประกันสังคม", "ประกันกลุ่มบริษัท", "กองทุนสำรองเลี้ยงชีพ", "กบข.", "อื่น ๆ"]
  });
  Object.assign(KNOW_LBL, { pname: "ชื่อ / ชื่อเล่น", page: "อายุ (ปี)", pmet: "แหล่งที่มา", ptemp: "ระดับความสนใจ", deps: "ผู้อยู่ในอุปการะ", head: "เป็นหัวหน้าครอบครัว / รายได้หลัก", famInc: "รายได้ครอบครัวต่อปี (บาท)",
    pols: "กรมธรรม์ที่มีอยู่", finInc: "รายได้ / หลักทรัพย์ต่อเดือน (บาท)", finExp: "รายจ่ายต่อเดือน (บาท)", saving: "แหล่งการออม", welfare: "สวัสดิการที่มีอยู่เดิม" });
  // V209 · "ความคุ้มครองที่มีอยู่" follows the answer to "มีประกันชีวิตไหม": no life policy → only other kinds, plus "ไม่มีเลย"
  const HAVE_LIFE = ["คุ้มครองชีวิต", "สะสมทรัพย์", "เพื่อการศึกษา", "เตรียมเกษียณ (บำนาญ)"], HAVE_OTHER = ["คุ้มครองอุบัติเหตุ", "คุ้มครองทุพพลภาพ", "คุ้มครองสุขภาพ", "คุ้มครองโรคร้าย", "ไม่มีเลย"];
  // V326 · "กรมธรรม์ที่มีอยู่": company · plan name · kind (6 kinds) · sum insured · premium per year, every box optional. Kinds saved before V326 are read as the new ones.
  const POL_OLD = { "ประกันชีวิต": "ชีวิต", "ประกันสุขภาพ": "สุขภาพ", "ประกันอุบัติเหตุ": "อุบัติเหตุ", "ประกันโรคร้ายแรง": "โรคร้ายแรง" };
  const polT = (x) => POL_OLD[x.type] || x.type || "";
  const POL_HAVE = { "ชีวิต": "คุ้มครองชีวิต", "สุขภาพ": "คุ้มครองสุขภาพ", "อุบัติเหตุ": "คุ้มครองอุบัติเหตุ", "โรคร้ายแรง": "คุ้มครองโรคร้าย", "สะสมทรัพย์": "สะสมทรัพย์", "บำนาญ": "เตรียมเกษียณ (บำนาญ)", "Unit Linked": "คุ้มครองชีวิต" };
  const TEMP_BY_LBL = { "สนใจมาก": "hot", "สนใจ": "warm", "ยังไม่สนใจ": "cold" };
  const knowOf = (p) => p.know || (p.know = {});
  const ageFromDob = (dob) => { if (!dob) return null; const b = parse(dob); let a = TODAY.getFullYear() - b.getFullYear(); if (TODAY.getMonth() < b.getMonth() || (TODAY.getMonth() === b.getMonth() && TODAY.getDate() < b.getDate())) a--; return a >= 0 && a < 120 ? a : null; };
  const ageRange = (a) => a == null || a === "" ? "" : a < 20 ? KNOW_OPT.age[0] : a <= 40 ? KNOW_OPT.age[1] : a < 60 ? KNOW_OPT.age[2] : KNOW_OPT.age[3];
  const INT_MAP = { "ค่ารักษาพยาบาล": "คุ้มครองสุขภาพ", "คุ้มครองครอบครัว": "คุ้มครองชีวิต", "ออมเงิน": "สะสมทรัพย์", "เกษียณ": "เตรียมเกษียณ (บำนาญ)", "อุบัติเหตุ": "คุ้มครองอุบัติเหตุ", "การศึกษาบุตร": "เพื่อการศึกษา" };
  // what is already known elsewhere in AAM is shown here too, so nothing is typed twice
  function knowVal(p, k) {
    if (k === "page") { const a = ageOf(p); return a == null ? "" : String(a); } // V356 · from the birthday when there is one
    if (P_KEYS[k]) { const v = p[P_KEYS[k]]; return k === "ptemp" ? TEMPS[v] || "" : v == null ? "" : String(v); }
    const kn = knowOf(p);
    if (k === "fam") return kn.marital || famOf(p).length ? "1" : "";
    if (k === "income" && kn.income) return INC_OLD[kn.income] || kn.income;
    if ((k === "have" || k === "want") && Array.isArray(kn[k]) && kn[k].length) return catNow(kn[k]);
    if (k === "pols") return kn.pols || [];
    if (k === "occ" && !kn.occ && p.job) { const g = Object.keys(OCC).find((x) => OCC[x].includes(p.job)); if (g) return p.job; }
    if (k === "occGroup" && !kn.occGroup && p.job) { const g = Object.keys(OCC).find((x) => OCC[x].includes(p.job)); if (g) return g; }
    if (kn[k] != null && kn[k] !== "" && !(Array.isArray(kn[k]) && !kn[k].length)) return kn[k];
    const pr = p.profile || {};
    if (k === "age") return ageRange(ageFromDob(kn.dob) != null ? ageFromDob(kn.dob) : p.age === "" || p.age == null ? null : +p.age);
    if (k === "marital") return pr.family === "โสด" ? "โสด" : pr.family === "แต่งงาน ยังไม่มีลูก" ? "สมรส" : "";
    if (k === "kids") return pr.family === "แต่งงาน ยังไม่มีลูก" ? "ไม่มี" : "";
    if (k === "hasLife") return (pr.cover || []).includes("ประกันชีวิต") || (p.policies || []).length ? "มี" : (pr.cover || []).includes("ยังไม่มี") ? "ไม่มี" : "";
    if (k === "have") return (pr.cover || []).includes("ประกันสุขภาพ") ? ["คุ้มครองสุขภาพ"] : [];
    if (k === "want") return Array.from(new Set((pr.interests || []).map((x) => INT_MAP[x]).filter(Boolean)));
    return KNOW_MULTI.includes(k) ? [] : "";
  }
  const knowHas = (p, k) => { const v = knowVal(p, k); return Array.isArray(v) ? v.length > 0 : !!v; };
  const knowCount = (p, keys) => (keys || KNOW_ALL).filter((k) => knowHas(p, k)).length;
  let knowOpen = { id: null, g: {} }, knowSaved = { g: "", at: 0 };
  // V200 · "บันทึกแล้ว" next to the group that just changed, for a moment
  function knowFlash(k) {
    const gr = KNOW_GROUPS.find((x) => x[2].includes(k)); if (!gr) return;
    knowSaved = { g: gr[0], at: Date.now() };
    const el = document.querySelector('[data-kgc="' + gr[0] + '"]'); if (el) { el.className = "kn-saved"; el.textContent = "บันทึกแล้ว"; }
    clearTimeout(knowFlash.t); knowFlash.t = setTimeout(() => { knowSaved = { g: "", at: 0 }; const p = findP(personId); if (p) knowRefresh(p); }, 2500);
  }
  /* V356 · วันเกิด: วัน · เดือน · ปี พ.ศ. (three boxes, easy on a phone; the browser's own date box shows ค.ศ. on many phones) */
  const MON_TH = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
  let dobDraft = { id: null, d: "", m: "", y: "" }; // a birthday half chosen (not saved until day, month and year are all there)
  function dobSel(pre, iso, draft) {
    const [y, m, d] = iso ? iso.split("-") : [draft ? draft.y : "", draft ? draft.m : "", draft ? draft.d : ""], yNow = TODAY.getFullYear();
    const sel = (part, lbl, opts) => '<select class="dob-' + part + '" ' + (pre === "kdob" ? 'data-kdob="' + part + '"' : 'name="f' + part + '"') + ' aria-label="' + lbl + '"><option value="">' + lbl + "</option>" + opts + "</select>";
    return '<div class="dob-row" role="group" aria-labelledby="kn_dob_l">' +
      sel("d", "วัน", Array.from({ length: 31 }, (_, i) => '<option value="' + pad(i + 1) + '"' + (+d === i + 1 ? " selected" : "") + ">" + (i + 1) + "</option>").join("")) +
      sel("m", "เดือน", MON_TH.map((t, i) => '<option value="' + pad(i + 1) + '"' + (+m === i + 1 ? " selected" : "") + ">" + t + "</option>").join("")) +
      sel("y", "ปี พ.ศ.", Array.from({ length: 101 }, (_, i) => yNow - i).map((v) => '<option value="' + v + '"' + (+y === v ? " selected" : "") + ">" + (v + 543) + "</option>").join("")) + "</div>";
  }
  // a real date (31 ก.พ. is not), not in the future
  const dobIso = (d, m, y) => { if (!d || !m || !y) return ""; const dt = new Date(+y, +m - 1, +d); return dt.getMonth() === +m - 1 && dt <= TODAY ? y + "-" + m + "-" + d : null; };
  // V356 · ครอบครัว: สถานภาพ + สมาชิกครอบครัว (ชื่อ · ความสัมพันธ์ · เพศ · วันเกิด / อายุ) — nothing else is kept about them
  function famField(p) {
    const kn = knowOf(p), ms = famOf(p), v = knowVal(p, "marital"), lock = masked(p);
    const chip = (x) => '<button type="button" class="pf-chip" data-kn="marital" data-v="' + esc(x) + '" aria-pressed="' + (v === x) + '">' + x + "</button>";
    const kids = kidsOf(p), old60 = ms.filter((m) => (m.rel === "บิดา" || m.rel === "มารดา") && memAge(m) >= 60).length;
    return '<div class="kn-f kn-fam"><span class="lbl kn-famh">' + famIco + "ครอบครัว</span>" +
      '<span class="lbl">สถานภาพ</span><div class="pf-chips">' + KNOW_OPT.marital.map(chip).join("") + "</div>" + (isOth(v) ? knOthField(p, "marital", "สถานภาพ", "เช่น แยกกันอยู่") : "") +
      '<span class="lbl">สมาชิกครอบครัว <small class="muted">(ไม่บังคับ)</small></span>' +
      (ms.length ? '<div class="fam-list">' + ms.map((m) => { const a = memAge(m);
        return '<div class="fam-m"><span class="fam-av" aria-hidden="true">' + esc((m.rel || "?").slice(0, 1)) + '</span><div class="fam-t"><b>' + esc(m.name || "ไม่ระบุชื่อ") + " · " + esc(isOth(m.rel) && m.relOther ? m.relOther : m.rel) + "</b><span>" + [m.sex, a != null ? a + " ปี" : ""].filter(Boolean).join(" · ") + "</span></div>" +
          (lock ? "" : '<button type="button" class="btn sm ghost fam-ed" data-kfam="' + m.id + '" aria-label="แก้ไข ' + esc(m.name || m.rel) + '">' + ico("edit") + "</button>") + "</div>"; }).join("") + "</div>" : "") +
      (lock ? "" : '<button type="button" class="fam-add" data-kfam="new">' + ico("plus") + "เพิ่มสมาชิก</button>") +
      (kids != null || old60 ? '<div class="fam-sum">' + (kids != null ? '<span class="chip info">' + (kids ? "มีบุตร " + kids + " คน" : "ไม่มีบุตร") + "</span>" : "") + (old60 ? '<span class="chip info">ผู้สูงอายุในครอบครัว ' + old60 + "</span>" : "") + "</div>" : "") +
      (!famOf(p).length && kn.kids ? '<small class="muted">บันทึกไว้ก่อนหน้า: จำนวนบุตร ' + esc(kn.kids) + "</small>" : "") + "</div>";
  }
  const famIco = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c.5-3.5 2.6-5.5 5-5.5s4.5 2 5 5.5M13.5 20c.4-2.6 1.8-4 3.5-4s3.1 1.4 3.5 4"/></svg>';
  function dlgFam(p, id) {
    const ms = knowOf(p).fam || (knowOf(p).fam = []), m = ms.find((x) => x.id === id) || { rel: "", name: "", sex: "", dob: "", age: "" };
    const rad = (name, list, cur) => '<div class="mc-row">' + list.map((t) => '<label class="mchip"><input type="radio" name="' + name + '" value="' + esc(t) + '"' + (t === cur ? " checked" : "") + "><span>" + esc(t) + "</span></label>").join("") + "</div>";
    const a = memAge(m);
    openDialog(id ? "แก้ไขสมาชิกครอบครัว" : "เพิ่มสมาชิกครอบครัว", '<p class="dlg-sub">ของ ' + esc(pName(p)) + '</p><div class="form-grid fam-grid">' +
      '<fieldset class="full met-chips"><legend>ความสัมพันธ์</legend>' + rad("rel", FAM_REL, m.rel) + "</fieldset>" +
      '<div class="field full oth-f" id="famRelOth"' + (isOth(m.rel) ? "" : " hidden") + '><label for="famRelOther">ระบุความสัมพันธ์ <span class="req" aria-hidden="true">*</span></label><input id="famRelOther" name="relOther" maxlength="60" autocomplete="off" required data-label="ความสัมพันธ์" placeholder="เช่น หลาน · ป้า · ลูกบุญธรรม" value="' + esc(m.relOther || "") + '"></div>' + // V364
      fld("ชื่อ", "name", '<input value="' + esc(m.name) + '" maxlength="40" autocomplete="off" placeholder="ชื่อเล่นหรือชื่อจริง ไม่ต้องใส่นามสกุล">') +
      '<fieldset class="met-chips"><legend>เพศ</legend>' + rad("sex", ["ชาย", "หญิง"], m.sex) + "</fieldset>" +
      '<div class="field full"><span class="lbl" id="kn_dob_l">วันเกิด <small class="muted">(ไม่บังคับ)</small></span>' + dobSel("fam", m.dob) + "</div>" +
      '<div class="field"><label for="famAge">อายุ (ปี)</label><input id="famAge" name="age" type="number" inputmode="numeric" min="0" max="120" value="' + (a != null ? a : "") + '"' + (m.dob ? " readonly" : "") + '><small class="muted" id="famAgeHint">' + (m.dob ? "คำนวณจากวันเกิด" : "ไม่ทราบวันเกิด ใส่อายุเองได้") + "</small></div></div>",
      (d) => {
        const rel = d.rel || "", name = String(d.name || "").trim(), dob = dobIso(d.fd, d.fm, d.fy);
        if (!rel) { toast("เลือกความสัมพันธ์"); return false; }
        if (!name) { toast("ใส่ชื่อ"); const n = dlgForm.querySelector('[name="name"]'); if (n) n.focus(); return false; }
        if (dob === null) { toast("วันเกิดไม่ถูกต้อง"); return false; }
        if ((d.fd || d.fm || d.fy) && !dob) { toast("เลือก วัน เดือน และปีเกิด ให้ครบ หรือเว้นว่างทั้งหมด"); return false; }
        const age = dob ? ageFromDob(dob) : d.age === "" ? "" : Math.max(0, Math.min(120, +d.age));
        const rec = { id: m.id || "fm" + Date.now().toString(36), rel, name: name.slice(0, 40), sex: d.sex || "", dob: dob || "", age };
        if (isOth(rel)) rec.relOther = String(d.relOther || "").trim().slice(0, 60); // V364
        const i = ms.findIndex((x) => x.id === rec.id); if (i >= 0) ms[i] = rec; else ms.push(rec);
        knowOf(p).updated = todayISO; save(); setTimeout(() => { knowRedraw(p); knowFlash("fam"); }, 0); toast(i >= 0 ? "บันทึกการแก้ไขแล้ว" : "เพิ่ม " + name + " แล้ว"); },
      "บันทึก", id ? '<button class="btn danger-ghost" type="button" data-kfamdel="' + id + '">ลบสมาชิกคนนี้</button>' : "");
    dlgForm.classList.add("pol-dlg");
  }
  // V364 · "อื่น ๆ" opens its box in the member form
  document.addEventListener("change", (e) => {
    if (!e.target.closest || !e.target.closest(".fam-grid") || e.target.name !== "rel") return;
    const b = $("#famRelOth"); if (b) { b.hidden = !isOth(e.target.value); if (!b.hidden) { const i = $("#famRelOther"); if (i) i.focus(); } }
  });
  // the age follows the birthday while it is being chosen in the member form
  document.addEventListener("change", (e) => {
    if (!e.target.closest || !e.target.closest(".fam-grid") || !/^f[dmy]$/.test(e.target.name || "")) return;
    const f = dlgForm, g = (n) => (f.querySelector('[name="' + n + '"]') || {}).value || "", iso = dobIso(g("fd"), g("fm"), g("fy")), a = $("#famAge"), h = $("#famAgeHint");
    if (!a) return; if (iso) { a.value = ageFromDob(iso); a.readOnly = true; if (h) h.textContent = "คำนวณจากวันเกิด"; } else { a.readOnly = false; if (h) h.textContent = "ไม่ทราบวันเกิด ใส่อายุเองได้"; }
  });
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-kfam]"), dl = e.target.closest("[data-kfamdel]"), clr = e.target.closest("[data-kdobclr]"); if (!a && !dl && !clr) return;
    const p = findP(personId); if (!p || masked(p)) return;
    if (clr) { const was = knowOf(p).dob; delete knowOf(p).dob; if (was && careOf(p).bday === was.slice(5)) careOf(p).bday = ""; dobDraft = { id: null, d: "", m: "", y: "" }; save(); knowRedraw(p); knowFlash("dob"); return; }
    if (a) return dlgFam(p, a.dataset.kfam === "new" ? null : a.dataset.kfam);
    // remove asks once more on the same page (no confirm box)
    if (dl.dataset.sure !== "1") { dl.dataset.sure = "1"; dl.textContent = "แตะอีกครั้งเพื่อยืนยันลบ"; return; }
    knowOf(p).fam = famOf(p).filter((x) => x.id !== dl.dataset.kfamdel); save(); dlg.close(); knowRedraw(p); toast("ลบสมาชิกแล้ว");
  });
  document.addEventListener("change", (e) => {
    const part = e.target.dataset && e.target.dataset.kdob; if (!part) return;
    const p = findP(personId); if (!p || masked(p)) return;
    const kn = knowOf(p), cur = kn.dob ? kn.dob.split("-") : null;
    if (dobDraft.id !== p.id) dobDraft = { id: p.id, y: cur ? cur[0] : "", m: cur ? cur[1] : "", d: cur ? cur[2] : "" };
    dobDraft[part] = e.target.value;
    const iso = dobIso(dobDraft.d, dobDraft.m, dobDraft.y);
    if (iso === null) { toast("วันเกิดไม่ถูกต้อง"); return; }
    if (iso) { kn.dob = iso; p.age = ageFromDob(iso); kn.updated = todayISO; careOf(p).bday = iso.slice(5); /* V358 · one birthday per person: the reminder (day and month) follows the full date */ save(); knowRedraw(p); knowFlash("dob"); }
    else if (kn.dob) { if (careOf(p).bday === kn.dob.slice(5)) careOf(p).bday = ""; delete kn.dob; save(); knowRedraw(p); }
  });
  function knowField(p, k) {
    if (k === "pname") return '<div class="kn-f field"><label for="kn_pname">' + KNOW_LBL[k] + '</label><input id="kn_pname" data-knt="pname" maxlength="40" autocomplete="off" value="' + esc(p.name) + '"></div>';
    if (k === "page") { const err = typeof sfKn !== "undefined" && sfKn && sfKn.ageErr && !(+p.age >= 1 && +p.age <= 99); // V330 · อายุ is required on the prospect data form
      const fromDob = knowOf(p).dob && ageFromDob(knowOf(p).dob) != null;
      if (fromDob) return '<div class="kn-f field"><label for="kn_page">' + KNOW_LBL[k] + '</label><div class="kn-agecalc" id="kn_page"><b>' + ageFromDob(knowOf(p).dob) + '</b><span>คำนวณจากวันเกิด</span></div></div>'; // V356
      return '<div class="kn-f field"><label for="kn_page">' + KNOW_LBL[k] + '</label><input id="kn_page" data-knt="page" type="number" inputmode="numeric" min="1" max="99" autocomplete="off" required aria-required="true"' + (err ? ' aria-invalid="true" aria-describedby="kn_page_err"' : "") + ' value="' + esc(p.age) + '">' + (err ? '<small class="sf-err" id="kn_page_err">กรอกอายุ (1–99 ปี) ก่อน จึงไปต่อได้</small>' : '<small class="muted">ไม่ทราบวันเกิด ใส่อายุเองได้</small>') + "</div>"; }
    if (k === "pmet") return '<div class="kn-f field"><label for="kn_pmet">' + KNOW_LBL[k] + '</label><select id="kn_pmet" data-kns="pmet"><option value="">ไม่ระบุ</option>' + MET.map((m) => "<option" + (m === p.met ? " selected" : "") + ">" + m + "</option>").join("") + "</select>" + (isOth(p.met) ? "</div>" + knOthField(p, "pmet", "ช่องทางที่รู้จัก", "เช่น เพื่อนบ้าน") : "</div>"); // V364
    if (k === "pols") return polsField(p);
    if (k === "have") {
      const hl = knowVal(p, "hasLife"); if (!hl) return "";
      const v = knowVal(p, "have"), base = hl === "ไม่มี" ? HAVE_OTHER : KNOW_OPT.have, opts = base.concat(v.filter((x) => !base.includes(x)));
      return '<div class="kn-f"><span class="lbl">' + (hl === "ไม่มี" ? "มีประกันประเภทอื่นไหม" : KNOW_LBL.have) + '</span> <small class="muted">เลือกได้หลายข้อ</small><div class="pf-chips">' + opts.map((x) => '<button type="button" class="pf-chip" data-kn="have" data-v="' + esc(x) + '" aria-pressed="' + v.includes(x) + '">' + x + "</button>").join("") + "</div></div>";
    }
    const v = knowVal(p, k), lbl = '<span class="lbl">' + KNOW_LBL[k] + "</span>";
    const chip = (x, on) => '<button type="button" class="pf-chip" data-kn="' + k + '" data-v="' + esc(x) + '" aria-pressed="' + on + '">' + x + "</button>";
    if (KNOW_OPT[k]) { const old = (KNOW_MULTI.includes(k) ? v : [v]).filter((x) => x && !KNOW_OPT[k].includes(x)); // V356 · a value saved before the options changed stays visible
      return '<div class="kn-f' + (KN_2COL.includes(k) ? " kn-2c" + (k === "income" || k === "finExp" ? " kn-num" : "") : "") + '">' + lbl + (KNOW_MULTI.includes(k) ? ' <small class="muted">เลือกได้หลายข้อ</small>' : "") + '<div class="pf-chips">' + KNOW_OPT[k].map((x) => chip(x, KNOW_MULTI.includes(k) ? v.includes(x) : v === x)).join("") + old.map((x) => chip(x, true).replace("</button>", ' <small class="kn-oldv">ค่าเดิม</small></button>')).join("") + "</div>" + (old.length && k === "income" ? '<small class="muted">ช่วงรายได้เปลี่ยนแล้ว · แตะช่วงใหม่ที่ตรงที่สุด</small>' : "") + (KNOW_OPT[k].some(isOth) && knOthOn(v) ? knOthField(p, k, KNOW_LBL[k] || "", "พิมพ์รายละเอียด") : "") + "</div>"; }
    if (k === "special") return '<div class="kn-f field"><label for="kn_special">บันทึกเพิ่มเติม</label><textarea id="kn_special" data-knt="special" rows="2" placeholder="เช่น อยากมีเงินก้อนให้ลูกเรียนต่อ">' + esc(v) + '</textarea><small class="muted kn-warn">ไม่ต้องบันทึกข้อมูลสุขภาพหรือโรคประจำตัว</small></div>';
    if (k === "prov") return '<div class="kn-f field"><label for="kn_prov">' + KNOW_LBL[k] + '</label><select id="kn_prov" data-kns="prov"><option value="">เลือกจังหวัด</option>' + PROVINCES.map((o) => "<option" + (o === v ? " selected" : "") + ">" + o + "</option>").join("") + "</select></div>";
    if (k === "occGroup") return '<div class="kn-f field"><label for="kn_occGroup">' + KNOW_LBL[k] + '</label><select id="kn_occGroup" data-kns="occGroup"><option value="">เลือกกลุ่มอาชีพ</option>' + Object.keys(OCC).map((g) => "<option" + (g === v ? " selected" : "") + ">" + g + "</option>").join("") + "</select></div>";
    if (k === "occ") { const g = knowVal(p, "occGroup"), list = OCC[g] || [];
      return '<div class="kn-f field"><label for="kn_occ">' + KNOW_LBL[k] + '</label><select id="kn_occ" data-kns="occ"' + (g ? "" : " disabled") + '><option value="">' + (g ? "เลือกอาชีพ" : "เลือกกลุ่มอาชีพก่อน") + "</option>" + list.map((o) => "<option" + (o === v ? " selected" : "") + ">" + o + "</option>").join("") + "</select>" + (p.job && !v ? '<small class="muted">ที่บันทึกไว้: ' + esc(p.job) + "</small>" : "") + (isOth(v) ? knOthField(p, "occ", "อาชีพ", "เช่น นักบัญชีอิสระ") : "") + "</div>"; } // V364
    if (k === "title") return '<div class="kn-f field"><label for="kn_title">' + KNOW_LBL[k] + '</label><select id="kn_title" data-kns="title"><option value="">เลือก</option>' + KNOW_OPT.title.map((o) => "<option" + (o === v ? " selected" : "") + ">" + o + "</option>").join("") + "</select></div>" + (isOth(v) ? knOthField(p, "title", "คำนำหน้า", "เช่น ดร. · ว่าที่ ร.ต.") : ""); // V364
    if (k === "dob") return '<div class="kn-f field kn-dobf"><span class="lbl" id="kn_dob_l">' + KNOW_LBL[k] + ' <small class="muted">(ไม่บังคับ)</small></span>' + dobSel("kdob", knowOf(p).dob, dobDraft.id === p.id ? dobDraft : null) +
      '<small class="muted">ใส่วันเกิดแล้ว ระบบคำนวณอายุให้เอง' + (knowOf(p).dob ? ' · <button type="button" class="linkbtn" data-kdobclr="1">ล้างวันเกิด</button>' : "") + "</small></div>"; // V356 · วัน / เดือน / ปี พ.ศ.
    if (k === "fam") return famField(p);
    if (k === "phone") { const kn = knowOf(p);
      return '<div class="kn-f field"><label for="kn_phone">' + KNOW_LBL[k] + '</label><input id="kn_phone" data-knt="phone" type="tel" inputmode="tel" autocomplete="off" placeholder="เช่น 081 234 5678" value="' + esc(v) + '">' +
        '<small class="kn-pn' + (kn.pnAt && kn.pnTo === phoneDigits(v) ? " ok" : "") + '" id="kn_pn">' + pnText(kn, v) + "</small></div>"; }
    if (k === "email") { const kn = knowOf(p);
      return '<div class="kn-f field"><label for="kn_email">' + KNOW_LBL[k] + '</label><input id="kn_email" data-knt="email" type="email" inputmode="email" autocapitalize="off" autocomplete="off" placeholder="เช่น name@email.com" value="' + esc(v) + '">' +
        '<small class="kn-pn' + (kn.pmAt && kn.pmTo === emailKey(v) ? " ok" : "") + '" id="kn_pm">' + pnMailText(kn, v) + "</small></div>"; } // V367
    const type = k === "phone" ? 'type="tel" inputmode="tel" placeholder="เช่น 081 234 5678"' : k === "email" ? 'type="email" inputmode="email" autocapitalize="off" placeholder="เช่น name@email.com"' : 'type="text"';
    return '<div class="kn-f field"><label for="kn_' + k + '">' + KNOW_LBL[k] + '</label><input id="kn_' + k + '" data-knt="' + k + '" ' + type + ' autocomplete="off" value="' + esc(v) + '"></div>';
  }
  // V202 · policies the customer already holds (one card each; add / edit / delete in a small form)
  const POL_TYPES = ["ชีวิต", "สุขภาพ", "โรคร้ายแรง", "อุบัติเหตุ", "สะสมทรัพย์", "Unit Linked"];
  // V210 · each policy is a card: kind / company / plan on top, then sum · premium · dates; "แก้ไข" top-right
  const polBaht = (x) => (+x ? (+x).toLocaleString("th-TH") + " บาท" : "—");
  function polsField(p) {
    const ps = knowVal(p, "pols"), kv = (l, v) => '<div class="pc-kv"><span>' + l + "</span><b>" + v + "</b></div>";
    return '<div class="kn-f"><div class="kn-pol-h"><span class="lbl">กรมธรรม์ที่มีอยู่</span>' + (masked(p) ? "" : '<button class="btn sm" type="button" data-kpol="new">' + ico("plus") + "เพิ่มกรมธรรม์</button>") + "</div>" +
      (ps.length ? '<div class="pc-list">' + ps.map((x) => '<div class="pc-card"><div class="pc-top"><div class="pc-h"><b>' + esc(x.co || "ไม่ระบุบริษัท") + "</b><span>" + esc(x.plan || "ไม่ระบุแบบประกัน") + "</span></div>" +
        (masked(p) ? "" : '<button class="btn sm ghost pc-edit" type="button" data-kpol="' + x.id + '">' + ico("edit") + "แก้ไข</button>") + "</div>" +
        '<div class="pc-grid pc-three">' + kv("ประเภทประกัน", esc(polT(x)) || "—") + kv("ทุนประกัน", polBaht(x.sum)) + kv("เบี้ยประกัน", +x.prem ? polBaht(x.prem) + "/ปี" : "—") + "</div></div>").join("") + "</div>"
        : '<p class="muted kn-empty">ยังไม่มีข้อมูลกรมธรรม์</p>') + "</div>";
  }
  function dlgPol(p, id) {
    const ps = knowOf(p).pols || (knowOf(p).pols = []), x = ps.find((y) => y.id === id) || { type: "", plan: "", co: "", sum: "", prem: "", from: "", to: "" };
    const money = (name, label, unit, v) => '<div class="field"><label for="f-' + name + '">' + label + '</label><div class="pf-money"><input id="f-' + name + '" name="' + name + '" type="text" inputmode="numeric" autocomplete="off" data-money value="' + (+v ? (+v).toLocaleString("th-TH") : "") + '"><span>' + unit + "</span></div></div>";
    const cur = polT(x);
    openDialog(id ? "แก้ไขกรมธรรม์ที่มีอยู่" : "เพิ่มกรมธรรม์ที่มีอยู่", '<p class="dlg-sub">ทุกช่องไม่บังคับ · กรอกเท่าที่ทราบ</p><div class="form-grid pol-grid">' +
      fld("ชื่อบริษัทประกัน", "co", '<input value="' + esc(x.co) + '" maxlength="60" autocomplete="off">') + fld("ชื่อแบบประกัน", "plan", '<input value="' + esc(x.plan) + '" maxlength="60" placeholder="ระบุชื่อผลิตภัณฑ์" autocomplete="off">') +
      '<fieldset class="full met-chips"><legend>ประเภทประกัน <small>(แตะซ้ำเพื่อยกเลิก)</small></legend><div class="mc-row">' + POL_TYPES.concat(cur && !POL_TYPES.includes(cur) ? [cur] : []).map((t) => '<label class="mchip"><input type="radio" name="type" value="' + esc(t) + '"' + (t === cur ? " checked" : "") + "><span>" + esc(t) + "</span></label>").join("") + "</div></fieldset>" +
      money("sum", "ทุนประกัน", "บาท", x.sum) + money("prem", "เบี้ยประกัน", "บาท/ปี", x.prem) + "</div>",
      (d) => { const num = (v) => +String(v || "").replace(/[^0-9]/g, "") || "", txt = (v) => String(v || "").trim();
        const rec = { id: x.id || "pol" + Date.now().toString(36), type: d.type || "", plan: txt(d.plan), co: txt(d.co), sum: num(d.sum), prem: num(d.prem), from: x.from || "", to: x.to || "" };
        if (!rec.type && !rec.plan && !rec.co && !rec.sum && !rec.prem) { toast("กรอกอย่างน้อย 1 ช่อง"); return false; }
        const i = ps.findIndex((y) => y.id === rec.id); if (i >= 0) ps[i] = rec; else ps.push(rec); knowOf(p).updated = todayISO;
        const kn = knowOf(p), hv = POL_HAVE[rec.type];
        if (rec.type) { if (HAVE_LIFE.includes(hv) || rec.type === "ชีวิต" || rec.type === "Unit Linked") kn.hasLife = "มี"; else if (!kn.hasLife) kn.hasLife = "ไม่มี"; }
        if (hv) { const have = knowVal(p, "have").filter((y) => y !== "ไม่มีเลย"); if (!have.includes(hv)) have.push(hv); kn.have = have; }
        save(); setTimeout(() => { knowRedraw(p); knowFlash("pols"); }, 0); toast(i >= 0 ? "บันทึกการแก้ไขแล้ว" : "เพิ่มกรมธรรม์แล้ว"); },
      "บันทึก", id ? '<button class="btn danger-ghost" type="button" data-kpoldel="' + id + '">ลบ</button>' : "");
    dlgForm.classList.add("pol-dlg");
  }
  // V202 · ผลการแนะนำจากระบบ: fixed rules over what was filled in; worked out each time, never stored
  const REC_ICO = {
    edu: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/><path d="M22 9v6"/>',
    fam: '<circle cx="9" cy="7.5" r="3"/><circle cx="17" cy="9" r="2.3"/><path d="M3.5 19c0-3.2 2.5-5.5 5.5-5.5s5.5 2.3 5.5 5.5"/><path d="M15 14.2c.6-.2 1.3-.3 2-.3 2.5 0 4 1.8 4 4.6"/>',
    health: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M12 9.5v5M9.5 12h5"/>',
    retire: '<path d="M4 18h16"/><path d="M7 18a5 5 0 0 1 10 0"/><path d="M12 6v2M5.6 9.6l1.4 1.4M18.4 9.6 17 11M3 14h2M19 14h2"/>',
    tax: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    acc: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M12 8v5M12 16v.5"/>',
    save: '<path d="M4 11c0-3.3 3.6-6 8-6s8 2.7 8 6-3.6 6-8 6H8l-3 2v-3.5C4.4 14.5 4 12.8 4 11z"/><path d="M12 8.5v5M10 10h3a1.2 1.2 0 0 1 0 2.4h-2"/>'
  };
  function recList(p) {
    const v = (k) => knowVal(p, k), has = (k, x) => (v(k) || []).includes(x), pols = v("pols"), pt = (t) => pols.some((x) => polT(x) === t);
    const age = ageOf(p) || null, out = [];
    const lifeCover = v("hasLife") === "มี" || (pt("ชีวิต") || pt("Unit Linked")) || has("have", "คุ้มครองชีวิต");
    // V356 · the family members count too: children (บุตร), a spouse who depends on this income, parents of 60 and over
    const fam = famOf(p), nKids = kidsOf(p) || 0, kids = nKids > 0, spouse = fam.some((m) => m.rel === "คู่สมรส"), deps = v("deps") && v("deps") !== "ไม่มี", head = v("head") === "ใช่";
    if ((kids || deps || head || spouse) && !lifeCover) out.push(["fam", "คุ้มครองรายได้ครอบครัว", [spouse ? "มีคู่สมรส" : "", kids ? "มีบุตร " + nKids + " คน" : "", deps ? "ผู้อยู่ในอุปการะ " + v("deps") : "", head ? "เป็นรายได้หลัก" : "", "ยังไม่มีประกันชีวิต"].filter(Boolean).join(" · ")]);
    // V356 · เพื่อการศึกษา: children under 18, and how many years are left before university (18)
    const young = fam.filter((m) => m.rel === "บุตร" && memAge(m) != null && memAge(m) < 18).sort((a, b) => memAge(b) - memAge(a));
    if (young.length && !has("have", "เพื่อการศึกษา")) out.push(["edu", "เพื่อการศึกษา", young.slice(0, 3).map((m) => m.name + " " + memAge(m) + " ปี เหลือ " + (18 - memAge(m)) + " ปีก่อนเข้ามหาวิทยาลัย").join(" · ")]);
    const healthCover = pt("สุขภาพ") || has("have", "คุ้มครองสุขภาพ"), groupIns = has("welfare", "ประกันกลุ่มบริษัท");
    const hp = pols.find((x) => polT(x) === "สุขภาพ");
    if ((!healthCover && !groupIns && (v("welfare").length || v("hasLife") || v("have").length)) || (hp && +hp.sum && +hp.sum < 1000000 && !groupIns)) out.push(["health", "เพิ่มความคุ้มครองสุขภาพ", [hp ? "มีประกันสุขภาพ ทุน " + (+hp.sum).toLocaleString("th-TH") : "ยังไม่มีประกันสุขภาพ", has("welfare", "ประกันสังคม") && v("welfare").length === 1 ? "สวัสดิการมีแค่ประกันสังคม" : groupIns ? "" : "ไม่มีประกันกลุ่มบริษัท"].filter(Boolean).join(" · ")]);
    const pension = pt("บำนาญ") || has("have", "เตรียมเกษียณ (บำนาญ)"), elder = fam.filter((m) => (m.rel === "บิดา" || m.rel === "มารดา") && memAge(m) >= 60);
    if (age && age >= 35 && !pension && (v("saving").length || has("want", "เตรียมเกษียณ (บำนาญ)") || elder.length)) out.push(["retire", "เริ่มวางแผนเกษียณ", ["อายุ " + age, elder.length ? "ดูแล" + elder.map((m) => m.rel + " " + memAge(m) + " ปี").join(" · ") : "", v("saving").length ? "ออมใน" + v("saving").filter((x) => x !== "ยังไม่มี").join(" / ") || "ยังไม่มีการออม" : "", "ยังไม่มีประกันบำนาญ"].filter(Boolean).join(" · ")]);
    const hiInc = ["300,001–600,000", "มากกว่า 600,000", "300,001–500,000", "500,001–1,000,000", "1,000,001–3,000,000", "3,000,001–5,000,000", "มากกว่า 5,000,000"].includes(v("income")) || ["30,001–60,000", "60,001–100,000", "มากกว่า 100,000"].includes(v("finInc"));
    if (hiInc) out.push(["tax", "ใช้สิทธิ์ลดหย่อนภาษี", ["รายได้ " + (v("income") ? v("income") + " บาท/ปี" : v("finInc") + " บาท/เดือน"), TODAY.getMonth() >= 8 ? "ใกล้สิ้นปี" : ""].filter(Boolean).join(" · ")]);
    if ((v("occGroup") === "ช่าง / แรงงาน / ขับรถ" || v("moto") === "ใช้") && !pt("อุบัติเหตุ") && !has("have", "คุ้มครองอุบัติเหตุ")) out.push(["acc", "คุ้มครองอุบัติเหตุ", [v("occGroup") === "ช่าง / แรงงาน / ขับรถ" ? "อาชีพ" + (v("occ") || "ช่าง / แรงงาน / ขับรถ") : "ขับขี่รถจักรยานยนต์", "ยังไม่มีประกันอุบัติเหตุ"].join(" · ")]);
    lwRecs(p, out, age); // V364 · the 4 life accounts done with the prospect add their reason (and the account to grow comes first)
    if (has("saving", "ยังไม่มี") && (v("finInc") || v("income")) && v("finExp")) out.push(["save", "เริ่มออมอย่างสม่ำเสมอ", (v("income") ? "รายได้ " + v("income") + " บาท/ปี" : "รายได้ " + v("finInc") + " บาท/เดือน") + " · รายจ่าย " + v("finExp") + " บาท/เดือน · ยังไม่มีการออม"]);
    return out.sort((a, b) => (a[4] == null ? 99 : a[4]) - (b[4] == null ? 99 : b[4])).slice(0, 5);
  }
  // V364 · กายฟิต low → health · เงินพร้อม low → saving (under 35) or retirement · ความสัมพันธ์ดี / ใจสมดุล low → family income cover
  // an account counts as low under 3 (เริ่มรั่วไหล or lower), or under 6 when it is the one to grow first; x[3] marks the reason as from the survey, x[4] its score (lowest first)
  function lwRecs(p, out, age) {
    const sc = p.lws && p.lws.sc; if (!sc) return;
    const grow = p.lws.level && p.lws.level !== "ชีวิตสมดุล" ? p.lws.low || [] : []; // the account(s) to grow first, when life is out of balance
    const add = (key, title, k) => { const v = sc[k]; if (v == null || (v >= 3 && !(grow.includes(k) && v < 6))) return;
      const why = lcAcc(k).t + " " + (v > 0 ? "+" + v : v < 0 ? "−" + Math.abs(v) : "0") + " (" + lcLevel(v)[0] + ")", ex = out.find((x) => x[0] === key);
      if (ex) { ex[2] = why + (ex[2] ? " · " + ex[2] : ""); ex[3] = true; ex[4] = Math.min(ex[4] == null ? 99 : ex[4], v); } else out.push([key, title, why, true, v]); };
    add("health", "เพิ่มความคุ้มครองสุขภาพ", "body");
    if (age && age < 35) add("save", "เริ่มออมอย่างสม่ำเสมอ", "money"); else add("retire", "เริ่มวางแผนเกษียณ", "money");
    const rel = ["bond", "mind"].filter((k) => sc[k] != null).sort((a, b) => sc[a] - sc[b])[0]; if (rel) add("fam", "คุ้มครองรายได้ครอบครัว", rel);
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-kpol]"), dl = e.target.closest("[data-kpoldel]"); if (!a && !dl) return;
    const p = findP(personId); if (!p || masked(p)) return;
    if (a) return dlgPol(p, a.dataset.kpol === "new" ? null : a.dataset.kpol);
    const ps = knowOf(p).pols || []; knowOf(p).pols = ps.filter((x) => x.id !== dl.dataset.kpoldel); save(); dlg.close(); knowRedraw(p); toast("ลบกรมธรรม์แล้ว");
  });
  // V244 · "ผลการแนะนำจากระบบ": a small card on the prospect page; the suggestions open on their own full page (worked out each time, never stored)
  const KN_CHEV = '<svg class="kn-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const REC_BULB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>';
  function recCard(p) {
    const n = recList(p).length;
    return '<div class="rc-card"><div class="rc-h"><span class="rc-ic">' + REC_BULB + '</span><div><b>ผลการแนะนำจากระบบ</b><span class="muted">ระบบช่วยวิเคราะห์จากความต้องการและข้อมูลประกอบการวางแผนล่าสุด</span>' + (n ? '<span class="rc-cnt">พบ ' + n + " เรื่องที่ควรคุย</span>" : "") + "</div></div>" +
      '<button class="btn primary rc-btn" type="button" data-recopen="1"' + (n ? "" : " disabled") + ">ดูผลการแนะนำ" + (n ? " ›" : "") + "</button></div>";
  }
  function recPage(p) {
    const rs = recList(p);
    return '<section class="panel"><div class="panel-head"><div><div class="sec-tag">จากข้อมูลล่าสุด · ' + thDate(todayISO, { day: "numeric", month: "short", year: "numeric" }) + '</div><h2>ผลการแนะนำจากระบบ</h2><p class="muted rcp-sum">' + (rs.length ? "พบ " + rs.length + " เรื่องที่ควรคุย" : "ข้อมูลยังไม่พอให้ระบบแนะนำ") + "</p></div></div>" +
      (rs.length ? '<div class="kn-recs">' + rs.map(([i, t, d]) => '<div class="kn-r"><span class="kn-ri" aria-hidden="true"><svg viewBox="0 0 24 24">' + REC_ICO[i] + '</svg></span><div><b>' + t + '</b><span class="muted">' + esc(d) + "</span></div></div>").join("") + "</div>" : "") + "</section>" +
      // V274 · never a dead end: the next step of the sales path, or back to the customer's data
      nowCard(p) + '<div class="rcp-back"><button class="btn" type="button" data-pp="recBack">‹ ย้อนกลับ</button></div>'; // V287 · the same "ตอนนี้" card as the person page
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-recopen]"); if (!b || b.disabled) return;
    const p = findP(personId); if (!p || !recList(p).length) return;
    personRec = true; personRecY = window.scrollY; render(); window.scrollTo(0, 0);
  });
  // V284 test · the customer details card is folded unless it is the analysis step (where it is needed); opening it once keeps it open for that person
  function knowCard(p) {
    if (knowOpen.id !== p.id) knowOpen = { id: p.id, g: {} };
    const n = knowCount(p), total = KNOW_ALL.length;
    return '<section class="panel know" id="knowSec"><div class="panel-head"><div><h2>รู้จักผู้มุ่งหวังมากขึ้น</h2></div><span class="chip ' + (n === total ? "ok" : n ? "info" : "plain") + ' kn-total" id="knN">' + n + "/" + total + " รายการ</span></div>" +
      '<div class="kn-prog"><div class="bar"><i id="knBar" style="width:' + Math.round(n * 100 / total) + '%"></i></div></div>' +
      KNOW_GROUPS.map(([g, t, keys]) => { const c = knowCount(p, keys), open = knowOpen.g[g] != null ? knowOpen.g[g] : false;
        const gi = KNOW_GROUPS.findIndex((x) => x[0] === g), nx = KNOW_GROUPS[gi + 1], saved = knowSaved.g === g && Date.now() - knowSaved.at < 2500;
        return '<details class="kn-g" data-kg="' + g + '"' + (open ? " open" : "") + '><summary><span class="kn-gt"><small>ส่วนที่ ' + (gi + 1) + "</small><b>" + t + "</b></span>" + '<span class="' + (saved ? "kn-saved" : "chip " + (c === keys.length ? "ok" : c ? "info" : "plain")) + '" data-kgc="' + g + '">' + (saved ? "บันทึกแล้ว" : c + "/" + keys.length) + "</span>" + KN_CHEV + "</summary>" +
          '<div class="kn-body">' + (g === "g1" ? '<div class="kn-grid">' + ["pname", "dob", "page", "phone", "email", "prov", "occGroup", "occ"].map((k) => knowField(p, k)).join("") + "</div>" + keys.filter((k) => !["pname", "dob", "page", "phone", "email", "prov", "occGroup", "occ"].includes(k)).map((k) => knowField(p, k)).join("") +
              '<div class="kn-f"><span class="lbl">ช่องทางติดต่อ</span>' + contactRow(p) + "</div>" +
              '<div class="kn-f field"><label for="kn_pnote">บันทึกเพิ่มเติม</label><textarea id="kn_pnote" data-knt="pnote" rows="2">' + esc(p.note || "") + '</textarea><small class="muted kn-warn">ไม่ต้องบันทึกข้อมูลสุขภาพหรือโรคประจำตัว</small></div>'
            : (g === "g3" ? '<p class="kn-tag">ไม่บังคับ · กรอกเท่าที่สะดวกให้ข้อมูล</p>' : "") + keys.map((k) => knowField(p, k)).join("")) +
          '<div class="kn-next">' + (nx ? '<button class="btn sm" type="button" data-kgnext="' + g + '">ถัดไป</button>' : "") + "</div></div></details>"; }).join("") +
      '<div class="kn-rec" id="knRec">' + recCard(p) + "</div>" +
      "</section>";
  }
  // after a change: update the counts in place, so typing is never interrupted
  function knowRefresh(p) {
    if (sfKnOn()) return sfKnCounts(p); // V324 · on the data form the name moves on with the button of part 3, not while typing
    const n = knowCount(p), total = KNOW_ALL.length;
    const nb = $("#knN"); if (nb) { nb.textContent = n + "/" + total + " รายการ"; nb.className = "chip " + (n === total ? "ok" : n ? "info" : "plain") + " kn-total"; } const bar = $("#knBar"); if (bar) bar.style.width = Math.round(n * 100 / total) + "%";
    KNOW_GROUPS.forEach(([g, , keys]) => { const c = knowCount(p, keys), el = document.querySelector('[data-kgc="' + g + '"]'); if (el) { el.textContent = c + "/" + keys.length; el.className = "chip " + (c === keys.length ? "ok" : c ? "info" : "plain"); } });
    const rc = $("#knRec"); if (rc) rc.innerHTML = recCard(p);
    stageByNeeds(p);
  }
  // a saved mobile number gets the company's privacy notice by SMS (simulated in the prototype)
  const phoneDigits = (v) => String(v || "").replace(/\D/g, "");
  const phoneOk = (v) => /^0[689]\d{8}$/.test(phoneDigits(v));
  const pnText = (kn, v) => kn.pnAt && kn.pnTo === phoneDigits(v) ? "ระบบส่ง Privacy Notice ทาง SMS ไปที่เบอร์นี้แล้ว เมื่อ " + thDate(kn.pnAt, { day: "numeric", month: "short", year: "numeric" }) : v && !phoneOk(v) ? "ใส่เบอร์มือถือ 10 หลัก เช่น 081 234 5678" : "เมื่อบันทึกเบอร์ ระบบจะส่ง Privacy Notice ทาง SMS ให้ผู้มุ่งหวังอัตโนมัติ";
  // V367 · a saved e-mail address gets the same notice by e-mail (simulated)
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || "").trim());
  const emailKey = (v) => String(v || "").trim().toLowerCase();
  const pnMailText = (kn, v) => kn.pmAt && kn.pmTo === emailKey(v) ? "ระบบส่ง Privacy Notice ทางอีเมลนี้แล้ว เมื่อ " + thDate(kn.pmAt, { day: "numeric", month: "short", year: "numeric" }) : v && !emailOk(v) ? "ใส่อีเมลให้ครบ เช่น name@email.com" : "เมื่อบันทึกอีเมล ระบบจะส่ง Privacy Notice ทางอีเมลให้ผู้มุ่งหวังอัตโนมัติ";
  function sendMailNotice(p) {
    const kn = knowOf(p), m = emailKey(kn.email);
    if (!emailOk(m) || (kn.pmAt && kn.pmTo === m)) return;
    kn.pmAt = todayISO; kn.pmTo = m;
    S.acts.push({ id: nid("a"), agentId: p.agentId, prospectId: p.id, kind: "notice", result: "ส่ง Privacy Notice ทางอีเมล " + m, date: todayISO });
    save(); toast("ส่ง Privacy Notice ทางอีเมลให้ " + pName(p) + " แล้ว");
    const el = $("#kn_pm"); if (el) { el.textContent = pnMailText(kn, kn.email); el.className = "kn-pn ok"; }
  }
  function sendNotice(p) {
    const kn = knowOf(p), d = phoneDigits(kn.phone);
    if (!phoneOk(d) || (kn.pnAt && kn.pnTo === d)) return;
    kn.pnAt = todayISO; kn.pnTo = d;
    S.acts.push({ id: nid("a"), agentId: p.agentId, prospectId: p.id, kind: "notice", result: "ส่ง Privacy Notice ทาง SMS ไปที่เบอร์ลงท้าย " + d.slice(-4), date: todayISO });
    save(); toast("ส่ง Privacy Notice ให้ " + pName(p) + " แล้ว");
    const el = $("#kn_pn"); if (el) { el.textContent = pnText(kn, kn.phone); el.className = "kn-pn ok"; }
  }
  function knowRedraw(p) { if (sfKnOn()) return sfKnDraw(p); const sec = $("#knowSec"); if (sec) sec.outerHTML = knowCard(p); stageByNeeds(p);
    if (current === "greet" && cfPage && cfPage.step === "needs" && cfPage.p.id === p.id) { const c = $("#cfPage"); if (c) c.innerHTML = cfHtml(cfPage); } }
  // V244 · 3 answers in "ส่วนที่ 2: เข้าใจความต้องการ" move a prospect to "วิเคราะห์ข้อมูล" by itself (the "ถัดไป" button only opens the next part)
  const NEEDS_MIN = 3;
  function stageByNeeds(p) {
    if (!p || masked(p) || p.listed || isEnded(p) || p.stage !== STG.PROSPECT || statusOf(p) !== "yes") return;
    if (knowCount(p, KNOW_GROUPS[1][2]) < NEEDS_MIN) return;
    setStage(p, STG.ANALYZE, "เข้าใจความต้องการแล้ว"); save();
    // update the header, the sales path and the outcome buttons in place, so typing is never interrupted
    const tmp = document.createElement("div");
    tmp.innerHTML = personHead(p, 'data-pp="back"', 'data-pp="hist"'); const h = $(".pp-head"), nh = tmp.querySelector(".pp-head"); if (h && nh) h.replaceWith(nh);
    tmp.innerHTML = pathCard(p, true); const pc = document.querySelector(".home.pp > section.panel"); if (pc && !pc.classList.contains("gt-panel") && tmp.firstElementChild) pc.replaceWith(tmp.firstElementChild);
    tmp.innerHTML = nowCard(p); const ob = $("#nowCard"); if (ob && tmp.firstElementChild) ob.replaceWith(tmp.firstElementChild);
    toast("บันทึกความต้องการแล้ว · " + pName(p) + " เข้าสู่ขั้นวิเคราะห์ข้อมูล");
  }
  function knowSet(p, k, v) {
    if (k === "pmet" && !isOth(v) && knowOf(p).oth) delete knowOf(p).oth.pmet; // V364
    if (P_KEYS[k]) { if (k === "ptemp") p.temp = TEMP_BY_LBL[v] || p.temp; else if (k === "pname") { if (String(v).trim()) p.name = String(v).trim(); } else if (k === "page") p.age = +v || ""; else p[P_KEYS[k]] = v; save(); return; }
    const kn = knowOf(p); kn[k] = v; if (k === "occGroup") kn.occ = ""; kn.updated = todayISO;
    if (kn.oth) { if (!knOthOn(v)) delete kn.oth[k]; if (k === "occGroup") delete kn.oth.occ; } // V364 · the words go with "อื่น ๆ"
    save(); }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-kn]"); if (!b) return;
    const p = findP(personId); if (!p || masked(p)) return;
    const k = b.dataset.kn, v = b.dataset.v;
    if (KNOW_MULTI.includes(k)) { let cur = knowVal(p, k).slice(); const i = cur.indexOf(v); i >= 0 ? cur.splice(i, 1) : cur.push(v);
      if (k === "have" && i < 0) cur = v === "ไม่มีเลย" ? ["ไม่มีเลย"] : cur.filter((x) => x !== "ไม่มีเลย");
      knowSet(p, k, cur); }
    else { knowSet(p, k, knowVal(p, k) === v ? "" : v);
      if (k === "hasLife") { const kn = knowOf(p), cur = knowVal(p, "have"); kn.have = knowVal(p, "hasLife") === "ไม่มี" ? cur.filter((x) => !HAVE_LIFE.includes(x)) : cur.filter((x) => x !== "ไม่มีเลย"); save(); } }
    knowRedraw(p); knowFlash(k);
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-kgnext]"); if (!b) return;
    const p = findP(personId); if (!p) return;
    const gi = KNOW_GROUPS.findIndex((x) => x[0] === b.dataset.kgnext), nx = KNOW_GROUPS[gi + 1];
    knowOpen.g[b.dataset.kgnext] = false; if (nx) knowOpen.g[nx[0]] = true;
    knowRedraw(p);
    if (nx) { const d = document.querySelector('[data-kg="' + nx[0] + '"]'), h = $("header.top"); if (d) window.scrollTo({ top: d.getBoundingClientRect().top + window.scrollY - (h ? h.getBoundingClientRect().bottom : 0) - 12, behavior: "smooth" }); }
    else scrollToConv();
  });
  let knowTimer = null;
  document.addEventListener("input", (e) => { // V364 · the words of "อื่น ๆ" on the prospect data form
    const k = e.target.dataset && e.target.dataset.knoth; if (!k) return;
    const p = findP(personId); if (!p || masked(p)) return;
    const kn = knowOf(p); kn.oth = kn.oth || {}; kn.oth[k] = e.target.value.trim().slice(0, 60);
    const w = e.target.closest(".oth-f"); if (w && kn.oth[k]) { w.classList.remove("bad"); const m = w.querySelector(".oth-err"); if (m) m.remove(); e.target.removeAttribute("aria-invalid"); }
    clearTimeout(knowTimer); knowTimer = setTimeout(() => { kn.updated = todayISO; save(); }, 400);
  });
  document.addEventListener("input", (e) => {
    const k = e.target.dataset && e.target.dataset.knt; if (!k) return;
    const p = findP(personId); if (!p || masked(p)) return;
    if (P_KEYS[k]) { knowSet(p, k, e.target.value); knowRefresh(p); knowFlash(k); return; }
    if (k === "pnote") { p.note = e.target.value; clearTimeout(knowTimer); knowTimer = setTimeout(save, 400); return; }
    knowOf(p)[k] = e.target.value.trim(); knowRefresh(p); knowFlash(k);
    if (k === "email") { const el = $("#kn_pm"); if (el) { el.textContent = pnMailText(knowOf(p), e.target.value); el.className = "kn-pn" + (knowOf(p).pmAt && knowOf(p).pmTo === emailKey(e.target.value) ? " ok" : ""); } }
    if (k === "phone") { const el = $("#kn_pn"); if (el) { el.textContent = pnText(knowOf(p), e.target.value); el.className = "kn-pn" + (knowOf(p).pnAt && knowOf(p).pnTo === phoneDigits(e.target.value) ? " ok" : ""); } }
    clearTimeout(knowTimer); knowTimer = setTimeout(() => { knowOf(p).updated = todayISO; save(); }, 400);
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "kn_email") { const p = findP(personId); if (p && !masked(p)) { knowOf(p).email = e.target.value.trim(); save(); sendMailNotice(p); } return; } // V367
    if (e.target.id === "kn_phone") { const p = findP(personId); if (p && !masked(p)) { knowOf(p).phone = e.target.value.trim(); save(); sendNotice(p); } return; }
    const k = e.target.dataset && e.target.dataset.kns; if (!k) return;
    const p = findP(personId); if (!p || masked(p)) return;
    knowSet(p, k, e.target.value); knowRedraw(p); knowFlash(k);
    if (k === "occGroup" && e.target.value) { const o = $("#kn_occ"); if (o) o.focus(); }
  });
  document.addEventListener("toggle", (e) => { const d = e.target; if (d.dataset && d.dataset.kg) knowOpen.g[d.dataset.kg] = d.open; }, true);
  // what would be handed to BLA Easy Click later on; nothing is sent in this prototype
  function blaPayload(p) {
    const v = (k) => knowVal(p, k);
    return { aamRef: p.id, title: v("title"), firstName: v("first"), lastName: v("last"), nickname: p.name, sex: v("sex"), birthDate: v("dob"), age: ageFromDob(v("dob")), ageRange: v("age"),
      occupationGroup: v("occGroup"), occupation: v("occ"), motorcycle: v("moto"), mobile: v("phone"), email: v("email"), province: v("prov"), annualIncome: v("income"), hasLifePolicy: v("hasLife"), existingCover: v("have"), interests: v("want"), note: v("special") };
  }
  function dlgBla(p) {
    if (!p || masked(p)) return;
    const d = blaPayload(p), row = (l, x) => '<div class="kn-row"><span>' + l + "</span><b>" + (x == null || x === "" || (Array.isArray(x) && !x.length) ? '<span class="muted">ยังไม่มีข้อมูล</span>' : esc(Array.isArray(x) ? x.join(", ") : String(x))) + "</b></div>";
    openDialog("เข้าสู่ Smart app", '<p class="dlg-sub">ตัวอย่างข้อมูลที่ AAM จะส่งต่อให้ Smart app ในอนาคต · ข้อมูลที่ยังไม่มีกรอกเพิ่มที่ Smart app ได้</p><div class="kn-rows">' +
      row("ชื่อ-นามสกุล", [d.title, d.firstName, d.lastName].filter(Boolean).join(" ")) + row("เพศ", d.sex) + row("วันเกิด", d.birthDate ? thDate(d.birthDate, { day: "numeric", month: "short", year: "numeric" }) + (d.age != null ? " (อายุ " + d.age + " ปี)" : "") : "") +
      row("อาชีพ", [d.occupationGroup, d.occupation].filter(Boolean).join(" · ")) + row("ขับขี่รถจักรยานยนต์", d.motorcycle) + row("เบอร์มือถือ", d.mobile) + row("อีเมล", d.email) + row("จังหวัด", d.province) + row("สิ่งที่สนใจ", d.interests) + "</div>" +
      '<div class="banner info" style="margin-top:12px">Prototype: ยังไม่ได้เชื่อมต่อระบบจริง · การส่งต่อข้อมูลรอ IT/Digital และข้อกำหนดด้านข้อมูลส่วนบุคคล</div>', (f) => { toast("จำลอง: เปิด Smart app แล้ว (ยังไม่ส่งข้อมูลจริง)"); }, "เปิด Smart app");
  }
  dlgForm.addEventListener("click", (e) => {
    const b = e.target.closest("[data-ct]"); if (!b || !ct) return;
    if (b.dataset.ct === "share" || b.dataset.ct === "back") { const i = $("#ctPhone"); if (i) ct.phone = i.value; }
    const k = b.dataset.ct, p = ct.p;
    // V138: each status is saved as soon as the agent confirms it; opening LINE or Contacts alone never counts
    const put = (flag, v) => { ct.t[flag] = v; ct.ask = null; p[flag] = v;
      const tk = S.tasks.find((t) => t.kind === "collect" && t.prospectId === p.id && t.status !== "done"); if (v && tk) { tk.status = "done"; tk.result = "เพิ่มช่องทางติดต่อแล้ว"; tk.doneDate = todayISO; }
      if (v) readyToday(p); save(); ctShow("pick"); };
    if (k === "goLine") { ctLink("https://line.me/R/nv/addFriends"); ct.ask = "cLine"; return ctShow("pick"); }
    if (k === "goPhone") { saveVcard(p); ct.ask = "cSaved"; return ctShow("pick"); }
    if (k.startsWith("yes:")) { put(k.slice(4), true); return toast((k.slice(4) === "cLine" ? "แอด LINE " + pName(p) + " แล้ว" : "เบอร์ของ " + pName(p) + " อยู่ในมือถือคุณแล้ว") + (p.created === todayISO && p.listed ? " · อยู่ในภารกิจ “ติดต่อ” วันนี้แล้ว" : "")); }
    if (k.startsWith("no:")) { ct.ask = null; return ctShow("pick"); }
    if (k.startsWith("undo:")) return put(k.slice(5), false);
    if (k === "finish") { save(); dlg.close(); render(); if (hasContact(p)) toast("เพิ่มช่องทางติดต่อของ " + pName(p) + " แล้ว"); return; }
    if (k === "phone" || k === "line" || k === "share") { ct.editMine = false; return ctShow(k); }
    if (k === "back") { ct.editMine = false; return ctShow("pick"); }
    if (k === "editMine") { ct.editMine = true; return ctShow("share"); }
    if (k === "saveMine") {
      const v = ($("#ctMine").value || "").trim().replace(/\s+/g, "");
      if (!v) { toast("กรุณาใส่ LINE ID ของคุณ"); return $("#ctMine").focus(); }
      (S.myLine = S.myLine || {})[me().id] = v; save(); ct.editMine = false; return ctShow("share");
    }
    if (k === "copyMine") { const u = myLineUrl((S.myLine || {})[me().id] || ""); try { navigator.clipboard.writeText(u).then(() => toast("คัดลอกลิงก์แล้ว"), () => toast("คัดลอกไม่ได้ ให้กดค้างที่ลิงก์เพื่อเลือก")); } catch (err) { toast("คัดลอกไม่ได้ ให้กดค้างที่ลิงก์เพื่อเลือก"); } return; }
    if (k === "copy") { const t = p.name + " (AAM)"; try { navigator.clipboard.writeText(t).then(() => toast("คัดลอกชื่อแล้ว"), () => toast("คัดลอกไม่ได้ ให้กดค้างที่ข้อความเพื่อเลือก")); } catch (err) { toast("คัดลอกไม่ได้ ให้กดค้างที่ข้อความเพื่อเลือก"); } return; }
    if (k === "openLine") { ctLink("https://line.me/R/nv/addFriends"); return ctShow("confirmLine"); }
    if (k === "openLine2") { ctLink("https://line.me/R/nv/addFriends"); return; }
    if (k === "saveAll") {
      const inp = $("#ctPhone"), raw = inp ? inp.value.trim() : "", dg = raw.replace(/\D/g, "");
      if (raw && !/^0[689]\d{8}$/.test(dg)) { markErr(inp, "ใส่เบอร์มือถือ 10 หลัก เช่น 081 234 5678 หรือเว้นว่างไว้"); inp.focus(); return; }
      const kn = knowOf(p); kn.phone = raw; p.cSaved = !!ct.t.cSaved; p.cLine = !!ct.t.cLine;
      if (raw) sendNotice(p);
      if (!hasContact(p)) { save(); dlg.close(); render(); return toast("ยังไม่ได้เพิ่มช่องทางติดต่อ · เพิ่มทีหลังได้เสมอ"); }
      return ctDone("cLine", "เพิ่มช่องทางติดต่อของ " + pName(p) + " แล้ว", true);
    }
    if (k === "donePhone") return ctDone("cSaved", "เพิ่มช่องทางติดต่อแล้ว · พร้อมทักทาย " + pName(p));
    if (k === "doneLine") return ctDone("cLine", "แอด LINE " + pName(p) + " แล้ว · พร้อมทักทาย");
  });
  dlg.addEventListener("close", () => { ct = null; });
  let metWas = null;
  dlgForm.addEventListener("pointerdown", (e) => { const l = e.target.closest(".mchip"); metWas = l && l.querySelector("input").checked ? l : null; });
  dlgForm.addEventListener("click", (e) => { const l = e.target.closest(".mchip"); if (l && l === metWas && e.target.tagName === "INPUT") { l.querySelector("input").checked = false; metWas = null; } });
  dlgForm.addEventListener("click", (e) => {
    if (!settingsOpen) return;
    const t = e.target.closest("[data-rate],[data-set]"); if (!t) return;
    const id = planOwnerId(), pl = S.plans[id]; if (!pl) return;
    if (t.dataset.set === "reset") { pl.rates = null; pl.avgFyc = AVG_FYP; toast("ใช้ค่าจากผลงานจริงใน AAM แล้ว"); }
    else if (t.dataset.rate === "avgFyc") pl.avgFyc = clamp(pl.avgFyc + 5000 * t.dataset.d, 1000, 5000000);
    else { const r = pl.rates || Object.assign({}, aamRates(id)); r[t.dataset.rate] = clamp(r[t.dataset.rate] + 5 * t.dataset.d, 1, 100); pl.rates = r; }
    save(); render();
    const box = $("#setBody"); if (box) box.outerHTML = planSettingsHtml(id);
  });
  // V281 · a typed figure: saved when it is a number inside its range; otherwise a short message under the field and nothing changes
  dlgForm.addEventListener("keydown", (e) => { if (settingsOpen && e.key === "Enter" && e.target.dataset && e.target.dataset.rin) { e.preventDefault(); e.target.blur(); } });
  dlgForm.addEventListener("change", (e) => {
    const el = e.target; if (!settingsOpen || !el.dataset || !el.dataset.rin) return;
    const id = planOwnerId(), pl = S.plans[id]; if (!pl) return;
    const k = el.dataset.rin, raw = el.value.replace(/[^0-9]/g, ""), v = raw === "" ? NaN : +raw, lo = +el.dataset.min, hi = +el.dataset.max, er = $("#rerr-" + k);
    if (!(v >= lo && v <= hi)) { if (er) { er.textContent = raw === "" ? "กรุณากรอกตัวเลข" : "กรอกได้ " + lo.toLocaleString("th-TH") + " – " + hi.toLocaleString("th-TH") + (k === "avgFyc" ? " บาท" : " %"); er.hidden = false; } el.setAttribute("aria-invalid", "true"); return; }
    if (k === "avgFyc") pl.avgFyc = v; else { const r = pl.rates || Object.assign({}, aamRates(id)); r[k] = v; pl.rates = r; }
    save(); render(); const box = $("#setBody"); if (box) box.outerHTML = planSettingsHtml(id); toast("บันทึกค่าแล้ว");
  });
  dlg.addEventListener("close", () => { settingsOpen = false; });
  let dlgSubmit = null;
  /* V277 · forms open as a full page that belongs to the step (back at the top, the customer and the step it is for, the form, the buttons at the end).
     Only short yes/no questions stay a small window. Same form, same checks, same saving: only how it is shown changes. */
  const DLG_KEEP = ["ยกเลิกนัดนี้?", "ลบนัดหมายนี้?", "ยืนยันการปิดโอกาสการขาย?", "ยังไม่ได้บันทึก", "ยกเลิกแผน", "ไปออกใบเสนอขายที่ BLA Easy Click"];
  const isConfirm = (title) => DLG_KEEP.some((k) => String(title).replace(/<[^>]*>/g, "").startsWith(k));
  function pageCtx(html) {
    const p = (current === "person" || current === "greet") && personId && findP(personId); if (!p || masked(p)) return "";
    if (String(html || "").includes(esc(p.name))) return ""; // the form already shows who it is for
    const step = p.listed ? "รายชื่อ" : isEnded(p) ? "ปิดโอกาสการขาย" : STAGES[p.stage].label, n = p.listed ? 1 : p.stage + 2;
    return '<div class="pg-ctx"><span class="pg-who">' + esc(p.name) + '</span><span class="chip info">ขั้นที่ ' + n + " · " + step + "</span></div>";
  }
  /* V364 · every "อื่น ๆ" choice has a box to say what it is (required while "อื่น ๆ" is chosen, up to 60 letters) ·
     OTH keeps what is typed until the form is saved (key = what + whose); othNeed() stops the save with a red line under the box */
  const OTH = {};
  const isOth = (v) => /^อื่น ?ๆ/.test(String(v || ""));
  function othField(key, label, val, ph) {
    const v = OTH[key] != null ? OTH[key] : (val || ""); if (OTH[key] == null && val) OTH[key] = val;
    return '<div class="field oth-f"><label for="oth_' + esc(key) + '">ระบุ' + label + ' <span class="req" aria-hidden="true">*</span></label><input id="oth_' + esc(key) + '" data-oth="' + esc(key) + '" maxlength="60" autocomplete="off" value="' + esc(v) + '" placeholder="' + esc(ph || "พิมพ์รายละเอียด") + '"></div>';
  }
  const othVal = (key) => String(OTH[key] || "").trim().slice(0, 60);
  function othMark(i) {
    if (i) { const w = i.closest(".oth-f"); if (w) { w.classList.add("bad"); if (!w.querySelector(".oth-err")) w.insertAdjacentHTML("beforeend", '<small class="oth-err" role="alert">กรุณาระบุรายละเอียด</small>'); } i.setAttribute("aria-invalid", "true"); i.scrollIntoView({ block: "center" }); i.focus({ preventScroll: true }); }
    toast("กรุณาระบุรายละเอียดของ “อื่น ๆ”"); return true;
  }
  function othNeed(key) { return othVal(key) ? false : othMark(document.getElementById("oth_" + key)); }
  // the prospect data form saves as it is typed: the words of "อื่น ๆ" live in know.oth[field]
  const knOthOn = (v) => (Array.isArray(v) ? v.some(isOth) : isOth(v));
  const knOth = (p, k) => (((knowOf(p).oth) || {})[k]) || "";
  const knOthField = (p, k, label, ph) => '<div class="field oth-f kn-oth"><label for="knoth_' + k + '">ระบุ' + label + ' <span class="req" aria-hidden="true">*</span></label><input id="knoth_' + k + '" data-knoth="' + k + '" maxlength="60" autocomplete="off" value="' + esc(knOth(p, k)) + '" placeholder="' + esc(ph || "พิมพ์รายละเอียด") + '"' + (masked(p) ? " disabled" : "") + "></div>";
  // shown elsewhere as the words typed ("อื่น ๆ: …")
  const knShow = (p, k, v) => (isOth(v) && knOth(p, k) ? "อื่น ๆ: " + knOth(p, k) : v);
  document.addEventListener("input", (e) => {
    const k = e.target.dataset && e.target.dataset.oth; if (k == null) return;
    OTH[k] = e.target.value; const w = e.target.closest(".oth-f");
    if (w && e.target.value.trim()) { w.classList.remove("bad"); const m = w.querySelector(".oth-err"); if (m) m.remove(); e.target.removeAttribute("aria-invalid"); }
  });
  function openDialog(title, html, onSubmit, submitLabel, extraBtns) {
    dlg.classList.remove("sheet");
    const asPage = !isConfirm(title); dlg.classList.toggle("as-page", asPage);
    dlgForm.innerHTML = (asPage ? '<button class="btn ghost sm page-back pg-back" type="button" data-close>ย้อนกลับ</button>' + pageCtx(html) : "") + "<h2>" + title + "</h2>" + html + '<div class="dlg-actions">' + (extraBtns || "") + ('<button class="btn' + (asPage ? " sj-back" : "") + '" type="button" data-close>' + (asPage ? "ย้อนกลับ" : onSubmit ? "ยกเลิก" : "ปิด") + "</button>") + (onSubmit ? '<button class="btn primary" type="submit">' + (submitLabel || "บันทึก") + "</button>" : "") + "</div>";
    dlgForm.classList.remove("ct-dlg", "cp-dlg", "pol-dlg", "bd-page");
    dlgSubmit = onSubmit;
    dlg.classList.toggle("in-frame", asPage); if (asPage) pgFrame(); // V292 · a full page keeps the header and the menu in view
    // V363 · a full page is not modal: it sits in the content area like any page, so the menu, the logo and the gift button stay usable
    // (a modal locked the whole screen: the Call Program page could not be left from the menu). Confirmations stay modal.
    if (dlg.open && dlg.matches(":modal") === asPage) dlg.close();
    if (!dlg.open) { if (asPage) dlg.show(); else dlg.showModal(); }
    // V270 · the browser focuses the first control on open; when that is a chip (radio/checkbox) its focus ring sits on top of the
    // "selected" border and looks like a double border, so the title takes the focus instead (a text box first keeps it, ready to type)
    const af = document.activeElement; if (af && dlg.contains(af) && af.matches("input[type=radio], input[type=checkbox], button")) { /* V289 · also a button: iPhone drew a ring around "ย้อนกลับ" */ const h = dlgForm.querySelector("h2"); h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    dlgForm.scrollTop = 0; dlg.scrollTop = 0;
  }
  // V292 · where a full page sits: under the header, beside the side menu (desktop), above the bottom menu (phone, tablet)
  function pgFrame() {
    const vis = (el) => el && getComputedStyle(el).display !== "none" && el.getBoundingClientRect().height > 0;
    const top = document.querySelector("header.top, .top"), side = document.querySelector(".side"), tab = document.querySelector(".tabbar");
    dlg.style.setProperty("--pg-top", (vis(top) ? Math.max(0, top.getBoundingClientRect().bottom) : 0) + "px");
    dlg.style.setProperty("--pg-left", (vis(side) ? side.getBoundingClientRect().width : 0) + "px");
    dlg.style.setProperty("--pg-bot", (vis(tab) ? tab.getBoundingClientRect().height : 0) + "px");
  }
  addEventListener("resize", () => { if (dlg.open && dlg.classList.contains("in-frame")) pgFrame(); });
  function clearErrs() { dlgForm.querySelectorAll(".err-msg").forEach((x) => x.remove()); dlgForm.querySelectorAll(".has-err").forEach((x) => x.classList.remove("has-err")); }
  function markErr(el, msg) {
    const box = el.closest(".field, fieldset") || el; if (box.classList.contains("has-err")) return;
    box.classList.add("has-err"); box.insertAdjacentHTML("beforeend", '<small class="err-msg" role="alert">' + esc(msg) + "</small>");
  }
  const unErr = (e) => { const box = e.target.closest && e.target.closest(".has-err"); if (box) { box.classList.remove("has-err"); box.querySelectorAll(".err-msg").forEach((x) => x.remove()); } };
  dlgForm.addEventListener("input", unErr); dlgForm.addEventListener("change", unErr);
  dlgForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!dlgSubmit) return;
    clearErrs();
    const vis = (el) => !el.closest("[hidden]");
    [...dlgForm.querySelectorAll("[required]")].filter((el) => vis(el) && !el.value.trim()).forEach((el) => markErr(el, (el.tagName === "SELECT" ? "กรุณาเลือก" : "กรุณากรอก") + (el.dataset.label || "ข้อมูลนี้")));
    [...dlgForm.querySelectorAll("fieldset[data-req]")].filter((f) => vis(f) && !f.querySelector("input:checked")).forEach((f) => markErr(f, "กรุณาเลือก" + f.dataset.req));
    [...dlgForm.querySelectorAll("[data-after]")].filter((el) => vis(el) && el.value).forEach((el) => { const o = dlgForm.elements[el.dataset.after]; if (o && o.value && el.value <= o.value) markErr(el, el.dataset.afterMsg); });
    const errs = dlgForm.querySelectorAll(".has-err");
    if (errs.length) {
      errs.forEach((x) => { const dt = x.closest("details"); if (dt) dt.open = true; }); // V281 · a mistake inside a folded part opens it
      const f = errs[0].querySelector("input:not([type=radio]), select, textarea") || errs[0].querySelector("input");
      errs[0].scrollIntoView({ block: "center", behavior: "smooth" }); if (f) f.focus({ preventScroll: true });
      toast(errs.length > 1 ? "กรุณากรอกข้อมูลให้ครบ " + errs.length + " ช่องที่เป็นสีแดง" : "กรุณากรอกช่องที่เป็นสีแดง");
      return;
    }
    const data = {}; new FormData(dlgForm).forEach((v, k) => { data[k] = typeof v === "string" ? v.trim() : v; });
    const res = dlgSubmit(data);
    if (res === false) return;
    save(); render();
    if (res !== "keep") dlg.close();
  });
  dlgForm.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) { dlg.close(); return; }
    const t = e.target.closest("[data-dact]"); if (!t) return;
    if (t.dataset.tid) {
      const tk = S.tasks.find((x) => x.id === t.dataset.tid), tp = findP(tk.prospectId), ev = S.events.find((x) => x.id === tk.eventId);
      if (t.dataset.dact === "swap" || t.dataset.dact === "later") {
        S.tasks = S.tasks.filter((x) => x !== tk); skipToday(tk.agentId, tk.prospectId);
        if (t.dataset.dact === "later") S.tasks.push({ id: nid("t"), agentId: tk.agentId, date: iso(addDays(TODAY, 1)), time: "", kind: "callback", cb: true, reason: "เลื่อนมาจากเมื่อวาน", prospectId: tk.prospectId, title: "ติดต่อ " + tp.name, sub: "เลื่อนมาจากเมื่อวาน", status: "todo", result: "" });
        topUpCalls(tk.agentId); save(); render(); dlg.close();
        return toast(t.dataset.dact === "later" ? "เลื่อน " + pName(tp) + " ไปพรุ่งนี้แล้ว" : "เปลี่ยนเป็นรายชื่อถัดไปแล้ว");
      }
      if (t.dataset.dact === "apptResult") dlgResult(tp, "appt", tk);
      if (t.dataset.dact === "apptMove" || t.dataset.dact === "apptCancel") {
        const move = t.dataset.dact === "apptMove";
        if (move && ev) { dlg.close(); return dlgEvEdit(ev); } // V250 · moved in place: one appointment, its history kept
        if (ev) return evCancel(ev);
        tk.status = "done"; tk.doneDate = todayISO; tk.result = "ยกเลิกนัด"; save(); render(); dlg.close(); return toast("ยกเลิกนัดเรียบร้อยแล้ว");
      }
      if (t.dataset.dact === "custInfo") openPerson(tp.id);
      if (t.dataset.dact === "toCal" && ev) { calSel = ev.date; const d = parse(ev.date); calCursor = new Date(d.getFullYear(), d.getMonth(), 1); dlg.close(); go("calendar"); }
      return;
    }
    const p = findP(t.dataset.id);
    if (t.dataset.dact === "call") dlgResult(p, callKind(p));
    if (t.dataset.dact === "wdetail") return openPerson(p.id);
    if (t.dataset.dact === "cheer") return dlgCheer(t.dataset.id);
    if (t.dataset.dact === "event") dlgEvent(p);
    if (t.dataset.dact === "edit") dlgProspect(p);
  });

  const fld = (label, name, input, full, req) => '<div class="field' + (full ? " full" : "") + '"><label for="f-' + name + '">' + label + "</label>" + input.replace(/^<(input|select|textarea)/, '<$1 id="f-' + name + '" name="' + name + '"' + (req ? ' required data-label="' + label + '"' : "")) + "</div>";
  const optList = (obj, sel) => Object.keys(obj).map((k) => '<option value="' + k + '"' + (k === sel ? " selected" : "") + ">" + obj[k] + "</option>").join("");
  const ownerField = (sel) => multi() ? fld("ตัวแทนผู้ดูแล", "agentId", "<select>" + scope().map((id) => '<option value="' + id + '"' + (id === sel ? " selected" : "") + ">" + esc(agentName(id)) + "</option>").join("") + "</select>", true) : "";
  // V170 · the same short header in every popup: picture, name, where they are in the journey and the last contact
  const whoCard = (p) => '<div class="tc-head">' + avatar(p) + "<div><b>" + esc(pName(p)) + "</b><span>" + (p.listed ? "รายชื่อ" : isClient(p) ? "ลูกค้า" : STAGES[p.stage].label) + " · " + (p.last ? "ติดต่อล่าสุด " + thDate(p.last, { day: "numeric", month: "short", year: "numeric" }) : "ยังไม่เคยติดต่อ") + "</span></div></div>";
  function dlgResult(p, kind, task) { return dlgLog(p, task, kind === "appt"); }


  function dlgAppt(t) {
    const ev = S.events.find((e) => e.id === t.eventId), p = findP(t.prospectId), ro = p && masked(p); // V282 · someone else's meeting: look only
    if (!ev) return dlgResult(p, "appt", t);
    if (t.date < todayISO && !ro) return dlgResult(p, "appt", t); // V284 · the one meeting-result page
    openDialog("นัดหมาย " + ev.time + " น.", whoCard(p) +
      '<div class="info-grid"><div><span>วันที่</span> ' + thDate(ev.date, { weekday: "long", day: "numeric", month: "long" }) + "</div><div><span>เวลา</span> " + ev.time + " น.</div><div><span>จุดประสงค์</span> " + evLabel(ev) + "</div><div><span>รูปแบบ</span> " + EV_MODES[ev.mode || "meet"] + (ev.end ? " · ถึง " + ev.end + " น." : "") + "</div>" + (ev.place || ev.placeNote ? '<div style="grid-column:1/-1"><span>สถานที่</span> ' + (ev.place ? EV_PLACES[ev.place] + " " : "") + esc(ev.placeNote || "") + "</div>" : "") + (ev.note ? '<div style="grid-column:1/-1"><span>หมายเหตุ</span> ' + esc(ev.note) + "</div>" : "") + "</div>" +
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' + (ro ? "" : '<button class="btn primary" type="button" data-dact="apptResult" data-tid="' + t.id + '">บันทึกผลการพบ</button>') + '<button class="btn" type="button" data-dact="toCal" data-tid="' + t.id + '">' + ico("cal") + 'เปิดในปฏิทิน</button><button class="btn ghost" type="button" data-dact="custInfo" data-tid="' + t.id + '">ดูข้อมูล</button></div>', null);
  }
  /* how the agent came to know the person; the company channel (SOURCES) is set by the system */
  const MET_SHORT = ["งาน Event", "ติดต่อเข้ามาเอง", "โซเชียลมีเดีย", "ลูกค้าเดิมแนะนำ", "อื่น ๆ"]; // V267 · words on the chips; MET (saved values) unchanged
  const metWord = (m) => { const i = MET.indexOf(say(m)); return i >= 0 ? MET_SHORT[i] : say(m); };
  const MET = ["พบจากงานกิจกรรม (Event)", "ติดต่อเข้ามาเอง (Walk-in)", "รู้จักผ่านโซเชียลมีเดีย (Social)", "ลูกค้าเก่าแนะนำ (Referral)", "อื่น ๆ"];
  /* write down up to five names in one go, names only */
  const FIVE_HINTS = ["เช่น เพื่อนสมัยเรียน", "เช่น เพื่อนที่ทำงาน", "เช่น ญาติ", "เช่น เพื่อนบ้าน", "เช่น คนที่เพิ่งมีลูก"];

  function dlgFive(n, plan) {
    const own = defaultOwner(), at0 = S.tasks.find((t) => t.kind === "add" && t.date === todayISO && t.agentId === own);
    const goal = at0 ? at0.target : NAMES_DAY, have = at0 ? at0.progress || 0 : 0;
    // V237 · from a plan: title "เพิ่มรายชื่อ", one line of help, progress x/10 counted from names really saved for this plan today, same placeholder in every row
    const PLAN_BATCH = 10, saved = plan ? S.prospects.filter((p) => p.agentId === own && p.planId === plan.id && p.created === todayISO).length : 0;
    const rows = plan ? Math.max(3, PLAN_BATCH - saved) : Math.min(5, Math.max(1, n || goal - have));
    openDialog(plan ? "เพิ่มรายชื่อ" : "เพิ่มรายชื่อคนที่นึกถึง",
      (plan ? '<p class="dlg-sub">นึกออกกี่คนก็บันทึกได้ ไม่ต้องครบในครั้งเดียว</p><div class="five-prog"><span>เพิ่มแล้ว <b>' + Math.min(saved, PLAN_BATCH) + "/" + PLAN_BATCH + "</b> คน" + (saved >= PLAN_BATCH ? " · ครบแล้ว เพิ่มต่อได้" : "") + '</span><div class="bar sm"><i style="width:' + Math.min(100, saved * 100 / PLAN_BATCH) + '%"></i></div></div>'
        : '<p class="dlg-sub">ใส่แค่ชื่อหรือชื่อเล่นก็พอ' + (have ? " · วันนี้เพิ่มแล้ว " + have + " จาก " + goal + " คน" + (goal > have ? " เหลืออีก " + (goal - have) + " คน" : "") : "") + " ข้อมูลอื่นเพิ่มทีหลังได้</p>") +
      '<ol class="five-list">' + Array.from({ length: rows }, (_, i) => '<li><label class="five-n" for="five' + i + '">' + ((plan ? saved : 0) + i + 1) + '</label><input class="five-in" id="five' + i + '" name="n' + i + '" autocomplete="off" placeholder="' + (plan ? "ชื่อหรือชื่อเล่น" : FIVE_HINTS[(have + i) % 5]) + '" aria-label="ชื่อคนที่ ' + ((plan ? saved : have) + i + 1) + '"></li>').join("") + "</ol>",
      (d) => {
        // V237 · no double names: one already in the list (same owner) or typed twice is skipped
        const key = (x) => x.trim().replace(/\s+/g, " ").toLowerCase(), seen = new Set(plan ? S.prospects.filter((p) => p.agentId === own).map((p) => key(p.name || "")) : []);
        const typed = Object.keys(d).filter((k) => /^n\d+$/.test(k)).map((k) => khun(d[k])).filter(Boolean);
        const names = typed.filter((x) => { const k = key(x); if (seen.has(k)) return false; seen.add(k); return true; }), skipped = typed.length - names.length;
        if (!typed.length) { toast("กรุณากรอกอย่างน้อย 1 ชื่อ"); $("#five0").focus(); return false; }
        if (!names.length) { toast("ชื่อเหล่านี้มีในรายชื่ออยู่แล้ว · ไม่ได้เพิ่มซ้ำ"); return false; }
        const added = names.map((name) => ({ id: nid("p"), agentId: own, source: SOURCES[0], temp: "warm", stage: 0, listed: true, created: todayISO, addedAt: Date.now() * 1000 + S.seq, last: null, lastResult: null, note: "", name, phone: "", line: "", age: "", job: "", met: "", planId: plan ? plan.id : "" }));
        S.prospects.push(...added);
        const at = S.tasks.find((t) => t.kind === "add" && t.date === todayISO && t.agentId === own);
        if (at) syncAddTask(at);
        const total = have + names.length;
        toast("เพิ่ม " + names.length + " รายชื่อแล้ว" + (skipped ? " · ข้าม " + skipped + " ชื่อที่มีอยู่แล้ว" : "") + (!plan && total >= goal ? " · ครบภารกิจวันนี้" : ""));
        ensureCollect(own);
        dlgPickContact(added);
        return "keep";
      }, "บันทึกรายชื่อ");
    if (plan) { const c = dlgForm.querySelector(".dlg-actions [data-close]"); if (c) c.textContent = "ไว้ก่อน"; }
    setTimeout(() => { const f = $("#five0"); if (f) f.focus(); }, 0);
  }
  dlgForm.addEventListener("input", (e) => {
    if (!e.target.classList.contains("five-in")) return;
    const n = [...dlgForm.querySelectorAll(".five-in")].filter((x) => x.value.trim()).length, b = dlgForm.querySelector('button[type="submit"]');
    if (b) b.textContent = n ? "บันทึก " + n + " รายชื่อ" : "บันทึกรายชื่อ";
  });
  /* add contact: the agent saves the number in their own phone (AAM only asks to confirm), or adds on LINE; AAM keeps only a mark that it was done */
  let ct = null;
  function ctHtml() {
    const p = ct.p, nm = esc(pName(p));
    // V138 · "เพิ่มช่องทางติดต่อ": LINE first, then the phone's own contacts; AAM keeps only "done / not done" for each, never a LINE ID or a number
    if (ct.step === "pick") {
      // done: one compact row with a big tick, what was done, and a small "แก้ไข" to change it
      const sec = (icon, title, flag, ask, doneTxt, goKey, goTxt, haveTxt, askTxt) => ct.t[flag]
        ? '<div class="ct-sec done ' + (flag === "cLine" ? "ln" : "ph") + '"><span class="ct-ico ' + (flag === "cLine" ? "ln" : "ph") + '" aria-hidden="true">' + ico(flag === "cLine" ? "script" : "phone") + '</span><div class="ct-done-t"><b>' + title + "</b><span>" + doneTxt + '</span></div><button type="button" class="ct-edit" data-ct="undo:' + flag + '" aria-label="เปลี่ยนสถานะ ' + title + '">' + ico("edit") + "เปลี่ยน</button></div>"
        : '<div class="ct-sec"><div class="ct-sec-h"><b>' + icon + " " + title + "</b></div>" +
          (ct.ask === flag ? '<div class="ct-ask"><b>' + askTxt + '</b><div class="ct-btns"><button type="button" class="btn" data-ct="no:' + flag + '">ยังไม่เรียบร้อย</button><button type="button" class="btn primary" data-ct="yes:' + flag + '">เรียบร้อยแล้ว</button></div></div>'
          : '<div class="ct-pair"><button type="button" class="btn primary ct-go' + (goKey === "goLine" ? " line-btn" : "") + '" data-ct="' + goKey + '">' + goTxt + '</button><button type="button" class="btn ct-have" data-ct="yes:' + flag + '">' + haveTxt + "</button></div>") + "</div>";
      return '<p class="dlg-sub">เลือกช่องทางติดต่อที่สะดวก ไม่จำเป็นต้องเลือกทั้ง 2 ช่องทาง AAM ไม่เก็บ LINE ID และเบอร์โทรศัพท์ แนะนำให้บันทึกชื่อให้ตรงกับใน AAM เพื่อให้ค้นหาได้ง่าย</p>' +
        sec(ico("line"), "LINE", "cLine", "line", "เพิ่มเพื่อน LINE แล้ว", "goLine", "เพิ่มเพื่อนใน LINE", "แอด LINE กันแล้ว", "แอด LINE กันแล้วใช่ไหม?") +
        sec(ico("phone"), "เบอร์โทรศัพท์", "cSaved", "phone", "บันทึกเบอร์แล้ว", "goPhone", "บันทึกเบอร์ในเครื่อง", "มีเบอร์ในเครื่องแล้ว", "บันทึกเบอร์เรียบร้อยแล้วใช่ไหม?") +
        '<div class="ct-btns"><button type="button" class="btn' + (ct.t.cLine || ct.t.cSaved ? " primary" : "") + '" data-ct="finish">' + (ct.t.cLine || ct.t.cSaved ? "เสร็จแล้ว" : "ไว้ทีหลัง") + "</button></div>";
    }
    if (ct.step === "pickOld") return '<p class="dlg-sub">เลือกช่องทางที่ต้องการ · AAM ไม่เก็บ LINE ID ของผู้มุ่งหวัง</p><div class="ct-pick">' +
      '<button type="button" class="ct-opt" data-ct="phone"><span class="tk-ico k-call">' + ico("phone") + "</span><span><b>บันทึกเบอร์ในเครื่องคุณ</b><small>" + (p.cSaved ? "บันทึกแล้ว" : "บันทึกเบอร์ไว้ในมือถือของคุณ แล้วกดยืนยัน") + "</small></span></button>" +
      '<button type="button" class="ct-opt" data-ct="line"><span class="tk-ico k-present">' + ico("script") + "</span><span><b>แอด LINE</b><small>" + (p.cLine ? "แอดแล้ว · แอดใหม่ได้" : "ไปค้นหาหรือสแกน QR ของผู้มุ่งหวังในแอป LINE") + "</small></span></button>" +
      '<button type="button" class="ct-opt" data-ct="share"><span class="tk-ico k-add">' + ico("team") + "</span><span><b>แชร์ LINE ของฉัน</b><small>ให้ผู้มุ่งหวังสแกน QR แอดคุณเอง</small></span></button></div>";
    if (ct.step === "phone") return '<div class="ct-confirm"><b>บันทึกเบอร์ของ ' + nm + " ไว้ในมือถือแล้วใช่ไหม</b><span>ตั้งชื่อว่า “" + esc(p.name) + ' (AAM)” จะหาเจอง่าย <button type="button" class="linkbtn ct-copy" data-ct="copy">คัดลอกชื่อ</button></span></div>' +
      '<p class="muted ct-note">ถ้าต้องการใช้เบอร์ตอนเตรียมเสนอขาย บันทึกเพิ่มได้ที่ “รู้จักผู้มุ่งหวังมากขึ้น”</p><div class="ct-btns"><button type="button" class="btn" data-ct="back">ย้อนกลับ</button><button type="button" class="btn primary" data-ct="donePhone">บันทึกแล้ว</button></div>';
    if (ct.step === "line") return '<div class="ct-steps"><b>แอด LINE ของ ' + nm + '</b><ol><li>กดปุ่มด้านล่าง ระบบจะเปิดแอป LINE ที่หน้า “เพิ่มเพื่อน”</li><li>ค้นหาด้วย ID หรือสแกน QR ของผู้มุ่งหวังในแอป LINE</li><li>กลับมาที่ AAM แล้วกด “แอดแล้ว”</li></ol></div>' +
      '<p class="muted ct-note">AAM ไม่เห็นและไม่เก็บ LINE ID ของผู้มุ่งหวัง · ใช้ได้บนมือถือที่มีแอป LINE</p><div class="ct-btns"><button type="button" class="btn" data-ct="back">ย้อนกลับ</button><button type="button" class="btn primary" data-ct="openLine">เปิด LINE หน้าเพิ่มเพื่อน</button></div>';
    if (ct.step === "share") {
      const mine = (S.myLine || {})[me().id];
      if (!mine || ct.editMine) return '<p class="dlg-sub">ใส่ LINE ID ของคุณครั้งเดียว ระบบจะสร้าง QR ให้ผู้มุ่งหวังสแกนแอดคุณได้ทุกครั้ง</p>' +
        '<label class="lbl" for="ctMine">LINE ID ของคุณ</label><input class="ct-in" id="ctMine" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + esc(mine || "") + '" placeholder="เช่น maychaya.aam">' +
        '<p class="muted ct-note">เป็นข้อมูลของคุณเอง ไม่ใช่ข้อมูลของผู้มุ่งหวัง</p><div class="ct-btns"><button type="button" class="btn" data-ct="back">ย้อนกลับ</button><button type="button" class="btn primary" data-ct="saveMine">บันทึกและแสดง QR</button></div>';
      const url = myLineUrl(mine);
      return '<div class="ct-share"><div class="ct-qr" id="ctQr" role="img" aria-label="QR แอด LINE ของคุณ"></div><div class="ct-share-info"><b>ให้ ' + nm + ' สแกน QR นี้</b><span>เปิดกล้องหรือแอป LINE แล้วสแกน เพื่อแอดคุณเป็นเพื่อน</span><span class="ct-link">' + esc(url) + '</span><div class="ct-share-btns"><button type="button" class="btn sm" data-ct="copyMine">คัดลอกลิงก์</button><button type="button" class="linkbtn ct-copy" data-ct="editMine">เปลี่ยน LINE ID</button></div></div></div>' +
        '<div class="ct-btns"><button type="button" class="btn" data-ct="back">ย้อนกลับ</button><button type="button" class="btn primary" data-ct="doneLine">แอดแล้ว</button></div>';
    }
    return '<div class="ct-confirm"><b>แอดเพื่อนใน LINE เรียบร้อยแล้วใช่ไหม</b><span>ถ้าแอป LINE ไม่เปิด ให้เปิดแอป LINE เอง แล้วไปที่ เพิ่มเพื่อน</span></div>' +
      '<div class="ct-btns"><button type="button" class="btn" data-ct="back">ยังไม่ได้</button><button type="button" class="btn primary" data-ct="doneLine">แอดแล้ว</button></div>';
  }
  /* บันทึกการติดต่อลูกค้า: after-sale contact with a customer */
  let af = null;
  function dlgAfter(p, task) {
    if (!p || masked(p)) { toast("บันทึกได้เฉพาะตัวแทนเจ้าของรายชื่อ"); return; }
    const rs = task && task.reason || "", sug = task && task.kind === "care" ? "greet" : /แนะนำ/.test(rs) ? "ref" : afterNext(p).k;
    af = { p, task: task || null, step: "reach", topics: [sug], n: 0 };
    openDialog("บันทึกการติดต่อลูกค้า", whoCard(p) + '<div class="cf" id="afBody">' + afHtml() + "</div>", null);
    const acts = dlgForm.querySelector(".dlg-actions"); if (acts) acts.remove();
    dlgForm.classList.add("ct-dlg");
    dlgForm.querySelector("h2").insertAdjacentHTML("afterend", '<button type="button" class="dlg-x" data-close aria-label="ปิด">✕</button>');
  }
  /* V292 · ผลการทบทวนกรมธรรม์: the customer's answer (faces, like every customer answer) → referrals (optional) → saved.
     The next yearly review is worked out from the anniversary; "สนใจเพิ่ม" goes on to the needs talk, "ขอคิดดูก่อน" gets a reminder in 2 weeks. */
  let rv = null;
  const RV_ANS = [["fit", "talked", "ความคุ้มครองยังพอดี", "ทบทวนอีกครั้งปีหน้า", "info"], ["more", "interest", "สนใจเพิ่มความคุ้มครอง", "ไปคุยเรื่องความต้องการต่อ", "go"], ["think", "think", "ขอคิดดูก่อน", "ระบบเตือนให้ติดตามใน 2 สัปดาห์", "later"]];
  function dlgReview(p, e, tk) {
    if (!p || masked(p)) { toast("บันทึกได้เฉพาะตัวแทนเจ้าของรายชื่อ"); return; }
    rv = { p, e: e || null, tk: tk || null, step: 0, ans: "", n: null };
    openDialog("บันทึกผลการทบทวนกรมธรรม์", '<div class="cf" id="rvBody">' + rvHtml() + "</div>", null);
    const acts = dlgForm.querySelector(".dlg-actions"); if (acts) acts.remove();
  }
  // the next review once this one is saved (the anniversary a year on)
  const rvNextAfter = () => { const p = rv.p, o = p.reviewedAt; p.reviewedAt = todayISO; const d = reviewNext(p); if (o === undefined) delete p.reviewedAt; else p.reviewedAt = o; return d; };
  function rvHtml() {
    if (rv.step === 0) return wzProg(0, 2) + '<p class="cv-q">ลูกค้าว่าอย่างไร?</p>' + axBar(RV_ANS.map(([k, f, t, sub, tone]) => axBtn({ tone, face: f, t, sub, attrs: ' data-rv="' + k + '"' }))) +
      (rv.e ? '<button type="button" class="linkbtn rv-miss" data-rv="miss">ไม่ได้พบตามนัด</button>' : "");
    const a = RV_ANS.find((x) => x[0] === rv.ans);
    return wzProg(1, 2) + '<p class="cv-q">ขอรายชื่อแนะนำ <small>ไม่บังคับ</small></p><div class="pf-chips">' + [0, 1, 2, 3, 4, 5].map((n) => '<button type="button" class="pf-chip" data-rvn="' + n + '" aria-pressed="' + (rv.n === n) + '">' + (n ? n + " คน" : "ไม่ได้ขอ") + "</button>").join("") + "</div>" +
      noteField("rvNote", "", { ph: "เช่น ลูกค้าเพิ่งมีลูก อยากดูเรื่องทุนการศึกษา" }) +
      '<div class="rv-sum"><b>สรุป</b><span>' + a[2] + (rv.n ? " · ได้รายชื่อแนะนำ " + rv.n + " คน" : "") + (rvNextAfter() ? " · ทบทวนครั้งถัดไป " + thDate(rvNextAfter(), { month: "short", year: "numeric" }) : "") + "</span></div>" +
      '<div class="step-nav eq"><button class="btn" type="button" data-rv="back">ย้อนกลับ</button><button class="btn after-btn" type="button" data-rv="save">บันทึก</button></div>';
  }
  dlgForm.addEventListener("click", (e) => {
    if (!rv) return;
    const b = e.target.closest("[data-rv],[data-rvn]"); if (!b || !dlgForm.contains(b)) return;
    const box = $("#rvBody");
    if (b.dataset.rvn != null) { rv.n = +b.dataset.rvn; const note = ($("#rvNote") || {}).value; box.innerHTML = rvHtml(); if (note) $("#rvNote").value = note; return; }
    const k = b.dataset.rv;
    if (k === "miss") { const ev = rv.e; rv = null; return evNoShow(ev); }
    if (k === "back") { rv.step = 0; box.innerHTML = rvHtml(); return; }
    if (k === "save") return rvSave();
    rv.ans = k; rv.step = 1; box.innerHTML = rvHtml(); dlgForm.scrollTop = 0;
  });
  function rvSave() {
    const p = rv.p, a = RV_ANS.find((x) => x[0] === rv.ans), n = rv.n || 0, note = cleanNote(($("#rvNote") || {}).value || "");
    const label = "ทบทวนกรมธรรม์ · " + a[2] + (n ? " · ได้รายชื่อแนะนำ " + n + " คน" : "");
    S.acts.push({ id: nid("a"), agentId: p.agentId, prospectId: p.id, kind: "meet", code: "review", result: label, note, stg: STG.ISSUED, date: todayISO });
    p.reviewedAt = todayISO; p.last = todayISO; p.lastResult = label; p.noAnswer = 0;
    if (rv.n != null) { p.refAsked = todayISO; p.refAsks = (p.refAsks || 0) + 1; }
    if (rv.ans === "think") addCallback(p, iso(addDays(TODAY, 14)), "ติดตามหลังทบทวนกรมธรรม์");
    if (rv.tk) Object.assign(rv.tk, { status: "done", doneDate: todayISO, result: label });
    S.tasks.filter((t) => t.kind === "review" && t.prospectId === p.id && t.status !== "done").forEach((t) => Object.assign(t, { status: "done", doneDate: todayISO, result: label }));
    const more = rv.ans === "more", nx = reviewNext(p);
    rv = null; save(); dlg.close(); render(); toast("บันทึกผลการทบทวนแล้ว" + (nx ? " · ครั้งถัดไป " + thDate(nx, { month: "short", year: "numeric" }) : ""));
    if (n > 0) setTimeout(() => dlgReferral(p, n), 50); else if (more) setTimeout(() => dlgNeeds(p), 50);
  }
  dlg.addEventListener("close", () => { rv = null; });
  function afHtml() {
    const p = af.p, t = af.task, big = (k, cls, title, sub) => axBtn({ tone: CV_TONE[cls] || "info", face: FACE_OF[k] || "", icon: CV_ICO[k], t: title, sub, attrs: ' data-af="' + k + '"' });
    // a care task (birthday, life event, check-in) brings its ready-made message, with nothing about selling
    const msg = t && t.kind === "care" ? '<div class="ct-steps" style="margin-bottom:12px"><b>ข้อความตัวอย่าง</b><p class="care-msg">' + esc(careMsg(t, p)) + '</p><button class="btn sm" type="button" data-af="copy">คัดลอกข้อความ</button></div>' : "";
    if (af.step === "reach") return msg + '<p class="cv-q">ติดต่อได้ไหม?</p><div class="ax-bar">' + big("talked", "go", "คุยได้", "เลือกเรื่องที่คุย") + big("callback", "", CALL_BACK, "เลือกวันที่") + big("noanswer", "", NO_REPLY, 'ไม่รับสาย หรือ<span class="nw">ไม่ตอบแชท</span>') + "</div>";
    if (af.step === "callback") return '<p class="cv-q">ลูกค้าขอให้ติดต่อกลับวันไหน?</p><div class="cf-when"><label class="lbl" for="afDate">วันที่ติดต่อกลับ</label><input type="date" id="afDate" value="' + iso(addDays(TODAY, 1)) + '" min="' + todayISO + '"></div><div class="step-nav eq"><button class="btn" type="button" data-af="back">ย้อนกลับ</button><button class="btn primary" type="button" data-af="saveCb">บันทึก</button></div>';
    const on = (k) => af.topics.includes(k), pol = polLast(p);
    return msg + '<p class="cv-q">คุยเรื่องอะไร <small>เลือกได้หลายข้อ</small></p><div class="pf-chips">' +
      AF_TOPICS.filter(([k]) => k !== "deliver" || (pol && !pol.delivered)).map(([k, l]) => '<button type="button" class="pf-chip" data-aft="' + k + '" aria-pressed="' + on(k) + '">' + l + "</button>").join("") + "</div>" +
      (on("ref") ? '<p class="cv-q cf-sub">ได้รายชื่อกี่คน <small>บันทึกชื่อในขั้นถัดไป</small></p><div class="pf-chips">' + [0, 1, 2, 3, 4, 5].map((n) => '<button type="button" class="pf-chip" data-afn="' + n + '" aria-pressed="' + (af.n === n) + '">' + (n ? n + " คน" : "ยังไม่ได้") + "</button>").join("") + "</div>" : "") +
      (on("deliver") ? '<p class="cv-q cf-sub">ส่งมอบทางไหน</p><div class="pf-chips">' + DELIVER_CH.map((t) => '<button type="button" class="pf-chip" data-afch="' + esc(t) + '" aria-pressed="' + (af.deliverCh === t) + '">' + t + "</button>").join("") + "</div>" + (isOth(af.deliverCh) ? othField("dch:" + af.p.id, "ช่องทางส่งมอบ", "", "เช่น ฝากไว้ที่สาขา") : "") +
        '<label class="rv-opt"><input type="checkbox" id="afRemind"' + (af.remind === false ? "" : " checked") + '><span><b>ใส่เตือนครบรอบในปฏิทิน</b><small>ระบบเตือนล่วงหน้า ' + REVIEW_DAYS + " วันก่อนครบรอบทบทวนกรมธรรม์ทุกปี</small></span></label>" : "") +
      (on("more") ? '<p class="muted ct-note">หลังบันทึก ระบบจะเปิดตัวช่วยความต้องการ เพื่อคุยเรื่องความคุ้มครองที่ลูกค้าสนใจ</p>' : "") +
      (on("service") ? '<p class="muted ct-note">เรื่องเคลมและบริการ แนะนำให้ลูกค้าติดต่อช่องทางของบริษัท · จดสั้นๆ ได้ด้านล่าง ไม่ต้องใส่ข้อมูลสุขภาพ</p>' : "") +
      noteField("afNote", tcDraft.get("af:" + af.p.id), { ph: "เช่น ลูกค้าสบายดี ฝากสวัสดีครอบครัว" }) +
      '<div class="step-nav eq"><button class="btn" type="button" data-af="back">ย้อนกลับ</button><button class="btn after-btn" type="button" data-af="save"' + (af.topics.length ? "" : " disabled") + ">บันทึก</button></div>";
  }
  function afSave(kind) {
    const p = af.p, t = af.task;
    if (kind !== "noanswer" && kind !== "callback" && af.topics.includes("deliver") && isOth(af.deliverCh) && othNeed("dch:" + p.id)) return; // V364
    const note = cleanNote(($("#afNote") || {}).value || ""); tcDraft.set("af:" + p.id, "");
    let label;
    if (kind === "noanswer") { label = NO_REPLY; p.noAnswer = (p.noAnswer || 0) + 1; }
    else if (kind === "callback") { const d = ($("#afDate") || {}).value || iso(addDays(TODAY, 1)); addCallback(p, d, "ลูกค้าขอให้ติดต่อกลับ"); label = CALL_BACK; }
    else {
      const names = af.topics.map((k) => AF_TOPICS.find((x) => x[0] === k)[1]);
      if (af.topics.includes("deliver")) { const pol = polLast(p); if (pol) { pol.delivered = todayISO; if (af.deliverCh) pol.deliverCh = isOth(af.deliverCh) ? "อื่น ๆ: " + othVal("dch:" + p.id) : af.deliverCh; } const rm = $("#afRemind"); if (rm && !rm.checked) p.remind = false; else delete p.remind; } // V305
      if (af.topics.includes("ref")) { p.refAsked = todayISO; p.refAsks = (p.refAsks || 0) + 1; }
      label = "หลังการขาย · " + names.join(", ") + (af.topics.includes("ref") ? " (ได้ " + af.n + " คน)" : "");
      p.noAnswer = 0;
    }
    S.acts.push({ id: nid("a"), agentId: p.agentId, prospectId: p.id, kind: "call", code: kind === "noanswer" || kind === "callback" ? kind : "after", topics: kind === "noanswer" || kind === "callback" ? [] : af.topics.slice(), result: label, note, stg: isClient(p) ? STG.ISSUED : p.stage, date: todayISO });
    p.last = todayISO; p.lastResult = label;
    // the task that brought the agent here, or any open one for this customer today
    const tk = t || S.tasks.find((x) => x.prospectId === p.id && x.date <= todayISO && x.status !== "done" && (x.kind === "care" || x.kind === "callback" || x.kind === "appt" || CALLS.includes(x.kind)));
    if (tk) { if (kind === "noanswer") { tk.attempts = (tk.attempts || 0) + 1; tk.status = "done"; tk.doneDate = todayISO; tk.result = NO_REPLY + " " + tk.attempts + " ครั้ง"; } else { tk.status = "done"; tk.doneDate = todayISO; tk.result = label; } }
    const n = af.n, more = kind === "save" && af.topics.includes("more"), refs = kind === "save" && af.topics.includes("ref") && n > 0;
    af = null; save(); dlg.close(); render(); toast("บันทึกการติดต่อลูกค้าเรียบร้อยแล้ว");
    if (refs) setTimeout(() => dlgReferral(p, n), 50);
    else if (more) setTimeout(() => dlgNeeds(p), 50);
  }
  dlgForm.addEventListener("click", (e) => {
    if (!af) return;
    const b = e.target.closest("[data-af],[data-aft],[data-afn],[data-afch]"); if (!b) return;
    const draw = () => { const note = ($("#afNote") || {}).value, box = $("#afBody"), rm = $("#afRemind"); if (rm) af.remind = rm.checked; if (note != null) tcDraft.set("af:" + af.p.id, note); if (box) box.innerHTML = afHtml(); if (note && $("#afNote")) $("#afNote").value = note; };
    if (b.dataset.aft) { const k = b.dataset.aft, i = af.topics.indexOf(k); i >= 0 ? af.topics.splice(i, 1) : af.topics.push(k); return draw(); }
    if (b.dataset.afn != null) { af.n = +b.dataset.afn; return draw(); }
    if (b.dataset.afch != null) { af.deliverCh = af.deliverCh === b.dataset.afch ? "" : b.dataset.afch; return draw(); }
    const k = b.dataset.af;
    if (k === "copy") { const m = careMsg(af.task, af.p); try { navigator.clipboard.writeText(m).then(() => toast("คัดลอกข้อความแล้ว"), () => toast("คัดลอกไม่ได้ ให้กดค้างที่ข้อความเพื่อเลือก")); } catch (err) { toast("คัดลอกไม่ได้ ให้กดค้างที่ข้อความเพื่อเลือก"); } return; }
    if (k === "talked") { af.step = "talk"; return draw(); }
    if (k === "callback") { af.step = "callback"; return draw(); }
    if (k === "back") { af.step = "reach"; return draw(); }
    if (k === "noanswer") return afSave("noanswer");
    if (k === "saveCb") return afSave("callback");
    if (k === "save") return afSave("save");
  });
  dlg.addEventListener("close", () => { af = null; });
  // names a customer gave: names only, linked back to who referred them
  function dlgReferral(p, n) {
    openDialog("รายชื่อที่ " + esc(pName(p)) + " แนะนำ", '<p class="dlg-sub">ใส่แค่ชื่อหรือชื่อเล่นก็พอ ระบบจำว่าใครแนะนำมา</p><ol class="five-list">' + Array.from({ length: n }, (_, i) => '<li><label class="five-n" for="ref' + i + '">' + (i + 1) + '</label><input class="five-in" id="ref' + i + '" name="r' + i + '" autocomplete="off" aria-label="ชื่อคนที่ ' + (i + 1) + '"></li>').join("") + "</ol>",
      (d) => {
        const names = Object.keys(d).filter((k) => /^r\d$/.test(k)).map((k) => khun(d[k])).filter(Boolean);
        if (!names.length) { toast("กรุณากรอกอย่างน้อย 1 ชื่อ"); return false; }
        names.forEach((name) => S.prospects.push({ id: nid("p"), agentId: p.agentId, source: SOURCES[0], temp: "warm", stage: 0, listed: true, created: todayISO, addedAt: Date.now() * 1000 + S.seq, last: null, lastResult: null, note: "", name, phone: "", line: "", age: "", job: "", met: MET[3], refBy: p.id, status: "new" }));
        const at = S.tasks.find((t) => t.kind === "add" && t.date === todayISO && t.agentId === p.agentId); if (at) syncAddTask(at);
        toast("บันทึกรายชื่อแนะนำ " + names.length + " คนแล้ว · ขอบคุณ" + pName(p));
      }, "บันทึกรายชื่อ");
    setTimeout(() => { const f = $("#ref0"); if (f) f.focus(); }, 0);
  }
