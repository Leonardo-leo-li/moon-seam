'use strict';

// Used by both the static build and the browser. The compiled MoonBit planner
// chooses a layout. This adapter supplies the boxes and measures the result.
function scene(page, longSide, pad, line, engine) {
  const {W, H} = page;
  const scale = Math.max(W, H);
  const w = Math.round(longSide * W / scale);
  const h = Math.round(longSide * H / scale);
  function snap([a,b,c,d]) {
    const x = Math.floor(a*w/W), y = Math.floor(b*h/H);
    return [x, y, Math.ceil(c*w/W)-x, Math.ceil(d*h/H)-y, 1];
  }
  const regions = page.regions.map(snap);
  // Zero is the control. Non-zero line indices are one-based in source order.
  const extra = line ? snap(page.lines[line-1]) : null;
  const boxes = extra ? [...regions, extra] : regions;
  const req = {w, h, pw:210, ph:297, margin:10, overlap:10, rotate:true, boxes};
  const plan = JSON.parse(engine.plan_with_budget(JSON.stringify(req), pad, 2));
  if (!plan.ok) throw Error('Cannot plan sample ' + page.id);
  const {seamsX:xs, seamsY:ys} = plan;

  // Count unpadded line hits in the original scale. A line may be hit twice.
  const perLine = page.lines.map(([a,b,c,d]) =>
    xs.filter(x => a*w < x*W && x*W < c*w).length +
    ys.filter(y => b*h < y*H && y*H < d*h).length);
  const boxHits = ([x,y,bw,bh]) =>
    xs.filter(u => Math.max(0,x-pad) < u && u < Math.min(w,x+bw+pad)).length +
    ys.filter(v => Math.max(0,y-pad) < v && v < Math.min(h,y+bh+pad)).length;
  const sum = ns => ns.reduce((a,b) => a+b, 0);
  const region = sum(regions.map(boxHits));
  const added = extra ? boxHits(extra) : 0;
  if (plan.cost !== region + added) throw Error('Unexpected cost on sample ' + page.id);
  return {req, plan, xs, ys, perLine, region, added,
    hits:sum(perLine), affected:perLine.filter(n => n>0).length};
}

if (typeof module !== 'undefined') module.exports = {scene};

