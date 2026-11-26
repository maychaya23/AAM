  /* ---------- organisation: area → TM (optional) → UM → Agent; one set of rules for every menu ---------- */
  const umOf = (a) => (a.role === "manager" ? a.id : a.um);
  const tmOf = (a) => { const u = userById(umOf(a)); return (u && u.tm) || null; };
  const tmsIn = (t) => USERS.filter((u) => u.role === "tm" && u.team === t);
  const umsIn = (t) => USERS.filter((u) => u.role === "manager" && u.team === t);
  // a node is "all", "area:<t>", "tm:<id>", "um:<id>" or one person's id
  function nodeAgents(node) {
    if (!node || node === "all") return AGENTS;
    if (node.startsWith("pick:")) { const ids = node.slice(5).split(","); return AGENTS.filter((a) => ids.includes(a.id)); } // V283 · several people ticked in the picker
    if (node.startsWith("team:") || node.startsWith("area:")) { const t = node.slice(5); return AGENTS.filter((a) => a.team === t); }
    if (node.startsWith("tm:")) { const x = node.slice(3); return AGENTS.filter((a) => tmOf(a) === x); }
    if (node.startsWith("um:")) { const x = node.slice(3); return AGENTS.filter((a) => umOf(a) === x); }
    const one = AGENTS.filter((a) => a.id === node);
    return one.length ? one : USERS.filter((u) => u.id === node && u.role === "tm"); // V261 · the TM's own view ("ของฉัน")
  }
  const isGroup = (node) => node === "all" || /^(area|team|tm|um|pick):/.test(node);
  // where each role starts: everything below it is visible, nothing beside or above it
  function rootNode() {
    const u = me();
    return { agent: u.id, manager: "um:" + u.id, tm: "tm:" + u.id, admin: "all" }[S.role] || u.id;
  }
  // one level down; a level that does not exist (an area without TMs) is skipped automatically
  function nodeKids(node) {
    if (node.startsWith("pick:")) return nodeAgents(node).map((a) => a.id);
    if (node === "all") return Object.keys(TEAMS).map((t) => "area:" + t);
    if (/^(area|team):/.test(node)) { const t = node.slice(5); return tmsIn(t).map((x) => "tm:" + x.id).concat(umsIn(t).filter((u) => !u.tm).map((u) => "um:" + u.id)); }
    if (node.startsWith("tm:")) return umsIn(userById(node.slice(3)).team).filter((u) => u.tm === node.slice(3)).map((u) => "um:" + u.id);
    if (node.startsWith("um:")) { const x = node.slice(3); return [x].concat(AGENTS.filter((a) => a.role === "agent" && a.um === x).map((a) => a.id)); }
    return [];
  }
  function nodeUp(node) {
    if (node === "all") return null;
    if (node.startsWith("pick:")) return rootNode();
    if (/^(area|team):/.test(node)) return "all";
    if (node.startsWith("tm:")) return "area:" + userById(node.slice(3)).team;
    if (node.startsWith("um:")) { const u = userById(node.slice(3)); return u.tm ? "tm:" + u.tm : "area:" + u.team; }
    const u = userById(node); return u ? (u.role === "tm" ? "tm:" + u.id : "um:" + umOf(u)) : "all"; // V261 · a TM's own view sits under their own line
  }
  // V284 · staff are shown as "คุณ…" everywhere (agents, UM, TM); the stored name is unchanged and customer names are never touched
  const staffName = (u) => (u && u.name ? (/^คุณ/.test(u.name) ? u.name : "คุณ" + u.name) : "");
  const firstName = (u) => (u ? staffName(u).split(" ")[0] : "");
  function nodeName(node, long) {
    if (node === "all") return "ทุกเขต";
    if (node.startsWith("pick:")) { const n = nodeAgents(node).length; return long ? "ตัวแทนที่เลือก (" + n + " คน)" : "ที่เลือก " + n + " คน"; }
    if (/^(area|team):/.test(node)) return TEAMS[node.slice(5)];
    if (node.startsWith("tm:")) return "TM " + (long ? staffName(userById(node.slice(3))) : firstName(userById(node.slice(3))));
    if (node.startsWith("um:")) return "ทีม UM " + (long ? staffName(userById(node.slice(3))) : firstName(userById(node.slice(3))));
    return staffName(userById(node));
  }
  // the path from the role's own level down to a node (for the breadcrumb and the "back" button)
  function nodePath(node) {
    const root = rootNode(), path = [];
    for (let n = node; n; n = nodeUp(n)) { path.unshift(n); if (n === root) return path; }
    return [root];
  }
  const canSee = (node) => { if (node === me().id && (S.role === "manager" || S.role === "tm")) return true; const vis = visibleAgents().map((a) => a.id), ids = nodeAgents(node).map((a) => a.id); return ids.length > 0 && ids.every((id) => vis.includes(id)); };
  const viewNode = () => { const v = (S.view || "all").replace(/^team:/, "area:"); return v !== "all" && canSee(v) ? v : rootNode(); };
  // scripts are written in a man's voice (ผม/ครับ); for women: ดิฉัน, ค่ะ, and คะ after a question
  const Q_END = /(สวัสดี|ยินดี|ไหม|ไหน|อะไร|ยัง|บ้าง|เท่าไร|อย่างไร|ใคร|แค่ไหน|มั้ย|ดี)ครับ/g; // V231 · no look-behind: older iPad/iPhone Safari (before iOS 16.4) stops the whole page on it
  function voice(text, sex) {
    if ((sex || (me() || {}).sex) === "m") return text.replace(/ดิฉัน/g, "ผม").replace(/(ค่ะ|คะ)(?=[\s”"]|$)/g, "ครับ");
    return text.replace(/ผม/g, "ดิฉัน").replace(/นะครับ/g, "นะคะ").replace(Q_END, (m, w) => (w === "สวัสดี" || w === "ยินดี" ? w + "ครับ" : w + "คะ")).replace(/ครับ/g, "ค่ะ");
  }

  const STAGES = [
    { label: "ผู้มุ่งหวัง", color: "#7FD3F5" },
    { label: "วิเคราะห์ข้อมูล", color: "#00AEEF" },
    { label: "เสนอขาย", color: "#0058A9" },
    { label: "ปิดการขาย", color: "#BCD631" }, // V249 · this step starts when the application is keyed in the company's Smart App
    { label: "ออกกรมธรรม์", color: "#7E9B00" }
  ];
  // V275 · the steps by name (index into STAGES); ENDED marks a closed path in p.history (refused / not interested)
  const STG = Object.freeze({ PROSPECT: 0, ANALYZE: 1, PRESENT: 2, APPLY: 3, ISSUED: 4, ENDED: 5 });
  const SOURCES = ["เพิ่มรายชื่อโดยผู้ใช้", "สรรหาโดยบริษัท", "สรรหาโดยฟอร์มส่วนตัว", "มอบหมายจากผู้บริหารหน่วย", "มอบหมายจากผู้ดูแลระบบ"];
  // names handed to the agent by the company or a manager: called first while still fresh
  const ASSIGNED = ["สรรหาโดยบริษัท", "มอบหมายจากผู้บริหารหน่วย", "มอบหมายจากผู้ดูแลระบบ"];
  const CP_SOURCE = "สรรหาโดยบริษัท";
