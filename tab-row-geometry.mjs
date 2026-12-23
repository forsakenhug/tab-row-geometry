// Pass directly to page.evaluate; no closure, I/O or dependencies.
export function measureTabRow({ tabs, action, tolerance = 1 }) {
  if (!Number.isFinite(tolerance) || tolerance < 0) throw new TypeError("Invalid tolerance");
  const visible = (e) => {
    const r = e.getBoundingClientRect();
    const s = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && s.visibility === "visible" &&
      (!e.checkVisibility || e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }));
  };
  const tabElements = [...document.querySelectorAll(tabs)].filter(visible);
  const actions = [...document.querySelectorAll(action)].filter(visible);
  if (!tabElements.length || actions.length !== 1) {
    return { ok: false, reason: "missing-or-ambiguous-target", tabs: tabElements.length, actions: actions.length };
  }
  const rect = (e) => {
    const { top, bottom, height } = e.getBoundingClientRect();
    return { top, bottom, height };
  };
  const actionRect = rect(actions[0]);
  const tabRects = tabElements.map(rect);
  const mismatches = tabRects.flatMap((tab, index) => {
    const topDelta = actionRect.top - tab.top;
    const bottomDelta = actionRect.bottom - tab.bottom;
    return Math.max(Math.abs(topDelta), Math.abs(bottomDelta)) > tolerance
      ? [{ index, topDelta, bottomDelta, tabHeight: tab.height }] : [];
  });
  return { ok: mismatches.length === 0, tabs: tabRects.length, actionHeight: actionRect.height, mismatches };
}
