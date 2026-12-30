'use strict';
const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..'),src=path.join(root,'_build/js/release/build/preview/preview.js');
const core=path.join(process.env.MOON_HOME||path.join(os.homedir(),'.moon'),'lib/core');
const read=f=>fs.readFileSync(f,'utf8');
const js=read(src);
if(['plan','plan_with_clearance','plan_with_budget','clearance_limit'].some(k=>typeof require(src)[k]!=='function')||/<\/script/i.test(js))throw Error('Unexpected compiler output');
const notices=[path.join(root,'LICENSE'),path.join(core,'LICENSE'),path.join(core,'NOTICE')].map(read).join('\n\n').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const html=read(path.join(__dirname,'template.html')).replace('@@JS@@',()=>js).replace('@@LICENSE@@',()=>notices);
if(/@@JS@@|@@LICENSE@@|<script[^>]*src=/i.test(html))throw Error('Unexpected template');
fs.writeFileSync(path.join(root,'_build/MoonSeam.html'),html);
console.log('Built _build/MoonSeam.html');

// Reuse the exact compiler output and licenses in the comparison page.
module.exports = { html, js, notices };
