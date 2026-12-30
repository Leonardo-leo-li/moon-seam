'use strict';
const vm = require('node:vm');
const assert = require('node:assert/strict');

function checkPoster(index, planner, js) {
  for (const page of [index, planner]) {
    assert.ok(page.includes(js), 'Use the same compiled engine in both pages');
    assert.doesNotMatch(page, /@@[A-Z]+@@|<script[^>]*src=|<link[^>]*stylesheet/i);
  }
  assert.ok(planner.includes('id="compare"') && planner.includes('href="./index.html"'));
  const bookLinks = ['books/index.html','https://leonardo-leo-li.github.io/moon-seam/books/'];
  assert.ok(bookLinks.some(href => index.includes('href="'+href+'"')));
  for (const [, href] of index.matchAll(/<a [^>]*href="([^"]+)"/g)) {
    assert.ok(['#why', 'poster.csv', 'planner.html', ...bookLinks].includes(href) ||
      href.startsWith('https://github.com/Leonardo-leo-li/moon-seam'), href);
  }
  const scripts = [...index.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)].map(x => x[1]);
  assert.equal(scripts.length, 4);
  const ctx = vm.createContext({});
  const run = code => vm.runInContext(code, ctx, { timeout: 5000 });
  run(scripts.slice(0, 3).join('\n'));
  const model = run('makeComparison(engine)');
  const normalize = x => JSON.parse(JSON.stringify(x));
  const poster={w:480,h:330,pw:210,ph:297,margin:10,overlap:10,rotate:true,boxes:[[215,43,50,50,8],[36,153,126,24,5]]};
  assert.deepEqual(normalize(model.req),poster);
  // Independent enumeration with fixed A4 sheet dimensions. No MoonBit ranking or grid functions.
  function axis(length,paper,count) {
    const result=[],width=paper-20,stride=width-10;
    if(width+(count-1)*stride<length)return result;
    for(let start=0;start<width;start++){
      const segments=Array.from({length:count},(_,i)=>[i*stride-start,i*stride-start+width]);
      if(segments.at(-1)[1]<length)continue;
      if(segments.length>=2 && (segments[1][0]<=0 || segments.at(-2)[1]>=length))continue;
      const cuts=segments.slice(1).map(([a],i)=>(segments[i][1]+a)/2);
      const right=segments.at(-1)[1]-length;
      result.push({start,cuts,dist:Math.abs(right-start),center:start===Math.floor((start+right)/2)});
    }
    return result;
  }
  const grids=[];
  for(const [w,h] of [[210,297],[297,210]])for(let c=1;c<=24;c++)for(let r=1;c*r<=24;r++){
    const x=axis(480,w,c),y=axis(330,h,r);
    if(x.length&&y.length)grids.push({w,h,c,r,x,y,pages:c*r});
  }
  const min=Math.min(...grids.map(x=>x.pages));
  assert.equal(min,4);
  const placements=grids.reduce((s,g)=>s+g.x.length*g.y.length,0);
  const less=(a,b)=>{if(!b)return true;for(let k=0;k<a.length;k++)if(a[k]!==b[k])return a[k]<b[k];return false};
  let total=0,covered=0;
  const limits=Array.from({length:21},()=>({ok:true,limitMm:-1,pages:null,nextCost:null}));
  const rows=[];
  for(let mm=0;mm<=50;mm++){
    for(const g of grids){
      for(const [items,d] of [[g.x,0],[g.y,1]]){
        for(const a of items){
          let score=0;
          for(const t of a.cuts)for(const b of poster.boxes){
            if(t>b[d]-mm && t<b[d]+b[2+d]+mm)score+=b[4];
          }
          a.score=score;
        }
      }
      g.rank=null;
      for(const x of g.x)for(const y of g.y){
        const rank=[x.score+y.score,g.pages,x.dist+y.dist,+(g.w===297),x.start,y.start,g.c];
        if(less(rank,g.rank)){g.rank=rank;g.xx=x;g.yy=y}
        covered++;
      }
      g.cx=g.x.find(x=>x.center);
      g.cy=g.y.find(y=>y.center);
    }
    const pick=b=>grids.filter(g=>g.pages<=min+b).reduce((a,t)=>less(t.rank,a.rank)?t:a);
    const first=pick(0);
    for(let budget=0;budget<=20;budget++){
      const best=pick(budget);
      const triple=normalize(model.compare(mm,budget));
      for(const [idx,g] of [[0,first],[1,best],[2,best]]){
        const a=triple[idx],x=idx===1?g.cx:g.xx,y=idx===1?g.cy:g.yy;
        assert.deepEqual([a.pages,a.cols,a.rows,a.pw,a.ph,a.dx,a.dy,a.score,a.xs,a.ys],
          [g.pages,g.c,g.r,g.w,g.h,x.start,y.start,x.score+y.score,x.cuts,y.cuts],'pad '+mm+' budget '+budget+' mode '+idx);
      }
      const l=limits[budget];
      if(!best.rank[0]){assert.equal(l.nextCost,null);l.limitMm=mm;l.pages=best.pages}
      else if(l.nextCost===null)l.nextCost=best.rank[0];
      rows.push([mm,budget,...triple.flatMap(a=>[a.pages,a.score]),best.w,best.h,best.xx.start,best.yy.start,best.xx.cuts.join('|'),best.yy.cuts.join('|')].join(','));
      total++;
    }
  }
  for(let b=0;b<=20;b++)assert.deepEqual(normalize(model.limit(b)),limits[b]);
  assert.equal(total,1071);
  assert.equal(covered,placements*51);
  const csv='clearance_mm,extra_limit,min_pages,min_score,center_pages,center_score,opt_pages,opt_score,paper_w_mm,paper_h_mm,offset_x_mm,offset_y_mm,cuts_x_mm,cuts_y_mm\n'+rows.join('\n')+'\n';
  assert.equal(grids.length, 8);
  assert.equal(placements, 96120);
  assert.equal(covered, 4902120);
  checkControls(ctx, run, index, scripts[3]);
  checkPlanner(planner);
  console.log('PASS: ' + total + ' settings, ' + total * 3 + ' layouts, ' +
    covered + ' placement-clearance pairs, ' + limits.length + ' clearance limits');
  return csv;
}

