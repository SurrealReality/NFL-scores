// On a phone the game panel covers the page. Swiping right (or the browser's own back gesture) goes back to the list.
(() => {
  const panel = () => document.getElementById("detail");
  const back = () => document.getElementById("back");
  // the panel is "over the page" when it is open and its Back button is showing
  const overlayOpen = () => { const p = panel(), b = back(); return !!(p && b && p.classList.contains("open") && b.offsetParent !== null); };

  // a swipe that starts on something that scrolls sideways (wide tables, tabs, video) belongs to that thing
  function scrollsSideways(el) {
    for (let n = el; n && n.id !== "detail"; n = n.parentElement) {
      if (n.tagName === "VIDEO" || n.tagName === "INPUT") return true;
      if (n.scrollWidth > n.clientWidth + 1 && /(auto|scroll)/.test(getComputedStyle(n).overflowX)) return true;
    }
    return false;
  }
  let sx = 0, sy = 0, t0 = 0, tracking = false;
  document.addEventListener("touchstart", (e) => {
    tracking = false;
    if (e.touches.length !== 1 || !overlayOpen() || !e.target.closest || !e.target.closest("#detail") || scrollsSideways(e.target)) return;
    const t = e.touches[0]; sx = t.clientX; sy = t.clientY; t0 = Date.now(); tracking = true;
  }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (!tracking) return;
    tracking = false;
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (dx > 70 && Math.abs(dy) < dx * 0.6 && Date.now() - t0 < 800 && overlayOpen()) back().click();
  }, { passive: true });

  // the browser's back gesture or button closes the panel too: opening it adds a history step
  let pushed = false;
  const sync = () => {
    const open = overlayOpen();
    if (open && !pushed) { history.pushState({ gamePanel: 1 }, ""); pushed = true; }
    else if (!open && pushed) { pushed = false; if (history.state && history.state.gamePanel) history.back(); }
  };
  window.addEventListener("popstate", () => { if (pushed) { pushed = false; if (overlayOpen()) back().click(); } });
  const root = document.querySelector(".layout") || document.body;
  new MutationObserver(sync).observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", sync);
})();
