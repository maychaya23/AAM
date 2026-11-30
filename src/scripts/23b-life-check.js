  /* ---------- V309 · ชีวิตดี 4 ด้าน (items from V308): a stand-alone test, one side at a time ----------
     Items and scoring = the company booklet "4 บัญชีชีวิต" word for word (deposit +1, withdrawal −1 · 6–8 / 3–5 / 0–2 / < 0 · the balance check).
     Customer mode is full screen (no menu, no other names). กายฟิต and ใจสมดุล are answered privately (health). Nothing the customer answers
     is stored: when the agent records, only the date and the account the customer chose to grow are kept (p.lc + one history line). */
  const LC_ACC = [
    { k: "money", t: "เงินพร้อม", full: "บัญชีการเงิน", c: "#4666BC", ink: "#4666BC", ico: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>', about: "เงินสำรอง หนี้สิน การออม",
      dep: ["จดบันทึกรายรับ–รายจ่ายอย่างน้อย ≥ 4 ครั้ง/สัปดาห์", "มีเงินสำรองฉุกเฉิน ≥ 3–6 เท่าของค่าใช้จ่ายรายเดือน", "ออมเงินอย่างสม่ำเสมอ ≥ 10% ของรายได้ต่อเดือน", "ยอดผ่อนชำระหนี้สินรายเดือน ไม่เกิน 45% ของรายได้ต่อเดือน", "มีเป้าหมายทางการเงินชัดเจน เช่น บ้าน เกษียณ ครอบครัว หรือสุขภาพ", "มีความคุ้มครองทางการเงินพื้นฐาน เช่น ประกันสุขภาพ / ประกันชีวิต / กองทุนเพื่อการเลี้ยงชีพ", "มีการทบทวนสถานะการเงินของตัวเองอย่างน้อยปีละ 1 ครั้ง", "มีการลงทุน หรือออมระยะยาวอย่างต่อเนื่อง"],
      wd: ["ไม่เคยตรวจสอบรายรับ–รายจ่ายของตัวเองในแต่ละเดือน", "ซื้อของเพราะความเครียดหรืออารมณ์ มากกว่า 3 ครั้ง/เดือน", "ใช้จ่ายเกินรายได้มากกว่า 3 เดือนต่อเนื่อง", "ไม่มีเงินสำรองฉุกเฉิน หรือมีน้อยกว่า 6 เดือนของค่าใช้จ่ายรายเดือน", "ยอดผ่อนชำระหนี้สินรายเดือนสูงกว่า 45% ของรายได้ต่อเดือน", "ไม่มีแผนรองรับเหตุฉุกเฉินด้านสุขภาพ อุบัติเหตุ หรือรายได้สะดุด", "ไม่เคยทบทวนสถานะการเงินของตัวเอง ติดต่อกันเกิน 2 ปี", "ไม่เคยวางแผนการออมระยะยาว หรือลงทุน"] },
    { k: "bond", t: "ความสัมพันธ์ดี", full: "บัญชีความสัมพันธ์", c: "#00ACBF", ink: "#008A99", ico: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20c0-3 2.7-5 6-5s6 2 6 5M14 15.3c.6-.2 1.3-.3 2-.3 3.3 0 6 2 6 5"/>', about: "ครอบครัว คนสำคัญ เวลาคุณภาพ",
      dep: ["ใช้เวลาคุณภาพกับครอบครัว หรือคนสำคัญ อย่างน้อย 1 ครั้ง/สัปดาห์", "พูดคุยกันแบบไม่เล่นมือถือไปด้วยอย่างน้อย 15 นาที/วัน", "โทรหา หรือทักหาคนสำคัญอย่างน้อย 1 ครั้ง/สัปดาห์", "รับฟังอีกฝ่ายอย่างตั้งใจ โดยไม่ขัดจังหวะเป็นประจำ", "จำและใส่ใจวันสำคัญ หรือเรื่องเล็ก ๆ ที่อีกฝ่ายให้ความสำคัญ", "ตอบข้อความจากคนสำคัญภายใน 24 ชั่วโมงอย่างสม่ำเสมอ", "มีคนใกล้ชิดที่สามารถพูดคุย แลกเปลี่ยนความคิดอย่างน้อย 1 คน", "เคลียร์ความเข้าใจ หรือพูดคุยกันเมื่อมีปัญหาภายใน 3 วัน"],
      wd: ["ทำงานจนไม่มีเวลาคุณภาพให้คนใกล้ตัว นานกว่า 2 สัปดาห์", "ใช้งานมือถือ/หน้าจอระหว่างพูดคุยกับคนใกล้ตัวเป็นประจำ", "อยู่ด้วยกันแต่แทบไม่มีบทสนทนา หรือการรับฟังกันจริง ๆ", "ยกเรื่องงาน หรือความเครียดมาลงกับคนรอบตัวบ่อย", "ไม่เคยโทร/ส่งข้อความทักทายในวันพิเศษของคนสำคัญ ติดต่อกันเกิน 3 ครั้ง", "อ่านแต่ไม่ตอบ หรือเมินการสื่อสารจากคนสำคัญบ่อยครั้ง", "ผิดนัด ยกเลิกนัด หรือเลื่อนเวลาสำคัญซ้ำ ๆ โดยไม่อธิบาย", "เก็บความไม่พอใจ หรือความขัดแย้งไว้ โดยไม่พูดคุยเกิน 1 สัปดาห์"] },
    { k: "body", t: "กายฟิต", full: "บัญชีสุขภาพกาย", c: "#4DAEE8", ink: "#2586C4", priv: true, ico: '<circle cx="12" cy="5" r="2"/><path d="M5 9l7 2 7-2M12 11v5l-3 6M12 16l3 6"/>', about: "สุขภาพและการดูแลตัวเอง",
      dep: ["นอนหลับไม่น้อยกว่า 7 ชั่วโมง/คืน อย่างน้อย 5 วัน/สัปดาห์", "ออกกำลังกาย อย่างน้อย 150 นาที/สัปดาห์", "เดินเฉลี่ย ≥ 6,000–8,000 ก้าว/วัน", "กินอาหารหวาน มัน เค็ม หรือของทอดไม่เกิน 2 ครั้ง/สัปดาห์", "ดื่มน้ำเพียงพออย่างน้อย 6–8 แก้ว/วัน", "ดื่มแอลกอฮอล์ไม่เกินเกณฑ์สุขภาพ (ไม่เกิน 2 drink/day สำหรับผู้ชาย หรือ 1 drink/day สำหรับผู้หญิง และไม่เกิน 5 วัน/สัปดาห์)", "ไม่สูบบุหรี่", "ตรวจสุขภาพประจำปีอย่างน้อยปีละ 1 ครั้ง"],
      wd: ["นอน < 6 ชั่วโมง/คืน ติดต่อกัน ≥ 3 วัน/สัปดาห์", "ไม่ออกกำลังกายเลยตลอด 1 สัปดาห์", "นั่งต่อเนื่อง > 2 ชั่วโมง โดยไม่ลุกขยับเป็นประจำ", "กินอาหารฟาสต์ฟู้ด / ของทอด / น้ำหวาน ≥ 4 ครั้ง/สัปดาห์", "ดื่มน้ำน้อยกว่า < 4 แก้ว/วัน เป็นประจำ", "ดื่มแอลกอฮอล์ ≥ 3 ครั้ง/สัปดาห์", "สูบบุหรี่ หรือได้รับควันบุหรี่เป็นประจำ", "ไม่ตรวจสุขภาพติดต่อกัน ≥ 2 ปี"] },
    { k: "mind", t: "ใจสมดุล", full: "บัญชีสุขภาพใจ", c: "#A6D71C", ink: "#6F9611", priv: true, ico: '<path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z"/><path d="M9 11h6"/>', about: "การพักผ่อน ความเครียด พลังใจ",
      dep: ["มีเวลาอยู่กับตัวเองแบบสงบ อย่างน้อย 10 นาที/วัน", "พูดคุยหรือระบายความรู้สึกกับคนที่ไว้ใจ อย่างน้อย 1 ครั้ง/สัปดาห์", "ฝึกหายใจลึก / mindfulness / meditation อย่างน้อย 3 วัน/สัปดาห์", "พักจากหน้าจอระหว่างวัน ครั้งละ 5–10 นาที อย่างน้อย 2 ครั้ง/วัน", "มีเวลาพักผ่อนจริง ๆ โดยไม่ทำงาน อย่างน้อย 1 วัน/สัปดาห์", "ใช้ Social Media ไม่เกิน 3 ชั่วโมง/วัน", "รู้สึกสดชื่น หรือมีพลังเมื่อตื่นนอน ≥ 4 วัน/สัปดาห์", "มีช่วงเวลาอยู่กับธรรมชาติ หรือกิจกรรมที่ช่วยให้ใจสงบ ≥ 1 ครั้ง/สัปดาห์"],
      wd: ["คิดมาก หรือกังวลจนรบกวนการนอน ≥ 3 ครั้ง/สัปดาห์", "ทำงานต่อเนื่องโดยแทบไม่มีเวลาพัก ≥ 5 วัน/สัปดาห์", "รู้สึกหมดพลัง หรือ burnout บ่อย ≥ 3 วัน/สัปดาห์", "ใช้มือถือ หรือหน้าจอก่อนนอน > 1 ชั่วโมง/คืนเป็นประจำ", "ไม่มีวันพักผ่อนจริง ๆ ติดต่อกัน > 2 สัปดาห์", "ใช้ Social Media > 5 ชั่วโมง/วัน", "รู้สึกหงุดหงิด อารมณ์เสีย หรือเหนื่อยใจแทบทุกวัน", "ไม่มีเวลาทำสิ่งที่ตัวเองชอบติดต่อกัน > 2 สัปดาห์"] }
  ];
  const lcAcc = (k) => LC_ACC.find((a) => a.k === k);
  const lcSvg = (p, s) => '<svg viewBox="0 0 24 24" class="lk-ic" aria-hidden="true"' + (s ? ' style="width:' + s + "px;height:" + s + 'px"' : "") + ">" + p + "</svg>";
  const LW_I = { play: '<path d="M8 5l11 7-11 7z"/>', img: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="M21 16l-5-5-8 8"/>', back: '<path d="M15 6l-6 6 6 6"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>' };
  // scores and the booklet's words for them
  const lcLevel = (v) => (v >= 6 ? ["แข็งแรงดี", "ok"] : v >= 3 ? ["เริ่มมีจุดที่ควรเติม", "warm"] : v >= 0 ? ["เริ่มรั่วไหล", "hot"] : ["เสี่ยงติดลบ", "hot"]);
  function lcBalance(sc) {
    const v = LC_ACC.map((a) => sc[a.k]), neg = v.filter((x) => x < 0).length, deep = v.filter((x) => x < -3).length, hi = v.filter((x) => x >= 6).length;
    if (deep >= 2 || (hi === 1 && neg === 3)) return ["เสี่ยงเสียสมดุลระยะยาว", "hot", "มีด้านที่ต่ำกว่า −3 หลายด้าน หรือมีด้านเดียวที่สูงมากแต่ด้านอื่นติดลบ"];
    if (neg === 0 && v.filter((x) => x >= 4).length >= 3) return ["ชีวิตสมดุล", "ok", "ไม่มีด้านที่ติดลบ และอย่างน้อย 3 ด้านได้ 4 คะแนนขึ้นไป"];
    return ["เริ่มเสียสมดุล", "warm", neg ? "มี " + neg + " ด้านต่ำกว่า 0" : Math.max(...v) - Math.min(...v) > 6 ? "คะแนนระหว่างด้านห่างกันมากกว่า 6" : "ยังมีไม่ถึง 3 ด้านที่ได้ 4 คะแนนขึ้นไป"];
  }
  // V309 · the whole test lives here and in memory only: { step: name|hub|q|done|back, name, k (side), i (item 0–15), ans: { side: [16 × true|false] } }
  let lw = null;
  const lwItems = (a) => a.dep.map((t) => ({ t, sign: 1 })).concat(a.wd.map((t) => ({ t, sign: -1 })));
  const lwDone = (k) => { const a = lw.ans[k] || []; for (let i = 0; i < 16; i++) if (typeof a[i] !== "boolean") return false; return true; };
  const lwScore = (k) => { const a = lw.ans[k] || []; return lwItems(lcAcc(k)).reduce((s, q, i) => s + (a[i] ? q.sign : 0), 0); };
  // V312 · one infographic per item (64), in the look of the company booklet: flat shapes, its blues, teal and lime, the gold ฿ coin.
  // Each picture = one main object + the item's own figure in a round tag (account colour for a deposit, orange for a withdrawal).
  const LW_ART = (() => {
    const P = "#4666BC", PD = "#2F4A9A", SK = "#4DAEE8", SKL = "#9DD3F3", TL = "#00ACBF", LM = "#A6D71C", LMD = "#8CC21A", LN = "#D8E6F6", SH = "#C3D6F0", INK = "#1F2A44", GR = "#B9C8EA", OR = "#F0932B", RD = "#E8604C", CR = "#F28B7B", GD = "#FBC93D";
    // layout: the tag always sits at the same top-right spot; the picture itself is centred (and evened in size) on the pale disc from the measured table LAY
    const TAGX = 268, TAGY = 50, TAGR = 38;
    const split = (inner) => { const m = /<!--T\|([^|]*)\|([^|]*)\|([^>]*)-->/.exec(inner || ""); return { tag: m, body: (inner || "").replace(/<!--T\|[^>]*-->/g, "") }; };
    const frame = (inner, lay) => { const p = split(inner), L = lay || [0, 0, 1], cx = p.tag ? 142 : 160, cy = p.tag ? 108 : 102;
      return '<svg viewBox="0 0 320 200" aria-hidden="true" font-family="Prompt, sans-serif"><circle cx="' + cx + '" cy="' + cy + '" r="86" fill="#E6F3FD"/><g transform="translate(' + L[0] + " " + L[1] + ") scale(" + L[2] + ')">' + p.body + "</g>" +
        (p.tag ? (p.tag[1] === "ok" ? ok(TAGX, TAGY, 30) : label(TAGX, TAGY, p.tag[1], p.tag[2], p.tag[3])) : "") + "</svg>"; };
    const mark = (c, b, s) => "<!--T|" + c + "|" + b + "|" + (s || "") + "-->", TOK = "<!--T|ok||-->";
    const G = (x, y, s, inner) => '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' + inner + "</g>";
    const label = (x, y, c, big, small) => { const r = TAGR, fs = big.length > 6 ? 14 : big.length > 5 ? 16 : big.length > 4 ? 18 : big.length > 3 ? 21 : 25;
      return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/><text x="' + x + '" y="' + (y + (small ? 3 : fs * 0.35)) + '" text-anchor="middle" font-size="' + fs + '" font-weight="600" fill="#fff">' + big + "</text>" + (small ? '<text x="' + x + '" y="' +  (y + 19) + '" text-anchor="middle" font-size="12" font-weight="500" fill="#fff">' + small + "</text>" : ""); };
    const coin = (x, y, r) => '<ellipse cx="' + x + '" cy="' + (y + r + 3) + '" rx="' + r * 0.8 + '" ry="' + r * 0.14 + '" fill="#B9CDEB" opacity=".6"/><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#F5B21E"/><circle cx="' + x + '" cy="' + y + '" r="' + r * 0.76 + '" fill="#FBC93D" stroke="#E79A0C" stroke-width="' + r * 0.07 + '"/>' +
      '<text x="' + x + '" y="' + (y + r * 0.38) + '" text-anchor="middle" font-size="' + r * 1.05 + '" font-weight="700" fill="#fff">฿</text>';
    const stack = (x, base, n) => { let s = '<ellipse cx="' + x + '" cy="' + (base + 2) + '" rx="30" ry="6" fill="#B9CDEB" opacity=".6"/>'; for (let k = 0; k < n; k++) { const y = base - k * 9; s += '<rect x="' + (x - 24) + '" y="' + (y - 7) + '" width="48" height="7" fill="#E79A0C"/><ellipse cx="' + x + '" cy="' + y + '" rx="24" ry="6" fill="#E79A0C"/><ellipse cx="' + x + '" cy="' + (y - 7) + '" rx="24" ry="6" fill="#FBC93D"/>'; } return s; };
    const badge = (x, y, r, c, path) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/><g transform="translate(' + (x - 12) + " " + (y - 12) + ')" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + path + "</g>";
    const drops = (pts) => pts.map(([x, y]) => '<path d="M' + x + " " + y + 'q-8 12 0 17 8-5 0-17z" fill="' + SKL + '"/>').join("");
    const sheet = (x, y, w, h) => '<rect x="' + (x + 6) + '" y="' + (y + 6) + '" width="' + w + '" height="' + h + '" rx="12" fill="' + SH + '"/><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="12" fill="#fff"/>';
    const bar = (x, y, w) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="8" rx="4" fill="' + LN + '"/>';
    const HEART = '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>', PLUS = '<path d="M12 6v12M6 12h12"/>', HOUSE = '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>';
    // pictograms, each drawn around its own centre
    const person = (x, y, s, c) => G(x, y, s, '<circle cx="0" cy="-26" r="14" fill="' + c + '"/><path d="M-24 28v-10a24 24 0 0 1 48 0v10z" fill="' + c + '"/>');
    const sit = (x, y, s, c) => G(x, y, s, '<circle cx="0" cy="-36" r="13" fill="' + c + '"/><path d="M-16 8v-14a16 16 0 0 1 32 0v14z" fill="' + c + '"/><path d="M-38 22c0-10 17-14 38-14s38 4 38 14-17 10-38 10-38 0-38-10z" fill="' + c + '"/>');
    const heart = (x, y, s, c) => G(x, y, s, '<path d="M0 16C-22 2-20-16-8-16c4 0 7 2 8 5 1-3 4-5 8-5 12 0 14 18-8 32z" fill="' + c + '"/>');
    const moon = (x, y, s) => G(x, y, s, '<path d="M6-24a25 25 0 1 0 20 38A20 20 0 0 1 6-24z" fill="' + GD + '"/>');
    const sun = (x, y, s) => G(x, y, s, '<g stroke="#F5B21E" stroke-width="5" stroke-linecap="round"><path d="M0-30v-9M0 30v9M-30 0h-9M30 0h9M-21-21l-6-6M21-21l6-6M-21 21l-6 6M21 21l6 6"/></g><circle r="19" fill="' + GD + '"/>');
    const clock = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/><circle cx="' + x + '" cy="' + y + '" r="' + r * 0.76 + '" fill="#fff"/><path d="M' + x + " " + (y - r * 0.5) + "V" + y + "l" + r * 0.36 + " " + r * 0.2 + '" fill="none" stroke="' + c + '" stroke-width="' + r * 0.14 + '" stroke-linecap="round" stroke-linejoin="round"/>';
    const bubble = (x, y, w, h, c, left, dash) => (dash ? '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="14" fill="none" stroke="' + c + '" stroke-width="3.5" stroke-dasharray="7 7"/>' :
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="14" fill="' + c + '"/><path d="M' + (left ? x + 16 : x + w - 16) + " " + (y + h - 2) + (left ? "l-4 15 22-15z" : "l4 15-22-15z") + '" fill="' + c + '"/>');
    const dots3 = (x, y) => [-13, 0, 13].map((d) => '<circle cx="' + (x + d) + '" cy="' + y + '" r="4.5" fill="#fff"/>').join("");
    const tick = (x, y, s) => '<path d="M' + (x - 9 * s) + " " + y + "l" + 6 * s + " " + 6 * s + " " + 12 * s + " " + -13 * s + '" fill="none" stroke="#fff" stroke-width="' + 4.5 * s + '" stroke-linecap="round" stroke-linejoin="round"/>';
    const ok = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + LM + '"/>' + tick(x, y + 1, r / 18);
    const xmark = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + RD + '"/><path d="M' + (x - r * 0.4) + " " + (y - r * 0.4) + "l" + r * 0.8 + " " + r * 0.8 + "M" + (x + r * 0.4) + " " + (y - r * 0.4) + "l" + -r * 0.8 + " " + r * 0.8 + '" stroke="#fff" stroke-width="' + r * 0.24 + '" stroke-linecap="round"/>';
    const noSign = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="' + RD + '" stroke-width="' + r * 0.17 + '"/><path d="M' + (x - r * 0.68) + " " + (y - r * 0.68) + "L" + (x + r * 0.68) + " " + (y + r * 0.68) + '" stroke="' + RD + '" stroke-width="' + r * 0.17 + '" stroke-linecap="round"/>';
    const phone = (x, y, s, c, inner) => G(x, y, s, '<rect x="-24" y="-44" width="48" height="88" rx="10" fill="' + c + '"/><rect x="-19" y="-36" width="38" height="68" rx="4" fill="#fff"/><circle cx="0" cy="38" r="3" fill="#fff"/>' + (inner || ""));
    const laptop = (x, y, s, c, inner) => G(x, y, s, '<rect x="-44" y="-34" width="88" height="58" rx="7" fill="' + c + '"/><rect x="-37" y="-27" width="74" height="44" rx="3" fill="#fff"/><path d="M-58 24h116l-8 12h-100z" fill="' + PD + '"/>' + (inner || ""));
    const cal = (x, y, s, c, inner) => G(x, y, s, '<rect x="-38" y="-34" width="84" height="80" rx="11" fill="' + SH + '"/><rect x="-42" y="-38" width="84" height="80" rx="11" fill="#fff"/><path d="M-42-18v-9a11 11 0 0 1 11-11h62a11 11 0 0 1 11 11v9z" fill="' + c + '"/><circle cx="-22" cy="-28" r="4" fill="#fff"/><circle cx="22" cy="-28" r="4" fill="#fff"/>' + (inner || ""));
    const week = (x, y, cols) => '<rect x="' + (x - 16) + '" y="' + (y - 14) + '" width="' + (cols.length * 20 + 12) + '" height="28" rx="14" fill="#fff"/>' + cols.map((c, i) => (c ? '<circle cx="' + (x + i * 20) + '" cy="' + y + '" r="7" fill="' + c + '"/>' : '<circle cx="' + (x + i * 20) + '" cy="' + y + '" r="6" fill="none" stroke="' + SKL + '" stroke-width="2.5" stroke-dasharray="4 4"/>')).join("");
    const glass = (x, y, full) => '<path d="M' + (x - 12) + " " + (y - 19) + 'h24l-3.5 38h-17z" fill="#fff" stroke="' + SKL + '" stroke-width="2.5" stroke-linejoin="round"' + (full ? "" : ' stroke-dasharray="5 5"') + "/>" + (full ? '<path d="M' + (x - 10.4) + " " + (y - 4) + 'h20.8l-1.9 21h-17z" fill="' + SK + '"/>' : "");
    const battery = (level, c) => '<rect x="-46" y="-25" width="86" height="50" rx="11" fill="#fff" stroke="' + PD + '" stroke-width="5"/><rect x="42" y="-9" width="9" height="18" rx="3" fill="' + PD + '"/>' + [0, 1, 2, 3].map((i) => (i < level ? '<rect x="' + (-37 + i * 18) + '" y="-16" width="14" height="32" rx="4" fill="' + c + '"/>' : "")).join("");
    const cig = (x, y, s) => G(x, y, s, '<rect x="-36" y="-6" width="54" height="12" rx="2" fill="#fff" stroke="' + SH + '" stroke-width="2"/><rect x="16" y="-6" width="20" height="12" rx="2" fill="' + OR + '"/>');
    const smoke = (x, y) => '<path d="M' + x + " " + y + 'c-9-9 9-15 0-25s9-15 0-24" fill="none" stroke="' + GR + '" stroke-width="6" stroke-linecap="round"/>';
    const tree = (x, y, s) => G(x, y, s, '<rect x="-5" y="8" width="10" height="30" rx="3" fill="' + PD + '"/><circle cx="-15" cy="4" r="16" fill="' + LMD + '"/><circle cx="15" cy="4" r="16" fill="' + LMD + '"/><circle cx="0" cy="-12" r="24" fill="' + LM + '"/>');
    const cloud = (x, y, s, c) => G(x, y, s, '<path d="M-34 16a16 16 0 0 1 4-31 24 24 0 0 1 45-5 19 19 0 0 1 19 36z" fill="' + c + '"/>');
    const bolt = (x, y, s) => G(x, y, s, '<path d="M4-20l-16 24h12l-6 20 22-28h-13l8-16z" fill="#F5B21E"/>');
    const dumbbell = (x, y, s, c, d) => G(x, y, s, '<rect x="-30" y="-5" width="60" height="10" rx="4" fill="' + d + '"/><rect x="-44" y="-20" width="16" height="40" rx="6" fill="' + c + '"/><rect x="28" y="-20" width="16" height="40" rx="6" fill="' + c + '"/><rect x="-54" y="-12" width="10" height="24" rx="4" fill="' + c + '"/><rect x="44" y="-12" width="10" height="24" rx="4" fill="' + c + '"/>');
    const burger = (x, y, s) => G(x, y, s, '<path d="M-34-4a34 26 0 0 1 68 0z" fill="#F0A93B"/><rect x="-36" y="-2" width="72" height="8" rx="4" fill="' + LM + '"/><rect x="-34" y="7" width="68" height="11" rx="5" fill="#8A5A3C"/><path d="M-34 20h68v4a10 10 0 0 1-10 10h-48a10 10 0 0 1-10-10z" fill="#F0A93B"/>');
    const cup = (x, y, s, c) => G(x, y, s, '<path d="M6-28l8-22" stroke="' + PD + '" stroke-width="5" stroke-linecap="round"/><path d="M-18-22h36l-5 50h-26z" fill="' + c + '"/><rect x="-22" y="-28" width="44" height="8" rx="4" fill="' + PD + '"/>');
    const wine = (x, y, s, c) => G(x, y, s, '<path d="M-18-34h36c0 26-6 36-18 36s-18-10-18-36z" fill="#fff" stroke="' + SKL + '" stroke-width="3"/><path d="M-16-14h32c-2 10-7 14-16 14s-14-4-16-14z" fill="' + c + '"/><rect x="-2.5" y="2" width="5" height="26" fill="' + SKL + '"/><rect x="-14" y="27" width="28" height="6" rx="3" fill="' + SKL + '"/>');
    const bottle = (x, y, s, c) => G(x, y, s, '<rect x="-7" y="-46" width="14" height="22" rx="3" fill="' + c + '"/><path d="M-7-26c-10 6-10 12-10 18v36a6 6 0 0 0 6 6h22a6 6 0 0 0 6-6v-36c0-6 0-12-10-18z" fill="' + c + '"/><rect x="-17" y="-2" width="34" height="18" fill="#fff" opacity=".85"/>');
    const chair = (x, y, s, c) => G(x, y, s, '<path d="M-20 18v26M24 18v26" stroke="' + PD + '" stroke-width="7" stroke-linecap="round"/><rect x="-26" y="-44" width="12" height="60" rx="5" fill="' + c + '"/><rect x="-26" y="6" width="56" height="12" rx="5" fill="' + c + '"/>');
    const clip = (x, y, s, c, inner) => G(x, y, s, '<rect x="-34" y="-40" width="76" height="92" rx="10" fill="' + SH + '"/><rect x="-38" y="-44" width="76" height="92" rx="10" fill="' + c + '"/><rect x="-30" y="-34" width="60" height="74" rx="5" fill="#fff"/><rect x="-14" y="-50" width="28" height="14" rx="6" fill="' + PD + '"/>' + (inner || ""));
    const gift = (x, y, s, c) => G(x, y, s, '<rect x="-24" y="-8" width="48" height="34" rx="5" fill="' + c + '"/><rect x="-28" y="-18" width="56" height="13" rx="4" fill="' + PD + '"/><rect x="-5" y="-18" width="10" height="44" fill="' + LM + '"/><path d="M0-18c-16-14-22 0 0 0zM0-18c16-14 22 0 0 0z" fill="' + LM + '"/>');
    const lock = (x, y, s, c) => G(x, y, s, '<path d="M-10-4v-8a10 10 0 0 1 20 0v8" fill="none" stroke="' + c + '" stroke-width="5"/><rect x="-15" y="-5" width="30" height="24" rx="5" fill="' + c + '"/>');
    const brief = (x, y, s, c) => G(x, y, s, '<path d="M-12-20v-6a6 6 0 0 1 6-6h12a6 6 0 0 1 6 6v6" fill="none" stroke="' + PD + '" stroke-width="6"/><rect x="-36" y="-20" width="72" height="50" rx="8" fill="' + c + '"/><rect x="-36" y="0" width="72" height="6" fill="' + PD + '"/><rect x="-7" y="-4" width="14" height="14" rx="3" fill="#fff"/>');
    const bed = (x, y, s, c) => G(x, y, s, '<rect x="-46" y="-26" width="10" height="48" rx="4" fill="' + PD + '"/><rect x="36" y="12" width="8" height="10" rx="2" fill="' + PD + '"/><rect x="-40" y="-2" width="84" height="16" rx="5" fill="' + c + '"/><rect x="-32" y="-13" width="26" height="13" rx="6" fill="#fff"/><path d="M-4-2c0-8 6-12 14-12h24a10 10 0 0 1 10 10v2z" fill="' + P + '"/>');
    const donut = (part, top) => '<circle cx="112" cy="104" r="54" fill="none" stroke="' + LM + '" stroke-width="32"/><circle cx="112" cy="104" r="54" fill="none" stroke="' + P + '" stroke-width="32" stroke-dasharray="' + (339.3 * part).toFixed(1) + ' 339.3" transform="rotate(-90 112 104)"/><circle cx="112" cy="104" r="38" fill="#fff"/>' +
      '<text x="112" y="98" text-anchor="middle" font-size="12.5" font-weight="500" fill="#5C6E8C">' + top + '</text><text x="112" y="121" text-anchor="middle" font-size="22" font-weight="600" fill="' + P + '">45%</text>' +
      '<rect x="204" y="70" width="104" height="34" rx="17" fill="#fff"/><circle cx="221" cy="87" r="8" fill="' + P + '"/><text x="236" y="92" font-size="13.5" font-weight="500" fill="' + INK + '">ผ่อนหนี้</text>' +
      '<rect x="204" y="112" width="104" height="34" rx="17" fill="#fff"/><circle cx="221" cy="129" r="8" fill="' + LM + '"/><text x="236" y="134" font-size="13.5" font-weight="500" fill="' + INK + '">เงินที่เหลือ</text>';

    const money = ((C, CD) => { const D = (b, s) => mark(CD, b, s), W = (b, s) => mark(OR, b, s); return [
      '<rect x="88" y="34" width="132" height="150" rx="12" fill="' + SH + '"/><rect x="82" y="28" width="132" height="150" rx="12" fill="' + P + '"/><rect x="100" y="28" width="114" height="150" rx="12" fill="#fff"/><rect x="100" y="28" width="14" height="150" fill="#fff"/>' +
        [58, 90, 122, 154].map((y, n) => '<circle cx="122" cy="' + y + '" r="10" fill="' + (n % 2 ? SK : LM) + '"/><path d="M117 ' + y + "h10" + (n % 2 ? "" : "M122 " + (y - 5) + "v10") + '" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>' + bar(140, y - 4, [56, 40, 50, 30][n])).join("") +
        '<g transform="translate(240 136) rotate(32)"><rect x="-8" y="-52" width="16" height="74" rx="5" fill="' + SK + '"/><rect x="-8" y="-52" width="16" height="16" rx="5" fill="' + P + '"/><path d="M-8 22h16l-8 16z" fill="' + PD + '"/></g>' + coin(56, 150, 20) + D("≥4", "ครั้ง/สัปดาห์", 268, 56),
      drops([[44, 70], [70, 34], [258, 40], [228, 22]]) + '<rect x="157" y="96" width="6" height="74" rx="3" fill="' + PD + '"/><path d="M160 170q0 12-11 12" fill="none" stroke="' + PD + '" stroke-width="6" stroke-linecap="round"/>' +
        '<path d="M68 100a92 76 0 0 1 184 0z" fill="' + P + '"/><path d="M129 100a31 76 0 0 1 62 0z" fill="' + SK + '"/><circle cx="160" cy="24" r="5" fill="' + PD + '"/>' + stack(108, 174, 4) + stack(206, 174, 6) + D("3–6", "เท่า", 278, 132),
      stack(84, 172, 2) + stack(142, 172, 4) + stack(200, 172, 6) + '<path d="M62 118L212 52" fill="none" stroke="' + LM + '" stroke-width="9" stroke-linecap="round"/><path d="M228 44l-30-2 14 28z" fill="' + LM + '"/>' + D("≥10%", "ของรายได้", 266, 122),
      donut(0.4, "ไม่เกิน"),
      '<path d="M58 178L150 66l92 112z" fill="' + SKL + '"/><path d="M130 178l62-74 62 74z" fill="' + SK + '"/><path d="M150 66l-19 23 11-4 8 9 8-9 11 4z" fill="#fff"/><rect x="148" y="28" width="5" height="40" rx="2" fill="' + PD + '"/><path d="M153 30l36 10-36 12z" fill="' + LM + '"/>' +
        '<path d="M96 176q26-10 30-34t22-38" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 11"/>' + badge(54, 132, 24, P, HOUSE) + badge(272, 88, 22, TL, HEART) + badge(84, 58, 19, LM, PLUS) + coin(268, 152, 20),
      '<path d="M160 26l62 20v46c0 42-27 66-62 80-35-14-62-38-62-80V46z" fill="' + P + '"/><path d="M160 26l62 20v46c0 42-27 66-62 80z" fill="' + SK + '"/>' + tick(160, 100, 2.4) + badge(62, 76, 22, TL, HEART) + badge(262, 62, 19, LM, PLUS) + coin(258, 150, 21),
      '<rect x="102" y="38" width="112" height="144" rx="12" fill="' + SH + '"/><rect x="96" y="32" width="112" height="144" rx="12" fill="' + P + '"/><rect x="106" y="44" width="92" height="122" rx="6" fill="#fff"/><rect x="130" y="24" width="44" height="20" rx="8" fill="' + PD + '"/>' +
        bar(118, 62, 58) + bar(118, 80, 40) + '<rect x="118" y="126" width="14" height="28" rx="3" fill="' + SKL + '"/><rect x="138" y="112" width="14" height="42" rx="3" fill="' + SK + '"/><rect x="158" y="100" width="14" height="54" rx="3" fill="' + LM + '"/>' +
        '<path d="M236 150l28 28" stroke="' + P + '" stroke-width="13" stroke-linecap="round"/><circle cx="216" cy="128" r="30" fill="#EAF6FD" stroke="' + PD + '" stroke-width="9"/>' + D("1", "ครั้ง/ปี", 60, 66),
      [[88, 36], [126, 58], [164, 84], [202, 112]].map(([x, h], n) => '<rect x="' + x + '" y="' + (172 - h) + '" width="28" height="' + h + '" rx="6" fill="' + (n < 2 ? SK : P) + '"/>').join("") +
        '<path d="M216 60V34" stroke="' + LM + '" stroke-width="5" stroke-linecap="round"/><path d="M216 44c-16 2-22-8-20-18 14-2 22 6 20 18z" fill="' + LM + '"/><path d="M216 38c14 2 20-6 18-16-12-2-20 4-18 16z" fill="' + LMD + '"/>' + coin(264, 144, 22) + coin(60, 150, 15),
      '<g transform="rotate(-10 112 112)">' + sheet(74, 52, 84, 112) + bar(88, 74, 52) + bar(88, 94, 36) + bar(88, 114, 46) + "</g>" + '<g transform="rotate(8 176 118)">' + sheet(134, 60, 84, 112) + bar(148, 82, 50) + bar(148, 102, 34) + bar(148, 122, 44) + bar(148, 142, 26) + "</g>" + W("?", "", 252, 62) + coin(250, 152, 18),
      '<path d="M110 80a19 19 0 0 1 38 0" fill="none" stroke="' + PD + '" stroke-width="6"/><rect x="92" y="78" width="74" height="96" rx="9" fill="' + P + '"/><path d="M166 98a16 16 0 0 1 32 0" fill="none" stroke="#2E8FCB" stroke-width="6"/><rect x="150" y="96" width="66" height="78" rx="9" fill="' + SK + '"/>' +
        '<path d="M218 120a11 11 0 0 1 22 0" fill="none" stroke="#7FA91E" stroke-width="5"/><rect x="206" y="118" width="46" height="56" rx="8" fill="' + LM + '"/>' + W("&gt;3", "ครั้ง/เดือน"),
      '<path d="M56 174h208" stroke="' + SH + '" stroke-width="4" stroke-linecap="round"/>' + [76, 142, 208].map((x) => '<rect x="' + x + '" y="118" width="24" height="54" rx="5" fill="' + LM + '"/><rect x="' + (x + 28) + '" y="78" width="24" height="94" rx="5" fill="' + P + '"/>').join("") +
        '<path d="M60 118h204" stroke="#7FA91E" stroke-width="3" stroke-dasharray="7 7"/>' +
        '<rect x="62" y="30" width="86" height="30" rx="15" fill="#fff"/><circle cx="78" cy="45" r="7" fill="' + LM + '"/><text x="92" y="50" font-size="13" font-weight="500" fill="' + INK + '">รายได้</text>' +
        '<rect x="158" y="30" width="96" height="30" rx="15" fill="#fff"/><circle cx="174" cy="45" r="7" fill="' + P + '"/><text x="188" y="50" font-size="13" font-weight="500" fill="' + INK + '">รายจ่าย</text>',
      '<rect x="112" y="68" width="104" height="112" rx="22" fill="' + SH + '"/><rect x="106" y="62" width="104" height="112" rx="22" fill="#F6FBFF" stroke="' + SKL + '" stroke-width="4"/><rect x="118" y="46" width="80" height="20" rx="8" fill="' + P + '"/>' +
        [142, 126, 110].map((y) => '<ellipse cx="158" cy="' + y + '" rx="34" ry="8" fill="none" stroke="' + SKL + '" stroke-width="3" stroke-dasharray="5 6"/>').join("") + '<ellipse cx="158" cy="160" rx="34" ry="8" fill="#E79A0C"/><ellipse cx="158" cy="155" rx="34" ry="8" fill="#FBC93D"/>' + W("&lt;6", "เดือน", 258, 84),
      donut(0.6, "เกิน"),
      cloud(160, 56, 1.7, GR) + drops([[104, 96], [136, 108], [200, 108], [228, 94], [120, 126], [186, 128]]) + bolt(160, 104, 1.2) + stack(118, 176, 3) + stack(204, 176, 2),
      sheet(84, 44, 116, 124) + '<path d="M84 76V56a12 12 0 0 1 12-12h92a12 12 0 0 1 12 12v20z" fill="' + P + '"/><circle cx="112" cy="58" r="5" fill="#fff"/><circle cx="172" cy="58" r="5" fill="#fff"/>' +
        '<text x="142" y="124" text-anchor="middle" font-size="34" font-weight="600" fill="' + P + '">2 ปี</text><text x="142" y="150" text-anchor="middle" font-size="14" font-weight="500" fill="#5C6E8C">ไม่ได้ทบทวน</text>' +
        '<rect x="226" y="62" width="48" height="8" rx="4" fill="' + PD + '"/><rect x="226" y="138" width="48" height="8" rx="4" fill="' + PD + '"/><path d="M232 70h36l-18 34z" fill="' + SK + '"/><path d="M250 104l18 34h-36z" fill="' + SKL + '"/>',
      '<path d="M124 124h72l-10 52h-52z" fill="' + P + '"/><rect x="114" y="110" width="92" height="18" rx="7" fill="' + PD + '"/>' +
        '<path d="M160 108V70M160 86c-20 2-28-10-26-24 18-2 28 8 26 24zM160 78c18 2 26-8 24-22-16-2-26 6-24 22z" fill="none" stroke="' + SKL + '" stroke-width="3.5" stroke-dasharray="6 6" stroke-linecap="round"/>' +
        '<circle cx="254" cy="84" r="22" fill="none" stroke="#F5B21E" stroke-width="4" stroke-dasharray="7 7"/><text x="254" y="93" text-anchor="middle" font-size="24" font-weight="700" fill="#F5B21E">฿</text>'
    ]; })("#4666BC", "#2F4A9A");

    const body = ((C, CD) => { const D = (b, s) => mark(CD, b, s), W = (b, s) => mark(OR, b, s); return [
      moon(86, 56, 0.9) + '<circle cx="126" cy="42" r="4" fill="' + GD + '"/><circle cx="52" cy="92" r="3" fill="' + GD + '"/>' + bed(152, 134, 1.55, C) + D("7", "ชม./คืน"),
      dumbbell(150, 104, 1.5, C, PD) + week(100, 170, [LM, LM, LM, LM, LM, 0, 0]) + D("150", "นาที/สัปดาห์"),
      // a person mid-stride: the far arm and leg in the darker tone, a ground line and three marks of movement behind
      '<path d="M84 178h160" stroke="' + SKL + '" stroke-width="5" stroke-linecap="round"/><path d="M84 88h22M74 108h26M86 128h18" stroke="' + SKL + '" stroke-width="5" stroke-linecap="round"/>' +
        G(162, 100, 1.28, '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M3-36l-13 18-8 14" stroke="' + CD + '" stroke-width="8"/><path d="M-3 2l-6 26-19 18 3 11" stroke="' + CD + '" stroke-width="10"/>' +
          '<path d="M5-37l-6 37" stroke="' + C + '" stroke-width="16"/><path d="M-1 2l16 24-2 28h13" stroke="' + C + '" stroke-width="10"/><path d="M5-36l10 20 13-5" stroke="' + C + '" stroke-width="8"/></g><circle cx="10" cy="-55" r="11" fill="' + C + '"/>') + D("6–8", "พันก้าว/วัน"),
      // junk food: fries (salty, fried), a doughnut (sweet) and a fried drumstick (oily)
      G(108, 112, 1.35, [[-16, -14], [-8, 0], [0, -6], [8, 4], [16, -10]].map(([x, r]) => '<rect x="' + (x - 4) + '" y="-44" width="8" height="46" rx="3" fill="' + GD + '" transform="rotate(' + r + " " + x + ' 0)"/>').join("") + '<path d="M-26-10h52l-6 46h-40z" fill="' + RD + '"/><path d="M-26-10h52l-2 12h-48z" fill="#F28B7B"/>') +
        G(196, 136, 1.15, '<circle r="27" fill="#E2A25C"/><circle r="22" fill="' + CR + '"/><circle r="8" fill="#E6F3FD"/><rect x="-15" y="-9" width="8" height="3" rx="1.5" fill="#fff" transform="rotate(-30 -11 -8)"/><rect x="8" y="-14" width="8" height="3" rx="1.5" fill="' + GD + '" transform="rotate(40 12 -13)"/><rect x="9" y="10" width="8" height="3" rx="1.5" fill="#fff" transform="rotate(-20 13 11)"/><rect x="-14" y="11" width="8" height="3" rx="1.5" fill="' + GD + '" transform="rotate(30 -10 12)"/>') +
        '<g transform="translate(188 70) rotate(35)"><rect x="-4" y="14" width="8" height="30" rx="4" fill="#fff" stroke="' + SH + '" stroke-width="2"/><circle cx="-5" cy="44" r="6" fill="#fff" stroke="' + SH + '" stroke-width="2"/><circle cx="5" cy="44" r="6" fill="#fff" stroke="' + SH + '" stroke-width="2"/><ellipse cx="0" cy="-4" rx="20" ry="26" fill="#D98A3A"/><ellipse cx="-6" cy="-10" rx="6" ry="9" fill="#E8A75A"/></g>' + D("≤2", "ครั้ง/สัปดาห์"),
      [0, 1, 2, 3].map((i) => glass(92 + i * 34, 84, true) + glass(92 + i * 34, 136, true)).join("") + D("6–8", "แก้ว/วัน", 264, 104),
      wine(140, 108, 1.7, P) + '<path d="M96 76h88" stroke="' + RD + '" stroke-width="3.5" stroke-dasharray="7 6" stroke-linecap="round"/>' + ok(212, 150, 20) + D("ไม่เกิน", "เกณฑ์"),
      cig(150, 106, 1.5) + noSign(150, 106, 66) + TOK,
      clip(138, 110, 1.25, C, heart(0, -8, 0.9, CR) + '<rect x="-20" y="16" width="40" height="7" rx="3.5" fill="' + LN + '"/><rect x="-20" y="28" width="26" height="7" rx="3.5" fill="' + LN + '"/>') + D("1", "ครั้ง/ปี"),
      moon(74, 58, 0.8) + clock(150, 112, 50, C) + '<text x="212" y="64" font-size="22" font-weight="700" fill="' + GR + '">z</text><text x="226" y="46" font-size="16" font-weight="700" fill="' + GR + '">z</text>' + W("&lt;6", "ชม./คืน", 262, 120),
      dumbbell(150, 104, 1.5, GR, SH) + week(100, 170, [0, 0, 0, 0, 0, 0, 0]) + W("0", "ครั้ง/สัปดาห์"),
      chair(122, 112, 1.45, C) + clock(206, 132, 30, PD) + W("&gt;2", "ชม.ต่อเนื่อง"),
      burger(122, 116, 1.5) + cup(206, 124, 1.15, C) + W("≥4", "ครั้ง/สัปดาห์", 266, 56),
      [0, 1, 2, 3].map((i) => glass(92 + i * 34, 84, i < 3) + glass(92 + i * 34, 136, false)).join("") + W("&lt;4", "แก้ว/วัน", 264, 104),
      bottle(118, 110, 1.35, C) + wine(184, 122, 1.2, P) + W("≥3", "ครั้ง/สัปดาห์"),
      cig(132, 136, 1.6) + smoke(190, 118) + smoke(168, 108) + smoke(212, 104) + W("ประจำ", "", 70, 66),
      clip(138, 110, 1.25, GR, '<path d="M0 6C-18-6-16-20-6-20c3 0 5 2 6 4 1-2 3-4 6-4 10 0 12 14-6 26z" fill="none" stroke="' + SKL + '" stroke-width="3" stroke-dasharray="5 5"/>') + W("≥2", "ปี")
    ]; })("#4DAEE8", "#2586C4");

    const mind = ((C, CD) => { const D = (b, s) => mark(CD, b, s), W = (b, s) => mark(OR, b, s); return [
      sit(150, 116, 1.45, C) + '<circle cx="80" cy="60" r="6" fill="' + SKL + '"/><circle cx="62" cy="96" r="4" fill="' + SK + '"/>' + D("10", "นาที/วัน"),
      person(104, 128, 1.2, C) + person(204, 128, 1.2, P) + bubble(122, 32, 66, 44, "#fff", false) + heart(155, 53, 0.75, CR) + D("1", "ครั้ง/สัปดาห์", 268, 54),
      '<circle cx="150" cy="96" r="62" fill="none" stroke="' + SKL + '" stroke-width="3.5" stroke-dasharray="3 9" stroke-linecap="round"/><circle cx="150" cy="96" r="78" fill="none" stroke="' + SKL + '" stroke-width="3" stroke-dasharray="3 12" stroke-linecap="round" opacity=".6"/>' + sit(150, 122, 1.3, C) + D("3", "วัน/สัปดาห์", 268, 54),
      laptop(140, 108, 1.35, P, '<rect x="-12" y="-17" width="8" height="24" rx="3" fill="' + LM + '"/><rect x="4" y="-17" width="8" height="24" rx="3" fill="' + LM + '"/>') + D("5–10", "นาที/ครั้ง"),
      cal(140, 108, 1.4, C, sun(0, 12, 0.62)) + D("1", "วัน/สัปดาห์"),
      phone(128, 106, 1.2, PD, heart(0, -8, 0.8, CR) + '<rect x="-12" y="14" width="24" height="6" rx="3" fill="' + LN + '"/>') + clock(200, 134, 28, CD) + D("≤3", "ชม./วัน"),
      '<path d="M58 132h124" stroke="' + SKL + '" stroke-width="5" stroke-linecap="round"/>' + sun(118, 96, 1.25) + G(196, 148, 0.9, battery(4, LM)) + D("≥4", "วัน/สัปดาห์"),
      '<path d="M74 176q42-46 86-18t86-12v30z" fill="' + LM + '" opacity=".5"/>' + sun(78, 58, 0.8) + tree(128, 112, 1.35) + tree(200, 132, 0.95) + D("1", "ครั้ง/สัปดาห์", 266, 56),
      moon(70, 58, 0.8) + person(140, 138, 1.25, C) + cloud(188, 64, 1.05, GR) + '<path d="M170 66q8-12 16 0t16 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="160" cy="92" r="5" fill="' + GR + '"/>' + W("≥3", "ครั้ง/สัปดาห์", 272, 124),
      laptop(138, 96, 1.25, P, '<rect x="-26" y="-18" width="40" height="6" rx="3" fill="' + LN + '"/><rect x="-26" y="-6" width="52" height="6" rx="3" fill="' + LN + '"/>') + week(100, 172, [P, P, P, P, P, 0, 0]) + W("≥5", "วัน/สัปดาห์"),
      // a person, upright, beside a nearly empty battery
      person(104, 122, 1.35, C) + G(212, 124, 1.15, battery(1, RD)) + W("≥3", "วัน/สัปดาห์"),
      moon(78, 58, 0.9) + phone(150, 110, 1.25, PD, '<rect x="-19" y="-36" width="38" height="68" rx="4" fill="' + SKL + '"/><circle cx="0" cy="-4" r="10" fill="#fff"/>') + W("&gt;1", "ชม./คืน"),
      cal(140, 108, 1.5, C, [0, 1].map((r) => [0, 1, 2, 3, 4, 5, 6].map((i) => '<circle cx="' + (-30 + i * 10) + '" cy="' + (2 + r * 16) + '" r="3.8" fill="' + P + '"/>').join("")).join("")) + W("&gt;2", "สัปดาห์"),
      phone(128, 106, 1.3, PD, heart(0, -14, 0.6, CR) + heart(-6, 10, 0.4, CR) + heart(8, 18, 0.35, CR)) + clock(204, 136, 30, OR) + W("&gt;5", "ชม./วัน"),
      cloud(150, 70, 1.55, GR) + bolt(150, 114, 1.15) + week(100, 172, [OR, OR, OR, OR, OR, OR, 0]) + W("แทบ", "ทุกวัน"),
      cal(128, 110, 1.3, C, '<text x="0" y="24" text-anchor="middle" font-size="34" font-weight="600" fill="' + GR + '">?</text>') + '<path d="M222 108l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z" fill="none" stroke="' + SKL + '" stroke-width="3.5" stroke-dasharray="6 6" stroke-linejoin="round"/>' + W("&gt;2", "สัปดาห์")
    ]; })("#A6D71C", "#6F9611");

    const bond = ((C, CD) => { const D = (b, s) => mark(CD, b, s), W = (b, s) => mark(OR, b, s); return [
      person(108, 122, 1.25, C) + person(206, 122, 1.25, P) + person(157, 142, 0.85, LM) + heart(157, 54, 1.05, CR) + D("1", "ครั้ง/สัปดาห์", 268, 54),
      person(98, 130, 1.15, C) + person(196, 130, 1.15, P) + bubble(78, 40, 54, 36, C, true) + dots3(105, 58) + bubble(152, 34, 54, 36, P, false) + dots3(179, 52) + phone(258, 144, 0.42, PD) + noSign(258, 144, 28) + D("15", "นาที/วัน", 266, 56),
      phone(126, 108, 1.25, PD, heart(0, -6, 0.85, CR)) + '<path d="M168 70a22 22 0 0 1 0 32M180 60a38 38 0 0 1 0 52" fill="none" stroke="' + C + '" stroke-width="5" stroke-linecap="round"/>' + D("1", "ครั้ง/สัปดาห์"),
      person(100, 130, 1.2, P) + bubble(82, 34, 84, 46, P, true) + dots3(124, 57) + person(214, 130, 1.2, C) + '<path d="M184 84a14 14 0 0 0 0 26M174 76a26 26 0 0 0 0 42" fill="none" stroke="' + CD + '" stroke-width="4.5" stroke-linecap="round"/>' + TOK,
      cal(128, 108, 1.4, C, heart(0, 12, 0.85, CR)) + gift(228, 142, 1.05, P) + TOK,
      bubble(60, 40, 110, 44, GR, true) + dots3(115, 62) + bubble(128, 104, 112, 46, C, false) + tick(184, 127, 1.3) + D("24", "ชม."),
      person(126, 124, 1.35, C) + person(190, 124, 1.35, P) + heart(158, 50, 1, CR) + D("≥1", "คน", 266, 58),
      person(96, 132, 1.15, C) + person(220, 132, 1.15, P) + bubble(108, 34, 100, 46, LM, false) + tick(158, 57, 1.5) + D("3", "วัน", 272, 58),
      brief(126, 108, 1.7, P) + person(222, 142, 0.75, GR) + person(254, 150, 0.55, GR) + W("&gt;2", "สัปดาห์"),
      person(88, 130, 1.15, C) + person(232, 130, 1.15, P) + phone(160, 112, 1.05, PD, heart(0, -6, 0.7, CR)) + bubble(64, 38, 50, 32, SKL, true, true),
      person(108, 130, 1.2, C) + person(212, 130, 1.2, P) + bubble(84, 40, 56, 36, SKL, true, true) + bubble(180, 40, 56, 36, SKL, false, true),
      person(94, 132, 1.2, P) + bubble(78, 32, 92, 50, GR, true) + bolt(124, 57, 0.9) + '<path d="M176 100h22" stroke="' + GR + '" stroke-width="5" stroke-linecap="round"/><path d="M206 100l-12-8v16z" fill="' + GR + '"/>' + person(232, 136, 1.1, C),
      cal(118, 108, 1.3, C, heart(0, 12, 0.8, CR)) + phone(206, 130, 0.85, GR, '<text x="0" y="6" text-anchor="middle" font-size="22" font-weight="700" fill="' + GR + '">z</text>') + W("&gt;3", "ครั้ง", 264, 56),
      bubble(58, 40, 124, 46, C, true) + dots3(120, 63) + '<text x="182" y="104" text-anchor="end" font-size="12.5" font-weight="500" fill="#5C6E8C">อ่านแล้ว</text>' + bubble(134, 116, 124, 44, SKL, false, true),
      cal(146, 108, 1.55, C, xmark(-22, 14, 9) + xmark(0, 14, 9) + xmark(22, 14, 9)),
      person(118, 134, 1.3, C) + bubble(146, 34, 86, 54, GR, true) + lock(189, 60, 1.05, PD) + W("&gt;1", "สัปดาห์", 266, 124)
    ]; })("#00ACBF", "#008A99");

    const SETS = { money, body, mind, bond };
    const LAY = /*LAY*/{"money":[[17.6,26.4,0.789],[12.1,24.9,0.847],[-11.7,-8.6,1.068],[-9.8,5.5,0.928],[17.6,11.5,0.879],[5.5,4.3,0.963],[-28.6,13.5,0.937],[0.7,8.8,0.963],[-13.2,4.9,0.922],[-62.1,-28.1,1.175],[-17.8,-11.3,1.111],[-37.8,-14.8,1.104],[-9.8,5.5,0.928],[21.5,22.9,0.864],[-54.8,-28.8,1.2],[-74,-37,1.2]],"body":[[-7.8,-1.2,1.098],[-31.7,-35.2,1.126],[-4.8,21.9,0.911],[-23.4,-1.8,1.112],[-31.6,-22,1.2],[-56.8,-22.1,1.2],[-28.2,-8.8,1.121],[-23.1,-19.1,1.161],[-15.6,6.8,1.067],[-31.7,-35.2,1.126],[-45.8,-19.9,1.16],[-32.3,-24.4,1.151],[-31.6,-22,1.2],[-40.4,-15.7,1.2],[-33.4,-10.4,1.2],[-23.1,-19.1,1.161]],"mind":[[-17.9,-14.4,1.2],[-35.9,-0.5,1.142],[-2.3,18.9,0.949],[-28,-21.2,1.2],[-31.4,-26.3,1.2],[-56.3,-19.1,1.2],[-13.3,-1.3,1.022],[1.8,14.3,0.944],[-8.2,6.5,1.026],[-26.2,-22,1.103],[-21.6,2.4,0.944],[2.1,-5.8,1.151],[-28,-23.9,1.175],[-58.5,-18.9,1.2],[0.5,20.2,0.881],[-35.8,-18.5,1.115]],"bond":[[-40.7,-6.8,1.151],[-15.4,20.2,0.872],[-31.8,-19.6,1.2],[-32,1.8,1.096],[-23.1,-3.5,0.999],[-16.7,4,1.044],[-43,-3.4,1.158],[-25.8,6,1.049],[-14.2,8.3,0.929],[-26.3,-14.6,1.165],[-32,-20.2,1.2],[-32,-16,1.187],[-27.1,-20.6,1.153],[-23.3,-14,1.16],[-18.9,-35,1.2],[-33,-0.9,1.085]]};
    const art = (a, i) => frame((SETS[a.k] || [])[i] || "", (LAY[a.k] || [])[i]);
    art.raw = (k, i) => split(SETS[k][i]);
    return art;
  })();
  // V309 · the scripts page is this one card
  function lcCard() {
    if (S.role !== "agent") return "";
    // V343 · same intro text and the same two buttons as the page the prospect sees: start together now / share the link
    return '<section class="panel lw-card"><div><h2>สำรวจ 4 บัญชีชีวิต</h2><p class="muted">ชีวิตคุณสมดุลแค่ไหน? สำรวจ 4 บัญชีชีวิต เพื่อค้นหาจุดแข็งและด้านที่ควรใส่ใจเพิ่มเติม</p></div>' +
      lwsTiles((lwsMem[me().id] || {}).ans, true) + // V345 · same survey pages as the link: a card = 16 items of that account, the button = all 64
      '<div class="lws-btns lw-card-btns"><button class="btn lws-share" type="button" data-lwsact="share">' + lcSvg(LWS_SH, 22) + "ส่งลิงก์ให้เพื่อน</button>" +
      '<button class="btn lws-go" type="button" data-lwsact="all">เริ่มทำแบบสำรวจ</button></div>' +
      "</section>";
  }
  /* ---------- V351 · one look everywhere: the agent's card, the link and the saved picture use the same pages, names and chart ----------
     Names: "เงินพร้อม : บัญชีการเงิน" · the chart = the booklet's square (an account at each corner, rings 0–8 outward, the centre box = below 0 with its own
     scale 0 to −8) · negative = orange (a nudge to fill, not an alarm) · scores, levels and the balance check are the booklet's, unchanged. */
  const LWS_NEG = "#E8890C", LWS_NEGINK = "#B45309", LWS_POS = "#0058A9";
  const lwsName = (a) => a.t + " : " + a.full;
  const LWS_DIR = { bond: [-1, -1], money: [1, -1], body: [1, 1], mind: [-1, 1] }, LWS_RING = ["bond", "money", "body", "mind"];
  const LWS_BAL_DOT = { "ชีวิตสมดุล": "#9CB51C", "เริ่มเสียสมดุล": "#F2A100", "เสี่ยงเสียสมดุลระยะยาว": "#E8590C" };
  // geometry shared by the page (SVG) and the picture (canvas): size = width of the square area
  function lwsGeo(size) { const c = size / 2, R = size * 0.42, core = size * 0.155; return { c, R, core, rad: (v) => (v >= 0 ? core + (v / 8) * (R - core) : core * (1 + v / 8)) }; }
  function lwsChart(sc) {
    const S0 = 340, g = lwsGeo(S0), c = g.c, all = LWS_RING.every((k) => sc[k] != null);
    const box = (r, fill, stroke, dash, w) => '<rect x="' + (c - r).toFixed(1) + '" y="' + (c - r).toFixed(1) + '" width="' + (2 * r).toFixed(1) + '" height="' + (2 * r).toFixed(1) + '" fill="' + fill + '" stroke="' + stroke + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : "") + ' stroke-width="' + (w || 1) + '"/>';
    let s = "";
    for (let k = 8; k >= 0; k -= 2) { const r = g.core + (k / 8) * (g.R - g.core); s += box(r, k % 4 ? "#FFFFFF" : "#F4F8FC", "#C9D6E6", "", k === 8 ? 1.6 : 1) + '<text x="' + (c + r + 3).toFixed(1) + '" y="' + (c - r + 11).toFixed(1) + '" class="lws-tk">' + k + "</text>"; }
    LWS_RING.forEach((k) => { const [dx, dy] = LWS_DIR[k]; s += '<line x1="' + c + '" y1="' + c + '" x2="' + (c + dx * g.R).toFixed(1) + '" y2="' + (c + dy * g.R).toFixed(1) + '" stroke="#AFC3DA" stroke-width="1.1" stroke-dasharray="3 3"/>'; });
    const pts = LWS_RING.map((k) => { const [dx, dy] = LWS_DIR[k], r = g.rad(sc[k] == null ? 0 : sc[k]); return [c + dx * r, c + dy * r]; });
    if (all) s += '<polygon points="' + pts.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ") + '" fill="rgba(0,174,239,.18)" stroke="#00AEEF" stroke-width="3" stroke-linejoin="round"/>';
    // the below-zero box sits on top of the area so it keeps its own colour
    s += box(g.core, "rgba(255,244,224,.85)", "#F5C27A", "4 3") + box(g.core / 2, "none", "#F5C98E", "2 3") +
      '<text x="' + (c + g.core / 2 + 2).toFixed(1) + '" y="' + (c - g.core / 2 + 10).toFixed(1) + '" class="lws-tk n">−4</text><text x="' + c + '" y="' + (c + 4) + '" class="lws-tk n" text-anchor="middle">−8</text>';
    LWS_RING.forEach((k, i) => { const v = sc[k]; if (v == null) return; const [x, y] = pts[i], [dx, dy] = LWS_DIR[k], col = v < 0 ? LWS_NEG : LWS_POS, bx = x + dx * 12 - (dx < 0 ? 36 : 0), by = y + dy * 12 - (dy < 0 ? 21 : 0);
      s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="7" fill="' + col + '" stroke="#fff" stroke-width="2.5"/><rect x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="36" height="21" rx="10.5" fill="' + col + '"/><text x="' + (bx + 18).toFixed(1) + '" y="' + (by + 15).toFixed(1) + '" class="lws-bv" text-anchor="middle">' + lwsNum(v) + "</text>"; });
    const corner = (k) => { const a = lcAcc(k), v = sc[k]; return '<span class="lws-cn' + (LWS_DIR[k][0] > 0 ? " r" : "") + (v == null ? " off" : "") + '" style="--c:' + a.c + ";--ink:" + a.ink + '"><i>' + lcSvg(a.ico, 16) + "</i><b>" + a.full + "</b>" + (v == null ? "<small>ยังไม่ทำ</small>" : "") + "</span>"; };
    return '<figure class="lws-chart" aria-label="ผลสำรวจ ' + LWS_RING.map((k) => lcAcc(k).full + " " + (sc[k] == null ? "ยังไม่ทำ" : lwsNum(sc[k]))).join(" · ") + '"><div class="lws-cns">' + corner("bond") + corner("money") + "</div>" +
      '<svg class="lws-sq" viewBox="0 0 ' + S0 + " " + S0 + '" role="img" aria-hidden="true">' + s + '</svg><div class="lws-cns">' + corner("mind") + corner("body") + "</div></figure>";
  }
  // the saved picture: the same chart, names and rows as the page
  function lwImage() {
    const W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const x = cv.getContext("2d"), D = "'IBM Plex Sans Thai', Prompt, Anuphan, sans-serif";
    const rr = (px, py, w, h, r) => { x.beginPath(); if (x.roundRect) x.roundRect(px, py, w, h, r); else x.rect(px, py, w, h); };
    const sc = lwsScores(), done = LC_ACC.filter((a) => sc[a.k] != null), all = done.length === 4, bal = all ? lcBalance(sc) : null;
    x.fillStyle = "#F3F8FC"; x.fillRect(0, 0, W, H);
    const hd = x.createLinearGradient(0, 0, W, 0); hd.addColorStop(0, "#0058A9"); hd.addColorStop(1, "#00AEEF"); x.fillStyle = hd; x.fillRect(0, 0, W, 196); x.fillStyle = "#BCD630"; x.fillRect(0, 196, W, 8);
    x.textAlign = "left"; x.fillStyle = "#DDF2FF"; x.font = "500 32px " + D; x.fillText("สำรวจ 4 บัญชีชีวิต · ผลรวม", 60, 78);
    x.fillStyle = "#fff"; x.font = "700 52px " + D; x.fillText(all ? bal[0] : "ทำแล้ว " + done.length + " จาก 4 ด้าน", 60, 150);
    // chart card
    x.fillStyle = "#fff"; rr(40, 232, 1000, 690, 28); x.fill();
    const size = 560, ox = (W - size) / 2, oy = 300, g = lwsGeo(size), c = { x: ox + g.c, y: oy + g.c };
    for (let k = 8; k >= 0; k -= 2) { const r = g.core + (k / 8) * (g.R - g.core); x.fillStyle = k % 4 ? "#FFFFFF" : "#F4F8FC"; x.strokeStyle = "#C9D6E6"; x.lineWidth = k === 8 ? 2.5 : 1.5; x.fillRect(c.x - r, c.y - r, 2 * r, 2 * r); x.strokeRect(c.x - r, c.y - r, 2 * r, 2 * r); x.fillStyle = "#7A8A9C"; x.font = "500 20px " + D; x.textAlign = "left"; x.fillText(String(k), c.x + r + 5, c.y - r + 18); }
    x.setLineDash([5, 5]); x.strokeStyle = "#AFC3DA"; x.lineWidth = 1.5; LWS_RING.forEach((k) => { const [dx, dy] = LWS_DIR[k]; x.beginPath(); x.moveTo(c.x, c.y); x.lineTo(c.x + dx * g.R, c.y + dy * g.R); x.stroke(); }); x.setLineDash([]);
    const pts = LWS_RING.map((k) => { const [dx, dy] = LWS_DIR[k], r = g.rad(sc[k] == null ? 0 : sc[k]); return [c.x + dx * r, c.y + dy * r]; });
    if (all) { x.beginPath(); pts.forEach((p, n) => (n ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fillStyle = "rgba(0,174,239,.18)"; x.fill(); x.strokeStyle = "#00AEEF"; x.lineWidth = 5; x.lineJoin = "round"; x.stroke(); }
    x.fillStyle = "rgba(255,244,224,.85)"; x.fillRect(c.x - g.core, c.y - g.core, 2 * g.core, 2 * g.core); x.setLineDash([7, 5]); x.strokeStyle = "#F5C27A"; x.lineWidth = 2; x.strokeRect(c.x - g.core, c.y - g.core, 2 * g.core, 2 * g.core); x.setLineDash([]);
    x.fillStyle = LWS_NEGINK; x.font = "500 20px " + D; x.textAlign = "center"; x.fillText("−8", c.x, c.y + 7);
    LWS_RING.forEach((k, i) => { const v = sc[k]; if (v == null) return; const [px, py] = pts[i], [dx, dy] = LWS_DIR[k], col = v < 0 ? LWS_NEG : LWS_POS;
      x.beginPath(); x.arc(px, py, 12, 0, 7); x.fillStyle = col; x.fill(); x.lineWidth = 4; x.strokeStyle = "#fff"; x.stroke();
      const bx = px + dx * 20 - (dx < 0 ? 64 : 0), by = py + dy * 20 - (dy < 0 ? 38 : 0); x.fillStyle = col; rr(bx, by, 64, 38, 19); x.fill(); x.fillStyle = "#fff"; x.font = "700 24px " + D; x.textAlign = "center"; x.fillText(lwsNum(v), bx + 32, by + 27); });
    // corner names (the booklet's account names)
    x.font = "700 28px " + D; LWS_RING.forEach((k) => { const a = lcAcc(k), [dx, dy] = LWS_DIR[k]; x.fillStyle = sc[k] == null ? "#9AA7B5" : a.ink; x.textAlign = dx < 0 ? "left" : "right"; x.fillText(a.full + (sc[k] == null ? " · ยังไม่ทำ" : ""), dx < 0 ? 80 : W - 80, dy < 0 ? 282 : 900); });
    // rows: what each account is, its score and level
    LC_ACC.forEach((a, n) => { const px = 40 + (n % 2) * 510, py = 950 + Math.floor(n / 2) * 172, v = sc[a.k];
      x.fillStyle = "#fff"; rr(px, py, 490, 152, 24); x.fill(); x.beginPath(); x.arc(px + 50, py + 54, 26, 0, 7); x.fillStyle = a.c; x.fill();
      x.textAlign = "left"; x.fillStyle = "#0B3D74"; x.font = "700 28px " + D; x.fillText(a.t, px + 92, py + 50); x.fillStyle = "#5B6B7C"; x.font = "500 22px " + D; x.fillText(a.full, px + 92, py + 82);
      x.fillStyle = "#5B6B7C"; x.font = "500 21px " + D; x.fillText(v == null ? "ยังไม่ทำ" : lcLevel(v)[0], px + 28, py + 128);
      if (v != null) { x.textAlign = "right"; x.fillStyle = v < 0 ? LWS_NEGINK : LWS_POS; x.font = "700 60px " + D; x.fillText(lwsNum(v), px + 462, py + 76); } });
    x.textAlign = "left"; x.fillStyle = "#5B6B7C"; x.font = "500 22px " + D; x.fillText("เกณฑ์ตามคู่มือ 4 บัญชีชีวิต · " + thDate(todayISO, { day: "numeric", month: "short", year: "numeric" }), 40, 1330);
    return new Promise((ok) => { try { cv.toBlob((b) => ok(b ? new File([b], "สำรวจ 4 บัญชีชีวิต.png", { type: "image/png" }) : null), "image/png"); } catch (e) { ok(null); } });
  }
  async function lwShare() {
    const f = await lwImage(); if (!f) return toast("สร้างรูปไม่ได้ · ถ่ายภาพหน้าจอแทนได้");
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    // V344 · phones/tablets: show the picture so a long press saves it straight to Photos (a web page can't write to the gallery by itself)
    if (matchMedia("(pointer: coarse)").matches && !lwsPhotoOpen) return lwsPhoto(f);
    return lwDownload(f);
  }
  let lwsPhotoOpen = false;
  function lwsPhoto(f, alt) { // V364 · also the birthday card (alt)
    const r = new FileReader();
    r.onload = () => {
      lwsPhotoOpen = true;
      const el = document.createElement("div"); el.className = "lws-photo"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "บันทึกรูปภาพ");
      el.innerHTML = '<div class="lws-photo-in"><p class="lws-photo-tip"><b>กดค้างที่รูป</b> แล้วเลือก “บันทึกลงในรูปภาพ”</p><img alt="' + (alt || "ผลสำรวจ 4 บัญชีชีวิต") + '" src="' + r.result + '">' +
        '<button class="btn lws-go" type="button" data-lwph="close">เสร็จแล้ว</button></div>';
      el._file = f; document.body.appendChild(el); el.querySelector("[data-lwph=close]").focus();
    };
    r.onerror = () => lwDownload(f);
    r.readAsDataURL(f);
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-lwph]"); if (!b) return;
    const el = b.closest(".lws-photo"), f = el && el._file;
    if (el) el.remove(); lwsPhotoOpen = false;
    if (b.dataset.lwph === "file" && f) lwDownload(f);
  });
  async function lwDownload(f, okMsg) { // V364 · okMsg: the birthday card says its own
    // inside claude.ai the viewer confirms the save; opened as a plain page, the browser downloads it
    const dl = window.claude && window.claude.use ? await window.claude.use("downloads").catch(() => null) : null;
    if (dl) { try { await dl.save({ filename: f.name, data: f }); toast(okMsg || "บันทึกผลแล้ว"); } catch (e) { toast(e && e.code === "declined" ? "ยกเลิกการบันทึกผล" : "บันทึกผลไม่ได้ · ถ่ายภาพหน้าจอแทนได้"); } return; }
    try { const u = URL.createObjectURL(f), a = document.createElement("a"); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); toast(okMsg || "บันทึกผลแล้ว"); } catch (e) { toast("บันทึกผลไม่ได้ · ถ่ายภาพหน้าจอแทนได้"); }
  }
  /* ---------- V341 · สำรวจ 4 บัญชีชีวิต · the link the prospect opens on their own phone ----------
     Same items and scoring as above (booklet). The link carries only the agent (#lw-<agent id>). Nothing is sent until the prospect presses
     "ส่งข้อมูลให้ที่ปรึกษา": then one name enters the agent's list (source แบบสำรวจ 4 บัญชีชีวิต) with the overall level and the account to grow —
     not the answers (two accounts are health). In this prototype the "sending" writes to the same browser data. */
  const LWS_SRC = "แบบสำรวจ 4 บัญชีชีวิต";
  const LWS_DL = '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>'; // lucide download
  const LWS_PN = "https://www.bangkoklife.com/th/about/child/117";
  const LWS_PROV = PROVINCES; // V342 · shared with the prospect data form
  // V342 · inside claude.ai the page runs in a sandbox frame whose address can't be opened by others → share the artifact's own link (a plain #name passes through)
  const LWS_PUB = "https://claude.ai/artifact/PvPDFmJTGmsuwpWh8MxkqJ";
  const lwsLink = (id) => (/(^|\.)(claudeusercontent\.com|claude\.ai)$/.test(location.hostname) ? LWS_PUB : location.href.split("#")[0]) + "#lw-" + id;
  const LWS_SH = '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M16 6l-4-4-4 4"/><path d="M12 2v13"/>'; // lucide share
  // V343 · "ส่งลิงก์ให้เพื่อน" copies the link at once and says so in a toast · no box, no URL on screen
  function lwsShare(id) {
    const url = lwsLink(id), ok = () => toast("คัดลอกลิงก์แล้ว", true);
    const legacy = () => { try { const ta = document.createElement("textarea"); ta.value = url; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;top:0;left:0;opacity:0"; document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, url.length); const r = document.execCommand("copy"); ta.remove(); r ? ok() : toast("คัดลอกไม่สำเร็จ · ลองอีกครั้ง"); } catch (er) { toast("คัดลอกไม่สำเร็จ · ลองอีกครั้ง"); } };
    try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(url).then(ok, legacy); } catch (er) { /* fall through */ }
    legacy();
  }

  const lwsNum = (v) => (v < 0 ? "−" + Math.abs(v) : v > 0 ? "+" + v : "0");
  const lwsScores = () => { const sc = {}; LC_ACC.forEach((a) => (sc[a.k] = lwDone(a.k) ? lwScore(a.k) : null)); return sc; }; // V345 · null = this account not done yet
  // V345 · answers stay in memory per link code until the page reloads, "ทำแบบสำรวจใหม่" or a sent form: tapping another account carries on without asking again
  const lwsMem = {};
  const lwsFirstGap = (k) => { const a = lw.ans[k] || []; for (let i = 0; i < 16; i++) if (typeof a[i] !== "boolean") return i; return 16; };
  const lwsNextAcc = (from) => { for (let n = 0; n < 4; n++) { const k = LC_ACC[(from + n) % 4].k; if (!lwDone(k)) return (from + n) % 4; } return -1; };
  function lwsGo(only) { // start one account (only = key) or all the accounts still open (only = null)
    lw.only = only || null;
    const ki = only ? LC_ACC.findIndex((a) => a.k === only) : lwsNextAcc(0);
    if (ki < 0) { lw.step = "res"; return; }
    if (lwDone(LC_ACC[ki].k)) { lw.step = "res"; return; } // V364 · a done account → the overall result (no result page per account)
    lw.k = ki; lw.i = lwsFirstGap(LC_ACC[ki].k); lw.step = "q";
  }
  function lwsTileStat(ans, k) { // the status line on an account card once it is done
    const a = ans && ans[k]; if (!a) return ""; for (let i = 0; i < 16; i++) if (typeof a[i] !== "boolean") return "";
    const v = lwItems(lcAcc(k)).reduce((t, q, i) => t + (a[i] ? q.sign : 0), 0);
    return '<em class="lws-st' + (v < 0 ? " neg" : "") + '">ทำแล้ว · ' + lwsNum(v) + "</em>";
  }
  const lwsTiles = (ans, card) => '<div class="lw-tiles lws-tiles">' + LC_ACC.map((a) => { const st = lwsTileStat(ans, a.k);
    return '<button type="button" class="lw-tile lws-acc' + (st ? " is-done" : "") + '" style="--c:' + a.c + '" ' + (card ? 'data-lwsact="acc"' : 'data-lws="acc"') + ' data-k="' + a.k + '" aria-label="' + a.t + (st ? " · ดูผล" : " · ทำ 16 ข้อ") + '"><i>' + lcSvg(a.ico, 26) + "</i><b>" + a.t + "</b><small>" + a.about + "</small>" + st + "</button>"; }).join("") + "</div>";
  function lwsOpen(agentId, go, card, forP) { // V364 · forP: done with this prospect on the data form; the result goes with the name
    if (document.querySelector(".lw-mode")) return;
    const mk = forP ? agentId + ":" + forP : agentId, m = lwsMem[mk] || (lwsMem[mk] = { ans: {}, lock: {} });
    LC_ACC.forEach((a) => (m.ans[a.k] = m.ans[a.k] || []));
    lw = { self: true, agent: agentId, card: !!card, forP: forP || null, mk, step: "intro", k: 0, i: 0, only: null, ans: m.ans, lock: m.lock, name: "", f: { first: "", last: "", age: "", prov: "", phone: "", email: "", consent: "", pn: false }, err: {} };
    if (go) lwsGo(go === "all" ? null : go);
    const el = document.createElement("div"); el.className = "lw-mode lws"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "สำรวจ 4 บัญชีชีวิต");
    document.body.appendChild(el); document.documentElement.classList.add("lw-on"); lwsDraw();
  }
  function lwsClose() {
    const el = document.querySelector(".lw-mode"); if (el) el.remove();
    document.documentElement.classList.remove("lw-on"); lw = null;
    if (/^#lw-/.test(location.hash)) { try { history.replaceState(null, "", location.href.split("#")[0]); } catch (e) {} }
    render();
  }
  const LWS_BACK = '<button type="button" class="lws-bk" data-lws="back" aria-label="ย้อนกลับ">' + lcSvg(LW_I.back, 24) + "</button>";
  const lwsHead = (t, back) => '<header class="lws-hd">' + (back ? LWS_BACK : "") + "<b>" + t + "</b></header>";
  function lwsField(k, label, req, input) { const er = lw.err[k]; return '<div class="field lws-f' + (er ? " bad" : "") + '"><label for="lws_' + k + '">' + label + (req ? ' <em aria-hidden="true">*</em>' : "") + "</label>" + input + (er ? '<small class="lws-er" id="lws_' + k + '_er">' + er + "</small>" : "") + "</div>"; }
  const lwsIn = (k, attrs) => '<input id="lws_' + k + '" data-lwsf="' + k + '" ' + attrs + ' autocomplete="off" value="' + esc(lw.f[k]) + '"' + (lw.err[k] ? ' aria-invalid="true" aria-describedby="lws_' + k + '_er"' : "") + ">";
  function lwsDraw() {
    const el = document.querySelector(".lw-mode.lws"); if (!el || !lw) return;
    let h = "";
    if (lw.step === "intro") {
      h = lwsHead("สำรวจ 4 บัญชีชีวิต") + '<div class="lws-b"><div class="lws-hero"><h1>ชีวิตคุณสมดุลแค่ไหน?</h1><p>สำรวจ 4 บัญชีชีวิต เพื่อค้นหาจุดแข็งและด้านที่ควรใส่ใจเพิ่มเติม</p></div>' +
        lwsTiles(lw.ans) + // V345 · each card starts its own 16 items
        '<p class="lws-note">แบบทดสอบ 64 ข้อ แบ่งเป็น 4 ด้าน ด้านละ 16 ข้อ ตอบเพียง “ใช่” หรือ “ไม่ใช่” ใช้เวลาประมาณ 8–10 นาที</p>' +
        '<div class="lws-btns"><button class="btn lws-share" type="button" data-lws="share">' + lcSvg(LWS_SH, 22) + "ส่งลิงก์ให้เพื่อน</button>" +
        '<button class="btn lws-go" type="button" data-lws="start">เริ่มทำแบบสำรวจ</button></div>' +
        "</div>";
    } else if (lw.step === "q") {
      const a = LC_ACC[lw.k], q = lwItems(a)[lw.i], cur = lw.ans[a.k][lw.i], tot = lw.only ? 16 : 64, n = lw.only ? lw.i : lw.k * 16 + lw.i;
      const fl = lw.flash ? lcAcc(lw.flash) : null, nDone = LC_ACC.filter((x) => lwDone(x.k)).length; lw.flash = null; // V364 · the note after an account is done
      h = '<header class="lws-hd">' + LWS_BACK + '<i class="lws-hi" style="--c:' + a.c + '">' + lcSvg(a.ico, 16) + "</i><b>" + lwsName(a) + '</b><span class="lws-hn">' + (lw.i + 1) + "/16</span></header>" + '<div class="lws-b">' +
        (fl ? '<div class="lws-flash" role="status"><i aria-hidden="true">✓</i><span>เสร็จด้าน' + fl.t + "แล้ว<b>ต่อด้านที่ " + (nDone + 1) + " " + a.t + '</b></span><em aria-hidden="true">' + LC_ACC.map((x) => '<s class="' + (lwDone(x.k) ? "on" : "") + '"></s>').join("") + "</em></div>" : "") + '<p class="lws-cnt">' + (lw.only ? "ด้านนี้" : "ทั้งหมด") + " ข้อ " + (n + 1) + " จาก " + tot + "</p>" +
        '<div class="lws-prog" role="progressbar" aria-valuemin="0" aria-valuemax="' + tot + '" aria-valuenow="' + n + '" aria-label="ความคืบหน้า"><i style="width:' + ((n / tot) * 100).toFixed(1) + '%"></i></div>' +
        '<div class="lw-qcard" style="--c:' + a.c + '"><div class="lw-art">' + LW_ART(a, lw.i) + '</div><p class="lw-qt">' + esc(q.t) + "</p></div>" +
        '<div class="lws-yn"><button type="button" class="' + (cur === true ? "on" : "") + '" data-lws="yes" aria-pressed="' + (cur === true) + '">ใช่</button><button type="button" class="' + (cur === false ? "on" : "") + '" data-lws="no" aria-pressed="' + (cur === false) + '">ไม่ใช่</button></div>' +
        (typeof cur === "boolean" ? '<p class="lws-prev">คำตอบที่เลือกไว้ยังอยู่ · แตะเพื่อเปลี่ยนได้</p>' : "") + "</div>";
    } else if (lw.step === "res") {
      h = lwsResPage();
    } else if (lw.step === "form") {
      const f = lw.f;
      h = lwsHead("ให้ที่ปรึกษาติดต่อกลับ", true) + '<form class="lws-b lws-form" id="lwsForm" novalidate><div class="lws-g2">' +
        lwsField("first", "ชื่อ", 1, lwsIn("first", 'maxlength="30"')) + lwsField("last", "นามสกุล", 1, lwsIn("last", 'maxlength="40"')) + "</div><div class=\"lws-g2\">" +
        lwsField("age", "อายุ (20 ปีขึ้นไป)", 1, lwsIn("age", 'type="number" inputmode="numeric" min="20" max="99"')) +
        lwsField("prov", "จังหวัด", 1, '<select id="lws_prov" data-lwsf="prov"' + (lw.err.prov ? ' aria-invalid="true"' : "") + '><option value="">เลือกจังหวัด</option>' + LWS_PROV.map((p) => "<option" + (p === f.prov ? " selected" : "") + ">" + p + "</option>").join("") + "</select>") + "</div>" +
        lwsField("phone", "เบอร์มือถือ 10 หลัก", 1, lwsIn("phone", 'type="tel" inputmode="tel" maxlength="12" placeholder="เช่น 081 234 5678"')) +
        lwsField("email", "อีเมล", 0, lwsIn("email", 'type="email" inputmode="email" autocapitalize="off" maxlength="60" placeholder="เช่น name@email.com"')) +
        '<fieldset class="lws-cons' + (lw.err.consent ? " bad" : "") + '"><legend>ความยินยอมการนำเสนอผลิตภัณฑ์ <em aria-hidden="true">*</em></legend><p>บริษัทขออนุญาตติดต่อท่าน เพื่อนำเสนอและประชาสัมพันธ์ผลิตภัณฑ์ บริการ สิทธิประโยชน์ กิจกรรม รวมถึงข้อเสนอพิเศษอื่นของบริษัท ซึ่งอาจเกินความคาดหมายของท่าน เพื่อตอบสนองความต้องการของท่านได้อย่างเหมาะสม ผ่านช่องทางต่าง ๆ ที่ท่านได้ให้ข้อมูลไว้กับบริษัท</p>' +
        '<div class="lws-rad">' + [["yes", "ให้ความยินยอม"], ["no", "ไม่ให้ความยินยอม"]].map(([v, t]) => '<label><input type="radio" name="lwsCons" value="' + v + '" data-lwsf="consent"' + (f.consent === v ? " checked" : "") + ">" + t + "</label>").join("") + "</div>" + (lw.err.consent ? '<small class="lws-er">' + lw.err.consent + "</small>" : "") + "</fieldset>" +
        '<p class="lws-pn">ท่านสามารถศึกษาประกาศความเป็นส่วนตัว (Privacy Notice) ของบริษัท ได้ที่เว็บไซต์ของบริษัท <a href="' + LWS_PN + '" target="_blank" rel="noopener">' + LWS_PN + "</a></p>" +
        '<label class="lws-chk' + (lw.err.pn ? " bad" : "") + '"><input type="checkbox" data-lwsf="pn"' + (f.pn ? " checked" : "") + "><span>ข้าพเจ้าได้อ่านและรับทราบรายละเอียดการประมวลผลข้อมูลส่วนบุคคลตามที่แจ้งในประกาศความเป็นส่วนตัว (Privacy Notice) แล้ว</span></label>" + (lw.err.pn ? '<small class="lws-er">' + lw.err.pn + "</small>" : "") +
        '<button class="btn lws-go" type="submit">ส่งข้อมูลให้ที่ปรึกษา</button></form>';
    }
    el.innerHTML = '<div class="lws-wrap lws-s-' + lw.step + '">' + h + "</div>"; el.scrollTop = 0;
  }
  // V364 · บัญชีชีวิตดี 4 ด้าน on part 2 of the prospect data form: start it with the prospect, or its saved result (scores only)
  function lwFormCard(p) {
    const r = p.lws && p.lws.sc ? p.lws : null, lock = masked(p);
    // V367 · not done yet: the whole card starts the survey with the prospect (no buttons; the link is sent from เครื่องมือชวนคุย)
    if (!r) { const head = '<span class="lw-fc-h"><b>บัญชีชีวิตดี 4 ด้าน</b><small class="muted">ไม่บังคับ</small></span><span class="lw-fc-p muted">ชวนผู้มุ่งหวังตอบ 64 ข้อ “ใช่ / ไม่ใช่” ประมาณ 8–10 นาที ระบบนำผลไปช่วยแนะนำผลิตภัณฑ์</span>' +
        '<span class="lw-fc-g">' + LC_ACC.map((a) => '<span class="lw-fc-a"><i style="--c:' + a.c + '">' + lcSvg(a.ico, 18) + "</i><b>" + a.t + "</b></span>").join("") + "</span>";
      return lock ? '<div class="lw-fc">' + head.replace('class="lw-fc-g"', 'class="lw-fc-g off"') + "</div>"
        : '<button type="button" class="lw-fc lw-fc-tap" data-lwsact="forp" data-id="' + p.id + '">' + head + '<span class="lw-fc-cta">แตะเพื่อเริ่มทำแบบสำรวจกับผู้มุ่งหวัง<i aria-hidden="true">›</i></span></button>'; }
    const done = LC_ACC.filter((a) => r.sc[a.k] != null), all = done.length === 4, bal = all ? lcBalance(r.sc) : null;
    return '<div class="lw-fc is-done"><div class="lw-fc-h"><b>บัญชีชีวิตดี 4 ด้าน</b><small class="muted">ทำเมื่อ ' + thDate(String(r.at || todayISO).slice(0, 10), { day: "numeric", month: "short", year: "2-digit" }) + "</small></div>" +
      '<div class="lw-fc-lv ' + (bal ? bal[1] : "") + '"><b>' + (bal ? bal[0] : "ทำแล้ว " + done.length + " จาก 4 ด้าน") + "</b>" + ((r.low || []).length && bal && bal[0] !== "ชีวิตสมดุล" ? "<span>ควรเติม <b>" + r.low.map((k) => lcAcc(k).t).join(" และ ") + "</b> ก่อน</span>" : "") + "</div>" +
      '<div class="lw-fc-g">' + LC_ACC.map((a) => { const v = r.sc[a.k], lv = v == null ? null : lcLevel(v); return '<div class="lw-fc-a' + (bal && bal[0] !== "ชีวิตสมดุล" && (r.low || []).includes(a.k) ? " low" : "") + '"><i style="--c:' + a.c + '">' + lcSvg(a.ico, 18) + "</i><b>" + a.t + "</b>" + (v == null ? '<small class="muted">ยังไม่ทำ</small>' : '<span class="lw-fc-v' + (v < 0 ? " neg" : "") + '">' + lwsNum(v) + '</span><span class="lws-lvc ' + lv[1] + '">' + lv[0] + "</span>") + "</div>"; }).join("") + "</div>" +
      (lock ? "" : '<button class="btn lw-fc-go" type="button" data-lwsact="forp" data-id="' + p.id + '">ทำแบบสำรวจใหม่</button>') + "</div>";
  }
  // V364 · the result page of one account is gone: the survey moves on to the next account by itself
  // V351 · the overall result: level → the booklet's chart with the account names at the corners → what each account is → the criteria → actions
  function lwsResPage() {
    const sc = lwsScores(), done = LC_ACC.filter((a) => sc[a.k] != null), all = done.length === 4;
    LC_ACC.forEach((a) => { if (lwDone(a.k)) lw.lock[a.k] = true; }); // V344 · once summed up, these answers can't be changed
    const bal = all ? lcBalance(sc) : null, low = done.length ? Math.min(...done.map((x) => sc[x.k])) : 0;
    const flagLow = all && bal[0] !== "ชีวิตสมดุล", lo = done.filter((a) => sc[a.k] === low);
    const head = all ? '<div class="lws-sum"><small>ผลรวม 4 บัญชีชีวิต</small><b><i style="background:' + LWS_BAL_DOT[bal[0]] + '"></i>' + bal[0] + "</b><p>" + bal[2] + (flagLow ? " · ควรเริ่มเติม <b>" + lo.map((a) => a.t).join(" และ ") + "</b> ก่อน" : "") + "</p></div>"
      : '<div class="lws-sum"><small>ผลรวม 4 บัญชีชีวิต</small><b>ทำแล้ว ' + done.length + " จาก 4 ด้าน</b><p>ทำครบ 4 ด้านเพื่อดูระดับสมดุลชีวิต</p></div>";
    const rows = '<h3 class="lws-h3">แต่ละด้านคืออะไร</h3><div class="lws-rows">' + LC_ACC.map((a) => { const v = sc[a.k], lv = v == null ? null : lcLevel(v), isLow = flagLow && v === low;
      return '<div class="lws-row' + (isLow ? " low" : "") + (v == null ? " off" : "") + '"><i class="lws-big-i" style="--c:' + a.c + '">' + lcSvg(a.ico, 18) + '</i><div class="lws-rn"><b>' + lwsName(a) + (isLow ? '<em class="lws-flag">ควรเติมก่อน</em>' : "") + "</b><small>" + a.about + "</small></div>" +
        '<div class="lws-rv">' + (v == null ? '<small>ยังไม่ทำ</small>' : '<b class="' + (v < 0 ? "neg" : "") + '">' + lwsNum(v) + '</b><span class="lws-lvc ' + lv[1] + '">' + lv[0] + "</span>") + "</div></div>"; }).join("") + "</div>";
    const crit = '<details class="lws-crit" open><summary>เกณฑ์ที่ใช้เช็กความสมดุล</summary>' +
      "<h4>คะแนนแต่ละบัญชี</h4><p>บัญชีละ 16 ข้อ · รายการฝากที่ตอบ “ใช่” +1 · รายการถอนที่ตอบ “ใช่” −1 · คะแนนอยู่ระหว่าง −8 ถึง +8</p>" +
      '<h4>ระดับของแต่ละบัญชี</h4><div class="lws-band"><span class="lws-lvc ok">6–8</span><span>แข็งแรงดี</span><span class="lws-lvc warm">3–5</span><span>เริ่มมีจุดที่ควรเติม</span><span class="lws-lvc hot">0–2</span><span>เริ่มรั่วไหล</span><span class="lws-lvc hot">&lt; 0</span><span>เสี่ยงติดลบ</span></div>' +
      '<h4>วิธีเช็ก “สมดุลชีวิต” (ตามคู่มือ)</h4><div class="lws-tri"><div class="ok"><b>ชีวิตสมดุล</b>ไม่มีบัญชีไหนต่ำกว่า 0 และอย่างน้อย 3 บัญชีอยู่ในระดับ 4 คะแนนขึ้นไป</div><div class="warm"><b>เริ่มเสียสมดุล</b>มี 1–2 บัญชีต่ำกว่า 0 หรือมีช่องว่างคะแนนระหว่างบัญชีมากกว่า 6 คะแนน</div><div class="hot"><b>เสี่ยงเสียสมดุลระยะยาว</b>มีบัญชีต่ำกว่า −3 ติดต่อกันหลายด้าน หรือมีเพียงด้านเดียวที่สูงมาก แต่ด้านอื่นติดลบ</div></div></details>';
    const more = !all ? '<button class="btn lws-go" type="button" data-lws="next">ทำด้านอื่นต่อ ' + lcSvg('<path d="M5 12h14M13 6l6 6-6 6"/>', 20) + "</button>" : "";
    // the agent with the prospect: add them as a name (the list form) · the prospect on their own phone: ask for a call back
    const fp = lw.forP && findP(lw.forP);
    if (fp && done.length && !masked(fp)) { const r = lwsResult(); fp.lws = Object.assign({}, fp.lws || {}, { level: r.level, low: r.low, at: r.at, sc: r.sc, by: "agent" }); save(); } // V364 · scores only, never the answers
    const act = fp ? '<p class="lws-saved" role="status">' + lcSvg('<path d="M20 6L9 17l-5-5"/>', 20) + "บันทึกผลให้ " + esc(pName(fp)) + ' แล้ว</p><button class="btn lws-go" type="button" data-lws="close">กลับไปกรอกข้อมูลผู้มุ่งหวัง</button>'
      : lw.card ? '<button class="btn ' + (all ? "lws-go" : "lws-share") + '" type="button" data-lws="add">' + lcSvg('<path d="M12 5v14M5 12h14"/>', 20) + "เพิ่มผู้มุ่งหวัง</button>"
      : '<div class="lws-cta' + (all ? "" : " soft") + '"><b>ชีวิตดีในแบบคุณ วางแผนต่อได้</b><p>ให้ที่ปรึกษาช่วยแนะนำแนวทางดูแลและวางแผนชีวิตทั้ง 4 ด้าน ให้เหมาะกับเป้าหมายของคุณ</p><button class="btn ' + (all ? "lws-go" : "lws-share") + '" type="button" data-lws="form">รับคำปรึกษาฟรี</button></div>';
    return lwsHead("ผลสำรวจสมดุลชีวิตของคุณ", true) + '<div class="lws-b lws-res">' + head + lwsChart(sc) + more + rows + crit + act +
      '<button class="btn lw-save" type="button" data-lws="save">' + lcSvg(LWS_DL, 22) + "บันทึกรูปภาพ</button>" +
      '<button class="linkbtn lws-again" type="button" data-lws="again">ทำแบบสำรวจใหม่</button></div>';
  }
  // the result that goes with a name: overall level (or how many accounts), the lowest account(s), when
  function lwsResult() {
    const sc = lwsScores(), done = LC_ACC.filter((a) => sc[a.k] != null), low = Math.min(...done.map((a) => sc[a.k]));
    return { level: done.length === 4 ? lcBalance(sc)[0] : "ทำ " + done.length + " จาก 4 ด้าน", low: done.filter((a) => sc[a.k] === low).map((a) => a.k), at: new Date().toISOString(), sc };
  }
  function lwsCheck() {
    const f = lw.f, e = {}, ph = String(f.phone).replace(/\D/g, "");
    if (!f.first.trim()) e.first = "กรอกชื่อ";
    if (!f.last.trim()) e.last = "กรอกนามสกุล";
    if (!(+f.age >= 20 && +f.age <= 99)) e.age = "อายุ 20–99 ปี";
    if (!f.prov) e.prov = "เลือกจังหวัด";
    if (!/^0[689]\d{8}$/.test(ph)) e.phone = "เบอร์มือถือ 10 หลัก เช่น 081 234 5678";
    if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = "รูปแบบอีเมลไม่ถูกต้อง";
    if (!f.consent) e.consent = "เลือกให้หรือไม่ให้ความยินยอม";
    if (!f.pn) e.pn = "ติ๊กว่าได้อ่านประกาศความเป็นส่วนตัวแล้ว";
    return e;
  }
  // the name enters the agent's list: one line of result, the consent, no answers · the same phone of the same agent is updated, not added twice
  function lwsSubmit() {
    const f = lw.f, ph = String(f.phone).replace(/\D/g, ""), res = Object.assign(lwsResult(), { prov: f.prov, consent: f.consent === "yes", pnAt: todayISO });
    const agent = USERS.some((u) => u.id === lw.agent && u.role === "agent") ? lw.agent : ROLE_USER.agent; // an unknown link code falls back to the demo agent
    let p = S.prospects.find((x) => x.agentId === agent && x.know && String(x.know.phone || "").replace(/\D/g, "") === ph);
    if (p) { p.lws = res; p.know.email = f.email.trim() || p.know.email || ""; p.know.prov = f.prov || p.know.prov || ""; }
    else {
      p = { id: nid("p"), agentId: agent, source: LWS_SRC, temp: "warm", stage: 0, listed: true, created: todayISO, addedAt: Date.now() * 1000 + S.seq, last: null, lastResult: null, note: "",
        name: khun(f.first.trim() + " " + f.last.trim()), phone: "", line: "", age: +f.age, job: "", met: "", know: { phone: ph, email: f.email.trim(), prov: f.prov, updated: todayISO }, lws: res };
      S.prospects.push(p);
    }
    addCallback(p, todayISO, "ขอให้ติดต่อกลับ · " + LWS_SRC);
    // V344 · no thank-you page: back to the start of สำรวจ 4 บัญชีชีวิต (answers cleared for the next person) + a toast
    save(); const ag = lw.agent; delete lwsMem[ag]; lwsClose(); lwsOpen(ag); toast("ส่งข้อมูลแล้ว · ที่ปรึกษาจะติดต่อกลับโดยเร็ว", true);
  }
  document.addEventListener("click", (e) => {
    const c = e.target.closest("[data-lwsact]");
    if (c) {
      if (c.dataset.lwsact === "share") return lwsShare(me().id);
      if (c.dataset.lwsact === "all") return lwsOpen(me().id, "all", true);
      if (c.dataset.lwsact === "acc") return lwsOpen(me().id, c.dataset.k, true);
      if (c.dataset.lwsact === "forp") { const p = findP(c.dataset.id); if (!p || masked(p)) return; delete lwsMem[me().id + ":" + p.id]; return lwsOpen(me().id, "all", true, p.id); } // V364 · from the prospect data form
      return;
    }
    const m = e.target.closest(".lw-mode.lws"); if (!m || !lw || !lw.self) return;
    const b = e.target.closest("[data-lws]"); if (!b) return;
    const k = b.dataset.lws, acc = LC_ACC[lw.k];
    const toCards = () => { if (lw.card) { lwsClose(); return true; } lw.step = "intro"; return false; }; // opened from the agent's card → back to that card
    if (k === "start") lwsGo(null);
    else if (k === "acc") lwsGo(b.dataset.k);
    else if (k === "yes" || k === "no") {
      acc && (lw.ans[acc.k][lw.i] = k === "yes");
      if (lw.i < 15) lw.i++;
      else { // V364 · no result page per account: straight on to the next account still open (a short note), the overall result after all 4
        const nx = lwsNextAcc(lw.k + 1);
        if (nx < 0) lw.step = "res";
        else { lw.flash = acc.k; lw.k = nx; lw.i = lwsFirstGap(LC_ACC[nx].k); if (lw.only) lw.only = LC_ACC[nx].k; }
      }
    } else if (k === "back") {
      if (lw.step === "q") { // answers are kept · never back into an account already summed up
        let pj = lw.k - 1; while (pj >= 0 && lw.lock[LC_ACC[pj].k]) pj--; // skip accounts already summed up
        if (lw.i > 0) lw.i--; else if (!lw.only && pj >= 0) { lw.k = pj; lw.i = 15; } else if (toCards()) return;
      } else if (lw.step === "res" || lw.step === "acc") { if (toCards()) return; }
      else if (lw.step === "form") { lw.err = {}; lw.step = "res"; }
    } else if (k === "form") { lw.step = "form"; }
    else if (k === "next") { const nx = lwsNextAcc(lw.step === "acc" ? LC_ACC.findIndex((a) => a.k === lw.ak) + 1 : 0); if (nx < 0) lw.step = "res"; else { lw.k = nx; lw.i = lwsFirstGap(LC_ACC[nx].k); if (lw.only) lw.only = LC_ACC[nx].k; lw.step = "q"; } }
    else if (k === "cards") { if (toCards()) return; }
    else if (k === "res") { lw.step = "res"; }
    else if (k === "add") { // V351 · the agent adds the prospect with the list form; the result goes with the name
      const res = lwsResult(), ag = lw.agent; lwsClose();
      return dlgProspect(null, { source: LWS_SRC, lws: res, note: "แนบผลสำรวจ 4 บัญชีชีวิต: " + res.level + (res.low.length ? " · ควรเติม " + res.low.map((x) => lcAcc(x).t).join(", ") : ""), done: () => { delete lwsMem[ag]; } });
    }
    else if (k === "save") return lwShare();
    else if (k === "share") return lwsShare(lw.agent);
    else if (k === "again") { const ag = lw.agent, cd = lw.card; delete lwsMem[lw.mk || ag]; lwsClose(); return cd ? undefined : lwsOpen(ag); } // V344 · start over from the intro, answers cleared
    else if (k === "close") return lwsClose();
    else return;
    lwsDraw();
  });
  document.addEventListener("input", (e) => { const el = e.target.closest("[data-lwsf]"); if (!el || !lw || !lw.self) return; const k = el.dataset.lwsf; lw.f[k] = k === "pn" ? el.checked : el.value; if (lw.err[k]) { delete lw.err[k]; } });
  document.addEventListener("change", (e) => { const el = e.target.closest("[data-lwsf]"); if (!el || !lw || !lw.self) return; const k = el.dataset.lwsf; lw.f[k] = k === "pn" ? el.checked : el.value; });
  document.addEventListener("submit", (e) => {
    if (!lw || !lw.self || e.target.id !== "lwsForm") return; e.preventDefault();
    lw.err = lwsCheck(); if (Object.keys(lw.err).length) { lwsDraw(); const f = document.querySelector('.lws [aria-invalid="true"], .lws .bad input'); if (f) f.focus(); return; }
    lwsSubmit();
  });
