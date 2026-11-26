  /* ---------- Sales Script ---------- */

  // V309 · the scripts page holds only the สำรวจ 4 บัญชีชีวิต card (agents only)
  function vScript() {
    return head() + '<div class="home sc-page">' + (lcCard() || '<p class="empty">หน้านี้สำหรับตัวแทน</p>') + "</div>";
  }
