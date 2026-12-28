# How MoonSeam places a poster

A 350 × 150 mm poster fits across two portrait A4 sheets with 10 mm margins and a 10 mm overlap. Centering it puts a vertical join at 175 mm. A protected logo spans x = 170 through 180 mm and carries weight 7. Shifting the poster 5 mm to the left in the printable grid moves the join to x = 180 mm in poster coordinates. The join now touches the edge of the logo. The crossing cost falls from 7 to 0 on the same two sheets.

Run `moon run cmd/demo` to reproduce this example. The demo uses a fixed synthetic poster. For other designs, call the MoonBit library or its JSON adapter.

## Library API

Import `"Leonardo-leo-li/moon-seam" @seam` into a MoonBit package. The public signatures are in [pkg.generated.mbti](pkg.generated.mbti). A complete executable example lives in [cmd/demo/main.mbt](cmd/demo/main.mbt).

```moonbit
let job : @seam.Request = {
  w: 350, h: 150, pw: 210, ph: 297, margin: 10, overlap: 10,
  rotate: false, boxes: [{ x: 170, y: 40, w: 10, h: 10, weight: 7 }],
}
match @seam.plan(job) {
  Err(code) => println(code)
  Ok(layout) => println(layout.pages)
}
```

Inputs use integer millimetres. The canvas origin is its top-left corner. x increases rightward and y increases downward. The planner may swap paper dimensions when `rotate` is true. The artwork stays upright at its requested size. All sheets in one plan have the same orientation.

The output has an `x` axis for columns and a `y` axis for rows. Each axis reports the number of sheets, printable span, step, slack, chosen offset and costs. Divide the integers in `seams2` by two to obtain seam positions in mm. For a zero-based sheet index `i`, the printable interval begins at `i * step - offset` in canvas coordinates and extends for `usable` mm. Clip it to the canvas and leave the rest blank. Add the physical margin when translating canvas positions to sheet positions.

## Inverse clearance search

The checkout's [preview module](preview/limit.mbt) exports
`clearance_limit(input, extra_pages)` alongside the existing planning
functions. It accepts the same JSON input and budget. The return value is
a JSON string. For example, the mountain poster and an allowance of two
sheets return `{"ok":true,"limitMm":23,"pages":6,"nextCost":5}`.

For a fixed budget the feasible grid placements do not depend on clearance.
Growing a box cannot undo an existing interior crossing. Every weight is
positive, so for each placement the score cannot decrease. Taking the minimum
over this unchanged set of placements preserves that order, even if the best
orientation changes. The zero-cost trials are therefore a prefix of 0..50.
Binary search with sentinels -1 and 51 takes at most six planner calls per
budget. The result reports the number of sheets at the last successful trial
and the optimal score one millimetre beyond it.

- If even 0 mm fails, `limitMm` is -1, `pages` is null and `nextCost` is the
  cost at zero. This is a valid planning result.
- If 50 mm still works, `limitMm` is 50 and `nextCost` is null. No larger
  clearance was tested. This includes an empty list of boxes or a single sheet.
- Invalid inputs retain the existing error codes. To reproduce a successful
  placement, pass the returned nonnegative limit and original budget to
  `plan_with_budget`.

The limit concerns the seam centreline, not ink bleed, alignment error or
the entire overlap strip. A 10 mm overlap extends 5 mm to each side of the
centreline. A protected box 3 mm from the line can still enter the overlap.

## Trim clearance

Use `@seam.plan_with_clearance(job, 3)` to reserve 3 mm around each protected rectangle. The JavaScript equivalent is `plan_with_clearance(JSON.stringify(input), 3)` from the same module. Pass a whole number of millimetres from 0 through 50 as the second argument. The original `plan` call is equivalent to zero clearance.

The planner validates the original rectangles, extends all four sides, then clips the expanded rectangles to the canvas. Original weights are retained. Both the planned and centered costs use these expanded areas. A seam may touch an expanded edge. Clearance never increases the sheet count, although the chosen paper orientation can change among layouts with the same number of sheets.

