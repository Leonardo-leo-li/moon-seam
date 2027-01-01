'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const zlib = require('node:zlib');
const { calculate } = require('./calculate.cjs');
const { probeLines } = require('./line-study.cjs');
const { checkLines } = require('./check-lines.cjs');
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

// Exercise the script packaged in the page. The numeric table is a check,
// never a substitute for the two browser-side MoonBit calls per setting.
function checkPage(text, data) {
  assert.doesNotMatch(text, /@@[A-Z]+@@|<script[^>]*src=|<link[^>]*stylesheet/i);
  for (const link of ['results.csv','stats.json','../index.html','../planner.html',
    'https://creativecommons.org/licenses/by-sa/4.0/']) assert.ok(text.includes('href="'+link+'"'));
  const node = () => ({children:[],style:{},append(o){this.children.push(o)},
    replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v}});
  const fields = Object.fromEntries([...text.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],node()]));
  const document = {getElementById:k=>fields[k],createElement:node};
  const scripts = [...text.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length,1);
  const location = {protocol:'https:',hash:''};
  const history = {replaceState(a,b,hash){location.hash=hash}};
  const window = {};
  vm.runInNewContext(scripts[0][1],{document,location,history,window},{timeout:10000});
  assert.equal(fields.page.children.length,336);
  assert.equal(location.hash,'#594-0-004');
  for (const [hash,id] of [['#594-0-027','27'],['#841-0-045','45'],['#594-0-038','4'],
    ['#841-9-001','4'],['#594-0-027?','4'],['#594-0-999','4']]) {
    location.hash=hash;
    window.onhashchange();
    assert.equal(fields.page.value,id);
  }
  let charts=0, count=0, inspected=0;
  for (const key of ['594-0','594-3','841-0','841-3']) {
    fields.group.value=key;
    fields.group.onchange();
    for (const id of ['best','risk','tieCase','same']) {
      fields[id].onclick();
      assert.equal(fields[id]['aria-pressed'],'true');
      const [a,b,c,x,y,z]=data[fields.page.value][4][key];
      assert.ok(id==='same' ? x===a : x>a && y<b && (id==='risk' ? z>c : id==='best' ? z<c : z===c));
    }
    for (const opt of fields.page.children) {
      fields.page.value=opt.value;
      fields.page.onchange();
      assert.equal(fields.permalink.href,'#'+key+'-'+String(opt.value).padStart(3,'0'));
      assert.ok(fields.lines.href.startsWith('lines.html'+fields.permalink.href+'-'));
      assert.equal(location.hash,fields.permalink.href);
      for (const [i,s] of [[0,'left'],[1,'right']]) {
        const marks=fields[s].innerHTML.split('stroke="#c43a13"')[1].match(/<path /g)?.length||0;
        const [sheets,cost,hits]=data[opt.value][4][key].slice(3*i);
        assert.equal(marks,hits);
        assert.equal(fields['score'+i].textContent,'区域代价 '+cost+' · 行框穿越 '+hits+' 次');
        assert.equal(fields['n'+i].textContent,sheets+' 张');
        assert.match(fields[s].innerHTML,/role="img"/);
        const menu=fields['seam'+i];
        let totalCost=0, totalHits=0;
        for (const option of menu.children.slice(1)) {
          const [,points,crossings]=option.textContent.match(/^[XY] \d+ mm · (\d+) 分 · (\d+) 次$/);
          menu.value=option.value;
          menu.onchange();
          const [base,overlay]=fields[s].innerHTML.split('stroke="#c43a13"');
          assert.equal(base.match(/<path /g).length,1);
          assert.equal(overlay.match(/<path /g)?.length||0,Number(crossings));
          totalCost+=Number(points);
          totalHits+=Number(crossings);
          inspected++;
        }
        assert.deepEqual([totalCost,totalHits],[cost,hits]);
        menu.value='0';
        menu.onchange();
        assert.equal(fields[s].innerHTML.split('stroke="#c43a13"')[1].match(/<path /g)?.length||0,hits);
        count+=marks;
        charts++;
      }
    }
  }
  assert.equal(charts,2688);
  assert.equal(count,79010);
  console.log('PASS:',inspected,'individual seams, costs and line intersections');
  console.log('PASS: 2688 book layouts and 79010 line-box markers, case links and fallbacks');
}

function buildBooks({site,ref,js,notices,inject}) {
  const raw = zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'geometry.json.gz')));
  assert.equal(digest(raw),'d78ea9a03d8f35556d3856aac3233ed4c665251d8e3e1147cb2ddf4efe919edb');
  const engine = require('../../../_build/js/release/build/preview/preview.js');
  const pages = JSON.parse(raw);
  const {data,stats,csv} = calculate(engine,pages);
  // Regression on every numeric column, including the chosen cuts.
  assert.equal(digest(csv),'c49d28e68d19129df050b71751f425dd2ed315b63554cc7a418478edb6d1d524');
  console.log('PASS: 1344 book settings, both budgets match independent grid and offset search');
  const read = name => fs.readFileSync(path.join(__dirname,name),'utf8');
  const common = {
    REF:ref, LABEL:ref.slice(0,7), NOTICES:notices,
    ENGINE:'const engine = {};\n(function (module, exports) {\n'+js+'\n})({ exports: engine }, engine);'
  };
  const index = inject(read('index.html'), {
    ...common,
    DATA:JSON.stringify(data), GROUPS:JSON.stringify(stats)
  });
  checkPage(index,data);
  const folder = path.join(site,'books');
  const study = probeLines(engine,pages,csv);
  const summary = JSON.stringify(study.summary,null,2)+'\n';
  assert.equal(digest(study.csv),'23c10bbec04671af5af8ec8d5331614245a1650e836583a7c29c148bc19a7314');
  assert.equal(digest(summary),'573ef7464cd574a1172851215195259b9150403f2c20ffaf83c11699bfbba7c1');
  console.log('PASS: 1344 controls and 45204 one-line plans, ranks, seams, line counts and both digests');
  const lines = inject(read('lines.html'), {
    ...common, PAGES:JSON.stringify(pages), SUMMARY:JSON.stringify(study.summary),
    COUNTS:JSON.stringify(study.counts), MODEL:read('line-model.js'), UI:read('line-ui.js')
  });
  checkLines(lines,pages,study.csv);
  // The source credit file uses repository-relative links. Make them portable.
  const blob = 'https://github.com/Leonardo-leo-li/moon-seam/blob/'+ref+'/';
  const credits = read('ATTRIBUTION.md').replaceAll('](../../../LICENSE)',']('+blob+'LICENSE)')
    .replace(/\]\((CITATION\.cff|LICENSE-DATA\.md)\)/g,']('+blob+'.github/pages/books/$1)');
  const files = {
    'index.html':index, 'results.csv':csv, 'stats.json':JSON.stringify(stats,null,2)+'\n',
    'lines.html':lines, 'trials.csv':study.csv, 'line-stats.json':summary, 'line-credits.txt':credits
  };
  fs.mkdirSync(folder,{recursive:true});
  for (const entry of fs.readdirSync(folder,{withFileTypes:true})) {
    if (!entry.isFile() || !Object.hasOwn(files,entry.name)) {
      throw Error('Unexpected output in _build/pages/books: '+entry.name);
    }
  }
  for (const [name,contents] of Object.entries(files)) fs.writeFileSync(path.join(folder,name),contents);
}

module.exports = { buildBooks };
