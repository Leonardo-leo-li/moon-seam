// All dimensions are integer millimetres. The grid, offsets and crossing cost
// come from MoonBit. Recount the cuts on the exact boxes displayed in the SVG.
function makeComparison(engine) {
  'use strict';
  const req = {
    w: 480, h: 330, pw: 210, ph: 297, margin: 10, overlap: 10, rotate: true,
    boxes: [[215, 43, 50, 50, 8], [36, 153, 126, 24, 5]]
  };
  const data = JSON.stringify(req);
  const solve = (pad, extra) => JSON.parse(engine.plan_with_budget(data, pad, extra));
  const limit = extra => JSON.parse(engine.clearance_limit(data, extra));

  function layout(p, pad, center) {
    if (!p.ok) throw Error('Planner error: ' + p.error);
    const dx = center ? Math.floor(p.slackX / 2) : p.offsetX;
    const dy = center ? Math.floor(p.slackY / 2) : p.offsetY;
    const xs = p.seamsX.map(x => x + p.offsetX - dx);
    const ys = p.seamsY.map(y => y + p.offsetY - dy);
    const boxes = req.boxes.map(([x, y, w, h, weight]) => {
      const l = Math.max(0, x - pad), t = Math.max(0, y - pad);
      const r = Math.min(req.w, x + w + pad), b = Math.min(req.h, y + h + pad);
      const vx = xs.filter(v => l < v && v < r);
      const hy = ys.filter(v => t < v && v < b);
      return { l, t, r, b, weight, vx, hy, score: (vx.length + hy.length) * weight };
    });
    const score = boxes.reduce((sum, box) => sum + box.score, 0);
    if (score !== (center ? p.centerCost : p.cost)) throw Error('Geometric score mismatch');
    const { pages, cols, rows, pw, ph } = p;
    return { pages, cols, rows, pw, ph, dx, dy, score, xs, ys, boxes };
  }

  function compare(pad, extra) {
    if (!Number.isInteger(pad) || pad < 0 || pad > 50 ||
        !Number.isInteger(extra) || extra < 0 || extra > 20) {
      throw RangeError('Invalid comparison settings');
    }
    const min = solve(pad, 0);
    const chosen = extra === 0 ? min : solve(pad, extra);
    return [layout(min, pad, false), layout(chosen, pad, true), layout(chosen, pad, false)];
  }
  return { req, limit, compare };
}
