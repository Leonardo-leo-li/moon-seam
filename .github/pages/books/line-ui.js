// The site builder supplies engine, scene(), pages, summary and page-level counts.
const $ = id => document.getElementById(id);
const id3 = id => String(id).padStart(3,'0');
const number = value => value.toLocaleString('en-US');
const cases = [...document.querySelectorAll('[data-example]')];
const pageById = new Map(pages.map(p=>[p.id,p]));
const option = (n,label) => '<option value="'+n+'">'+label+'</option>';
const diff = (n,label,unit) => label+(n===0 ? '不变' : (n>0?'增加 ':'减少 ')+Math.abs(n)+' '+unit);
let page, chosen, before, after, side=1;

function plot(q, add) {
  const {w,h,boxes} = q.req;
  const title = '书页 '+id3(page.id)+(add?' 加框后':' 加框前')+'，共 '+q.hits+' 次行框穿越';
  const rect = (x,y,width,height,style) =>
    '<rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'" '+style+'/>';
  const dot = (x,y) => '<circle cx="'+x+'" cy="'+y+'" r="'+Math.max(w,h)*.005+
    '" fill="#b33320" stroke="white" stroke-width="1.4"/>';
  let svg = '<svg role="img" aria-label="'+title+'" viewBox="0 0 '+w+' '+h+
    '" width="'+w+'" height="'+h+'" xmlns="http://www.w3.org/2000/svg">';
  for (const [x,y,bw,bh] of boxes.slice(0,page.regions.length)) {
    svg += rect(x,y,bw,bh,'stroke="#126857" stroke-width="2.7" fill="#e8f1ed" fill-opacity=".6"');
  }
  let marks = '', selected = '';
  page.lines.forEach(([x,y,u,v],j)=>{
    const X=x*w/page.W, Y=y*h/page.H, U=u*w/page.W, V=v*h/page.H;
    const active = chosen===j+1;
    const style = active ? 'fill="#ffd16b" stroke="#8b5a03" stroke-width="3"' :
      'fill="#bacdc8" stroke="#fff" stroke-width="1.3"';
    const row = rect(X,Y,U-X,V-Y,'class="row" data-line="'+(j+1)+'" '+style);
    if (active) selected=row;
    else svg+=row;
    for (const sx of q.xs) if (x*w<sx*page.W && sx*page.W<u*w) marks+=dot(sx,(Y+V)/2);
    for (const sy of q.ys) if (y*h<sy*page.H && sy*page.H<v*h) marks+=dot((X+U)/2,sy);
  });
  svg += selected+'<g pointer-events="none">';
  if (add) {
    const [x,y,bw,bh]=boxes.at(-1);
    svg += rect(x,y,bw,bh,'stroke="#704409" stroke-width="3.5" fill="none"');
  }
  svg += '<g stroke="#c63d22" stroke-width="2.6">';
  for (const x of q.xs) svg+='<path d="M'+x+',0V'+h+'" />';
  for (const y of q.ys) svg+='<path d="M0,'+y+'H'+w+'" />';
  return svg+'</g>'+marks+'</g></svg>';
}

function panel(q, add) {
  const title = add ? '加入第 '+chosen+' 个行框' : '只保护原区域';
  const sheet = q.plan.cols+' 列 × '+q.plan.rows+' 行 · A4 '+(q.plan.rotated?'横向':'竖向');
  const stats = [['穿越次数',q.hits],['受影响行',q.affected],['用纸张数',q.plan.pages],['原区域代价',q.region]];
  const values = stats.map(([name,value],k)=>{
    const cls = k || !add || q.hits===before.hits ? '' : q.hits>before.hits?'up':'down';
    return '<div><span>'+name+'</span><strong class="'+cls+'">'+value+'</strong></div>';
  });
  const price = (add ? q.region+' + '+q.added+' = ' : '')+q.plan.cost;
  return '<h2>'+title+'<small>'+sheet+'</small></h2><figure class="board">'+plot(q,add)+
    '</figure><div class="figtitle">'+values.join('')+'</div><p class="tags">选中行被穿过 <b>'+
    q.perLine[chosen-1]+'</b> 次 · 求解代价 <b>'+price+'</b></p>';
}

function explain() {
  const index = chosen-1;
  const decrease = before.perLine.filter((v,i)=>v>after.perLine[i]).length;
  const increase = before.perLine.filter((v,i)=>v<after.perLine[i]).length;
  const extra = after.req.boxes.at(-1);
  const same = before.req.boxes.findIndex(box=>box.every((v,i)=>v===extra[i]));
  const words = [
    decrease || increase ? decrease+' 行的穿越次数减少，'+increase+' 行增加。':'每行的穿越次数都没变。',
    diff(after.plan.pages-before.plan.pages,'用纸','张')+'，'+diff(after.region-before.region,'原区域代价','分')+'。'
  ];
  if (same>=0) words.push('新增框取整后与第 '+(same+1)+' 个原区域重合，穿过该区域会多计 1 分。');
  if (after.added!==after.perLine[index]) {
    words.push('新增框向外取整并加了余量，穿过它计 '+after.added+' 分。原行框不加余量，实际穿越 '+after.perLine[index]+' 次。');
  }
  words.push('右图的代价包含新增框的 '+after.added+' 分，两图的总代价不能直接比较。');
  $('note').className='note'+(after.hits>before.hits?' warn':'');
  $('note').textContent=words.join(' ');
}

