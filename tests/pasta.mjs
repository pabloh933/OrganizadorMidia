globalThis.setTimeout=(f=>(g,ms)=>f(g,0))(globalThis.setTimeout);
// Milhares de mudanças aleatórias em um servidor simulado, com erros de rede em qualquer ponto.
// Confere que nenhum arquivo se perde ou duplica, que o catálogo diz o mesmo que o disco e que todo arquivo tem um desfecho.
// Uso: node tests/pasta.mjs [semente] [rodadas]
import { disk } from './servidor.mjs';
import { relocate, erase, joined } from '../disk.js';
import { remap, without, where } from '../catalog.js';
import { from } from '../tree.js';
import { barred } from '../names.js';
let seed=+process.argv[2]||1;const rnd=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296},pick=L=>L[Math.floor(rnd()*L.length)],chance=p=>rnd()<p;
const TOP=['Filmes','Series','Desenhos e Animes'],T=['Show - h265','Show - H265','show','Outro (2004)','Café','Ação - 1080p','Quem é?','Fim '],S=['1 Temporada','Temporada 01','temporada 01','Temporada 02',''],N=['a.mkv','A.mkv','b.mkv','c.mkv','é.mkv','é?.mkv','x: y.mkv','d.srt'];
const text=async b=>b.text();
async function snap(d,out=[],at=''){for(const c of d.ch.values()){if(c.kind==='file')out.push([at+c.name,await text(c.data)]);else await snap(c,out,at+c.name+'/')}return out}
const stat={ops:0,falhas:0,parado:0,copia:0,torcida:0,erros:0,presos:0};
const N_=+process.argv[3]||3000;
for(let run=0;run<N_;run++){
  const files={},ids=[];let id=0;const n=2+Math.floor(rnd()*14);
  for(let k=0;k<n;k++){const t=pick(TOP)+'/'+pick(T)+'/',s=pick(S),p=chance(.12)?pick(TOP)+'/'+pick(['solto1.mkv','solto2.mkv']):t+(s?s+'/':'')+pick(N);if(Object.keys(files).some(q=>q.toLowerCase()===p.toLowerCase()))continue;files[p]=new Blob(['#'+(id++)+'#'.repeat(1+Math.floor(rnd()*30))])}
  if(chance(.3))files[pick(TOP)+'/'+pick(T.slice(0,6))+'/.DS_Store']=new Blob(['x']);
  if(chance(.2))files[pick(TOP)+'/Show - h265/.@__thumb/s100a.mkv']=new Blob(['t']);
  const ci=chance(.7),nomove=chance(.25);let armed=false,rate=chance(.5)?pick([.02,.05,.15]):0,left=1e9;
  const F=disk(files,{ci,nomove,fail:(op,p)=>{if(!armed||!rate||!['move','remove','getFile','createWritable','write','close','mkdir','file','dir'].includes(op))return null;if(chance(rate)){stat.falhas++;return pick(['InvalidStateError','UnknownError','NotReadableError','AbortError'])}return null},wait:0});
  const before=await snap(F.node);
  // catálogo como o Chrome lê
  const cat={v:1,root:'midia',cats:{},items:[],extra:[],held:[],same:[],empty:[],gaps:[]};const by=new Map();
  for(const [p] of before){if(barred(p)||/DS_Store|@__thumb/.test(p))continue;if(!/\.mkv$/.test(p)){cat.extra.push(p);continue}const w=where(p);let i=by.get(w.id);if(!i){by.set(w.id,i={id:w.id,top:w.top,c:w.c||'F',r:w.r,n:w.r,d:w.c,loose:w.loose?1:0,j:0,x:0,files:[]});cat.items.push(i)}i.files.push([w.rel,0,5,1080,20])}
  const own=new Map(before);
  for(let turn=0;turn<2&&cat.items.length;turn++){
    stat.ops++;const all=cat.items.flatMap(i=>i.files.map(e=>from(i,e))),i=pick(cat.items),ren={'Show - h265':'Show - H265','Show - H265':'Show - h265',show:'Show','Outro (2004)':'Outro (2004) - 1080p','Café':'CAFÉ','Ação - 1080p':'Ação - 1080P'};
    armed=true;
    if(chance(.75)){
      // plano: título inteiro para uma pasta nova, com nomes trocados
      const home=(chance(.8)&&i.top?i.top:pick(TOP))+'/'+(i.loose?pick(T.slice(0,6)):chance(.7)?ren[i.r]||i.r+' X':pick(T.slice(0,6))),jobs=[],used=new Set();
      const mine=i.files.map(e=>from(i,e)).concat(cat.extra.filter(x=>!i.loose&&x.startsWith(i.id+'/')));
      const low=s=>s.toLowerCase();
      for(const p of mine){const rel=i.loose?p.split('/').pop():p.slice(i.id.length+1),b=rel.split('/').pop(),ext=b.slice(b.lastIndexOf('.'));let q=chance(.1)?'Para revisar/'+p:home+'/'+(chance(.6)?'Temporada 01/':rel.includes('/')?rel.slice(0,rel.lastIndexOf('/')+1):'')+(chance(.5)?b:pick(['a','b','c','A','novo','é'])+ext);for(let z=2;used.has(low(q));z++)q=q.replace(/( \(\d+\))?(\.\w+)$/,` (${z})$2`);used.add(low(q));if(q!==p)jobs.push({from:p,to:q,mb:0})}
      // destinos ocupados por arquivos que ficam
      if(!jobs.length)continue;
      if(jobs.some(j=>low(j.from.split('/').slice(0,2).join('/'))===low(home)&&j.from.split('/').slice(0,2).join('/')!==home))stat.torcida++;
      let stops=chance(.2)?Math.floor(rnd()*jobs.length*3):1e9;if(stops<1e9)stat.parado++;
      const stop=()=>stops--<=0;
      let r=await relocate(F.root,jobs,null,stop,false),ok=r.ok;
      if(r.stuck){stat.presos++;if(chance(.8)){stat.copia++;const q=await relocate(F.root,r.left,null,stop,true);ok=joined(ok,q.ok);q.bad.unshift(...r.bad);r=q}}
      if(!r.stuck||1){const B=new Set([...r.bad.map(b=>b[0]),...r.left.map(l=>l.from),...ok.map(o=>o[0]),...ok.map(o=>o[1])]);for(const j of jobs)if(!B.has(j.from)&&low(j.from)!==low(j.to)){console.log('SUMIU DA CONTA',run,j,r);process.exit(1)}}
      if(r.bad.length)stat.erros++;const doubt=r.doubt;if(doubt)stat.duvida=(stat.duvida||0)+1;
      armed=false;globalThis.D_=doubt;remap(cat,ok);
      const now=await snap(F.node);
      // plano cumprido quando nada falhou
      if(!r.bad.length&&stops>0&&!r.stuck&&!rate){const N2=new Map(now.map(x=>[x[0].normalize('NFC'),x[1]]));for(const j of jobs){const k=ok.find(o=>o[0]===j.from);if(!k&&low(j.from)!==low(j.to)){console.log('NÃO MOVEU',seed,run,j,r);process.exit(1)}if(k&&low(k[1])!==low(j.to)){console.log('LUGAR ERRADO',run,j,k);process.exit(1)}}
        if(now.some(x=>/organizando/.test(x[0]))&&!before.some(x=>/organizando/.test(x[0]))){console.log('SOBROU PROVISÓRIO',run,now.map(x=>x[0]),jobs);process.exit(1)}
        // pasta só com maiúsculas trocadas ganha o nome novo se saiu tudo
        const h=jobs.find(j=>j.to.startsWith(home+'/'));if(h&&!nomove&&ci){const vis=before.filter(x=>low(x[0]).startsWith(low(home)+'/')).length;const real=now.find(x=>low(x[0]).startsWith(low(home)+'/'));const hid=now.some(x=>low(x[0]).startsWith(low(home)+'/')&&barred(x[0]));if(real&&!real[0].startsWith(home+'/')&&!hid&&turn===0&&!before.some(x=>low(x[0]).startsWith(low(home)+'/')&&!mine.includes(x[0]))){console.log('MAIÚSCULAS NÃO MUDARAM',run,real[0],home);process.exit(1)}}}
    }else{globalThis.D_=false;
      const P=chance(.5)?i.files.map(e=>from(i,e)):[pick(all)],r=await erase(F.root,P.map(p=>({p,mb:0})));armed=false;without(cat,r.ok,r.dirs);for(const p of r.ok)own.delete([...own.keys()].find(k=>k===p)),before.splice(before.findIndex(x=>x[0]===p),1);
    }
    // nada se perde e o catálogo diz a verdade
    const now=await snap(F.node),V=now.filter(x=>x[1].startsWith('#')),B=before.filter(x=>x[1].startsWith('#')),c1=V.map(x=>x[1]).sort().join(),c0=B.map(x=>x[1]).sort().join();
    if(c1!==c0){const miss=B.filter(x=>!V.some(y=>y[1]===x[1])),dup=V.filter((x,k)=>V.findIndex(y=>y[1]===x[1])!==k);if(miss.length||!rate){console.log('PERDEU OU DUPLICOU',{run,miss,dup,ci,nomove,rate},F.ops.slice(-25));process.exit(1)}stat.duplicado=(stat.duplicado||0)+1;break}
    if(globalThis.D_)break;const seen=now.filter(x=>x[1].startsWith('#')&&!barred(x[0])).map(x=>x[0].normalize('NFC')).sort(),has=[...cat.items.flatMap(i=>i.files.map(e=>from(i,e))),...cat.extra,...cat.held.map(h=>h[0]),...now.filter(x=>/^Para revisar.*\.srt$/.test(x[0])).map(x=>x[0].normalize('NFC'))].sort();
    if(seen.join('|')!==has.join('|')){console.log('CATÁLOGO DIFERENTE DO DISCO',{run,ci,nomove,rate},'\nsó no disco',seen.filter(x=>!has.includes(x)),'\nsó no catálogo',has.filter(x=>!seen.includes(x)),F.ops.slice(-30));process.exit(1)}
    before.length=0;before.push(...now);
  }
}
console.log('tudo certo',N_,'rodadas',stat);
