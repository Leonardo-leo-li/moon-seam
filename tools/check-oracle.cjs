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
