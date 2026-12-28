// Separate, small-domain exhaustive oracle: enumerate BOTH offsets for BOTH orientations.
// No interval accumulation or separate optimization of the axes is used.
'use strict';
const {plan}=require('../_build/js/release/build/preview/preview.js');
const assert=require('node:assert/strict');
const call=r=>JSON.parse(plan(JSON.stringify(r)));
function brute(r) {
  let best;
  for(const swap of r.rotate?[0,1]:[0]){
    const [pw,ph]=swap?[r.ph,r.pw]:[r.pw,r.ph];
    const [u,v]=[pw-2*r.margin,ph-2*r.margin],a=u-r.overlap,b=v-r.overlap;
    let cols=1,rows=1;
    while(u+(cols-1)*a<r.w)cols++;
    while(v+(rows-1)*b<r.h)rows++;
    if(cols*rows>400)continue;
    const sx=u+(cols-1)*a-r.w, sy=v+(rows-1)*b-r.h;
    function crossings(dx,dy){
      let cost=0;
      for(const [x,y,w,h,weight] of r.boxes){
        for(let i=1;i<cols;i++){const cut=i*a-dx+r.overlap/2;if(x<cut&&cut<x+w)cost+=weight}
        for(let j=1;j<rows;j++){const cut=j*b-dy+r.overlap/2;if(y<cut&&cut<y+h)cost+=weight}
      }
      return cost;
    }
    for(let dx=0;dx<=sx;dx++)for(let dy=0;dy<=sy;dy++){
      const cost=crossings(dx,dy),distance=Math.abs(2*dx-sx)+Math.abs(2*dy-sy);
      const rank=[cols*rows,cost,distance,swap,dx,dy];
      if(best){
        const i=rank.findIndex((n,i)=>n!==best.rank[i]);
        if(i<0||rank[i]>best.rank[i])continue;
      }
      best={rank,cols,rows,center:crossings(Math.floor(sx/2),Math.floor(sy/2)),pw,ph};
    }
  }
  return best;
}
let state=390212;
function rand(n){state=(Math.imul(1664525,state)+1013904223)>>>0;return(state>>>9)%n}
let strict=0,rotated=0,odd=0;
for(let trial=0;trial<720;trial++){
  const w=1+rand(46),h=1+rand(47),pw=7+rand(21),ph=7+rand(21),margin=rand(3);
  const overlap=rand(Math.min(5,Math.min(pw,ph)-2*margin)),rotate=!!(trial%3);
  const boxes=Array.from({length:rand(7)},()=>{
    const x=rand(w),y=rand(h);return[x,y,1+rand(w-x),1+rand(h-y),1+rand(20)];
  });
  const input={w,h,pw,ph,margin,overlap,rotate,boxes},x=brute(input),p=call(input);
  if(!x){assert.equal(p.error,'PAGES');continue}
  assert.ok(p.ok,'schema: '+JSON.stringify(input));
  assert.deepEqual([p.pages,p.cost,p.centerDistance2,+p.rotated,p.offsetX,p.offsetY],x.rank,JSON.stringify(input));
  assert.deepEqual([p.cols,p.rows,p.centerCost,p.pw,p.ph],[x.cols,x.rows,x.center,x.pw,x.ph]);
  for(const [u,n,off,seams,len] of [[p.usableW,p.cols,p.offsetX,p.seamsX,w],[p.usableH,p.rows,p.offsetY,p.seamsY,h]]){
    assert.equal(seams.length,n-1);assert.equal(off>=0,true);assert.ok(u+(n-1)*(u-overlap)-off>=len);
    seams.forEach((v,i)=>assert.equal(v,(i+1)*(u-overlap)-off+overlap/2));
  }
  if(p.cost<p.centerCost)strict++;if(p.rotated)rotated++;if(overlap%2)odd++;
}
assert.ok(strict>0&&rotated>0&&odd>0);
const real={w:350,h:150,pw:210,ph:297,margin:10,overlap:10,rotate:false,boxes:[[170,40,10,10,7]]};
const out=call(real);
assert.deepEqual([out.centerCost,out.cost,out.seamsX],[7,0,[180]]);
for(const [field,value] of [['overlap',190],['margin',-1],['boxes',[[0,0,351,1,2]]],['rotate','yes'],['w',2.5],['pw',0]]){
  assert.equal(call({...real,[field]:value}).ok,false);
}
console.log('PASS 720 exhaustive comparisons; improved='+strict+' rotated='+rotated+' odd-overlap='+odd+'; six invalid requests rejected.');

