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
```

## What changes

At 480 × 330 mm, A4 sheets, 10 mm margins, 10 mm overlap and 8 mm clearance, four sheets cannot avoid the protected sun. With four sheets the possible vertical joins lie at 208–272 mm inside the expanded region (207–273 mm). Increasing its weight cannot move a join outside that interval.

[The example](cmd/budget/main.mbt) compares allowances of zero, one and two extra sheets. Expect 4 sheets at cost 8, 4 at 8, then 6 at 0. The last plan rotates the paper and places joins at x = 170 and 350 mm, y = 185 mm. The allowance is an upper bound. The default continues to minimize paper use.

## Independent check

[check-budget-frontier.cjs](tools/check-budget-frontier.cjs) reconstructs the sheet intervals from the reported offsets, checks that every outside sheet is necessary for that placement, and scores the midpoints against the expanded boxes. It checks 105 plans covering five clearances and every allowance from 0 to 20. The optimized score must never rise as the allowance increases. Equal scores must retain the lower page count. At 50 mm clearance even two extra sheets leave a cost of 5.

The separate [small-domain oracle](tools/check-oracle.cjs) also searches placements exhaustively. None of these tests measures the feed accuracy or margins of a physical printer. Measure the calibration line before using the output.

## Related work

[Quireloom 0.2.0](https://mooncakes.io/docs/Novanke/quireloom@0.2.0) ([source](https://github.com/Novanke/quireloom), Apache-2.0) and [Foldledger 0.1.0](https://mooncakes.io/docs/hua1104/foldledger@0.1.0) ([source](https://github.com/hua1104/foldledger), MIT) address booklet imposition. The distinct task here is minimizing weighted seam crossings on a single full-scale design split across sheets. Neither project's code is included.

The examples are synthetic. Codex assisted with design, implementation, tests, documentation and verification. The registry comparisons concern documented scope, not a performance ranking or a claim of unique functionality.