function checkControls(ctx, run, index, ui) {
  const parse = run('readPreset');
  for (const hash of ['', '#why', '#pad=-1&extra=0', '#pad=51&extra=0',
      '#pad=0&extra=21', '#pad=8&extra=2&foo=3']) assert.equal(parse(hash), null);
  const nodes = Object.fromEntries([...index.matchAll(/\bid="([^"]+)"/g)].map(m => [m[1], {}]));
  ctx.document = { getElementById: id => nodes[id], querySelectorAll: () => [] };
  ctx.location = { hash: '#pad=8&extra=2' };
  run(ui);
  const scores = () => [...nodes.cards.innerHTML.matchAll(/<strong>(\d+)<\/strong>/g)].map(m => +m[1]);
  assert.deepEqual(scores(), [8, 10, 0]);
  assert.equal(nodes.openPlanner.href, 'planner.html#pad=8&extra=2');
  nodes.limit.onclick();
  assert.equal(nodes.padOut.textContent, '23 mm');
  nodes.limit.onclick();
  assert.equal(nodes.padOut.textContent, '24 mm');
  assert.equal(scores()[2], 5);
  run('change(26, 4)');
  assert.equal(scores()[2], 0);
  assert.equal(nodes.openPlanner.href, 'planner.html#pad=26&extra=4');
  run('change(27, 20)');
  assert.equal(scores()[2], 5);
  nodes.reset.onclick();
  assert.deepEqual(scores(), [8, 10, 0]);
}

// Exercise the actual viewer and its separate preset script in load order.
function checkPlanner(planner) {
  const make = () => ({
    style: {}, children: [],
    get valueAsNumber() { return Number(this.value); },
    setAttribute(key, value) { this[key] = value; },
    dispatchEvent(e) { this['on' + e.type](); },
    replaceChildren(...items) { this.children = items; this.innerHTML = ''; },
    insertRow() { return { insertCell() { return {}; } }; }
  });
  const fields = Object.fromEntries([...planner.matchAll(/\bid="([^"]+)"/g)].map(m => [m[1], make()]));
  const boxes = planner.match(/<textarea id="boxes"[^>]*>([\s\S]*?)<\/textarea>/)[1];
  const initial = { sheet: '210,297', dir: 'auto', w: 480, h: 330,
    margin: 10, overlap: 10, pad: 0, budget: 0, boxes };
  for (const [key, value] of Object.entries(initial)) fields[key].value = value;
  const ctx = vm.createContext({
    document: { getElementById: id => fields[id], createElement: make },
    window: {}, Event, location: { hash: '#pad=27&extra=20' }
  });
  const scripts = [...planner.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 2);
  for (const [, source] of scripts) vm.runInContext(source, ctx, { timeout: 5000 });
  assert.equal(fields.cost.textContent, 5);
  assert.match(fields.trade.textContent, /6 张/);
  assert.equal(fields.compare.href, './index.html#pad=27&extra=20');
}

module.exports = { checkPoster };