// Search all grid sizes allowed by the cap, including grids with more
// than one extra row or column and offsets that would waste a whole tile.
// The production solver intentionally prunes those cases. This reference
// does not share its pruning, axis optimizer or interval arithmetic.
const {plan_with_budget,plan_with_clearance,clearance_limit}=require('../_build/js/release/build/preview/preview.js');
function budgetOracle(r,pad,extra){
  const options=(r.rotate?[false,true]:[false]).map(rotated=>{
    const [pw,ph]=rotated?[r.ph,r.pw]:[r.pw,r.ph];
    const u=pw-2*r.margin,v=ph-2*r.margin,sx=u-r.overlap,sy=v-r.overlap;
    let cols=1,rows=1;
    while(u+(cols-1)*sx<r.w)cols++;
    while(v+(rows-1)*sy<r.h)rows++;
    return {rotated,pw,ph,u,v,sx,sy,cols,rows};
  });
  const minimum=Math.min(...options.map(t=>t.cols*t.rows));
  const cap=Math.min(400,minimum+extra);
  let best=null;
  for(const t of options){
    const {u,v,sx,sy,rotated,pw,ph}=t;
    for(let c=t.cols;c*t.rows<=cap;c++)for(let n=t.rows;c*n<=cap;n++){
      const slackX=u+(c-1)*sx-r.w,slackY=v+(n-1)*sy-r.h;
      const score=(dx,dy)=>{
        let hits=0;
        for(const [x,y,w,h,weight] of r.boxes){
          for(let col=1;col<c;col++){
            const cut=col*sx+r.overlap/2-dx;
            if(cut>Math.max(x-pad,0)&&cut<Math.min(x+w+pad,r.w))hits+=weight;
          }
          for(let row=1;row<n;row++){
            const cut=row*sy+r.overlap/2-dy;
            if(cut>Math.max(y-pad,0)&&cut<Math.min(y+h+pad,r.h))hits+=weight;
          }
        }
        return hits;
      };
      for(let dx=0;dx<=slackX;dx++)for(let dy=0;dy<=slackY;dy++){
        const rank=[score(dx,dy),c*n,Math.abs(2*dx-slackX)+Math.abs(2*dy-slackY),+rotated,dx,dy,c];
        if(best){
          const i=rank.findIndex((v,i)=>v!==best.rank[i]);
          if(i<0||rank[i]>best.rank[i])continue;
        }
        best={rank,rows:n,pw,ph,slackX,slackY,center:score(Math.floor(slackX/2),Math.floor(slackY/2))};
      }
    }
  }
  return best;
}
// Solve all the integer clearances using the independent offset and grid
// enumerator. The first failure must bound a prefix, including empty/full.
function checkLimit(req,extra) {
  const raw=JSON.stringify(req);
  const got=JSON.parse(clearance_limit(raw,extra));
  const expected={ok:true,limitMm:-1,pages:null,nextCost:null};
  for(let mm=0;mm<=50;mm++){
    const solved=budgetOracle(req,mm,extra);
    if(!solved){assert.equal(got.error,'PAGES');return}
    const [cost,pages]=solved.rank;
    if(cost===0){
      assert.equal(expected.nextCost,null);
      expected.limitMm=mm;expected.pages=pages;
    }else if(expected.nextCost===null)expected.nextCost=cost;
  }
  assert.deepEqual(got,expected,JSON.stringify({req,extra}));
}
let used=0,twoAxes=0,changedOrientation=0;
for(let i=0;i<480;i++){
  const w=4+rand(21),h=4+rand(19),pw=5+rand(8),ph=5+rand(8),margin=rand(2);
  const overlap=rand(Math.min(4,Math.min(pw,ph)-2*margin));
  const boxes=Array.from({length:1+rand(4)},()=>{
    const x=rand(w),y=rand(h);
    return [x,y,1+rand(Math.min(5,w-x)),1+rand(Math.min(5,h-y)),1+rand(10)];
  });
  const req=i%40===0
    ?{w:20,h:20,pw:10,ph:10,margin:0,overlap:0,rotate:false,boxes:[[9,9,2,2,8]]}
    :{w,h,pw,ph,margin,overlap,rotate:i%3!==0,boxes};
  const pad=rand(4),extra=i%7,raw=JSON.stringify(req);
  const expected=budgetOracle(req,pad,extra);
  if(i%5===0)checkLimit(req,extra);
  const actual=JSON.parse(plan_with_budget(raw,pad,extra));
  const baseline=JSON.parse(plan_with_clearance(raw,pad));
  if(!expected){assert.equal(actual.error,'PAGES');continue}
  assert.ok(actual.ok&&baseline.ok);
  const {cost,pages,centerDistance2,rotated,offsetX,offsetY,cols,rows,pw:aw,ph:ah,slackX,slackY,centerCost}=actual;
  assert.deepEqual([cost,pages,centerDistance2,+rotated,offsetX,offsetY,cols],expected.rank,JSON.stringify({req,pad,extra}));
  assert.deepEqual([rows,aw,ah,slackX,slackY,centerCost],[expected.rows,expected.pw,expected.ph,expected.slackX,expected.slackY,expected.center]);
  assert.ok(pages<=Math.min(400,baseline.pages+extra)&&cost<=baseline.cost);
  if(pages>baseline.pages){
    used++;
    assert.ok(cost<baseline.cost);
    if(baseline.rotated!==rotated)changedOrientation++;
    if(cols>baseline.cols&&rows>baseline.rows)twoAxes++;
  }else assert.deepEqual(actual,baseline);
  for(const [n,off,slack,step] of [[cols,offsetX,slackX,actual.usableW-req.overlap],[rows,offsetY,slackY,actual.usableH-req.overlap]]){
    if(n>1)assert.ok(off<step&&slack-off<step);
  }
}
assert.ok(used>0&&changedOrientation>0&&twoAxes>0);
for(const invalid of [-1,21,0.01,'3',null,false,NaN,Infinity,undefined]){
  assert.deepEqual(JSON.parse(plan_with_budget(JSON.stringify(real),0,invalid)),{ok:false,error:'BUDGET'});
  assert.deepEqual(JSON.parse(clearance_limit(JSON.stringify(real),invalid)),{ok:false,error:'BUDGET'});
}
console.log('PASS: 96 clearance limits compared with independent grid and offset enumeration across 0..50 mm.');
console.log('PASS 480 exhaustive budget comparisons; more sheets='+used+' changed orientation='+changedOrientation+' both counts increased='+twoAxes+'; nine invalid budgets rejected.');
