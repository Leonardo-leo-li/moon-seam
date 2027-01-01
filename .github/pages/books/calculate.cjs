'use strict';
const assert = require('node:assert/strict');

function countLines(page, p, w, h) {
  let hits = 0;
  for (const [a,b,c,d] of page.lines) {
    for (const x of p.seamsX) if (a*w < x*page.W && x*page.W < c*w) hits++;
    for (const y of p.seamsY) if (b*h < y*page.H && y*page.H < d*h) hits++;
  }
  return hits;
}
// Separate enumeration: find all cuts at integer offsets on each axis.
// The lowest cost and nearest-center distances for a fixed grid are
// separable. Recombine the best axes, then compare both paper orientations.
function axis(boxes, which, length, usable, n, pad) {
  const stride = usable - 10, surplus = usable + (n - 1) * stride - length;
  let best;
  for (let offset=0; offset<=surplus; offset++) {
    const cuts = [];
    let cost = 0;
    for (let m=1; m<n; m++) {
      const x = stride*m + 5 - offset;
      cuts.push(x);
      for (const box of boxes) {
        if (Math.max(0,box[which]-pad) < x &&
            x < Math.min(length,box[which]+box[which+2]+pad)) cost++;
      }
    }
    const distance = Math.abs(2*offset - surplus);
    if (!best || cost < best.cost || (cost === best.cost && distance < best.distance)) {
      best = {cost,distance,offset,cuts};
    }
  }
  return best;
}
function better(a,b) {
  if (!b) return true;
  for (let i=0; i<a.length; i++) if(a[i]!==b[i]) return a[i]<b[i];
  return false;
}
function oracle(input, pad) {
  const {w,h,boxes} = input;
  const orientations = [[190,277],[277,190]].map(([x,y],rot) => ({
    rot,x,y,cols:Math.ceil((w-10)/(x-10)),rows:Math.ceil((h-10)/(y-10))
  }));
  const min = Math.min(...orientations.map(o=>o.cols*o.rows));
  const winners = [null,null];
  for (const {x,y,rot,cols,rows} of orientations) {
    for (let c=cols; c*rows<=min+2; c++) for (let r=rows; c*r<=min+2; r++) {
      const a = axis(boxes,0,w,x,c,pad), b = axis(boxes,1,h,y,r,pad);
      const rank = [a.cost+b.cost,c*r,a.distance+b.distance,rot,a.offset,b.offset,c];
      for (const i of [0,1]) if (c*r<=min+2*i && better(rank,winners[i]?.rank)) {
        winners[i] = {rank,x:a.cuts,y:b.cuts};
      }
    }
  }
  return winners;
}

// Text lines are a separate check. Only region rectangles enter the solver.
function calculate(engine, pages) {
  const lines = ['page,long_mm,pad_mm,minimum_sheets,baseline_cost,baseline_line_hits,chosen_sheets,chosen_cost,chosen_line_hits,cuts_x_mm,cuts_y_mm'];
  const choices = new Map();
  const tally = {};
  const data = Object.fromEntries(pages.map(p => [p.id,[p.W,p.H,p.regions,p.lines,{}]]));
  for (const [L,pad] of [[594,0],[594,3],[841,0],[841,3]]) for (const page of pages) {
    const {id,W,H} = page;
    const w = Math.round(L*W/Math.max(W,H)), h = Math.round(L*H/Math.max(W,H));
    const boxes = page.regions.map(([a,b,c,d])=>{
      const x = Math.floor(a*w/W), y = Math.floor(b*h/H);
      return [x,y,Math.ceil(c*w/W)-x,Math.ceil(d*h/H)-y,1];
    });
    const request = {w,h,pw:210,ph:297,margin:10,overlap:10,rotate:true,boxes};
    const expected = oracle(request,pad);
    const [base,more] = [0,2].map((budget,i)=>{
      const result = JSON.parse(engine.plan_with_budget(JSON.stringify(request),pad,budget));
      assert.equal(result.ok,true,'page '+id);
      const rank = [result.cost,result.pages,result.centerDistance2,+result.rotated,
        result.offsetX,result.offsetY,result.cols];
      assert.deepEqual({rank,x:result.seamsX,y:result.seamsY},expected[i], [id,L,pad,budget].join('/'));
      result.hits = countLines(page,result,w,h);
      return result;
    });
    const group = L+'-'+pad;
    if (!choices.has(group)) choices.set(group,new Set());
    assert(!choices.get(group).has(id));
    choices.get(group).add(id);
    data[id][4][group] = [base.pages,base.cost,base.hits,more.pages,more.cost,more.hits];
    const sum = tally[group] ||= {pages:0,
      improved:0,oneExtra:0,twoExtra:0,moreAndFewerHits:0,moreAndSameHits:0,moreAndWorseHits:0,
      baseCost:0,extraCost:0,baseHits:0,extraHits:0,basePaper:0,extraPaper:0,
      firstImproved:null,firstBoth:null,firstWorse:null};
    sum.pages++;
    sum.baseCost+=base.cost; sum.extraCost+=more.cost;
    sum.baseHits+=base.hits; sum.extraHits+=more.hits;
    sum.basePaper+=base.pages; sum.extraPaper+=more.pages;
    assert(more.cost<=base.cost && more.pages<=base.pages+2);
    if (more.cost < base.cost) {
      sum.improved++;
      sum.firstImproved ??= id;
      assert(more.pages>base.pages);
      if (more.pages===base.pages+1) sum.oneExtra++; else sum.twoExtra++;
      if (more.hits<base.hits) {sum.moreAndFewerHits++; sum.firstBoth ??= id;}
      else if (more.hits===base.hits) sum.moreAndSameHits++;
      else {sum.moreAndWorseHits++; sum.firstWorse ??= id;}
    } else assert.deepEqual(more,base);
    lines.push([id,L,pad,base.pages,base.cost,base.hits,more.pages,more.cost,more.hits,
      more.seamsX.join('|'),more.seamsY.join('|')].join(','));
  }
  assert.equal(choices.size,4);
  for(const members of choices.values()) assert.equal(members.size,336);
  return {data, stats:tally, csv:lines.join('\n')+'\n'};
}

module.exports = { calculate, oracle };
