'use strict';
const assert = require('node:assert/strict');
const {scene} = require('./line-model.js');
const {oracle} = require('./calculate.cjs');

function checkLayout(page, q, pad) {
  const {req, plan:p, xs, ys} = q;
  // Use the independent integer offset search from the baseline study.
  const expected = oracle(req,pad)[1];
  assert.deepEqual({rank:[p.cost, p.pages, p.centerDistance2, +p.rotated,
    p.offsetX, p.offsetY, p.cols], x:xs, y:ys}, expected);
  // Sweep the cuts and test strict straddling, independently of the UI counter.
  let count = 0;
  for (const [k,cuts,m,n] of [[0,xs,req.w,page.W],[1,ys,req.h,page.H]]) {
    for (const cut of cuts) for (const rect of page.lines) {
      if ((rect[k]*m-cut*n)*(rect[k+2]*m-cut*n)<0) count++;
    }
  }
  assert.equal(count,q.hits);
}

function record(t, page, line, a, b) {
  const delta = b.hits - a.hits;
  const kind = delta<0 ? 'less' : delta>0 ? 'more' : 'same';
  t.trials++;
  t[kind]++;
  if (a.xs.join()!==b.xs.join() || a.ys.join()!==b.ys.join()) t.moved++;
  if (a.perLine[line-1]>b.perLine[line-1]) t.selectedBetter++;
  if (a.perLine[line-1]<b.perLine[line-1]) t.selectedWorse++;
  if (delta<0 && b.plan.pages<a.plan.pages) t.lessPaperAndHits++;
  if (delta<0 && b.region===a.region) t.lessWithSameRegion++;
  if (delta && (!t.examples[kind] || Math.abs(delta)>Math.abs(t.examples[kind].delta))) {
    t.examples[kind] = {page:page.id,line,delta,before:a.hits,after:b.hits};
  }
  return kind;
}

function probeLines(engine,pages,controlCSV) {
  const controls = controlCSV.trim().split('\n').slice(1);
  const rows = [
    'page,long_mm,pad_mm,line_1based,line_box_xywh_weight,before_paper,after_paper,' +
    'before_regions,after_regions,extra_penalty,after_score,before_line_hits,after_line_hits,' +
    'before_affected_lines,after_affected_lines,before_selected_hits,after_selected_hits,cuts_x_mm,cuts_y_mm'
  ];
  const summary = {}, counts = {};
  assert.equal(new Set(pages.map(p=>p.id)).size,336);
  let row = 0;
  for (const [L,pad] of [[594,0],[594,3],[841,0],[841,3]]) {
    const key = L+'-'+pad;
    const t = summary[key] = {pages:0,trials:0,less:0,same:0,more:0,moved:0,
      lessPaperAndHits:0,lessWithSameRegion:0,selectedBetter:0,selectedWorse:0,
      pagesWithGain:0,pagesWithHarm:0,pagesWithBoth:0,examples:{}};
    counts[key] = {};
    for (const page of pages) {
      t.pages++;
      const a = scene(page,L,pad,0,engine);
      checkLayout(page,a,pad);
      const [id,l,clear,min,,, ...result] = controls[row++].split(',');
      assert.deepEqual([+id,+l,+clear,...result],[page.id,L,pad,
        ...[a.plan.pages,a.region,a.hits,a.xs.join('|'),a.ys.join('|')].map(String)]);
      const tally = counts[key][page.id] = {less:0,same:0,more:0};
      for (let i=1; i<=page.lines.length; i++) {
        // Each trial starts over. No previously selected line is retained.
        const b = scene(page,L,pad,i,engine);
        checkLayout(page,b,pad);
        assert(b.region>=a.region && b.plan.pages<=+min+2);
        tally[record(t,page,i,a,b)]++;
        rows.push([page.id,L,pad,i,b.req.boxes.at(-1).join('|'),
          a.plan.pages,b.plan.pages,a.region,b.region,b.added,b.plan.cost,
          a.hits,b.hits,a.affected,b.affected,a.perLine[i-1],b.perLine[i-1],
          b.xs.join('|'),b.ys.join('|')].join(','));
      }
      assert.equal(tally.less+tally.same+tally.more,page.lines.length);
      if (tally.less) t.pagesWithGain++;
      if (tally.more) t.pagesWithHarm++;
      if (tally.less && tally.more) t.pagesWithBoth++;
    }
    assert.equal(t.trials,11301);
    assert.equal(t.less+t.same+t.more,t.trials);
  }
  assert.equal(row,1344);
  assert.equal(row,controls.length);
  assert.equal(rows.length,45205);
  return {csv:rows.join('\n')+'\n',summary,counts};
}

module.exports = {probeLines};

