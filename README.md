# Tab Row Geometry

A small Playwright assertion for a horizontal tab strip and its adjacent action button. It compares their top and bottom edges in CSS pixels, so an equally tall but vertically shifted button fails too. It tests specifically for the case where a notice expands the overall strip height and the action stretches with it.

```js
import { expect } from "@playwright/test";
import { measureTabRow } from "./tab-row-geometry.mjs";

// Run after the notice is visible, not just on a clean editor.
const result = await page.evaluate(measureTabRow, {
  tabs: '[role="tab"]',
  action: '[data-testid="split-editor"]',
  tolerance: 1,
});
expect(result.ok, JSON.stringify(result)).toBe(true);
```

Run once without a notice, again with a notice, and at a narrow viewport with enough tabs to scroll. The assertion includes rendered tabs inside a scrolling strip even if they extend past the viewport. Use selectors scoped to one single-row strip. Missing tabs or multiple rendered action matches fail rather than silently passing. This does not test focus-ring paint, pointer hit targets, or a native desktop host.

## Run the synthetic tests

With Node.js 22+, Playwright, and Edge installed, run `node --test test.mjs`. Set `TAB_ROW_BROWSER` to a supported Playwright channel to use another browser. No installation of the sample product and no network requests are required by the tests.

## Diagnose a horizontal overflow after resize

```js
import { samplePageOverflow } from "./page-overflow.mjs";

await page.setViewportSize({ width: 375, height: 800 });
const result = await page.evaluate(samplePageOverflow, { frames: 12 });
expect(result.ok, JSON.stringify(result)).toBe(true);
```

This records the viewport width and document overflow each frame, including
transient failures that a final snapshot misses. At the worst frame it lists
up to five elements whose bounds extend furthest past the viewport, without
collecting their text. These are diagnostic candidates, not proof of which
element caused the overflow. A horizontal scrollbar contained in an inner
tab strip is not a failure by itself. Run from the initial horizontal scroll
position and start sampling where failure is expected; earlier or later
frames are not covered. Run `node --test test.mjs overflow.test.mjs` with the
same Playwright settings. The test uses synthetic elements, not a live app.


### Assert matching rows inside a split viewer

```js
import { measureRowPairs } from './row-pairs.mjs';
const result = await page.evaluate(measureRowPairs, {
  pairs: [
    { id: 'changed-2', left: '#old-second-change', right: '#new-second-change' },
    { id: 'next-anchor', left: '#old-anchor', right: '#new-anchor' },
  ],
});
assert.equal(result.ok, true, JSON.stringify(result.rows));
```

Wait for the viewer to finish laying out its rows first. Select the logical
counterparts, not just the next shared anchor: a diff viewer can add a spacer
after a changed block and still misalign a pair within the block. Compare tops,
not heights, since one cell is expected to wrap. Missing, hidden, or ambiguous
selectors fail the check. The result does not include source text.

At [Docent dcc9a8f](https://github.com/thenorthnate/docent/tree/dcc9a8f6114a05d19847689c3bf0153b13a5bdfe),
the existing `gitSplitView` factory was exercised in Edge with two invented
changes in one hunk at 700 px. Passing CodeMirror's `EditorView.lineWrapping`
extension caused a 164-character token to occupy four visual lines. The
second changed row drifted by 58.8 px while the first unchanged row after the
hunk stayed aligned. With wrapping off, both pairs aligned. This is an isolated
component experiment, not a Docent patch or a test of the full desktop app.
