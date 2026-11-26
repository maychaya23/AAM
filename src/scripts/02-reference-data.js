  /* ---------- reference data ---------- */
  const TEAM_NAMES = ["กรุงเทพมหานครเขต 1", "กรุงเทพมหานครเขต 2", "กรุงเทพมหานครเขต 3", "กรุงเทพมหานครเขต 4", "ภาคกลางเขต 1", "ภาคกลางเขต 2", "ภาคกลางเขต 3", "ภาคตะวันออก",
    "ภาคเหนือตอนบน", "ภาคเหนือตอนล่างเขต 1", "ภาคเหนือตอนล่างเขต 2", "ภาคตะวันออกเฉียงเหนือเขต 1", "ภาคตะวันออกเฉียงเหนือเขต 2", "ภาคตะวันออกเฉียงเหนือเขต 3", "ภาคใต้ตอนบน", "ภาคใต้ตอนล่าง"];
  const TEAMS = Object.fromEntries(TEAM_NAMES.map((n, i) => ["t" + (i + 1), n]));
  const UM_POSITIONS = ["ผู้จัดการช่วยงาน", "ผู้จัดการหน่วย", "ผู้จัดการหน่วย", "ผู้จัดการหน่วยอาวุโส"];
  const USERS = buildUsers();
  /* one UM and 2–3 agents per team/region; the demo Agent and UM sit in กรุงเทพมหานครเขต 1 */
  function buildUsers() {
    const r = rng(1611), pick = (a) => a[Math.floor(r() * a.length)];
    const F = ["อรรถพล", "สุนันทา", "จิราพร", "ณรงค์ชัย", "พงศกร", "รุ่งนภา", "ศิริวรรณ", "ประภาส", "มาลัย", "วรวุฒิ", "สุดารัตน์", "อำนาจ", "พรรณี", "ชาญวิทย์", "ดารุณี", "สมพงษ์", "กาญจนา", "ไพศาล", "อรอุมา", "เกรียงไกร", "นิภาพร", "ทศพล", "ปวีณา", "สุเมธ", "จันทนา", "วีรยุทธ", "รัตติยา", "ธนากร"];
    const L = ["แสงจันทร์", "คำแก้ว", "ทองคำ", "วงศ์ดี", "อินต๊ะ", "ใจเย็น", "บุญประเสริฐ", "ศรีสวัสดิ์", "มั่นคง", "พรหมวงศ์", "สุวรรณศรี", "ชัยประเสริฐ", "เรืองศรี", "กิจเจริญ", "นาคประเสริฐ", "ทองมา", "ศักดิ์ดี", "พึ่งบุญ"];
    const users = [
      { id: "a1", name: "เมชญา บุรธราลักษณ์", role: "agent", team: "t1", code: "0045-1182", sex: "f" },
      { id: "m1", name: "วิภาวรรณ ศรีวงศ์", role: "manager", team: "t1", position: "ผู้จัดการหน่วย", code: "0012-0457", sex: "f" },
      { id: "a2", name: "กมลชนก รัตนพร", role: "agent", team: "t1", code: "0045-2210", sex: "f" },
      { id: "a3", name: "ธีรวัฒน์ ปัญญาดี", role: "agent", team: "t1", code: "0045-3391", sex: "m" }
    ];
    let n = 4;
    for (let t = 2; t <= TEAM_NAMES.length; t++) {
      users.push({ id: "m" + t, name: pick(F) + " " + pick(L), role: "manager", team: "t" + t, position: UM_POSITIONS[(t * 3) % 4], code: "0012-0" + (400 + t * 17) });
      const k = 2 + Math.floor(r() * 2);
      for (let i = 0; i < k; i++) users.push({ id: "a" + (n++), name: pick(F) + " " + pick(L), role: "agent", team: "t" + t, code: "00" + (44 + t) + "-" + (1000 + Math.floor(r() * 8999)) });
    }
    // the line above the units (V118): Admin → area → TM (optional) → UM → Agent
    // added after the units so the units above keep their names; every agent belongs to the UM of its area
    users.filter((u) => u.role === "agent").forEach((a) => { a.um = "m" + a.team.slice(1); });
    const r2 = rng(2610), nm = () => F[Math.floor(r2() * F.length)] + " " + L[Math.floor(r2() * L.length)];
    // V347 · no BDM role any more: the areas stay (Admin → area → TM → UM → Agent); the name draw is kept so every other sample name stays the same
    for (let t = 2; t <= TEAM_NAMES.length; t++) nm();
    const unit = (id, team, tm, k) => {
      users.push({ id, name: nm(), role: "manager", team, tm, position: UM_POSITIONS[Math.floor(r2() * UM_POSITIONS.length)], code: "0012-" + (1000 + Math.floor(r2() * 8999)) });
      for (let i = 0; i < k; i++) users.push({ id: "a" + (n++), name: nm(), role: "agent", team, um: id, code: "00" + (44 + +team.slice(1)) + "-" + (1000 + Math.floor(r2() * 8999)) });
    };
    // area 1: two TMs (one with two UMs), and one UM that reports straight to the area
    users.push({ id: "tm1", name: "ชนิดา พงษ์ไพศาล", role: "tm", team: "t1", position: "ผู้อำนวยการ", code: "0011-0101", sex: "f" });
    users.push({ id: "tm1b", name: nm(), role: "tm", team: "t1", position: "ผู้อำนวยการ", code: "0011-0102" });
    users.find((u) => u.id === "m1").tm = "tm1";
    unit("m1x", "t1", "tm1", 2); unit("m1y", "t1", "tm1b", 2); unit("m1z", "t1", null, 2);
    // area 2: no TM, two UMs under the area
    unit("m2x", "t2", null, 2);
    // the other areas: a TM over the UM in every odd area, none in the even ones
    for (let t = 3; t <= TEAM_NAMES.length; t += 2) { users.push({ id: "tm" + t, name: nm(), role: "tm", team: "t" + t, position: "ผู้อำนวยการ", code: "0011-0" + (100 + t) }); users.find((u) => u.id === "m" + t).tm = "tm" + t; }
    users.push({ id: "adm", name: "ผู้ดูแลระบบ", role: "admin", team: null, code: "HQ" });
    // generated users: men's first names get ผม/ครับ, everyone else ดิฉัน/ค่ะ (a real system takes this from the HR record)
    const MEN = ["อรรถพล", "ณรงค์ชัย", "พงศกร", "ประภาส", "วรวุฒิ", "อำนาจ", "ชาญวิทย์", "สมพงษ์", "ไพศาล", "เกรียงไกร", "ทศพล", "สุเมธ", "วีรยุทธ", "ธนากร"];
    users.forEach((u) => { if (!u.sex) u.sex = MEN.includes(u.name.split(" ")[0]) ? "m" : "f"; });
    return users;
  }
  // people who sell and keep their own names in AAM (agents and UMs); TM and Admin only look at them
  const AGENTS = USERS.filter((u) => u.role === "agent" || u.role === "manager");
  // V190 · people who can keep their own plan in the planner menu: agents, UMs and TMs (Admin only looks)
  const PLANNERS = USERS.filter((u) => u.role === "agent" || u.role === "manager" || u.role === "tm");
  const ROLES = ["agent", "manager", "tm", "admin"]; // V347 · BDM removed
  const ROLE_USER = { agent: "a1", manager: "m1", tm: "tm1", admin: "adm" };
  const ROLE_LABEL = { agent: "Agent", manager: "UM", tm: "TM", admin: "Admin" };
  const userById = (id) => USERS.find((u) => u.id === id);
