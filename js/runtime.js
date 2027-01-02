let logs=[],hist=[];
function log(t){logs.unshift(new Date().toLocaleTimeString()+'  '+t);logs.length=Math.min(logs.length,100);$('#diag').innerHTML=logs.map(l=>`<div>${esc(l)}</div>`).join('')}
function trend(){hist.push([tank,speed,mem['Q0.0']?100:0,mem['Q0.1']?100:0]);if(hist.length>200)hist.shift();
$('#trend').innerHTML='<svg viewBox="0 0 199 104" preserveAspectRatio="none" width="100%" height="110" role="img" aria-label="Signal trend">'+['#2563eb','#1d7fc4','#0f9f5f','#3b82f6'].map((col,k)=>`<polyline fill="none" stroke="${col}" stroke-width="1.5" vector-effect="non-scaling-stroke" points="${hist.map((h,x)=>x+','+(102-h[k])).join(' ')}"/>`).join('')+'</svg><small style="color:#2563eb">Tank level</small> <small style="color:#1d7fc4">Motor speed</small> <small style="color:#0f9f5f">Q0.0</small> <small style="color:#3b82f6">Q0.1</small>'}
function check(){const e=[];for(const b of P.blocks)if(b.scl!=null)try{parseSCL(b.scl,P,b)}catch(x){e.push(b.name+' (SCL): '+x.message)}
for(const t of P.tags)if(!/^([IQM]\d+\.[0-7]|[IQM]W\d+)$/i.test(t[1]))e.push(`Tag ${t[0]}: bad address ${t[1]}`);
for(const b of P.blocks){if(b.vars){const ns=b.vars.map(v=>v[0].toUpperCase());if(ns.some((n,i)=>!/^[A-Z_]\w*$/.test(n)||ns.indexOf(n)!=i))e.push(b.name+': variable names must be unique words')}
b.nets.forEach((n,i)=>{const at=`${b.name} network ${i+1}: `,bad=m=>e.push(at+m),boolish=x=>['BOOL','TIMER','COUNTER'].includes(typ(x,b)),writable=x=>x[0]=='#'||!/^I/.test(addr(x));
for(const br of n.b)walk(br,([,x])=>{const m=x.match(CMP);if(!(m?isNum(typ(m[1],b)):boolish(x)))bad(`unknown or wrong-type operand "${x}"`)});
if(!n.o.length&&n.b.some(b=>b.length))bad('no output');
for(const[t,x,p,args={}]of n.o){if(t=='CALL'){const k=find(P,x.toUpperCase());if(!k||!/^F[CB]/.test(k.name)){bad(`no FC or FB named "${x}"`);continue}
if(k.name[1]=='B'){if(find(P,p.toUpperCase())?.of!=k.name)bad(`${k.name} needs its own instance DB`);
for(const[name,sec,type]of k.vars){const a=args[name];if(!a||sec=='STAT')continue;const lit=sec=='IN'&&isNum(type)&&!isNaN(a);if(!lit&&(type=='BOOL'?!boolish(a):typ(a,b)!=type))bad(`parameter ${name}: wrong operand "${a}"`);else if(sec=='OUT'&&!writable(a))bad(`parameter ${name} cannot write to an input`)}}continue}
const y=typ(x,b),ok=t[0]=='T'?y=='TIMER':/^CT/.test(t)?y=='COUNTER':/^(MOVE|ADD|SUB|MUL|DIV|MOD|SHL|SHR|LIMIT|SCALE|PID)$/.test(t)?isNum(y)&&writable(x)&&p!==''&&(!isNaN(p)||isNum(typ(p,b))):(y=='BOOL'&&writable(x))||(t=='R'&&y=='COUNTER');
if(!ok)bad(`${t} cannot use "${x}"${p?' with "'+p+'"':''}`);if(/^CT/.test(t))for(const q of Object.values(args))if(q&&!boolish(q))bad(`${t} input cannot use "${q}"`);if(/^(TON|TOF|TP|CTU|CTD|CTUD)$/.test(t)&&!(+p>0))bad(t+' needs a preset above 0')}})}for(const b of P.blocks)if(/^(DB|FB)/.test(b.name))for(const[n,,t]of varsOf(P,b))if(!PRIM.includes(t))e.push(`${b.name}: unknown type "${t}" for ${n}`);e.push(...hwErrors());return e}
function init(){for(const d of prog.blocks)if(/^DB/.test(d.name))for(const[n,,type,start]of varsOf(prog,d)){const k=(d.name+'.'+n).toUpperCase();if(mem[k]===undefined)mem[k]=isNum(type)?+start||0:type=='BOOL'&&/^(1|true)$/i.test(start)}}
function compile(){if(view=='STL'&&block()&&block().scl==null&&!applySTL())return false;const e=errs=check();log(e.length?'Compile failed: '+e[0]:'Program downloaded');if(e.length){sync('',true);return false}stlErr='';prog=structuredClone(P);for(const b of prog.blocks)if(b.scl!=null)b.run=parseSCL(b.scl,prog,b);for(const k in mem)if(k[0]=='Q'||k.includes('.@'))delete mem[k];T={};edge={};init();dirty=false;return true}
function exec(name,inst,depth,dt){if(depth>8)return;const b=find(prog,name);if(b.run){const prev=sinst;sinst=inst;try{return b.run()}finally{sinst=prev}}b.nets.forEach((n,i)=>{
const tr={};const run=(l,path,p)=>{l.forEach((e,k)=>{const key=`${path}.${k}`;if(e.p)p=e.p.map((s,j)=>run(s,`${key}.${j}`,p)).some(Boolean);else{const[g,x]=e;let v=read(x,prog.tags,inst);if(g==='P'||g==='N'){const id=name+inst+i+key,was=!!edge[id];edge[id]=v;v=g==='P'?v&&!was:!v&&was}else v=v!=!!g;p=p&&v}tr[key]=p});return p};
const r=n.b.map((b,j)=>run(b,''+j,true)).some(Boolean);trace[name+i]=[tr,r];
for(const[t,x,p,args={}]of n.o){if(t=='CALL'){if(!r)continue;const k=find(prog,x.toUpperCase()),db=p.toUpperCase();if(k.name[1]!='B'){exec(k.name,'',depth+1,dt);continue}
const pass=sec=>{for(const[nm,s]of k.vars){const a=args[nm],key=(db+'.'+nm).toUpperCase();if(s==sec&&a){if(sec=='IN')mem[key]=val(a,inst);else mem[addr(a,prog.tags,inst)]=mem[key]}}};
pass('IN');exec(k.name,db,depth+1,dt);pass('OUT');continue}
const a=addr(x,prog.tags,inst);
if(t=='=')mem[a]=r;else if(t=='S'){if(r)mem[a]=true}else if(t=='R'){if(r){mem[a]=false;if(C[a])C[a].v=0}}
else if(t=='MOVE'){if(r)mem[a]=fit(a,val(p,inst))}else if(t=='ADD'){if(r)mem[a]=fit(a,(mem[a]||0)+val(p,inst))}
else if(/^(SUB|MUL|DIV)$/.test(t)){if(r){const q=val(p,inst),m=mem[a]||0;if(t!='DIV'||q)mem[a]=fit(a,t=='SUB'?m-q:t=='MUL'?m*q:typ(a,{name:''})=='REAL'?m/q:Math.trunc(m/q))}}
else if(/^(MOD|SHL|SHR|LIMIT|SCALE|PID)$/.test(t)){if(r)math(t,a,p,args,inst)}
else if(t=='TP'){const k=T[a]||(T[a]={ms:0});if(r&&!k.last&&!k.run){k.run=true;k.ms=0}k.last=r;if(k.run&&k.ms>=+p)k.run=false;mem[a]=!!k.run;if(k.run)k.ms+=dt}
else if(/^CT/.test(t)){const k=C[a]||(C[a]={v:0}),on=n=>!!args[n]&&read(args[n],prog.tags,inst),up=t!='CTD'&&r,down=t=='CTD'?r:on('CD');
if(up&&!k.last)k.v++;if(down&&!k.lastD)k.v--;k.last=up;k.lastD=down;if(on('LD'))k.v=+p;if(on('R'))k.v=0;k.v=Math.max(-32768,Math.min(32767,k.v));mem[a]=t=='CTD'?k.v<=0:k.v>=+p}
else{const k=T[a]||(T[a]={ms:0});if(t=='TON'){k.ms=r?k.ms+dt:0;mem[a]=r&&k.ms>=+p}else{if(r){k.ms=0;mem[a]=true}else{k.ms+=dt;if(k.ms>=+p)mem[a]=false}}}}})}
let scans=0,online=false,errs=[],stlErr='',lastKey='';
function recheck(){if(view!='STL')stlErr='';if(errs.length)errs=check()}
function sync(lead,force){const key=JSON.stringify([!!prog,!!timer,online,dirty,errs,stlErr]);if(!force&&!lead&&key==lastKey)return;lastKey=key;
const all=stlErr?[stlErr,...errs]:errs;
const state=!prog?'The CPU has no program. Download to CPU (Ctrl+L), then Start CPU.':(!timer?'CPU is in STOP. Press Start CPU.':online?'CPU is in RUN. Monitoring online.':'CPU is in RUN. Go online (Ctrl+K) to monitor.')+(dirty?' Changes not downloaded.':'');
$('#msg').innerHTML=(all.length?all.length+' compile error(s). Click one to open its network, fix it, then download again.'+all.map(m=>`<div data-goto="${esc(m.split(/[ :]/)[0])}|${(m.match(/network (\d+)/)||[])[1]||''}">${esc(m.replace('unknown or wrong-type operand ""','address is empty. Type one such as I0.0 or a tag name.'))}</div>`).join(''):'')+`<div>${esc((lead?lead+' ':'')+state)}</div>`}
const same=n=>!!prog&&JSON.stringify(find(prog,n))===JSON.stringify(find(P,n));
const tfmt=p=>p!==""&&!isNaN(p)?"T#"+(p%1000?p+"ms":p/1000+"s"):p;
function scan(){scans++;trace={};applyForce();try{exec('OB1','',0,100);if(scans%5==0&&find(prog,'OB35'))exec('OB35','',0,500)}catch(x){stop();log('CPU fault: '+x.message);return}applyForce();
speed+=Math.max(-18,Math.min(18,(mem['Q0.0']?100:0)-speed));tank=Math.max(0,Math.min(100,tank+(mem['Q0.1']?1.2:0)-.3));mem.IW64=Math.round(tank*276.48);trend();live()}
function run(){if(timer)return;if(!prog){sync('',true);return}pid={};faults.clear();applyForce();if(find(prog,'OB100'))try{exec('OB100','',0,0)}catch(x){log('CPU fault: '+x.message);return}timer=setInterval(scan,100);log('CPU changed to RUN');live()}
function stop(){if(timer)log('CPU changed to STOP');clearInterval(timer);timer=null;for(const k in mem)if(k[0]=='Q')mem[k]=false;T={};speed=0;trace={};live()}