In the example above, a 3 mm allowance moves the seam from 180 to 183 mm, still using two sheets. A 50 mm allowance makes a crossing unavoidable. The result then reports a cost of 7. Clearance is a weighted preference, so check the returned positions before cutting.

## Optional extra sheets

Call `@seam.plan_with_budget(job, extra_mm, extra_pages)` in MoonBit or `plan_with_budget(JSON.stringify(input), extra_mm, extra_pages)` in JavaScript. The result has exactly the existing layout fields. The second argument is a clearance in mm. The third is the maximum number of additional sheets, from 0 to 20. A zero budget exactly preserves `plan_with_clearance`. The input JSON object still has eight keys.

The budget applies to the smallest possible sheet count across all allowed orientations. The total cap is `min(400, minimum + extra_pages)`. With a positive allowance, compare every eligible grid by crossing cost, sheet count, doubled center distance, orientation, x offset, y offset and finally column count. The first difference wins. A larger grid must strictly reduce crossing cost to beat a smaller one. Increasing the allowance may change the selected paper orientation. For a fixed orientation set `rotate` to false.

In the output, `centerCost` always refers to centering on the **chosen grid**. To find the best result on the original minimum number of sheets, call the zero-budget variant with the same clearance. These are different comparisons.

Try `moon run cmd/budget` or run this snippet from Node.js after the release build.

```js
const { plan_with_budget } = require('./_build/js/release/build/preview/preview.js')
const poster = JSON.stringify({
  w: 480, h: 330, pw: 210, ph: 297, margin: 10, overlap: 10,
  rotate: true, boxes: [[215,43,50,50,8], [36,153,126,24,5]]
})
for (const limit of [0, 1, 2]) {
  const p = JSON.parse(plan_with_budget(poster, 8, limit))
  console.log(limit, p.pages, p.cost, p.seamsX, p.seamsY)
}
```

The four-sheet layout has one vertical seam at x = 240. It crosses the protected sun even at the best offset. One extra sheet cannot complete a whole new row or column. At six sheets the selected grid switches to portrait A4. Its vertical seams at x = 170 and 350 and horizontal seam at y = 185 avoid both interiors. Two of those seams touch the expanded title boundary. With landscape locked, six sheets also work, at x = 170 and 437 and y = 185.

## JSON bridge

Build the CommonJS module from the project root with `moon build --target js --release`. The Node example below also works without installing external packages.

```js
const { plan } = require('./_build/js/release/build/preview/preview.js')
const input = {
  w: 350, h: 150, pw: 210, ph: 297, margin: 10, overlap: 10,
  rotate: false, boxes: [[170, 40, 10, 10, 7]]
}
const result = JSON.parse(plan(JSON.stringify(input)))
console.log(result)
```

```json
{
  "ok": true, "rotated": false, "pw": 210, "ph": 297,
  "usableW": 190, "usableH": 277, "cols": 2, "rows": 1, "pages": 2,
  "offsetX": 5, "offsetY": 63, "slackX": 20, "slackY": 127,
  "seamsX": [180], "seamsY": [],
  "cost": 0, "centerCost": 7, "centerDistance2": 11
}
```

The adapter returns seam positions directly in mm, including half millimetres. `seamsX` lists the x positions of vertical joins and `seamsY` lists the y positions of horizontal joins. Output `pw` and `ph` describe the selected orientation. The baseline `centerCost` uses this same orientation and rounds both centered offsets down. The chosen cost cannot exceed that baseline.

On failure the bridge returns an object such as `{"ok":false,"error":"OVERLAP"}`. All eight input keys are required. Each box is a five-element array in the order `[x, y, width, height, weight]`.

| Code | Requirement |
| --- | --- |
| JSON | Valid JSON, unique keys, at most 65,536 UTF-16 code units, within the core parser's depth limit. |
| SCHEMA | Exact field names, integer numeric values within Int32 bounds, boolean rotation flag and an array of numeric arrays. |
| CANVAS | Width and height from 1 through 100,000 mm. |
| PAPER | Width and height from 1 through 2,000 mm. |
| MARGIN | Uniform nonnegative margin leaving a positive printable area. |
| OVERLAP | Nonnegative overlap smaller than both printable dimensions. |
| BOXES | Up to 256 protected rectangles. |
| BOX | Five values, positive dimensions, inside the canvas, weight from 1 through 1,000. |
| CLEARANCE | The clearance argument must be an integer from 0 through 50 mm. |
| BUDGET | The final argument of `plan_with_budget` must be an integer from 0 through 20 sheets. |
| PAGES | At least one allowed orientation must fit in 400 sheets or fewer. |

