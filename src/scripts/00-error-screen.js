/* V232 · if the page cannot start (some browsers), show the reason on screen instead of an empty page */
window.addEventListener("error", function (e) {
  try {
    var m = document.getElementById("main"); if (!m || m.getAttribute("data-ok")) return;
    var msg = (e && (e.message || (e.error && e.error.message))) || "unknown";
    m.innerHTML = '<div style="margin:24px auto;max-width:560px;padding:16px 18px;border-radius:12px;background:#FDECEC;color:#8C1D1D;font-size:16px;line-height:1.55">' +
      '<b>เปิดหน้านี้ในเบราว์เซอร์นี้ไม่สำเร็จ</b><br>ลองเปิดในแอป Claude หรือรีโหลดอีกครั้ง<br><small style="opacity:.8">รายละเอียดสำหรับทีมพัฒนา: ' +
      String(msg).replace(/[<>&]/g, "") + " · บรรทัด " + (e.lineno || "-") + " · " + navigator.userAgent.replace(/[<>&]/g, "") + "</small></div>";
  } catch (x) {}
});
