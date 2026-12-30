# MoonSeam 0.2.0 verification

[Changes since 0.1.0](https://github.com/Leonardo-leo-li/moon-seam/compare/7fbd4c505e53c43cd58a196e1c5331cc2644e75f...main) · [MIT](LICENSE)

Run these commands from the repository root. Use the MoonBit toolchain and Node.js 20 or later. No external test datasets are needed.

```sh
moon check
moon build
moon test
moon test --target js
moon run cmd/budget
moon run --target js cmd/budget
moon build --target js --release preview
node tools/check-budget-frontier.cjs
node tools/build.cjs
node tools/check-viewer.cjs
node tools/site/build.cjs
```

## Interactive comparison

Open [the demo](https://leonardo-leo-li.github.io/moon-seam/) or `_build/pages/index.html`.
At 8 mm with two extra sheets allowed, the three costs are 8, 10 and 0.
Use **采用零穿越上限** to reach 23 mm. One more millimetre forces a cost of 5.
At 26 mm with four extra sheets allowed, eight sheets can still avoid both boxes.
At 27 mm, the protected horizontal span is 283 mm, wider than the maximum
printable width of 277 mm. Even with twenty extra sheets allowed the best cost
is 5, achieved with six sheets. **打开规划器** carries the two settings to the full viewer.

[The checker](tools/site/check-poster.cjs) reconstructs sheet intervals and
scores independently for this one synthetic poster. It enumerates 96,120
integer placements across eight grids for each of 51 clearances, then checks
all 21 allowances. It compares page counts, orientation, grid, offsets, cuts
and scores for three layouts at each of 1,071 settings, plus the 21 clearance
limits. The build writes [poster.csv](https://leonardo-leo-li.github.io/moon-seam/poster.csv)
from the checked results. These checks cover geometry only. Use the
[registration chart](#two-sheet-registration-check) to measure a printer.

## What changes

At 480 × 330 mm, A4 sheets, 10 mm margins, 10 mm overlap and 8 mm clearance, four sheets cannot avoid the protected sun. With four sheets the possible vertical joins lie at 208–272 mm inside the expanded region (207–273 mm). Increasing its weight cannot move a join outside that interval.

[The example](cmd/budget/main.mbt) compares allowances of zero, one and two extra sheets. Expect 4 sheets at cost 8, 4 at 8, then 6 at 0. The last plan rotates the paper and places joins at x = 170 and 350 mm, y = 185 mm. The allowance is an upper bound. The default continues to minimize paper use.

## Independent check

[check-budget-frontier.cjs](tools/check-budget-frontier.cjs) reconstructs the sheet intervals from the reported offsets, checks that every outside sheet is necessary for that placement, and scores the midpoints against the expanded boxes. It checks 105 plans covering five clearances and every allowance from 0 to 20. The optimized score must never rise as the allowance increases. Equal scores must retain the lower page count. At 50 mm clearance even two extra sheets leave a cost of 5.

The separate [small-domain oracle](tools/check-oracle.cjs) also searches placements exhaustively. None of these tests measures the feed accuracy or margins of a physical printer. Measure the calibration line before using the output.

## What one millimetre changes

In the offline example, select **Optimize seams** (优化拼缝), keep A4 orientation automatic and change only the clearance and extra-sheet cap.

| Extra sheets allowed | Clearance (mm) | Selected sheets | Cost | Crossings in selected plan |
| --- | --- | --- | --- | --- |
| 0 or 1 | 0–7 | 4 | 0 | None |
| 0 or 1 | 8 | 4 | 8 | Sun |
| 0 or 1 | 9–50 | 4 | 13 | Sun and title |
| 2 | 0–7 | 4 | 0 | None |
| 2 | 8–23 | 6 | 0 | None |
| 2 | 24–50 | 6 | 5 | Title |

Touching a boundary is allowed. With four sheets the horizontal join can move between 145 and 185 mm. At 8 mm clearance these are exactly the expanded title edges. At 9 mm the title covers the entire range. With six portrait sheets the first vertical join can move as far right as 185 mm. The title's right edge reaches that point at 23 mm clearance, then blocks it at 24 mm. A six-sheet landscape grid still crosses either the title or the sun.

[The viewer check](tools/check-viewer.cjs) exercises all 51 integer clearances, three optimized budgets and two comparison views per clearance. It checks the CSV grid, SVG crops and adjacent trim marks across 1,192 pages in 255 views. It also shifts one crop, one mark and one CSV coordinate by 1 mm in separate copies in memory. Each discrepancy must be detected. This checks serialized output before browser layout and printer scaling.

## Two-sheet registration check

The repository viewer adds a 350 × 227 mm chart. Select **载入双页试印图**
on a fresh page. It uses two portrait A4 sheets, 10 mm margins and overlap,
an unrotated grid and one protected rectangle `[170,106,10,15,7]`.

1. In the centred view the join crosses the M at x = 175 mm. Optimize at
   5 mm. The join should move to x = 185 mm and the score should fall to zero.
2. Click **计算余量上限**. At 6 mm the expanded box spans x = 164..186 mm.
   The attainable interval is 165..185 mm. Every placement now costs 7.
3. For a physical check, choose 5 mm in optimized mode. Print one page at
   actual size. Measure both 50 mm rulers before using the second sheet.
   The two targets are 195 mm from the left edge of sheet 1 and 15 mm from
   that of sheet 2. Align both targets, then inspect the sloping lines and
   baseline. Record actual distances and any drift. These targets are fixed
   on the chart, so they are not trim instructions for other settings.

The CI viewer test checks the SVG crops and trim positions. The independent
grid oracle also checks the new inverse search on 96 small inputs by trying
each integer clearance from 0 to 50 on feasible inputs. These are automated
checks on synthetic data. They do not measure any particular printer.

## Viewer input check

Build the viewer from the checkout and run `node tools/check-viewer.cjs`.
The following steps only inspect the preview and enabled controls. No
printer is required. Load the two-sheet chart and set clearance to 6 mm.
Keep optimized mode, portrait A4, 10 mm margins and overlap, and zero
additional sheets. Replace the entire protection text for each trial.

| Row | Expected in the checkout |
|---|---|
| `170 106 10 15 7` | 7 points on two sheets |
| `,106,10,15,7` | Missing X on line 1. No active layout, print, calibration, export or inverse search. |
| `0，106，10，15，7` | 0 points. The explicit zero places the box at the left edge. |
| `170,106,10,15,7` | 7 points again. The controls are available. |

The 0.2.0 release viewer converted an empty leading field to zero. These
source changes check each field before numeric conversion and keep the
chart at its nominal size so the rulers never stretch with the canvas.
The input grammar applies to the interactive viewer. The MoonBit planner,
its JSON adapter and the published archive are unchanged. The tests also
check stale print content, tab-separated rows, edits after an error,
both 50 mm axes and the overlap label.

## Related work

[Quireloom 0.2.0](https://mooncakes.io/docs/Novanke/quireloom@0.2.0) ([source](https://github.com/Novanke/quireloom), Apache-2.0) and [Foldledger 0.1.0](https://mooncakes.io/docs/hua1104/foldledger@0.1.0) ([source](https://github.com/hua1104/foldledger), MIT) address booklet imposition. The distinct task here is minimizing weighted seam crossings on a single full-scale design split across sheets. Neither project's code is included.

The examples are synthetic. Codex assisted with design, implementation, tests, documentation and verification. The registry comparisons concern documented scope, not a performance ranking or a claim of unique functionality.