The adapter checks the decimal scale before accepting integral values. This prevents nonintegral literals from silently rounding to zero or an adjacent integer during JSON decoding. A client that has already rounded its inputs must validate the original measurements separately.

## Geometry and optimization

For one canvas axis of length `L`, let `U = paper - 2 * margin`, `O = overlap` and `D = U - O`. The first sheet covers `U` and every extra sheet adds `D`. Choose one sheet if `L <= U`. Otherwise choose `1 + ceil((L - U) / D)` sheets. With count `n`, the unused span is `S = U + (n - 1) * D - L`. Every integer offset from 0 through `S` covers the whole axis.

The midpoint of overlap number `i`, starting at 1, lies at `i * D + O/2 - offset`. A rectangle spanning `[a,b]` incurs its weight exactly when

```text
2a < 2iD + O - 2 * offset < 2b
```

This strict test allows edge contact and keeps odd overlaps exact. Each crossing counts separately. A rectangle crossed once in each direction adds its weight twice. Different rectangles can overlap and their penalties add.

For each seam and rectangle the condition gives a contiguous interval of integer offsets. The planner adds the weight at the first valid offset and subtracts it one past the last. A prefix sum then gives every offset's score. The time per axis is `O((n - 1) * (B + 1) + S + 1)` for `B` boxes. Apart from the returned seams the planner needs `O(S + 1)` extra space. An axis that fits on one sheet uses the lower centered offset directly.

The default planner compares feasible plans in this order, taking the smallest value at the first difference.

1. Total sheets.
2. Sum of crossing weights.
3. `centerDistance2 = abs(2 * offsetX - slackX) + abs(2 * offsetY - slackY)`.
4. Original paper orientation before rotated paper.
5. Smaller x offset, then smaller y offset.

For a fixed grid and orientation the two crossing scores add, and the two centering distances add. Every x offset can be combined with every y offset. Minimizing these quantities independently per axis therefore achieves the optimum on that grid. With at most 400 sheets there are at most 399 full grid seams. The maximum possible cost is `399 * 256 * 1000 = 102144000`, which fits Int32.

### Why the budget search needs at most eight grids

On an axis with at least two sheets, an offset of at least one full step `D` means that removing the first sheet still covers the canvas. Keep every remaining sheet in place and subtract `D` from the offset. This removes one seam and cannot raise the cost. The same argument at the far edge applies whenever `S - offset >= D`. All weights are positive and a tie favors fewer sheets.

Thus a winning offset must lie between `max(0, S - D + 1)` and `min(S, D - 1)`, inclusive. The solver skips an empty interval and still accumulates prefix weights before the lower bound. The interval contains the lower centered position whenever it is nonempty. Adding two whole sheets to one axis increases its slack by `2D`, making that interval empty. An axis already covered by one sheet has no crossings to improve. These facts leave at most two counts per axis for each permitted orientation, or eight grids total. This argument depends on a regular rectangular grid, fixed overlap and one shared sheet orientation.

## Verification and limits

Run `moon fmt --check`, `moon check`, `moon build`, `moon test`, and `moon test --target js`. After the release JS build, run `node tools/check-oracle.cjs` for an independent comparison with exhaustive two-axis enumeration. Its additional budget reference includes all grid sizes within the cap and even offsets that waste whole outer sheets. The CommonJS build may print a notice about TypeScript declarations being available only for ESM.

A protected region is a soft preference. The planner may accept a crossing to save paper or when every placement crosses a region. Only the centerline is scored. A wide overlap, trim tolerance or physical misalignment can still affect a protected feature. Expand sensitive rectangles to include the clearance you need. Use actual-size printing and verify a calibration length before printing the full set.
