import { test } from 'node:test';
import assert from 'node:assert/strict';
import { measureRowPairs } from './row-pairs.mjs';
import { pathToFileURL } from 'node:url';
const { chromium } = await import(process.env.TAB_ROW_PLAYWRIGHT ? pathToFileURL(process.env.TAB_ROW_PLAYWRIGHT).href : 'playwright');

test('split rows: an aligned trailing anchor must not hide drift inside a changed block', async () => {
  const browser = await chromium.launch({channel: process.env.TAB_ROW_BROWSER || 'msedge'});
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>.split{display:flex;gap:8px} section{width:140px}
      p{margin:0; font:14px/20px monospace; overflow-wrap:anywhere}
      #l2,#r2,#la,#ra{position:absolute} #l2{top:30px} #r2{top:70px}
      #la,#ra{top:100px} #hidden{visibility:hidden}</style>
      <div class="split"><section><p>short</p><p id="l2">second</p><p id="la">anchor</p></section>
      <section><p>${'x'.repeat(60)}</p><p id="r2">second</p><p id="ra">anchor</p></section></div><p id="hidden">absent</p>`);
    const pair = {id:'inside',left:'#l2',right:'#r2'};
    const anchor = {id:'anchor',left:'#la',right:'#ra'};
    const m = await page.evaluate(measureRowPairs,{pairs:[pair,anchor]});
    assert.equal(m.ok,false);
    assert.deepEqual(m.rows,[{id:'inside',ok:false,delta:40},{id:'anchor',ok:true,delta:0}]);
    assert.equal((await page.evaluate(measureRowPairs,{pairs:[{...pair,right:'p'}]})).rows[0].reason,'missing-or-ambiguous-row');
    assert.equal((await page.evaluate(measureRowPairs,{pairs:[{...pair,right:'#hidden'}]})).rows[0].reason,'missing-or-ambiguous-row');
    await page.locator('#l2').evaluate(el=>{el.style.top='70px'});
    assert.equal((await page.evaluate(measureRowPairs,{pairs:[pair,anchor]})).ok,true);
  } finally {await browser.close();}
});
