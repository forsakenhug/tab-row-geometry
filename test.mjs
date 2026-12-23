import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { measureTabRow } from "./tab-row-geometry.mjs";

const { chromium } = await import(process.env.TAB_ROW_PLAYWRIGHT
  ? pathToFileURL(process.env.TAB_ROW_PLAYWRIGHT).href : "playwright");
const browser = await chromium.launch({ channel: process.env.TAB_ROW_BROWSER || "msedge" });
try {
  for (const [label, options, expected] of [
    ["plain desktop", { width: 1200 }, true],
    ["notice does not stretch action", { width: 1200, notice: true }, true],
    ["notice exposes doubled action", { width: 1200, notice: true, stretched: true }, false],
    ["narrow touch with overflow and notice", { width: 340, notice: true, many: true, touch: true }, true],
    ["narrow touch catches doubled action", { width: 340, notice: true, many: true, touch: true, stretched: true }, false],
    ["same height but wrong vertical position", { width: 1200, offset: true }, false],
    ["hidden duplicate ignored", { width: 1200, hidden: true }, true],
    ["visible duplicate fails closed", { width: 1200, duplicate: true }, false],
    ["missing tabs fails closed", { width: 1200, empty: true }, false],
  ]) {
    await test(label, async () => {
      const page = await browser.newPage({ viewport: { width: options.width, height: 600 }, hasTouch: !!options.touch });
      try {
        await page.setContent(`
          <style>
          * { box-sizing: border-box }
          .row { display:flex; align-items:start; gap:8px }
          .stack { flex:1; min-width:0 }
          .tabs { display:flex; overflow-x:auto }
          .tab { flex:0 0 85px; height:32px }
          .action { height:${options.stretched ? 64 : 32}px; margin-top:${options.offset ? 4 : 0}px }
          .notice { height:32px }
          </style>
          <div class="row">
            <div class="stack">
              <div class="tabs">${"<button class='tab'>Document</button>".repeat(options.empty ? 0 : options.many ? 16 : 2)}</div>
              ${options.notice ? "<div class='notice'>Notice below tabs</div>" : ""}
            </div>
            <button class="action">Split</button>
            ${options.hidden ? "<button class='action' hidden>Hidden</button>" : ""}
            ${options.duplicate ? "<button class='action'>Duplicate</button>" : ""}
          </div>`);
        if (options.many) assert.equal(await page.locator(".tabs").evaluate(e => e.scrollWidth > e.clientWidth), true);
        const actual = await page.evaluate(measureTabRow, { tabs: ".tab", action: ".action" });
        assert.equal(actual.ok, expected, JSON.stringify(actual));
        if (options.stretched) assert.equal(actual.mismatches[0].bottomDelta, 32);
        if (options.offset) assert.equal(actual.mismatches[0].topDelta, 4);
        if (options.empty || options.duplicate) assert.equal(actual.reason, "missing-or-ambiguous-target");
      } finally { await page.close(); }
    });
  }
} finally { await browser.close(); }
