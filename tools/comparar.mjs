// Uso: node comparar.mjs <mundo-original> <mundo-convertido>  -> confere registros e efeitos um a um
import fs from 'fs';import path from 'path';import {readAll,effectsIn} from './lib.mjs';
const [a,b]=process.argv.slice(2);const T={0:'custom',1:'multiply',2:'add',3:'downgrade',4:'upgrade',5:'override'};let miss=0,bad=0,ok=0,recs=0;const ex=[];
const val=v=>{let x=v;for(let i=0;i<4&&typeof x==='string'&&x!=='';i++){try{x=JSON.parse(x)}catch{break}}return JSON.stringify(x)};
const norm=e=>((e.changes?.length?e.changes:e.system?.changes)??[]).map(c=>[c.key,c.type??T[c.mode]??`custom.${c.mode}`,val(c.value),c.priority??null].join('|')).join('\n');
for(const base of ['data','packs']){if(!fs.existsSync(path.join(a,base)))continue;for(const f of fs.readdirSync(path.join(a,base))){const A=path.join(a,base,f),B=path.join(b,base,f);if(!fs.existsSync(path.join(A,'CURRENT')))continue;
  const [x,y]=await Promise.all([readAll(A),readAll(B)]);
  for(const [k,v] of x){recs++;if(!y.has(k)){miss++;if(ex.length<8)ex.push('SUMIU '+f+' '+k);continue}
    const ea=[...effectsIn(k,JSON.parse(v))],eb=[...effectsIn(k,JSON.parse(y.get(k)))];
    ea.forEach((e,i)=>{const n=norm(e);if(!n)return;if(eb[i]&&norm(eb[i])===n)ok++;else{bad++;if(ex.length<8)ex.push(`PERDEU ${e.name}: ${n} => ${eb[i]?norm(eb[i]):'-'}`)}})}}}
console.log({registros:recs,sumiram:miss,efeitosIguais:ok,efeitosComPerda:bad});ex.forEach(e=>console.log(' ',e));
