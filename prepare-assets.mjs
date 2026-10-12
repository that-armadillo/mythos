import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const root=new URL('./dist/',import.meta.url);
const names=new Map();
for(const source of ['cards.mjs','symbols.mjs','card-view.mjs','app.js','style.css']){
  let body=fs.readFileSync(new URL(source,root),'utf8');
  for(const [original,hashed] of names){body=body.replaceAll(`'./${original}'`,`'./${hashed}'`).replaceAll(`"./${original}"`,`"./${hashed}"`)}
  const ext=path.extname(source),stem=path.basename(source,ext);
  const hash=createHash('sha256').update(body).digest('hex').slice(0,12);
  const output=`${stem}.${hash}${ext}`;
  fs.writeFileSync(new URL(output,root),body);names.set(source,output);
}
const current=new Set(names.values());
for(const name of fs.readdirSync(root)){
  if(/^(app|cards|symbols|card-view|style)\.[a-f0-9]{12}\.(mjs|js|css)$/.test(name)&&!current.has(name))fs.unlinkSync(new URL(name,root));
}
let html=fs.readFileSync(new URL('index.html',root),'utf8');
html=html.replace(/href="style(?:\.[a-f0-9]{12})?\.css"/,`href="${names.get('style.css')}"`).replace(/src="app(?:\.[a-f0-9]{12})?\.js"/,`src="${names.get('app.js')}"`);
fs.writeFileSync(new URL('index.html',root),html);
console.log('Prepared content-versioned styles and module dependencies.');
