// Pass directly to page.evaluate. No DOM changes, network requests or text capture.
export async function samplePageOverflow({ frames = 12, tolerance = 1 } = {}) {
  if (!Number.isInteger(frames) || frames < 1 || frames > 120 ||
      !Number.isFinite(tolerance) || tolerance < 0) throw new RangeError("Invalid sampling budget.");
  if (window.scrollX !== 0) throw new Error("Sample from the initial horizontal scroll position.");
  const root = document.documentElement;
  const samples = [];
  let peak = null;
  for (let frame = 0; frame < frames; frame++) {
    if (frame !== 0) await new Promise(resolve => requestAnimationFrame(resolve));
    const width = root.clientWidth;
    const overflow = Math.max(0, (document.scrollingElement ?? root).scrollWidth - width);
    samples.push({ frame, width, overflow });
    if (overflow <= tolerance || (peak && peak.overflow >= overflow)) continue;
    const candidates = [];
    for (const node of document.querySelectorAll("body *")) {
      const bounds = node.getBoundingClientRect();
      if (!bounds.width || !bounds.height || getComputedStyle(node).visibility !== "visible") continue;
      const excess = Math.max(0, -bounds.left, bounds.right - width);
      if (excess <= tolerance) continue;
      candidates.push({
        tag: node.localName,
        id: (node.id || node.getAttribute("data-testid") || "").slice(0, 80),
        excess: Math.round(excess * 10) / 10,
      });
    }
    candidates.sort((a, b) => b.excess - a.excess);
    peak = { frame, width, overflow, candidates: candidates.slice(0, 5) };
  }
  return { ok: peak === null, samples, peak };
}
