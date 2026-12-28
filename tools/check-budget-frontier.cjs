// Independent full-size geometry check of the page budget frontier.
// Check the physical sheet footprint as well as the optimum, using only
// coordinates returned by the public JS entry point.
'use strict';
const assert = require('node:assert/strict');
const engine = require('../_build/js/release/build/preview/preview.js');
const req = {w:480,h:330,pw:210,ph:297,margin:10,overlap:10,rotate:true,
             boxes:[[215,43,50,50,8],[36,153,126,24,5]]};
function geometry(r, p, clearance) {
  assert.equal(p.ok,true);
  assert.equal(p.cols*p.rows,p.pages);
  assert.deepEqual([p.pw,p.ph],p.rotated?[r.ph,r.pw]:[r.pw,r.ph]);
  let sum = 0;
  function check(length,paper,n,offset,seams,axis) {
    const size = paper-2*r.margin, stride = size-r.overlap;
    const start = i => i*stride-offset;
    assert(start(0)<=0 && start(n-1)+size>=length);
    if(n>1) assert(start(1)>0 && start(n-2)+size<length);
    assert.equal(seams.length,n-1);
    for(let i=1;i<n;i++) {
      const seam = (start(i-1)+size+start(i))/2;
      assert.equal(seams[i-1],seam);
      for(const b of r.boxes)
        if(seam > Math.max(0,b[axis]-clearance) &&
           seam < Math.min(length,b[axis]+b[axis+2]+clearance)) sum+=b[4];
    }
  }
  check(r.w,p.pw,p.cols,p.offsetX,p.seamsX,0);
  check(r.h,p.ph,p.rows,p.offsetY,p.seamsY,1);
  assert.equal(p.cost,sum);
}
for(const clearance of [0,3,8,20,50]) {
  let previous;
  for(let budget=0;budget<=20;budget++) {
    const text=JSON.stringify(req);
    const p=JSON.parse(engine.plan_with_budget(text,clearance,budget));
    geometry(req,p,clearance);
    if(!budget) {
      assert.deepEqual(p,JSON.parse(engine.plan_with_clearance(text,clearance)));
      assert.equal(p.pages,4);
      if(clearance===8) assert.equal(p.cost,8);
    } else {
      assert(p.cost<=previous.cost && p.pages<=4+budget);
      if(p.cost===previous.cost) assert.equal(p.pages,previous.pages);
    }
    if(!previous||p.cost!==previous.cost)
      console.log('Clearance',clearance,'mm, extra allowance',budget,'=>',p.pages,'sheets, cost',p.cost);
    previous=p;
  }
}
console.log('Verified physical coverage, seams and costs for 105 plans.');
