(() => {
  "use strict";
  const STORE_KEY = "aam-state-v32"; // V358 · new sample data with the new fields; the user chose to replace older data in every browser automatically
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);
  const todayISO = iso(TODAY);
  // V296 · one date range for every page that reports a period (team home, area overview, plans, admin pages): from–to, chosen once, kept page to page
  let rangeFrom = todayISO.slice(0, 8) + "01", rangeTo = todayISO;
  const curRange = () => ({ from: rangeFrom, to: rangeTo, label: rangeLabel(rangeFrom, rangeTo) });
  function rangeLabel(f, t) {
    const yr = (d) => +d.slice(0, 4) + 543, sm = (d) => thDate(d, { month: "short" });
    if (f === t) return thDate(f, { day: "numeric", month: "short" }) + " " + yr(f);
    if (f.slice(0, 7) === t.slice(0, 7)) return +f.slice(8) + "–" + +t.slice(8) + " " + sm(f) + " " + yr(f);
    return +f.slice(8) + " " + sm(f) + (f.slice(0, 4) === t.slice(0, 4) ? "" : " " + yr(f)) + " – " + +t.slice(8) + " " + sm(t) + " " + yr(t);
  }
  // the date shows in Thai (วัน เดือน พ.ศ.) whatever the device language; the native picker sits on top, see-through, and opens on tap
  const rangeBox = (k, v, lbl, attrs) => '<label class="rng-d"><span class="rng-l">' + lbl + '</span><span class="rng-v">' + thDate(v, { day: "numeric", month: "short" }) + " " + (+v.slice(0, 4) + 543) + '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg></span><input type="date" data-range="' + k + '" value="' + v + '" ' + attrs + ' aria-label="' + lbl + 'วันที่"></label>';
  const rangePicker = () => '<div class="rng" role="group" aria-label="ช่วงวันที่">' + rangeBox("from", rangeFrom, "ตั้งแต่", 'max="' + rangeTo + '"') + rangeBox("to", rangeTo, "ถึง", 'min="' + rangeFrom + '" max="' + todayISO + '"') + "</div>";
  function setRange(k, v) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v || "")) return;
    if (v > todayISO) v = todayISO;
    if (k === "from") { rangeFrom = v; if (rangeTo < v) rangeTo = v; } else { rangeTo = v; if (rangeFrom > v) rangeFrom = v; }
  }
  const parse = (s) => { const p = s.split("-"); return new Date(+p[0], p[1] - 1, +p[2]); };
  const thDate = (s, opt) => parse(s).toLocaleDateString("th-TH", opt || { day: "numeric", month: "short" });
  const daysAgo = (s) => s ? Math.round((TODAY - parse(s)) / 86400000) : null;
  const pct = (a, b) => b ? Math.min(100, Math.round(a / b * 100)) : 0;
  const fmt = (n) => n.toLocaleString("th-TH");

