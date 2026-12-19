// Compara todos os campos de todos os registros e agrega as diferencas por caminho
import fs from 'fs';import path from 'path';import {readAll} from './lib.mjs';const [a,b]=process.argv.slice(2);const agg=new Map();
const add=(t,f,p,x,y,k)=>{const g=`${t} ${f} ${p}`;const o=agg.get(g)??{n:0,ex:`${JSON.stringify(x)?.slice(0,90)} => ${JSON.stringify(y)?.slice(0,90)}`,k};o.n++;agg.set(g,o)};
const empty=v=>v===null||v===undefined||v===''||(typeof v==='object'&&!Object.keys(v).length);
const isO=v=>v&&typeof v==='object';
function cmp(f,x,y,p,k){if(isO(x)&&isO(y)&&Array.isArray(x)===Array.isArray(y)){if(Array.isArray(x)){if(x.length!==y.length)return add('TAMANHO',f,p,x.length,y.length,k);x.forEach((v,i)=>cmp(f,v,y[i],p+'[]',k));return}
  for(const q of Object.keys(x)){if(q==='_stats')continue;const np=(p?p+'.':'')+(/^[A-Za-z0-9]{16}$/.test(q)?'<id>':q);if(!(q in y)){if(!empty(x[q]))add('FALTA',f,np,x[q],undefined,k)}else cmp(f,x[q],y[q],np,k)}return}
  if(x!==y&&!(empty(x)&&empty(y))&&JSON.stringify(x)!==JSON.stringify(y))add('MUDOU',f,p,x,y,k)}
for(const f of fs.readdirSync(path.join(a,'data'))){const A=path.join(a,'data',f);if(!fs.existsSync(path.join(A,'CURRENT')))continue;const [x,y]=await Promise.all([readAll(A),readAll(path.join(b,'data',f))]);
  for(const [k,v] of x){const t=k.split('!')[1];if(y.has(k))cmp(t,JSON.parse(v),JSON.parse(y.get(k)),'',k)}}
for(const [g,o] of [...agg].sort((p,q)=>q[1].n-p[1].n).slice(0,70))console.log(String(o.n).padStart(6),g,'|',o.ex);console.log('caminhos',agg.size);
