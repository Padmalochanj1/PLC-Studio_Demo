function addr(x,tags=P.tags,inst){x=String(x).trim().replace(/^%/,'');if(x[0]=='#')return((inst||'')+'.'+x.slice(1)).toUpperCase();const t=tags.find(t=>t[0].toLowerCase()==x.toLowerCase());return(t?t[1]:x).trim().toUpperCase()}
const find=(p,n)=>p.blocks.find(b=>b.name==n),varsOf=(p,d)=>expand(p,rawVars(p,d));
const CMP=/^(.+?)(>=|<=|==|<>|>|<)\s*(-?\d+(?:\.\d+)?)$/;
function read(x,tags,inst){const m=x.match(CMP);if(!m)return!!mem[addr(x,tags,inst)];const a=mem[addr(m[1],tags,inst)]||0,b=+m[3];return{'>':a>b,'<':a<b,'>=':a>=b,'<=':a<=b,'==':a==b,'<>':a!=b}[m[2]]}
const val=(x,inst)=>x!==''&&!isNaN(x)?+x:mem[addr(x,prog.tags,inst)]||0;
function typ(x,blk){const named=(l,n)=>l.find(v=>v[0].toUpperCase()==n)?.[2];if(x.trim()[0]=='#')return/^FB/.test(blk.name)?named(varsOf(P,blk),x.trim().slice(1).toUpperCase()):0;const a=addr(x),m=a.match(/^(DB\d+)\.(.+)$/);if(m)return named(varsOf(P,find(P,m[1])),m[2]);return/^[IQM]\d+\.[0-7]$/.test(a)?'BOOL':/^[IQM]W\d+$/.test(a)?'INT':/^MD\d+$/.test(a)?'REAL':/^T\d+$/.test(a)?'TIMER':/^C\d+$/.test(a)?'COUNTER':0}
let sinst='';
function parseSCL(src,p,blk){const tk=src.replace(/\/\/.*|\(\*[\s\S]*?\*\)/g,'').match(/:=|<>|<=|>=|\d+(?:\.\d+(?!\.))?|%?#?[A-Za-z_][\w.]*(?:\[\d+\][\w.]*)*|\S/g)||[];let i=0,loops=0;
const is=w=>(tk[i]||'').toUpperCase()==w&&++i,need=w=>{if(!is(w))throw Error(`expected ${w} near "${tk[i]||'end'}"`)};
function ref(w){const n=(tk[i++]||'').replace(/^%/,'');let key,type;
if(n[0]=='#'){const nm=n.slice(1).toUpperCase();type=blk&&/^FB/.test(blk.name)&&varsOf(p,blk).find(v=>v[0].toUpperCase()==nm)?.[2];if(!['BOOL','INT','REAL'].includes(type))throw Error(`unknown local "${n}" (SCL locals need an FB variable of type BOOL, INT or REAL)`);key=()=>(sinst+'.'+nm).toUpperCase()}
else{const a=addr(n,p.tags),m=a.match(/^(DB\d+)\.(.+)$/),v=m&&varsOf(p,find(p,m[1])||{name:'',vars:[]}).find(v=>v[0].toUpperCase()==m[2]);type=v?v[2]:/^[IQM]W\d+$/.test(a)?'INT':/^MD\d+$/.test(a)?'REAL':/^[IQM]\d+\.[0-7]$/.test(a)?'BOOL':0;if(!type)throw Error(`unknown operand "${n}"`);if(w&&a[0]=='I')throw Error('cannot write input '+n);key=()=>a}
const get=()=>mem[key()]||0;get.r=type=='REAL';return{get,set:v=>mem[key()]=type=='REAL'?+(+v).toFixed(4)||0:type=='INT'?Math.max(-32768,Math.min(32767,Math.trunc(v)||0)):!!v}}
const levels=[['OR','XOR'],['AND','&'],['=','<>','<','>','<=','>='],['+','-'],['*','/','MOD']],F={OR:(a,b)=>!!(a||b),XOR:(a,b)=>!a!=!b,AND:(a,b)=>!!(a&&b),'&':(a,b)=>!!(a&&b),'=':(a,b)=>+a==+b,'<>':(a,b)=>+a!=+b,'<':(a,b)=>a<b,'>':(a,b)=>a>b,'<=':(a,b)=>a<=b,'>=':(a,b)=>a>=b,'+':(a,b)=>+a+ +b,'-':(a,b)=>a-b,'*':(a,b)=>a*b,'/':(a,b)=>b?a/b:0,MOD:(a,b)=>b?a%b:0};
function expr(l=0){if(l==5){if(is('NOT')){const x=expr(5);return()=>!x()}if(is('-')){const x=expr(5);return()=>-x()}if(is('(')){const x=expr();need(')');return x}if(/^\d+(\.\d+)?$/.test(tk[i])){const w=tk[i++],f=()=>+w;f.r=w.includes('.');return f}if(is('TRUE'))return()=>true;if(is('FALSE'))return()=>false;return ref().get}
let x=expr(l+1);for(;;){const op=(tk[i]||'').toUpperCase();if(!levels[l].includes(op))return x;i++;const a=x,b=expr(l+1);x=op=='/'&&!(a.r||b.r)?()=>Math.trunc(F['/'](a(),b())):()=>F[op](a(),b());x.r=a.r||b.r}}
const guard=()=>{if(++loops>10000)throw Error('SCL loop limit (10000) exceeded')},end=w=>{need(w);need(';')},label=()=>/^(\d+|-)$/.test(tk[i]);
function block_(ends,arm){const list=[];while(i<tk.length&&!ends.includes(tk[i].toUpperCase())&&!(arm&&label()))list.push(stmt());return()=>list.forEach(f=>f())}
function int(){const s=is('-')?-1:1,t=tk[i++];if(!/^\d+$/.test(t))throw Error('CASE label must be a whole number');return s*t}
function stmt(){if(is('IF')){const arms=[];let other;do{const c=expr();need('THEN');arms.push([c,block_(['ELSIF','ELSE','END_IF'])])}while(is('ELSIF'));if(is('ELSE'))other=block_(['END_IF']);end('END_IF');return()=>{const a=arms.find(a=>a[0]());a?a[1]():other&&other()}}
if(is('CASE')){const sel=expr(),arms=[];let other;need('OF');while(label()){const r=[];do{const lo=int();let hi=lo;if(is('.')){need('.');hi=int()}r.push([lo,hi])}while(is(','));need(':');arms.push([r,block_(['ELSE','END_CASE'],true)])}if(is('ELSE'))other=block_(['END_CASE']);end('END_CASE');return()=>{const x=sel(),a=arms.find(a=>a[0].some(([l,h])=>x>=l&&x<=h));a?a[1]():other&&other()}}
if(is('WHILE')){const c=expr();need('DO');const body=block_(['END_WHILE']);end('END_WHILE');return()=>{while(c()){guard();body()}}}
if(is('REPEAT')){const body=block_(['UNTIL']);need('UNTIL');const c=expr();end('END_REPEAT');return()=>{do{guard();body()}while(!c())}}
if(is('FOR')){const v=ref(1);need(':=');const a=expr();need('TO');const b=expr(),s=is('BY')?expr():()=>1;need('DO');const body=block_(['END_FOR']);end('END_FOR');return()=>{const last=b(),step=s();if(!step)throw Error('SCL FOR step is 0');for(let n=a();step>0?n<=last:n>=last;n+=step){guard();v.set(n);body()}}}
const v=ref(1);need(':=');const x=expr();need(';');return()=>v.set(x())}
function sfc(){const steps=new Map(),trans=[];
const name=()=>{const t=tk[i++];if(!/^[A-Za-z_]\w*$/.test(t||''))throw Error(`SFC step name expected near "${t||'end'}"`);return t.toUpperCase()},names=()=>{const a=[name()];while(is(','))a.push(name());return a};
while(i<tk.length){if(is('STEP')){const s=name(),acts=[];if(steps.has(s))throw Error('duplicate step '+s);steps.set(s,acts);if(is(':'))do{const k=addr(tk[i]||'',p.tags);acts.push([k,ref(1)])}while(is(','));need(';')}
else{need('TRANS');const from=names();need('-');need('>');const to=names();need('WHEN');const c=expr();need(';');trans.push([from,to,c])}}
if(!steps.size)throw Error('SFC needs at least one STEP');for(const[f,t]of trans)for(const s of[...f,...t])if(!steps.has(s))throw Error('unknown step '+s);
const key=s=>((sinst||blk.name)+'.@'+s).toUpperCase(),order=[...steps.keys()];
return()=>{loops=0;if(!order.some(s=>mem[key(s)]))mem[key(order[0])]=true;const was=new Set(order.filter(s=>mem[key(s)])),used=new Set(),next=[];
for(const[f,t,c]of trans)if(f.every(s=>was.has(s)&&!used.has(s))&&c()){f.forEach(s=>{used.add(s);mem[key(s)]=false});next.push(...t)}
next.forEach(s=>mem[key(s)]=true);const out=new Map();for(const[s,acts]of steps)for(const[k,r]of acts)out.set(k,[r,out.get(k)?.[1]||!!mem[key(s)]]);out.forEach(([r,v])=>r.set(v))}}
if(is('SFC'))return sfc();
const main=block_([]);return()=>{loops=0;main()}}
