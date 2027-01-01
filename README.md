# MoonSeam

**[海报对照 · Interactive demo](https://leonardo-leo-li.github.io/moon-seam/)** · **[336 页书页实验 · Book layouts](https://leonardo-leo-li.github.io/moon-seam/books/)** · **[逐行加框 · Protect one line](https://leonardo-leo-li.github.io/moon-seam/books/lines.html#841-0-045-5)** · [完整规划器 · Full planner](https://leonardo-leo-li.github.io/moon-seam/planner.html)

MoonSeam 用 MoonBit 计算大幅海报在多张纸上的拼缝位置。标出要保护的区域，设置最多能多用几张纸，再比较拼缝会穿过哪里。

**多用一张纸，反而切到更多文字行？** 打开 [045 号书页](https://leonardo-leo-li.github.io/moon-seam/books/#841-0-045)，保持长边 841 mm、余量 0 mm。用纸从 15 张增至 16 张，区域代价从 5 降到 4，拼缝穿过文字行框的次数却从 32 增至 58。

在右图下方依次选 X = 113、293、473 mm。前两条竖缝各穿过一个计分区域和 28 个行框，第三条没有穿过行框。再加上横缝的 2 次，合计 58 次。换看 [004](https://leonardo-leo-li.github.io/moon-seam/books/#594-0-004) 和 [027](https://leonardo-leo-li.github.io/moon-seam/books/#594-0-027)，同样少 1 分，行框穿越次数一个减少，一个增加。

**只多保护一行，整页会怎样？** [给 045 的第 5 个行框加权](https://leonardo-leo-li.github.io/moon-seam/books/lines.html#841-0-045-5)。两边都允许多用 2 张纸。用纸从 16 张降到 15 张，行框穿越从 58 次降到 31 次，但仍有 28 行受影响。原区域代价从 4 升到 5，新增框另计 1 分。换到 [069 的第 37 行](https://leonardo-leo-li.github.io/moon-seam/books/lines.html#841-0-069-37)，选中行避开了拼缝，整页却从 37 次升到 70 次。

[Explore the one-line comparison](https://leonardo-leo-li.github.io/moon-seam/books/lines.html#841-0-045-5). Keep the paper allowance fixed and add just one line rectangle to the original regions. Compare total crossings, distinct lines affected and sheets used. The selected line now participates in the optimization. [Method and limits](https://github.com/Leonardo-leo-li/moon-seam/blob/main/.github/pages/books/README.md#single-line-study).

The MoonBit solver optimizes weighted region crossings. We separately count how often the resulting seams cross text-line rectangles.
Explore both outcomes across 336 annotated pages in the browser. These are simulations.
[Methods and results](https://github.com/Leonardo-leo-li/moon-seam/tree/main/.github/pages/books) · [Data credits and terms](https://github.com/Leonardo-leo-li/moon-seam/blob/main/.github/pages/books/ATTRIBUTION.md) (adapted data and plots under CC BY-SA 4.0, MoonSeam code under MIT).

同一张海报，给标题和太阳各留 8 mm。最省纸的 4 张方案代价为 8 分，换成 6 张居中反而是 10 分。移动拼缝后，同样 6 张可以降到 0 分。再试试从 [26 mm](https://leonardo-leo-li.github.io/moon-seam/#pad=26&extra=4) 调到 [27 mm](https://leonardo-leo-li.github.io/moon-seam/#pad=27&extra=20)，看看为什么再加纸也避不开。

Compare three layouts in your browser, then open the planner with the same settings.
The compiled MoonBit module runs locally. No installation or upload is needed.
Lower scores mean fewer weighted crossings. [Reproduce the comparison](VERIFICATION.md#interactive-comparison).

[Mooncakes 0.2.1](https://mooncakes.io/docs/Leonardo-leo-li/moon-seam@0.2.1) · [Verification](VERIFICATION.md) · [Runnable example](cmd/budget/main.mbt) · [Expected output](cmd/budget/expected.txt)

Add the library to an existing MoonBit project.

```sh
moon add Leonardo-leo-li/moon-seam@0.2.1
```

Run the examples below from the root of this repository or the extracted 0.2.1 package.

Print a full-size poster across multiple sheets while avoiding cuts through labels, faces or other important regions. The MoonBit solver chooses a uniform grid, orientation and offsets using physical dimensions. By default it uses the fewest sheets. The optional sheet budget lets you see how many more sheets would avoid a cut. It spends extra sheets only if the total crossing penalty drops.

## How much room can I leave around a design?

Choose a sheet allowance in the 0.2.1 viewer, then click
**计算余量上限**. It finds the largest whole-millimetre expansion that can
avoid every protected interior. Click **采用 … mm 并优化** to see that
layout. Version 0.2.1 includes the inverse search in the preview adapter,
the two-sheet registration chart and stricter coordinate checks. The root
planner API is unchanged. The book comparison uses separately licensed
data and opens on GitHub Pages from the packaged demo.

| Reproducible experiment | Last zero-cost margin | First unavoidable crossing |
|---|---|---|
| Built-in mountain poster, no extra sheets | 7 mm on 4 sheets | 8 mm, cost 8 |
| Same poster, allow 2 extra sheets | 23 mm on 6 sheets | 24 mm, cost 5 |
| **载入双页试印图** registration chart | 5 mm on 2 sheets | 6 mm, cost 7 |

On a fresh page, click **试算 8 mm 余量，最多加 2 张**, then calculate.
The maximum is for a newly optimized placement. It is not the remaining
clearance of the displayed grid. [Why binary search works](CORE.md#inverse-clearance-search)
and [how to verify the physical output](VERIFICATION.md#two-sheet-registration-check).

## Build and try it

Run from the repository root with [MoonBit](https://www.moonbitlang.com/download/) and Node.js 20+. No npm packages are needed.

```sh
moon check
moon build
moon test
moon test --target js
moon run cmd/demo
moon run cmd/budget
moon build --target js --release preview
node tools/check-oracle.cjs
node tools/build.cjs
node tools/check-viewer.cjs
node tools/site/build.cjs
```

Open `_build/pages/index.html` for the interactive comparison. Keep `planner.html` and `poster.csv` beside it to use the planner and download the results offline.

Open `_build/MoonSeam.html` directly. Click **优化网格居中** to see the cuts cross the sun and title on the built-in 480 × 330 mm poster. Click **优化拼缝** to avoid both with the same four A4 sheets. Drag to protect another area, or edit the five numbers per line (x, y, width, height and weight).

The 0.2.1 viewer accepts five unsigned decimal integers per nonblank
line. Use spaces, tabs or either comma (`,` or `，`). Write a zero coordinate
as `0`. An empty column invalidates the layout and clears the previous
preview, print sheets and export. For example, `,106,10,15,7` has a missing
X coordinate. The published 0.2.0 viewer can silently read it as zero.
Use 0.2.1 or the current hosted planner for hand-entered rows. [Reproduce the check](VERIFICATION.md#viewer-input-check).

### Can two more sheets save a logo?

Click **试算 8 mm 余量，最多加 2 张** on the built-in design. This sets a clearance of 8 mm and a two-sheet allowance. Toggle **最少用纸** and **优化拼缝** to see which cuts move. **优化网格居中** centers the poster on the selected optimized grid. The CSV and print controls always use the visible layout.

| Extra sheets allowed | Actual sheets | Grid | Crossings | Cost |
| --- | --- | --- | --- | --- |
| 0 | 4 | 2 × 2 landscape | Sun | 8 |
| 1 | 4 | 2 × 2 landscape | Sun | 8 |
| 2 | 6 | 3 × 2 portrait | None | 0 |

This example uses 10 mm margins and overlap, automatic orientation, a sun at `[215,43,50,50,8]` and a title at `[36,153,126,24,5]`. In the six-sheet plan, the joins touch the expanded title at its right and bottom edges. The strict interior rule permits this. Real cutting tolerances can require more clearance. Run `moon run cmd/budget` to reproduce the three rows without a browser.

The [command-line example](cmd/demo/main.mbt) uses a separate two-sheet test. Its centered seam passes through a logo. The optimized seam moves from x = 175 mm to x = 180 mm and touches only the boundary. See [planner API, units and objective](CORE.md) for the exact optimization model.

## Using a printer

The canvas starts at the top left. The overlap centre defines the join between adjacent tiles. The preview supports local JPEG or PNG artwork. Set the desired width first. Loading a file sets a proportional height and clears existing protection zones. Subsequent changes to dimensions can stretch the artwork. The CSV export lists each sheet's printable origin. A negative value denotes an offset inside the printable surface.

Check a single 50 mm calibration line before committing paper. Choose the matching paper and orientation at actual size, no added print margins and no browser headers or footers. Leave enough internal margin for the device. Margins under 5 mm omit sheet markers. The viewer limits printing to 60 sheets at once. The solver supports up to 400 sheets. Unprintable margins and physical registration vary across devices.

## 中文速查

0.2.1 会拦截留空的保护框坐标。坐标为零时请明确写 `0`。输入有误时，预览会清空，打印与导出会暂停。[复现输入检查](VERIFICATION.md#viewer-input-check)

点击「计算余量上限」比较两种用纸方案。申请多用两张纸时，内置山景的
最大零穿越余量从 7 mm 增至 23 mm。点击「采用 23 mm 并优化」后，把
余量改为 24 mm，观察标题框。结果针对拼缝中线，允许贴边。50 mm 是
搜索上限。用户选择的图片不会上传。

用纸有限时，点击「载入双页试印图」，默认竖向 A4 两张、余量 5 mm。
居中会切到 M 标识，优化后能避开，6 mm 时不再有零分方案。需要实际
试印时，先恢复 5 mm 并优化，按 100% 打印第一页，量横竖两把 50 mm
标尺，再决定是否打印第二页。保留自己的测量结果。

试印图的画布固定为 350 × 227 mm，防止缩放后标尺失真。恢复示例或载入
自己的图片即可调整尺寸。保护框每行依次写左边距、上边距、宽、高、权重，
用空格、制表符或中英文逗号隔开。坐标为零要明确写 0，逗号和制表符之间
不可空列。遇到输入错误，先按提示修正，再打印或导出坐标。

打开内置示例后，点击「试算 8 mm 余量，最多加 2 张」。切到「最少用纸」，4 张横向 A4 的竖缝穿过第 1 框，代价 8。切回「优化拼缝」，6 张竖向 A4 的竖缝位于 170 和 350 mm，横缝位于 185 mm，代价降为 0。将「最多加几张」改成 1，只能保留 4 张。该按钮只改变余量、加纸限额和预览模式，不会替换自选图片或改动已有保护框。

加纸限额按允许方向中的最少纸张数计算，可填 0–20 张。限额内先看代价，再看张数和居中程度。保留同一方向时，可锁定横向或竖向。相同代价优先少用纸。点「优化网格居中」查看当前优化网格的居中代价。打印前检查当前选中的布局、纸张朝向和 50 mm 校准线。

坐标和尺寸用整毫米，拼缝可落在半毫米处。保护框四边可额外增加 0–50 毫米余量。绿色表示拼缝未穿过扩张后的框，红色表示当前布局仍有穿越。代价是所有穿越权重之和。工具不会识别文字或人脸，需要自己框选。它只计算统一尺寸的矩形纸张，不处理骑马订页序、混合纸型或打印机自动缩放。

## Evidence and provenance

A deterministic reference search enumerates legal offsets on 720 small synthetic inputs. Another 480 comparisons search all budget-feasible grid sizes with both offsets varied jointly, including redundant sheets. The offline viewer test checks four- and six-sheet crop positions, crossing labels, exported CSV positions, calibration markup and invalid inputs using a simulated DOM. No physical print accuracy is asserted.

Codex assisted with design and generated the local implementation, synthetic artwork, tests, UI and documentation. The standalone page includes the MoonBit compiler output and bundled license notices. The library uses only MoonBit core. See [scope](SCOPE.md) and [MIT license](LICENSE).
