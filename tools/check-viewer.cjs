'use strict';
// Execute the actual inline script in a minimal DOM. No printing or browser automation.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.resolve(__dirname,'../_build/MoonSeam.html'),'utf8');
const source=html.split('<script>')[1].split('</script>')[0];
const make=()=>({style:{},setAttribute(k,v){this[k]=v},replaceChildren(...items){this.children=items;this.innerHTML=''},insertRow(){return {insertCell(){return {}}}},get valueAsNumber(){return Number(this.value)},children:[]});
const elem={};for(const m of html.matchAll(/\bid="([^"]+)"/g))elem[m[1]]=make();
const local={sheet:'210,297',dir:'auto',w:480,h:330,margin:10,overlap:10,pad:0,budget:0,boxes:'215 43 50 50 8\n36 153 126 24 5'};
for(const [key,v] of Object.entries(local))elem[key].value=v;
const ctx={document:{getElementById:id=>elem[id],createElement:make},window:{print(){}},console};
let csv='',download='';
ctx.Blob=class {constructor(data){csv=data[0]}};
ctx.URL={createObjectURL(){return 'blob:synthetic'},revokeObjectURL(){}};
ctx.setTimeout=fn=>fn();
ctx.document.createElement=t=>t==='a'?{click(){download=this.download}}:make();
vm.runInNewContext(source,ctx,{timeout:3000});
assert.equal(elem.cost.textContent,0);
assert.equal(elem.xy.textContent,'7 , 8');
elem.center.onclick();
assert.equal(elem.cost.textContent,13);
assert.match(elem.trade.textContent,/当前居中 4 张横向，13 分.*最少用纸 4 张横向，0 分.*多 13 分/);
assert.equal(elem.xy.textContent,'32 , 20');
elem.opt.onclick();
elem.print.onclick();
assert.equal((elem.prints.innerHTML.match(/width="297mm" height="210mm"/g)||[]).length,4);
assert.equal((elem.prints.innerHTML.match(/HIGHLAND/g)||[]).length,4);
assert.ok(elem.prints.innerHTML.includes('viewBox="-7 -8 277 190"'));
assert.ok(elem.prints.innerHTML.includes('viewBox="260 172 277 190"'));
assert.doesNotMatch(elem.prints.innerHTML,/newbox|#b62810|#087b51/);
elem.ruler.onclick();
assert.match(elem.prints.innerHTML,/h50 /);
assert.match(elem.prints.innerHTML,/M25 35v50 /);
assert.match(html,/#prints>svg\{display:block;break-after:page/);
elem.findLimit.onclick();
assert.match(elem.limitText.textContent,/7 mm（4 张）.*再加 1 mm 至少 8 分/);
assert.match(html,/id="budget"[^>]*max="20"[^>]*value="0"/);
elem.trial.onclick();
assert.equal(elem.applyLimit.hidden,true);
elem.findLimit.onclick();
assert.match(elem.limitText.textContent,/7 mm（4 张）.*23 mm（6 张）.*至少 5 分/);
elem.applyLimit.onclick();
assert.equal(elem.pad.value,23);
assert.equal(elem.cost.textContent,0);
assert.match(elem.cuts.textContent,/185、365.*200/);
elem.trial.onclick();
assert.equal(elem.pad.value,8);
assert.equal(elem.budget.value,2);
assert.equal(elem.cost.textContent,0);
assert.equal(elem.xy.textContent,'15 , 87');
assert.equal(elem.layout.textContent,'3 × 2 · 竖向');
assert.match(elem.trade.textContent,/4 张横向，8 分.*6 张竖向，0 分.*多用 2 张/);
assert.match(elem.cuts.textContent,/170、350.*185/);
assert.equal(elem.hits.textContent,'');
assert.doesNotMatch(elem.poster.innerHTML,/#b62810/);
elem.print.onclick();
assert.equal((elem.prints.innerHTML.match(/width="210mm" height="297mm"/g)||[]).length,6);
assert.ok(elem.prints.innerHTML.includes('viewBox="-15 -87 190 277"'));
assert.ok(elem.prints.innerHTML.includes('viewBox="345 180 190 277"'));
assert.match(elem.prints.innerHTML,/R2 C3 \/ 6 of 6/);
assert.doesNotMatch(elem.prints.innerHTML,/newbox|#b62810|#087b51/);
elem.csv.onclick();
assert.equal(download,'MoonSeam-opt.csv');
assert.equal(csv.split('\r\n').length,7);
assert.match(csv,/6,2,3,345,180,190,277,10,210,297$/);
elem.center.onclick();
assert.equal(elem.cost.textContent,10);
assert.match(elem.trade.textContent,/当前居中 6 张竖向，10 分.*最少用纸 4 张横向，8 分.*多用 2 张，多 2 分.*优化参考 6 张竖向，0 分.*仅「优化拼缝」保证加纸时降分/);
assert.doesNotMatch(elem.trade.textContent,/少 8 分/);
assert.match(elem.hits.textContent,/第 2 框.*权重 5.*计 10 分/);
elem.minimum.onclick();
assert.equal(elem.cost.textContent,8);
assert.match(elem.trade.textContent,/当前最少用纸 4 张横向，8 分.*优化参考 6 张竖向，0 分/);
assert.match(elem.hits.textContent,/第 1 框.*权重 8.*竖缝 1 道.*计 8 分/);
assert.match(elem.poster.innerHTML,/#b62810/);
assert.match(elem.cuts.textContent,/240.*185/);
elem.csv.onclick();
assert.equal(download,'MoonSeam-minimum.csv');
assert.equal(csv.split('\r\n').length,5);
elem.print.onclick();
assert.equal((elem.prints.innerHTML.match(/width="297mm" height="210mm"/g)||[]).length,4);
elem.opt.onclick();
elem.budget.value=1;elem.budget.oninput();
assert.equal(elem.cost.textContent,8);
assert.match(elem.trade.textContent,/保留原张数.*5 张/);

// Work back from the synthetic poster's two A4 grids. Use the displayed
// offset and a 10 mm overlap, independently of the planner's tile array.
// Each crop must put the same artwork coordinate under both trim marks.
function checkExports(svg, data, cols) {
  const [pw,ph] = cols===2 ? [297,210] : [210,297];
  const w=pw-20, h=ph-20, dx=w-10, dy=h-10;
  const [ox,oy]=elem.xy.textContent.split(',').map(Number);
  assert(ox>=0 && ox+480<=w+(cols-1)*dx && oy>=0 && oy+330<=h+dy);
  const rows=data.trim().split(/\r?\n/).slice(1);
  const pages=svg.split('<svg xmlns=').slice(1);
  assert.equal(rows.length,2*cols);
  assert.equal(pages.length,rows.length);
  for (const [i,page] of pages.entries()) {
    const col=i%cols, row=Math.floor(i/cols), x=col*dx-ox, y=row*dy-oy;
    assert.deepEqual(rows[i].split(',').map(Number),
      [i+1,row+1,col+1,x,y,w,h,10,pw,ph],'CSV grid');
    assert(page.includes('width="'+pw+'mm" height="'+ph+'mm" viewBox="0 0 '+pw+' '+ph+'"'));
    assert(page.includes('<svg x="10" y="10" width="'+w+'" height="'+h+
      '" viewBox="'+[x,y,w,h].join(' ')+'" overflow="hidden">'),'SVG crop');
    // The 5 mm half-overlap puts the left and top marks 15 mm
    // from the paper edge, and the opposite marks 15 mm inwards.
    const expected=[];
    for (const z of [col>0 && 15, col+1<cols && pw-15]) {
      if (z) expected.push('M'+z+' '+(ph-10)+'v3','M'+z+' 10v-3');
    }
    const z=row===0 ? ph-15 : 15;
    expected.push('M10 '+z+'h-3','M'+(pw-10)+' '+z+'h3');
    const marks=page.match(/<path d="([^"]+)" stroke="#333"/)[1].split(/ (?=M)/);
    assert.deepEqual(marks.sort(),expected.sort(),'trim marks');
  }
}

// On four sheets the sun and title become unavoidable at 8 and 9 mm.
// On six sheets the first vertical join can clear the title through 23 mm.
let pagesChecked=0;
for (let pad=0;pad<=50;pad++) {
  for (const [extra,mode] of [[0,'opt'],[1,'opt'],[2,'opt'],[2,'minimum'],[2,'center']]) {
    elem.pad.value=pad; elem.budget.value=extra; elem[mode].onclick();
    const six=extra===2 && mode!=='minimum' && pad>=8;
    if (mode!=='center') {
      const fourCost=pad<8 ? 0 : pad===8 ? 8 : 13;
      const sixCost=pad<=23 ? 0 : 5;
      assert.equal(elem.cost.textContent,six ? sixCost : fourCost);
    }
    csv=''; elem.csv.onclick(); elem.print.onclick();
    const svg=elem.prints.innerHTML;
    checkExports(svg,csv,six ? 3 : 2);
    pagesChecked+=six ? 6 : 4;
    if (pad===8 && extra===2 && mode==='opt') {
      // Each 1 mm perturbation is made in memory on its own copy.
      assert.throws(()=>checkExports(svg.replace('viewBox="-15 -87','viewBox="-14 -87'),csv,3),/SVG crop/);
      assert.throws(()=>checkExports(svg.replace('M195 287v3','M194 287v3'),csv,3),/trim marks/);
      assert.throws(()=>checkExports(svg,csv.replace('2,1,2,165,-87','2,1,2,166,-87'),3),/CSV grid/);
    }
  }
}
assert.equal(pagesChecked,1192);
console.log('PASS: 255 views, 1192 SVG pages and matching CSV grids, three 1 mm errors detected.');
elem.pad.value=8; elem.budget.value=1; elem.opt.onclick();

for(const invalid of [-1,1.25,21,NaN]){
  elem.budget.value=invalid;elem.budget.oninput();
  assert.ok(elem.print.disabled&&elem.csv.disabled&&elem.ruler.disabled);
  assert.match(elem.warn.textContent,/加纸限额/);
  assert.equal(elem.cuts.textContent,'—');
  assert.equal(elem.prints.innerHTML,'');
}
elem.budget.value=20;elem.pad.value=0;elem.budget.oninput();
assert.equal(elem.layout.textContent,'2 × 2 · 横向');
assert.equal(elem.cost.textContent,0);
elem.budget.value=0;
elem.pad.value=3;
elem.pad.oninput();
assert.equal(elem.cost.textContent,0);
assert.notEqual(elem.xy.textContent,'7 , 8');
elem.pad.value=50;elem.pad.oninput();assert.ok(elem.cost.textContent>0);
elem.pad.value=-1;elem.pad.oninput();assert.ok(elem.print.disabled);
elem.pad.value=0;elem.clear.onclick();assert.equal(elem.xy.textContent,'32 , 20');
elem.boxes.value='490 0 1 2 1';elem.boxes.oninput();assert.ok(elem.print.disabled&&elem.csv.disabled);
// A 160 mm overlap on a 190 mm printable edge puts several distant
// seams inside one crop. Check the actual marks on all four sheets.
for(const verticalCuts of [true,false]){
  elem.dir.value=verticalCuts?'fixed':'swap';
  elem.w.value=verticalCuts?270:150;
  elem.h.value=verticalCuts?150:270;
  elem.overlap.value=160;elem.boxes.value='';elem.opt.onclick();
  assert.equal(elem.layout.textContent,verticalCuts?'4 × 1 · 竖向':'1 × 4 · 横向');
  elem.print.onclick();
  const paths=[...elem.prints.innerHTML.matchAll(/<path d="([^"]+)" stroke="#333" stroke-width=".2"/g)].map(m=>m[1]);
  const marks=[[120],[90,120],[90,120],[90]];
  const expected=marks.map(row=>row.map(z=>verticalCuts?'M'+z+' 287v3 M'+z+' 10v-3':'M10 '+z+'h-3 M287 '+z+'h3').join(' '));
  assert.deepEqual(paths,expected);
}
assert.match(html,/International Digital Economy Academy/);
elem.proof.onclick();
assert.equal(elem.layout.textContent,'2 × 1 · 竖向');
assert.equal(elem.xy.textContent,'0 , 25');
assert.match(elem.cuts.textContent,/185/);
assert.equal(elem.cost.textContent,0);
elem.center.onclick();
assert.equal(elem.cost.textContent,7);
assert.match(elem.cuts.textContent,/175/);
elem.findLimit.onclick();
assert.match(elem.limitText.textContent,/5 mm（2 张）.*至少 7 分/);
elem.applyLimit.onclick();
assert.equal(elem.cost.textContent,0);
elem.print.onclick();
assert.equal((elem.prints.innerHTML.match(/<svg xmlns=/g)||[]).length,2);
assert.match(elem.prints.innerHTML,/viewBox="0 -25 190 277"/);
assert.match(elem.prints.innerHTML,/viewBox="180 -25 190 277"/);
assert.match(elem.prints.innerHTML,/M195 287v3 M195 10v-3/);
assert.match(elem.prints.innerHTML,/M15 287v3 M15 10v-3/);
assert.equal((elem.prints.innerHTML.match(/cx="185" cy="24" r="4"/g)||[]).length,2);
elem.pad.value=6;elem.pad.oninput();
assert.equal(elem.cost.textContent,7);
assert.equal(elem.applyLimit.hidden,true);
elem.boxes.value='0 0 350 227 7';elem.boxes.oninput();elem.findLimit.onclick();
assert.match(elem.limitText.textContent,/0 mm 也会穿框/);
assert.equal(elem.applyLimit.hidden,true);
elem.boxes.value='0 0 1 1 1';elem.boxes.oninput();elem.findLimit.onclick();
assert.match(elem.limitText.textContent,/上限 50 mm/);
elem.clear.onclick();
assert.ok(elem.findLimit.disabled&&elem.applyLimit.hidden);
console.log('PASS: clearance limits, re-planning, empty and full ranges, two-page registration chart.');
console.log('PASS: baseline, budgeted and centered costs, crossing labels, four/six print crops and CSV, adjacent trim marks on both axes, 50 mm calibration, validation and reset.');

// Protect the distinction between a missing X, an explicit zero and a
// crossing at X=170. Always start with live sheets and a saved limit.
function edit(key,value){elem[key].value=value;elem[key].oninput()}
function invalid(message){
  assert.match(elem.warn.textContent,message);
  assert.equal(elem.cost.textContent,'—');
  assert.equal(elem.poster.innerHTML,'');
  assert.equal(elem.coords.children.length,0);
  assert.equal(elem.prints.innerHTML,'');
  assert.equal(elem.limitText.textContent,'');
  assert.ok(elem.applyLimit.hidden);
  for(const key of ['csv','print','ruler','findLimit'])assert.ok(elem[key].disabled,key);
  csv='';elem.csv.onclick();ctx.window.onbeforeprint();
  assert.equal(csv,'');
  assert.equal(elem.prints.innerHTML,'');
}
const crossing='170 106 10 15 7';
elem.proof.onclick();
edit('pad',6);
for(const line of [',106,10,15,7','，106，10，15，7','\t106\t10\t15\t7',
  '170, ,106,10,15,7','170\t\t106\t10\t15\t7','170,106,10,15,7,',
  '170 106 10 15','1e-900 106 10 15 7','0xAA 106 10 15 7',
  '170.000000000000001 106 10 15 7','2147483648 106 10 15 7']){
  edit('boxes',crossing);
  assert.equal(elem.cost.textContent,7);
  elem.findLimit.onclick();assert.equal(elem.applyLimit.hidden,false);
  elem.print.onclick();assert.ok(elem.prints.innerHTML);
  edit('boxes',crossing+'\n\n'+line);
  invalid(/保护框第 3 行/);
  assert.equal(elem.boxes['aria-invalid'],'true');
  elem.undo.onclick();
  assert.equal(elem.cost.textContent,7);
  assert.equal(elem.boxes['aria-invalid'],'false');
}
for(const sep of [' ','  ','\t',' , ','，']){
  edit('boxes',['0',106,10,15,7].join(sep));
  assert.equal(elem.cost.textContent,0);
  assert.ok(!elem.csv.disabled&&!elem.print.disabled);
  edit('boxes',[170,106,10,15,7].join(sep));
  assert.equal(elem.cost.textContent,7);
}
edit('boxes','\t106\t10\t15\t7\n'+crossing);
elem.undo.onclick();invalid(/第 1 行.*X.*为空/);
for(const [key,value] of [['pad','1e-900'],['budget','2.0000000000000001'],
  ['w','350.00000000000001'],['h',''],['margin','1e-900'],['overlap','0.0']]){
  elem.proof.onclick();edit(key,value);invalid(/.+/);
}
// A ruler must keep its physical length even if a restored value differs
// from the chart's nominal size. Never output a stretched chart.
for(const [key,value] of [['w',385],['h',250]]){
  elem.proof.onclick();assert.ok(elem.w.readOnly&&elem.h.readOnly);
  edit(key,value);invalid(/350 × 227 mm/);
}
elem.proof.onclick();
edit('overlap',12);
elem.print.onclick();
assert.match(elem.prints.innerHTML,/12 mm overlap/);
assert.doesNotMatch(elem.prints.innerHTML,/scale\(|Two A4 sheets/);
for(const x of [24,265]){
  assert.ok(elem.prints.innerHTML.includes('x1="'+x+'" y1="55" x2="'+(x+50)+'" y2="55"'));
  assert.ok(elem.prints.innerHTML.includes('x1="'+x+'" y1="55" x2="'+x+'" y2="105"'));
}
console.log('PASS: missing versus zero, row diagnostics, pending print and CSV reset, integer controls and unscaled chart.');
