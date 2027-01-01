'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');

// Exercise the actual embedded scripts without a network or a browser driver.
// Each rendered layout is compared to the independently checked table.
function checkLines(html,pages,csv) {
  assert.doesNotMatch(html,/@@[A-Z]+@@|<script[^>]*src=|<link[^>]*stylesheet|file:\/\/|localhost/i);
  for (const href of ['../index.html','../planner.html','trials.csv','line-stats.json',
    'line-credits.txt','https://creativecommons.org/licenses/by-sa/4.0/']) {
    assert.ok(html.includes('href="'+href+'"'));
  }
  const node = () => ({setAttribute(k,v){this[k]=v;}});
  const fields = Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],node()]));
  const buttons = [...html.matchAll(/data-example="([^"]+)"/g)].map(m=>({
    ...node(),dataset:{example:m[1]}
  }));
  const document = {
    getElementById:id=>fields[id],
    querySelectorAll:selector=>{assert.equal(selector,'[data-example]');return buttons;}
  };
  const location = {protocol:'https:',hash:''};
  const history = {replaceState(a,b,hash){location.hash=hash;}};
  const window = {};
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length,1);
  vm.runInNewContext(scripts[0][1],{document,location,history,window},{timeout:10000});
  const f=fields;
  assert.equal(f.page.innerHTML.match(/<option /g).length,336);
  assert.equal(location.hash,'#841-0-045-5');
  for (const bad of ['#841-0-038-1','#841-0-045-0','#841-0-045-31','#594-7-069-1','#841-0-045-1?']) {
    location.hash=bad;
    window.onhashchange();
    assert.equal(location.hash,'#841-0-045-5');
  }
  assert.equal(buttons.length,4);
  for (const button of buttons) {
    button.onclick();
    assert.equal(location.hash,'#'+button.dataset.example);
    assert.equal(button['aria-pressed'],'true');
  }
  assert.match(f.note.textContent,/余量.*计 1 分.*实际穿越 0 次/);
  buttons[2].onclick();
  assert.match(f.note.textContent,/第 5 个原区域重合/);
  assert.match(f.note.textContent,/1 行的穿越次数减少，34 行增加/);
  buttons[0].onclick();
  assert.match(f.note.textContent,/25 行的穿越次数减少，0 行增加/);
  assert.match(f.local.textContent,/30 次.*减少 28 组.*持平 2 组.*增加 0 组/);
  assert.match(f.total.innerHTML,/3,036.*41,235.*933.*45,204/);
  f.left.onclick();
  assert.equal(f.boxes.value.split('\n').length,3);
  assert.match(f.positions.textContent,/113, 293, 473.*16 张.*代价 4/);
  f.right.onclick();
  assert.ok(f.boxes.value.endsWith('37 142 381 25 1'));
  assert.match(f.positions.textContent,/158, 425.*15 张.*代价 6/);
  f.before.onclick({target:{dataset:{line:'1'}}});
  assert.equal(f.prev.disabled,true);
  f.next.onclick();
  assert.equal(f.pick.value,'2');
  f.prev.onclick();
  assert.equal(f.pick.value,'1');
  f.pick.value='30';
  f.pick.onchange();
  assert.equal(f.next.disabled,true);
  const entries=csv.trim().split('\n').slice(1);
  let start=0,checks=0;
  function compare(panel,hits,distinct,sheets,cost,line){
    const html=f[panel].innerHTML;
    const numbers=[...html.matchAll(/<strong class="[^"]*">(\d+)<\/strong>/g)].map(m=>m[1]);
    assert.deepEqual(numbers,[hits,distinct,sheets,cost]);
    assert.equal((html.match(/<circle /g)||[]).length,+hits);
    assert.ok(html.includes('选中行被穿过 <b>'+line+'</b>'));
  }
  for (const key of ['594-0','594-3','841-0','841-3']) {
    f.setting.value=key;
    f.setting.onchange();
    for (const p of pages) {
      f.page.value=String(p.id);
      f.page.onchange();
      // First and last annotated lines cover both bounds on every page.
      for (const i of new Set([1,p.lines.length])) {
        f.pick.value=String(i);
        f.pick.onchange();
        const values=entries[start+i-1].split(',');
        const [id,l,pad,line,box,a,b,c,d,,score,h,k,u,v,x,y]=values;
        const hash='#'+key+'-'+id.padStart(3,'0');
        assert.equal(l+'-'+pad,key);
        assert.equal(id,String(p.id));
        assert.equal(line,String(i));
        assert.equal(f.original.href,'index.html'+hash);
        assert.equal(location.hash,hash+'-'+i);
        assert.equal(f.permalink.href,location.hash);
        assert.equal(f.boxes.value.split('\n').at(-1),box.replaceAll('|',' '));
        assert.ok(f.positions.textContent.endsWith('代价 '+score));
        compare('before',h,u,a,c,x);
        compare('after',k,v,b,d,y);
        checks++;
      }
      start+=p.lines.length;
    }
  }
  assert.equal(start,45204);
  console.log('PASS:',checks,'one-line UI comparisons, four cases, input export and case links');
}

module.exports = {checkLines};

