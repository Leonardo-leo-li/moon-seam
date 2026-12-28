# MoonSeam

Print a full-size poster across multiple sheets while avoiding cuts through labels, faces or other important regions. The MoonBit solver chooses a uniform grid, orientation and offsets using physical dimensions. It returns a minimum-page plan, then minimizes weighted seam crossings and prefers centered placements on ties.

## Build and try it

Run from the repository root with [MoonBit](https://www.moonbitlang.com/download/) and Node.js 20+. No npm packages are needed.

```sh
moon check
moon build
moon test
moon test --target js
moon run cmd/demo
moon build --target js --release preview
node tools/check-oracle.cjs
node tools/build.cjs
node tools/check-viewer.cjs
```

Open `_build/MoonSeam.html` directly. Click **居中对照** to see the cuts cross the sun and title on the built-in 480 × 330 mm poster. Click **优化拼缝** to avoid both with the same four A4 sheets. Drag to protect another area, or edit the five numbers per line (x, y, width, height and weight). A 3 mm clearance expands each zone before optimization. A large clearance may make some crossings unavoidable.

The [command-line example](cmd/demo/main.mbt) uses a separate two-sheet test. Its centered seam passes through a logo. The optimized seam moves from x = 175 mm to x = 180 mm and touches only the boundary. See [planner API, units and objective](CORE.md) for the exact optimization model.

## Using a printer

The canvas starts at the top left. The overlap centre defines the join between adjacent tiles. The preview supports local JPEG or PNG artwork. Set the desired width first. Loading a file sets a proportional height and clears existing protection zones. Subsequent changes to dimensions can stretch the artwork. The CSV export lists each sheet's printable origin. A negative value denotes an offset inside the printable surface.

Check a single 50 mm calibration line before committing paper. Choose the matching paper and orientation at actual size, no added print margins and no browser headers or footers. Leave enough internal margin for the device. Margins under 5 mm omit sheet markers. The viewer limits printing to 60 sheets at once. The solver supports up to 400 sheets. Unprintable margins and physical registration vary across devices.

## 中文速查

坐标和尺寸用整毫米，拼缝可落在半毫米处。保护框四边可额外增加 0–50 毫米余量。绿色表示拼缝未穿过扩张后的框，红色表示当前布局仍有穿越。代价是所有穿越权重之和。工具不会识别文字或人脸，需要自己框选。它只计算统一尺寸的矩形纸张，不处理骑马订页序、混合纸型或打印机自动缩放。

## Evidence and provenance

A deterministic reference search enumerates legal offsets for both orientations on 720 small synthetic inputs. The offline viewer test checks tile crop positions, calibration markup and invalid-input handling using a simulated DOM. No physical print accuracy is asserted.

Codex assisted with design and generated the local implementation, synthetic artwork, tests, UI and documentation. The standalone page includes the MoonBit compiler output and bundled license notices. The library uses only MoonBit core. See [scope](SCOPE.md) and [MIT license](LICENSE).
