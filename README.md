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
