  /* ---------- V364 · Welcome · the first time a person opens AAM each day (not Admin) ----------
     B1 "พระอาทิตย์ส่งยิ้ม": a greeting by the time of day and one line of encouragement · no work figures.
     On the person's birthday the birthday card (H2 "เค้กเทียนสว่าง") shows instead, and it can be saved to the phone's photos.
     Same card as the wheel and the gift box (.celebrate · .cel-card · ✕ · glossy picture with glow and sparkles).
     Seen once a day per device (localStorage "aam-hello": user → date) · nothing is added to the saved data except the
     birthday day and month of each user (S.ubday, "MM-DD", no year), set by Admin on the การใช้งาน page. */
  const WL_KEY = "aam-hello";
  const WL_FROM = "สายงานกลยุทธ์ช่องทางตัวแทนและที่ปรึกษาทางการเงิน";
  const WL_MSG = [
    "ทุกการพูดคุยของคุณวันนี้ คือการส่งต่อความห่วงใยให้อีกหนึ่งครอบครัว",
    "ความตั้งใจของคุณ ทำให้หลายครอบครัวอุ่นใจขึ้น",
    "ก้าวเล็ก ๆ ทุกวัน พาไปถึงเป้าหมายใหญ่ได้เสมอ",
    "เริ่มวันด้วยรอยยิ้ม แล้วสิ่งดี ๆ จะตามมาค่ะ",
    "เมื่อวานคุณทำได้ดีแล้ว วันนี้ก็ทำได้แน่นอน",
    "ความใส่ใจเล็ก ๆ ของคุณ สร้างความมั่นใจให้คนรอบข้างได้มากกว่าที่คิด",
    "ทุกคำแนะนำที่จริงใจ คือของขวัญที่มีค่าสำหรับทุกครอบครัว",
    "วันนี้เป็นอีกวันที่ดี ในการช่วยให้ใครสักคนวางแผนชีวิตได้มั่นคงขึ้น"
  ];
  const WL_MON = "สัปดาห์ใหม่ พลังใหม่ ไปด้วยกันนะคะ";
  const HBD_MSG = [
    "ขอบคุณที่ตั้งใจดูแลทุกครอบครัวเสมอ ขอให้ปีนี้เป็นปีที่ดีที่สุดของคุณค่ะ",
    "ขอให้ปีนี้สดใสทุกวัน สุขภาพแข็งแรง และสำเร็จในทุกสิ่งที่ตั้งใจนะคะ",
    "วันนี้เป็นวันของคุณ ขอให้มีแต่รอยยิ้มและเรื่องดี ๆ ตลอดทั้งปีนะคะ"
  ];
  const wlHash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 1000003; return h; };
  // one message a day, never the same as yesterday's
  function wlMsg(day) {
    if (parse(day).getDay() === 1) return WL_MON;
    const i = wlHash(day) % WL_MSG.length, y = wlHash(iso(addDays(parse(day), -1))) % WL_MSG.length;
    return WL_MSG[i === y ? (i + 1) % WL_MSG.length : i];
  }
  const hbdMsg = (id, year) => { const i = wlHash(id + year) % HBD_MSG.length, y = wlHash(id + (year - 1)) % HBD_MSG.length; return HBD_MSG[i === y ? (i + 1) % HBD_MSG.length : i]; };
  const wlHello = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? "อรุณสวัสดิ์ค่ะ" : h >= 12 && h < 17 ? "สวัสดีตอนบ่ายค่ะ" : "สวัสดีตอนเย็นค่ะ"; };
  function wlSeen() { try { return JSON.parse(localStorage.getItem(WL_KEY) || "{}") || {}; } catch (e) { return {}; } }
  function wlMark(id) { try { const o = wlSeen(); o[id] = todayISO; localStorage.setItem(WL_KEY, JSON.stringify(o)); } catch (e) {} }
  // birthdays: day and month only · the sample data gives every user one, once (a saved one is never replaced)
  function ensureUserBdays() {
    S.ubday = S.ubday || {};
    USERS.forEach((u) => { if (!S.ubday[u.id]) { const h = wlHash("bd" + u.id), m = (h % 12) + 1, d = (Math.floor(h / 12) % 28) + 1; S.ubday[u.id] = pad(m) + "-" + pad(d); } });
  }
  const ubday = (id) => ((S.ubday || {})[id]) || "";
  const isBday = (id) => !!ubday(id) && ubday(id) === todayISO.slice(5);
  const bdayText = (mmdd) => (mmdd ? +mmdd.slice(3) + " " + MON_TH[+mmdd.slice(0, 2) - 1] : "");
  // called by render(): home page, nothing else on top, once a day
  function maybeWelcome() {
    if (S.role === "admin" || current !== "home" || document.querySelector(".lw-mode, .lws-photo")) return;
    const id = me().id; if (!id || wlSeen()[id] === todayISO) return;
    if (document.querySelector(".celebrate")) { if (!isBday(id)) wlMark(id); return; } // one popup at a time: a celebration greets today · the birthday card waits for the next home page
    wlMark(id);
    if (isBday(id)) hbdOpen(id); else welcomeOpen(id);
  }
  const WL_SPK = (x, y, k, c) => '<path transform="translate(' + x + " " + y + ") scale(" + k + ')" d="M0 -9 L2.6 -2.6 L9 0 L2.6 2.6 L0 9 L-2.6 2.6 L-9 0 L-2.6 -2.6 Z" fill="' + c + '"/>';
  const WL_SUN = (cx, cy, r) => '<g transform="translate(' + cx + " " + cy + ") scale(" + (r / 46) + ')"><circle r="46" fill="url(#wlSun)"/><ellipse cx="-16" cy="-24" rx="14" ry="8" fill="#fff" opacity=".55" transform="rotate(-25 -16 -24)"/>' +
    '<ellipse cx="-15" cy="-2" rx="5" ry="6.5" fill="#5A3A00"/><ellipse cx="15" cy="-2" rx="5" ry="6.5" fill="#5A3A00"/><circle cx="-13" cy="-4.5" r="1.8" fill="#fff"/><circle cx="17" cy="-4.5" r="1.8" fill="#fff"/>' +
    '<path d="M-13 14 Q0 27 13 14" stroke="#5A3A00" stroke-width="4" fill="#C2410C" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="-29" cy="10" rx="8" ry="5" fill="#FF8A65" opacity=".55"/><ellipse cx="29" cy="10" rx="8" ry="5" fill="#FF8A65" opacity=".55"/></g>';
  const WL_DEFS = '<defs><radialGradient id="wlGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7FD3F5" stop-opacity=".9"/><stop offset=".55" stop-color="#00AEEF" stop-opacity=".25"/><stop offset="1" stop-color="#00AEEF" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="wlSun" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#FFF3B0"/><stop offset=".45" stop-color="#FFD84D"/><stop offset="1" stop-color="#F5A600"/></radialGradient>' +
    '<linearGradient id="wlRay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE27A"/><stop offset="1" stop-color="#FFB81C"/></linearGradient>' +
    '<linearGradient id="hbF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2EC4F7"/><stop offset="1" stop-color="#0079C9"/></linearGradient>' +
    '<linearGradient id="hbF2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D4EA4E"/><stop offset="1" stop-color="#9DB51A"/></linearGradient>' +
    '<linearGradient id="hbT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E3F5FD"/></linearGradient></defs>';
  // B1 · the smiling sun with soft clouds
  const WL_ART = '<svg class="wl-art" viewBox="0 0 300 200" aria-hidden="true">' + WL_DEFS + '<circle cx="150" cy="104" r="96" fill="url(#wlGlow)"/>' +
    '<g fill="url(#wlRay)">' + [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => '<path transform="translate(150 100) rotate(' + a + ')" d="M-7 -60 Q0 -86 7 -60 Z"/>').join("") + "</g>" +
    WL_SUN(150, 100, 50) + '<ellipse cx="150" cy="188" rx="56" ry="7" fill="#0058A9" opacity=".14"/>' +
    '<g fill="#fff" stroke="#D6EEF9" stroke-width="2"><path d="M30 150 a16 16 0 0 1 22 -14 a20 20 0 0 1 36 6 a13 13 0 0 1 0 26 h-52 a12 12 0 0 1 -6 -18z"/><path d="M216 160 a14 14 0 0 1 20 -12 a18 18 0 0 1 32 5 a11 11 0 0 1 0 23 h-46 a11 11 0 0 1 -6 -16z"/></g>' +
    WL_SPK(50, 50, 1.1, "#BCD631") + WL_SPK(252, 38, .9, "#00AEEF") + WL_SPK(269, 111, .8, "#BCD631") + WL_SPK(29, 107, .8, "#00AEEF") + "</svg>";
  // H2 · the two-tier cake with three candles (also drawn into the saved picture)
  const HB_CANDLE = (x, y, h) => '<g transform="translate(' + x + " " + y + ')"><rect x="4" y="12" width="6" height="' + (h - 14) + '" rx="2" fill="#fff" stroke="#9FDDF6"/><path d="M4 18 l6 -3 M4 25 l6 -3 M4 32 l6 -3" stroke="#00AEEF" stroke-width="1.6"/>' +
    '<path d="M7 1 C11 6 10 10 7 11 C4 10 3 6 7 1z" fill="#FFB81C"/><path d="M7 5 C8.6 7.5 8.3 9 7 9.6 C5.7 9 5.4 7.5 7 5z" fill="#FFF3B0"/></g>';
  const HB_CAKE = '<circle cx="150" cy="112" r="96" fill="url(#wlGlow)"/><ellipse cx="150" cy="198" rx="84" ry="9" fill="#0058A9" opacity=".18"/><ellipse cx="150" cy="190" rx="92" ry="12" fill="#fff" stroke="#D3DFEA" stroke-width="2"/>' +
    '<path d="M76 140 V182 Q150 200 224 182 V140 Z" fill="url(#hbF)"/><ellipse cx="150" cy="140" rx="74" ry="14" fill="url(#hbT)"/>' +
    '<path d="M76 140 q0 14 10 14 q8 0 8 -8 q4 14 14 12 q10 -2 8 -8 q6 12 18 10 q10 -2 8 -10 q6 14 18 12 q10 -2 8 -8 q6 12 18 10 q12 -2 8 -10 q6 10 14 8 q8 -2 6 -12" fill="#fff"/>' +
    '<path d="M84 158 V176" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".3"/><circle cx="110" cy="172" r="4" fill="#BCD631"/><circle cx="150" cy="178" r="4" fill="#BCD631"/><circle cx="190" cy="172" r="4" fill="#BCD631"/>' +
    '<path d="M104 96 V132 Q150 146 196 132 V96 Z" fill="url(#hbF2)"/><ellipse cx="150" cy="96" rx="46" ry="10" fill="url(#hbT)"/>' +
    '<path d="M104 96 q0 12 8 12 q8 0 6 -8 q4 12 12 10 q8 -2 6 -8 q6 12 14 10 q8 -2 6 -8 q6 12 14 10 q8 -2 6 -8 q4 10 10 8 q6 -2 4 -10" fill="#fff"/>' +
    '<path d="M112 110 V126" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".35"/>' + HB_CANDLE(122, 52, 44) + HB_CANDLE(143, 46, 48) + HB_CANDLE(164, 52, 44) +
    '<circle cx="150" cy="50" r="18" fill="#FFE27A" opacity=".35"/>' + WL_SPK(50, 50, 1.1, "#BCD631") + WL_SPK(252, 42, .9, "#00AEEF") + WL_SPK(265, 117, .8, "#BCD631") + WL_SPK(35, 127, .8, "#00AEEF");
  const HB_ART = '<svg class="wl-art" viewBox="0 0 300 210" aria-hidden="true">' + WL_DEFS + HB_CAKE + "</svg>";
  function wlCard(cls, label, inner, onClick) {
    toastQ.length = 0;
    const el = document.createElement("div");
    el.className = "celebrate wl-pop"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", label);
    el.innerHTML = '<canvas class="confetti" aria-hidden="true"></canvas><div class="cel-card wl-card ' + cls + '"><button type="button" class="cel-x" data-wl="close" aria-label="ปิด">✕</button>' + inner + "</div>";
    document.body.appendChild(el);
    const close = () => { el.remove(); document.removeEventListener("keydown", onKey); render(); };
    const onKey = (e) => { if (e.key === "Escape" && !document.querySelector(".lws-photo")) close(); };
    document.addEventListener("keydown", onKey);
    el.addEventListener("click", (e) => { const b = e.target.closest("[data-wl]"); if (!b) { if (e.target === el) close(); return; } if (b.dataset.wl === "close" || b.dataset.wl === "go") return close(); if (onClick) onClick(b.dataset.wl, b); });
    (el.querySelector(".cel-btns .btn") || el.querySelector(".cel-x")).focus();
    return el;
  }
  function welcomeOpen(id) {
    const u = userById(id);
    wlCard("wl-hello", wlHello() + " " + firstName(u),
      '<div class="sec-tag">' + thDate(todayISO, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + "</div>" + WL_ART +
      "<h2>" + wlHello() + "<br>" + esc(firstName(u)) + '</h2><div class="wl-quote"><p>' + wlMsg(todayISO) + "</p></div>" +
      '<div class="cel-btns"><button class="btn add-one" type="button" data-wl="go">พร้อมเริ่มวันใหม่</button></div>');
  }
  function hbdOpen(id) {
    const u = userById(id), msg = hbdMsg(id, +todayISO.slice(0, 4));
    const el = wlCard("wl-hbd", "สุขสันต์วันเกิด " + firstName(u),
      '<div class="sec-tag">วันพิเศษของคุณ · ' + thDate(todayISO, { day: "numeric", month: "long" }) + "</div>" + HB_ART +
      "<h2>สุขสันต์วันเกิดค่ะ<br>" + esc(firstName(u)) + ' 🎂</h2><div class="wl-quote"><p>' + msg + '</p></div><p class="wl-from">ด้วยรักจาก<br>สายงานกลยุทธ์ช่องทางตัวแทน<br>และที่ปรึกษาทางการเงิน</p>' +
      '<div class="cel-btns"><button class="btn add-one" type="button" data-wl="go">อธิษฐานแล้ว เป่าเทียนเลย</button>' +
      '<button class="btn ghost wl-save" type="button" data-wl="save"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>บันทึกการ์ดลงอัลบั้มรูป</button></div>',
      (k, b) => { if (k === "save") hbdSave(u, msg, b); });
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) confetti(el.querySelector("canvas"));
  }
  // the card as a 1080 × 1350 picture: the share sheet (save to Photos) → a full picture to press and hold → a file
  function hbdImage(u, msg) {
    const W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const x = cv.getContext("2d"), D = "'IBM Plex Sans Thai', Anuphan, Prompt, sans-serif";
    const bg = x.createRadialGradient(W / 2, 400, 40, W / 2, 400, 900); bg.addColorStop(0, "#E6F7FE"); bg.addColorStop(.5, "#F7FCFF"); bg.addColorStop(1, "#FFFFFF");
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    const hd = x.createLinearGradient(0, 0, W, 0); hd.addColorStop(0, "#0058A9"); hd.addColorStop(1, "#00AEEF"); x.fillStyle = hd; x.fillRect(0, 0, W, 22); x.fillStyle = "#BCD631"; x.fillRect(0, 22, W, 8);
    [[80, 120, "#00AEEF", 20], [180, 300, "#BCD631", -30], [940, 150, "#0058A9", 40], [1000, 360, "#BCD631", -12], [60, 520, "#7FD3F5", 60], [900, 600, "#00AEEF", -40]].forEach(([px, py, c, r]) => { x.save(); x.translate(px, py); x.rotate(r * Math.PI / 180); x.fillStyle = c; x.fillRect(-11, -17, 22, 34); x.restore(); });
    const wrap = (t, max) => { const ws = typeof Intl !== "undefined" && Intl.Segmenter ? [...new Intl.Segmenter("th", { granularity: "word" }).segment(t)].map((w) => w.segment) : [...t]; const out = []; let cur = "";
      ws.forEach((w) => { if (x.measureText(cur + w).width > max && cur.trim()) { out.push(cur.trim()); cur = w; } else cur += w; }); if (cur.trim()) out.push(cur.trim()); return out; };
    const text = () => {
      x.textAlign = "center"; x.fillStyle = "#0058A9"; x.font = "700 88px " + D; x.fillText("สุขสันต์วันเกิดค่ะ", W / 2, 680); x.fillText(firstName(u) + " 🎂", W / 2, 790);
      x.font = "600 42px " + D; const ls = wrap(msg, 760), bh = 70 + ls.length * 64, by = 850;
      x.fillStyle = "#DDF3FC"; x.beginPath(); if (x.roundRect) x.roundRect(110, by, 860, bh, 36); else x.rect(110, by, 860, bh); x.fill();
      x.fillStyle = "#00294F"; ls.forEach((l, i) => x.fillText(l, W / 2, by + 78 + i * 64));
      x.fillStyle = "#4F6378"; x.font = "500 32px " + D; x.fillText("ด้วยรักจาก", W / 2, by + bh + 62); x.fillText(WL_FROM, W / 2, by + bh + 108);
      x.fillStyle = "#0058A9"; x.fillRect(0, H - 92, W, 92); x.fillStyle = "#fff"; x.textAlign = "left"; x.font = "700 34px " + D; x.fillText("AAM · Agent Activity Management", 56, H - 34);
      x.textAlign = "right"; x.font = "500 30px " + D; x.fillText(thDate(todayISO, { day: "numeric", month: "short", year: "numeric" }), W - 56, H - 34);
    };
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 210" width="760" height="532">' + WL_DEFS + HB_CAKE + "</svg>";
    return new Promise((ok) => {
      const done = () => { text(); try { cv.toBlob((b) => ok(b ? new File([b], "การ์ดวันเกิด " + firstName(u).replace(/[\\/:*?"<>|]/g, "") + ".png", { type: "image/png" }) : null), "image/png"); } catch (e) { ok(null); } };
      const img = new Image(); img.onload = () => { try { x.drawImage(img, (W - 760) / 2, 70, 760, 532); } catch (e) {} done(); }; img.onerror = done;
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    });
  }
  async function hbdSave(u, msg, b) {
    if (b) b.disabled = true;
    const f = await hbdImage(u, msg); if (b) b.disabled = false;
    if (!f) return toast("สร้างรูปไม่ได้ · ถ่ายภาพหน้าจอแทนได้");
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    if (matchMedia("(pointer: coarse)").matches && !lwsPhotoOpen) return lwsPhoto(f, "การ์ดวันเกิด");
    return lwDownload(f, "บันทึกการ์ดแล้ว");
  }
  // Admin · the birthday of a user (day and month)
  function ubdayEdit(id) {
    const u = userById(id); if (!u) return;
    const cur = ubday(id), d = cur ? +cur.slice(3) : 0, m = cur ? +cur.slice(0, 2) : 0;
    openDialog("วันเกิดของ" + esc(staffName(u)),
      '<p class="muted">เก็บเฉพาะวันและเดือน ใช้แสดงการ์ดอวยพรวันเกิดเมื่อเปิดแอปในวันนั้น</p><div class="row2"><div class="field"><label for="ubD">วัน</label><select id="ubD" name="d" required data-label="วัน"><option value="">เลือกวัน</option>' +
      Array.from({ length: 31 }, (_, i) => '<option value="' + (i + 1) + '"' + (d === i + 1 ? " selected" : "") + ">" + (i + 1) + "</option>").join("") + '</select></div><div class="field"><label for="ubM">เดือน</label><select id="ubM" name="m" required data-label="เดือน"><option value="">เลือกเดือน</option>' +
      MON_TH.map((t, i) => '<option value="' + (i + 1) + '"' + (m === i + 1 ? " selected" : "") + ">" + t + "</option>").join("") + "</select></div></div>",
      (v) => { const mm = +v.m, dd = Math.min(+v.d, new Date(2024, mm, 0).getDate()); S.ubday = S.ubday || {}; S.ubday[id] = pad(mm) + "-" + pad(dd); toast("บันทึกวันเกิดแล้ว"); }, "บันทึก");
  }
