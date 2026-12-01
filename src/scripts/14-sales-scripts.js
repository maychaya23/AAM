  /* ---------- เครื่องมือชวนคุย (agents only) ----------
     V361 · the menu opens a hub of 3 tools: สำรวจความคิดเห็นด้านประกันชีวิต (new) · สำรวจ 4 บัญชีชีวิต (the existing card, unchanged) ·
     เทคนิคการขาย (coming soon, disabled). Only the way in changed for สำรวจ 4 บัญชีชีวิต: its card, survey pages, link and scores are the same code as before. */
  let scTool = null; // null = the hub · "opin" · "lw"
  const SC_ICO = {
    opin: '<rect x="5" y="3.5" width="14" height="18" rx="2"/><path d="M9 3.5h6v3H9z"/><path d="M8.5 11.5l1.5 1.5 3-3M8.5 16.5l1.5 1.5 3-3M15 12h1.5M15 17h1.5"/>',
    lw: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    tech: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>'
  };
  const SC_TOOLS = [
    { id: "opin", t: "สำรวจความคิดเห็นด้านประกันชีวิต", d: "เปิดบทสนทนา สำรวจความต้องการ และดูผลสรุปเบื้องต้น" },
    { id: "lw", t: "สำรวจ 4 บัญชีชีวิต", d: "ชวนเช็กสมดุลชีวิต 4 ด้าน และส่งลิงก์ให้เพื่อนทำเองได้" },
    { id: "tech", t: "เทคนิคการขาย", d: "แนวทางและเทคนิคการพูดคุยกับผู้มุ่งหวัง", soon: true }
  ];
  // V370 · the way back from a tool is "‹ เครื่องมือชวนคุย" at the top-left (the app's one back look), not a button under the card
  const scTop = '<button type="button" class="btn ghost sm page-back sc-back" data-sc="hub">‹ เครื่องมือชวนคุย</button>';
  function vScript() {
    if (S.role !== "agent") return head() + '<div class="home sc-page"><p class="empty">หน้านี้สำหรับตัวแทน</p></div>';
    if (scTool === "opin") return vOpinion();
    // the existing สำรวจ 4 บัญชีชีวิต page, exactly as before, plus the way back to the hub
    if (scTool === "lw") return head() + '<div class="home sc-page">' + scTop + lcCard() + "</div>";
    return '<div class="page-head"><div><h1>เครื่องมือชวนคุย</h1><p>เลือกเครื่องมือที่ต้องการใช้</p></div></div>' +
      '<div class="home sc-page"><div class="sc-hub">' + SC_TOOLS.map((x) => {
        const inner = '<span class="sc-ic" aria-hidden="true"><svg viewBox="0 0 24 24">' + SC_ICO[x.id] + '</svg></span><span class="sc-tx"><b>' + x.t + "</b><small>" + x.d + "</small></span>";
        return x.soon ? '<div class="sc-tool is-soon" aria-disabled="true" role="group" aria-label="' + x.t + ' · เร็ว ๆ นี้">' + inner + '<span class="chip plain sc-soon">เร็ว ๆ นี้</span></div>'
          : '<button type="button" class="sc-tool" data-sc="' + x.id + '">' + inner + '<span class="sc-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></span></button>';
      }).join("") + "</div></div>";
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-sc]"); if (!b || current !== "script") return;
    const k = b.dataset.sc;
    if (k === "hub") { scTool = null; svPage = null; }
    else if (k === "opin") { scTool = "opin"; svPage = { pg: "home" }; svFrom = null; }
    else if (k === "lw") scTool = "lw";
    else return;
    render(); window.scrollTo(0, 0);
  });
