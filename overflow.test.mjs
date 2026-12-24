import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { samplePageOverflow } from "./page-overflow.mjs";

const { chromium } = await import(process.env.TAB_ROW_PLAYWRIGHT
  ? pathToFileURL(process.env.TAB_ROW_PLAYWRIGHT).href : "playwright");

test("reports transient overflow with its viewport and widest candidate", async () => {
  const browser = await chromium.launch({ channel: process.env.TAB_ROW_BROWSER || "msedge" });
  try {
    const page = await browser.newPage({viewport:{width:800,height:640}});
    await page.setContent(`<!DOCTYPE html><style>body{margin:0} .badge{width:100%;height:24px}</style>
      <div data-testid="crop-badges" class="badge"></div>`);
    await page.setViewportSize({width:375,height:640});
    const result = await page.evaluate(async source => {
      const badge = document.querySelector(".badge");
      let frames = 0;
      function update() {
        if (++frames === 1) badge.style.width = "852px";
        if (frames === 3) badge.style.removeProperty("width");
        else requestAnimationFrame(update);
      }
      requestAnimationFrame(update);
      // Evaluate the imported helper's own source so setup and sampling share the same frame clock.
      return await (0, eval)("(" + source + ")")({frames:6});
    }, samplePageOverflow.toString());
    assert.equal(result.samples[0].overflow,0);
    assert.equal(result.samples.at(-1).overflow,0);
    assert.equal(result.ok,false);
    assert.equal(result.peak.width,375);
    assert.equal(result.peak.overflow,477);
    assert.deepEqual(result.peak.candidates,[{tag:"div",id:"crop-badges",excess:477}]);
    await page.setContent(`<!DOCTYPE html><style>body{margin:0}.rail{overflow:auto}.items{width:852px}</style>
      <div class="rail"><p class="items">A correctly contained scroll strip</p></div>`);
    const contained = await page.evaluate(samplePageOverflow,{frames:3});
    assert.equal(contained.ok,true);
    assert.equal(contained.peak,null);
    await assert.rejects(page.evaluate(samplePageOverflow,{frames:0}),/Invalid sampling budget/);
  } finally { await browser.close(); }
});
