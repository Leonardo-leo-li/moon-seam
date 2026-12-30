const model = makeComparison(engine);
const el = id => document.getElementById(id);
const titles = ['最少用纸','同网格居中','优化拼缝'];
function panel(p,i){
  const segments=[];
  const box=p.boxes.map(b=>{
    const hot=b.score!==0, color=hot?'#ac260b':'#005f43';
    b.vx.forEach(x=>segments.push([x,b.t,x,b.b]));
    b.hy.forEach(y=>segments.push([b.l,y,b.r,y]));
    return '<rect x="'+b.l+'" y="'+b.t+'" width="'+(b.r-b.l)+'" height="'+(b.b-b.t)+'" stroke="'+color+'" stroke-width="2.3" fill="'+(hot?'#fe604c':'#16e48a')+'" fill-opacity=".15"/>';
  }).join('');
  const seam=(x,y,X,Y)=>'<path d="M'+x+','+y+' L'+X+','+Y+'" stroke="#142d33" stroke-width="3.8"/><path d="M'+x+','+y+' L'+X+','+Y+'" stroke="#fff" stroke-width="2.2" stroke-dasharray="7 5"/>';
  const marks=segments.map(([x,y,X,Y])=>'<path d="M'+x+','+y+' L'+X+','+Y+'" stroke="#a61601" stroke-width="4" /><path d="M'+x+','+y+' L'+X+','+Y+'" stroke="#ffce9f" stroke-width="2" stroke-dasharray="5 4"/>').join('');
  const cuts=p.xs.map(x=>seam(x,0,x,330)).join('')+p.ys.map(y=>seam(0,y,480,y)).join('');
  const status=p.boxes.map((b,k)=>b.score?(k?'标题':'太阳')+' '+(b.vx.length+b.hy.length)+' 次 × '+b.weight:'').filter(Boolean).join(' ＋ ')||'两处保护框都避开了';
  const head=titles[i]+' · '+p.pages+' 张';
  return '<article class="plan"><div class="pair"><div><h2>'+head+'</h2><p class="size">A4 '+(p.pw>p.ph?'横向':'竖向')+'　'+p.cols+' 列 × '+p.rows+' 行</p></div><span class="points '+(p.score?'':'ok')+'"><strong>'+p.score+'</strong> 分</span></div><svg viewBox="0 0 480 330" role="img" aria-label="'+head+'，'+p.score+' 分，'+status+'">'+art+box+cuts+marks+'</svg><div class="caption"><b>'+status+'</b><small>竖缝 '+p.xs.join(' / ')+'　横缝 '+p.ys.join(' / ')+' mm</small></div></article>';
}

function change(pad, extra) {
  el('pad').value = pad;
  el('extra').value = extra;
  render();
}

function render() {
  const p = +el('pad').value, b = +el('extra').value;
  const states = model.compare(p, b), [first, center, last] = states;
  const max = model.limit(b).limitMm;
  el('openPlanner').href = 'planner.html' + presetLink(p, b);
  el('padOut').textContent = p + ' mm';
  el('budgetOut').textContent = b + ' 张';
  document.querySelectorAll('[data-step]').forEach(a => {
    const x = el(a.dataset.for);
    a.disabled = +a.dataset.step < 0 ? x.value === x.min : x.value === x.max;
  });
  document.querySelectorAll('[data-pair]').forEach(a =>
    a.setAttribute('aria-pressed', String(a.dataset.pair === p + ',' + b)));
  el('cards').innerHTML = states.map(panel).join('');

  let title = '同用 ' + last.pages + ' 张纸，' + (center.score > last.score
    ? '移动拼缝让代价从 ' + center.score + ' 降到 ' + last.score + ' 分。'
    : '居中已达到最低代价 ' + last.score + ' 分。');
  let note = last.pages > first.pages
    ? '比最少用纸多 ' + (last.pages - first.pages) + ' 张，少 ' + (first.score - last.score) + ' 分。'
    : '无需额外加纸。';
  if (p >= 27) {
    title = '至少要穿过一个保护框，当前最低代价 ' + last.score + ' 分。';
    note = b >= 4 ? '即使最多用 ' + (4 + b) + ' 张，6 张也已取得最低分。'
      : '向下查看 283 mm 保护范围的几何解释。';
  }
  if (p === 7) note = '最少用纸时，竖缝与太阳保护框的右边缘恰好相切。';
  if (p === 8 && b >= 2) note = '居中时两道拼缝都切到标题。移至 X = 170、350 和 Y = 185 mm 后，刚好贴边。';
  if (p >= 8 && b < 2) note = '5 张纸拼不出新的完整网格。可把加纸上限调到 2 张。';
  if (p >= 24 && p <= 26 && b >= 2 && b < 4) note = '6 张纸的最优方案仍穿过标题。把加纸上限调到 4 张再试。';
  if (p === 26 && b >= 4) note = '竖缝 X = 189 mm 贴在太阳保护框的左边缘。再加 1 mm 看看。';
  el('answer').textContent = title;
  el('explain').textContent = note + ' 当前限额下，零穿越最多留 ' + max + ' mm。';
  el('limit').textContent = (p === max ? '再加 1 mm → ' + (p + 1) : '采用零穿越上限 → ' + max) + ' mm';
  el('limit').onclick = () => change(p === max ? p + 1 : max, b);
}

for (const key of ['pad', 'extra']) el(key).oninput = render;
document.querySelectorAll('[data-pair]').forEach(a => {
  a.onclick = () => {
    change(...a.dataset.pair.split(',').map(Number));
    if (a.closest('.why')) el('cards').scrollIntoView({ block: 'start' });
  };
});
document.querySelectorAll('[data-step]').forEach(a => {
  a.onclick = () => {
    const x = el(a.dataset.for);
    x.value = +x.value + (+a.dataset.step);
    render();
  };
});
el('reset').onclick = () => change(8, 2);
const start = readPreset(location.hash);
if (start) change(start.pad, start.extra);
else render();