function showBoxes(n) {
  side=n;
  const q=side?after:before;
  $('boxes').value=q.req.boxes.map(r=>r.join(' ')).join('\n');
  for (const [i,id] of ['left','right'].entries()) {
    $(id).setAttribute('aria-pressed',String(n===i));
    $(id).className=n===i?'primary':'';
  }
  $('copied').textContent='';
  $('positions').textContent='X = '+(q.xs.join(', ')||'—')+' mm · Y = '+(q.ys.join(', ')||'—')+
    ' mm · '+q.plan.pages+' 张 · 代价 '+q.plan.cost;
}

function groupTable(key) {
  const data=Object.entries(summary), cols=['less','same','more','trials'];
  const cells=t=>cols.map(c=>'<td>'+number(t[c])+'</td>').join('');
  $('rows').innerHTML=data.map(([k,t])=>'<tr class="'+(key===k?'here':'')+'"><td>'+
    k.replace('-',' / ')+'</td>'+cells(t)+'</tr>').join('');
  const totals=Object.fromEntries(cols.map(c=>[c,data.reduce((n,[,t])=>n+t[c],0)]));
  $('total').innerHTML='<tr><td>全部</td>'+cells(totals)+'</tr>';
  const g=summary[key], t=counts[key][page.id];
  $('local').textContent='本页逐行尝试 '+page.lines.length+' 次。其中减少 '+t.less+
    ' 组，持平 '+t.same+' 组，增加 '+t.more+' 组。';
  $('group').textContent='当前设置下，'+g.pagesWithGain+' 页至少有一种选行能减少穿越，'+g.pagesWithHarm+
    ' 页至少有一种选行会增加穿越。两组中有 '+g.pagesWithBoth+' 页重合。';
}

function draw(i) {
  chosen=Math.max(1,Math.min(i,page.lines.length));
  $('pick').value=String(chosen);
  $('prev').disabled=chosen===1;
  $('next').disabled=chosen===page.lines.length;
  const key=$('setting').value;
  const [L,pad]=key.split('-').map(Number);
  before=scene(page,L,pad,0,engine);
  after=scene(page,L,pad,chosen,engine);
  $('before').innerHTML=panel(before,false);
  $('after').innerHTML=panel(after,true);
  $('headline').textContent=id3(page.id)+' · '+diff(after.hits-before.hits,'穿越','次')+
    '，'+diff(after.affected-before.affected,'受影响行数','行');
  explain();
  $('params').textContent='画布 '+before.req.w+' × '+before.req.h+' mm，A4，方向自动选择，四边留白 10 mm，'+
    '相邻重叠 10 mm，裁切余量 '+pad+' mm，最多加 2 张。行号按标注存储顺序排列。';
  showBoxes(side);
  groupTable(key);
  const hash='#'+key+'-'+id3(page.id);
  const link=hash+'-'+chosen;
  $('original').href='index.html'+hash;
  $('permalink').href=link;
  cases.forEach(btn=>btn.setAttribute('aria-pressed',String('#'+btn.dataset.example===link)));
  if (/^https?:$/.test(location.protocol) && location.hash!==link) history.replaceState(null,'',link);
}

function loadPage(id,i) {
  page=pageById.get(id);
  $('page').value=String(id);
  $('pick').innerHTML=page.lines.map((_,j)=>option(j+1,j+1)).join('');
  $('n').textContent='共 '+page.lines.length+' 行';
  draw(i);
}

function openCase(hash) {
  const m=/^#(594|841)-(0|3)-(\d{3})-([1-9]\d{0,2})$/.exec(hash);
  side=1;
  if (m && pageById.has(+m[3]) && +m[4]<=pageById.get(+m[3]).lines.length) {
    $('setting').value=m[1]+'-'+m[2];
    loadPage(+m[3],+m[4]);
  } else {
    $('setting').value='841-0';
    loadPage(45,5);
  }
}

$('page').innerHTML=pages.map(p=>option(p.id,id3(p.id))).join('');
$('page').onchange=()=>loadPage(+$('page').value,1);
$('setting').onchange=()=>draw(chosen);
$('pick').onchange=()=>draw(+$('pick').value);
$('prev').onclick=()=>draw(chosen-1);
$('next').onclick=()=>draw(chosen+1);
cases.forEach(btn=>btn.onclick=()=>openCase('#'+btn.dataset.example));
for (const id of ['before','after']) $(id).onclick=e=>{
  if (e.target.dataset.line) draw(+e.target.dataset.line);
};
$('left').onclick=()=>showBoxes(0);
$('right').onclick=()=>showBoxes(1);
$('copy').onclick=async()=>{
  const box=$('boxes'), value=box.value;
  try {
    await navigator.clipboard.writeText(value);
    if (box.value===value) $('copied').textContent='已复制';
  } catch {
    box.focus();
    box.select();
    $('copied').textContent='已选中，请用系统复制命令';
  }
};
window.onhashchange=()=>openCase(location.hash);
openCase(location.hash);

