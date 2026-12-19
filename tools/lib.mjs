import fs from 'fs';import path from 'path';import os from 'os';import {createRequire} from 'module';
const req=createRequire('C:/Program Files/Foundry Virtual Tabletop/resources/app/package.json');
export const {ClassicLevel}=req('classic-level');
/** Todos os efeitos dentro de um registro (embutidos, itens, deltas de token, aventuras). */
export function* effectsIn(key,d){
  if(/effects![^!]*$/.test(key)||/^!effects!/.test(key)){yield d;return}
  yield* walk(d);
}
function* walk(o){ if(Array.isArray(o)){for(const x of o)yield* walk(x);return}
  if(!o||typeof o!=='object')return;
  for(const [k,v] of Object.entries(o)){ if(k==='effects'&&Array.isArray(v)){for(const e of v)if(e&&typeof e==='object')yield e;} else if(v&&typeof v==='object')yield* walk(v);} }
export async function readAll(src){ const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'sf-')); for(const f of fs.readdirSync(src))if(f!=='LOCK')fs.copyFileSync(path.join(src,f),path.join(tmp,f));
  const db=new ClassicLevel(tmp,{valueEncoding:'utf8'});const m=new Map();for await(const [k,v] of db.iterator())m.set(k,v);await db.close();fs.rmSync(tmp,{recursive:true,force:true});return m;}
