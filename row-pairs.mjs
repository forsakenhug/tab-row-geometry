// Pass to page.evaluate. Supply one selector pair per logical counterpart,
// not only a shared row below a changed block where spacers can hide drift.
export function measureRowPairs({ pairs, tolerance = 1 }) {
  if (!Array.isArray(pairs) || !pairs.length || !Number.isFinite(tolerance) || tolerance < 0) {
    throw new TypeError('Expected at least one selector pair and nonnegative tolerance');
  }
  const rectangle = (selector) => {
    const matches = [...document.querySelectorAll(selector)].filter((element) => {
      const r = element.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && getComputedStyle(element).visibility === 'visible' &&
        (!element.checkVisibility || element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }));
    });
    return matches.length === 1 ? matches[0].getBoundingClientRect() : null;
  };
  const rows = pairs.map(({ id, left, right }) => {
    const a = rectangle(left), b = rectangle(right);
    if (!a || !b) return { id, ok: false, reason: 'missing-or-ambiguous-row' };
    const delta = b.top - a.top;
    return { id, ok: Math.abs(delta) <= tolerance, delta };
  });
  return { ok: rows.every(row => row.ok), rows };
}
