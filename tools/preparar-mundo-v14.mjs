// Uso: node preparar-mundo-v14.mjs <pasta-do-mundo-COPIA>
// Prepara um mundo Skyfall do v13 para a conversao do Foundry v14. Trabalhe SEMPRE numa copia.
// So remove a lista vazia `system.changes` de efeitos que tem mudancas verdadeiras na raiz.
import fs from 'fs';import path from 'path';import {ClassicLevel,effectsIn} from './lib.mjs';
const world=process.argv[2];const dirs=[];
for(const base of ['data','packs']){const b=path.join(world,base);if(fs.existsSync(b))for(const f of fs.readdirSync(b)){const p=path.join(b,f);if(fs.statSync(p).isDirectory()&&fs.existsSync(path.join(p,'CURRENT')))dirs.push(p)}}
let total=0,unreadable=0;
for(const dir of dirs){const db=new ClassicLevel(dir,{valueEncoding:'utf8'});const ops=[];let n=0;
  for await(const [key,v] of db.iterator()){let d;try{d=JSON.parse(v)}catch{unreadable++;continue}let hit=0;
    for(const e of effectsIn(key,d)){const c=e.system?.changes;if(Array.isArray(e.changes)&&e.changes.length&&Array.isArray(c)&&!c.length){delete e.system.changes;hit++}}
    if(hit){ops.push({type:'put',key,value:JSON.stringify(d)});n+=hit}}
  if(ops.length)await db.batch(ops);await db.close();if(n)console.log(path.relative(world,dir),n);total+=n}
console.log('efeitos protegidos:',total,'| registros ilegiveis:',unreadable);
