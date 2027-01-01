# When do fewer region crossings cut more lines?

[Try the experiment](https://leonardo-leo-li.github.io/moon-seam/books/) · [CSV](https://leonardo-leo-li.github.io/moon-seam/books/results.csv) · [Four summaries](https://leonardo-leo-li.github.io/moon-seam/books/stats.json) · [Data credits and license](ATTRIBUTION.md)

In the [paper allowance comparison](https://leonardo-leo-li.github.io/moon-seam/books/), the optimizer sees only coarse text and table regions. For that comparison we keep **all text lines out of the solver** and count seam crossings against their rectangles afterward. A seam through one dense region can cross more lines than a seam through several sparse regions.

| Sample | Long side / clearance | Sheets | Region cost | Line crossings |
| --- | --- | --- | --- | --- |
| [004](https://leonardo-leo-li.github.io/moon-seam/books/#594-0-004) | 594 / 0 mm | 8 → 10 | 5 → 4 | 22 → 21 |
| [027](https://leonardo-leo-li.github.io/moon-seam/books/#594-0-027) | 594 / 0 mm | 8 → 9 | 5 → 4 | 22 → 23 |
| [045](https://leonardo-leo-li.github.io/moon-seam/books/#841-0-045) | 841 / 0 mm | 15 → 16 | 5 → 4 | 32 → 58 |

On **045**, the left grid has one vertical seam through 28 lines and four horizontal crossings, for 32 in total. On the right, select X = 113 and X = 293 mm in turn. Each costs one point but crosses 28 lines. The two horizontal crossings bring the total to 58. A coarse region can hide very different line densities.

The case buttons jump to the first match in source order. Select a seam beneath either diagram to isolate it. X and Y give the distance in millimetres from the left and top edges respectively. Each option reports that seam's cost and line crossings. The numbers above each diagram describe the full layout. Change the long side or clearance to keep the same sample under another setting. Copy the address to share the current pair.

## All 336 pages

Each row compares two runs on the same 336 pages. Of the pages where region cost drops, the middle three columns split the changes in line crossings. The totals include **all** pages.

| Long side / clearance (mm) | Cost down | Fewer | Equal | More | Total sheets | Total cost | Total line crossings |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 594 / 0 | 178 | 163 | 11 | 4 | 2352 → 2650 | 1665 → 1304 | 9495 → 8002 |
| 594 / 3 | 184 | 170 | 10 | 4 | 2352 → 2662 | 1787 → 1451 | 9694 → 8373 |
| 841 / 0 | 127 | 93 | 17 | 17 | 3944 → 4183 | 2341 → 2187 | 10649 → 10814 |
| 841 / 3 | 140 | 85 | 22 | 33 | 3944 → 4202 | 2472 → 2310 | 10786 → 11197 |

Results are page-weighted. Works contribute different numbers of pages, and the four settings reuse the same pages. Crossings are geometric measurements. They do not establish readability, damage to glyphs, printer calibration or physical alignment. If a particular line must be protected, include its own region in the planner and inspect the actual cuts.

## Method

1. Order the 348 PAGE XML files from 67 works by relative path. Number them from 1 before filtering. Exclude 12 files without the required region annotations. The 336 retained pages from 66 works contain 2,309 direct text/table region rectangles and 11,301 text-line rectangles. Only indices, dimensions and numeric coordinates are retained.
2. Scale the long side to 594 or 841 mm. Round the other dimension to the nearest millimetre. Round region edges outwards and apply 0 or 3 mm clearance. Each region has weight 1. Use A4, automatic orientation, 10 mm margins and 10 mm overlap.
3. Call the built MoonBit `plan_with_budget` twice, first with zero extra sheets and then with an allowance of two. Minimize cost within the allowance, then sheets. [Tie resolution](../../../CORE.md) also accounts for centering. Compare both results with a separate [integer grid and offset enumeration](calculate.cjs).
4. Count every strict seam–line rectangle intersection in the original scale by cross multiplication. Lines have no padding. Touching an edge contributes zero. Two seams through a single line count twice. CSV cut coordinates describe the chosen right-hand plan, in millimetres from the top left, separated by `|`.

## Single-line study

[Try the comparison](https://leonardo-leo-li.github.io/moon-seam/books/lines.html#841-0-045-5) · [All trials](https://leonardo-leo-li.github.io/moon-seam/books/trials.csv) · [Summary](https://leonardo-leo-li.github.io/moon-seam/books/line-stats.json) · [Credits](ATTRIBUTION.md)

The left plan here is the **right plan of the paper allowance comparison**. Both sides allow two extra sheets. In each trial we add one text-line box with weight 1 to the original regions, plan again, then discard the extra box. A coincident box adds weight to an existing region. The selected line is now an input, so these measurements describe sensitivity to one decision. They do not measure readability, OCR performance or physical printing accuracy.

| Sample / line | Long side / clearance (mm) | Sheets | Original region cost | New box cost | All crossings | Distinct lines hit |
| --- | --- | --- | --- | --- | --- | --- |
| [045 / 5](https://leonardo-leo-li.github.io/moon-seam/books/lines.html#841-0-045-5) | 841 / 0 | 16 → 15 | 4 → 5 | 1 | 58 → 31 | 28 → 28 |
| [045 / 29](https://leonardo-leo-li.github.io/moon-seam/books/lines.html#841-0-045-29) | 841 / 0 | 16 → 16 | 4 → 4 | 0 | 58 → 58 | 28 → 28 |
| [069 / 37](https://leonardo-leo-li.github.io/moon-seam/books/lines.html#841-0-069-37) | 841 / 0 | 15 → 15 | 6 → 7 | 0 | 37 → 70 | 35 → 34 |

On 045, line 5 still has one crossing. On 069, line 37 coincides with an existing region. Its crossing disappears but 34 other lines each gain one. [043 / 26](https://leonardo-leo-li.github.io/moon-seam/books/lines.html#594-3-043-26) shows how a seam can score a point inside a 3 mm clearance while missing the unpadded line. These examples were chosen after observing the results.

Across 11,301 lines and four settings, total crossings fall in 3,036 trials, stay equal in 41,235 and rise in 933. Each page contributes one trial per line per setting. These observations share pages and works. Pages with more lines carry more weight. Counts of pages with at least one gain and at least one loss can overlap.

In the CSV, the key is (page, long_mm, pad_mm, line_1based). The line index follows the source annotation order. The pipe-separated extra box is left, top, width and height in whole millimetres, then weight. The final two columns list the new seam coordinates in mm. The after score is the sum of original region and new box penalties. These use outward rounding and clearance. Line hits use strict unpadded source coordinates. Affected lines count each line at most once. Selected hits count only the extra line. Compare the original region components across plans, since the objectives differ.

Open _build/pages/books/lines.html after the build below. [The model](line-model.js) calls the same compiled MoonBit export in the page and the build. [The study](line-study.cjs) checks 1,344 controls against the previous CSV and all 45,204 added boxes against the independent integer search, including tie-breaking and seam coordinates. CI verifies both result file digests and exercises the inline UI. No private input, browser upload or data fetch is required.

## Reproduce from the repository root

Use the [project toolchain](../../../README.md) and Node.js 22 or newer. The numeric fixture is checked in. The site build needs no data download.

```sh
moon build --target js --release preview
node tools/site/build.cjs
```

Open `_build/pages/books/index.html`. The build checks 1,344 paired settings against independent enumeration, the complete numeric CSV against its regression digest, and the rendered SVG markup for 2,688 layouts and 79,010 intersection markers. A mismatch stops the same job that prepares GitHub Pages. Results are recomputed from the current compiled module.

To audit the source separately, unpack [this exact dataset snapshot](https://github.com/OCR-D/OCR-D-GT-VD-SBB/archive/481f7235acfc1f78e88b3c2f22f551595c3f2032.zip) locally and pass its root to Python 3.9 or later. The optional check validates the file list and individual XML hashes via a manifest digest, both credit files, the exclusions and every coordinate. It writes nothing.

```sh
python .github/pages/books/extract.py /path/to/OCR-D-GT-VD-SBB-481f7235acfc1f78e88b3c2f22f551595c3f2032
```

Derived from OCR-D-GT-VD-SBB. [Data attribution, changes and CC BY-SA 4.0](ATTRIBUTION.md). The source fixture lives under `.github/` so it stays outside the Mooncakes module. Codex assisted with implementation, testing and documentation.
