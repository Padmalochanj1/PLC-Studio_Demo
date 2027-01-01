let force={};
const applyForce=()=>Object.assign(mem,force);
const EXTRA={SCALE:['IMIN','IMAX','OMIN','OMAX'],LIMIT:['MN','MX'],PID:['SP','KP','TI']},DEF={SCALE:{IMIN:'0',IMAX:'27648',OMIN:'0',OMAX:'100'},LIMIT:{MN:'0',MX:'100'},PID:{SP:'50',KP:'2',TI:'10'}};
let pid={};const faults=new Set();
function math(t,a,p,args,inst){const v=val(p,inst),m=mem[a]||0,g=n=>val(args[n]??DEF[t][n],inst);let r;
if(t=='MOD'){if(!v){if(!faults.has(a)){faults.add(a);log('Fault: MOD by zero at '+a)}return}r=m%v}else if(t=='SHL')r=m<<v;else if(t=='SHR')r=m>>v;
else if(t=='LIMIT')r=Math.max(g('MN'),Math.min(g('MX'),v));
else if(t=='SCALE')r=g('OMIN')+(v-g('IMIN'))*(g('OMAX')-g('OMIN'))/((g('IMAX')-g('IMIN'))||1);
else{const e=g('SP')-v,ti=g('TI'),k=g('KP'),i=Math.max(0,Math.min(27648,(pid[a]||0)+(ti>0?k*e*.1/ti:0)));pid[a]=i;r=Math.max(0,Math.min(27648,k*e+i))}
mem[a]=fit(a,r)}
function toolsPage(){return`<h3>Force table</h3><p>Forced values override the program and inputs on every scan.</p><table><tr><th>Address or tag<th>Value<th></tr>${Object.entries(force).map(([a,v])=>`<tr><td>${esc(a)}<td>${+v}<td><button data-pj="un:${esc(a)}">Remove</button>`).join('')}</table><input id="fa" list="tl" placeholder="Q0.0" aria-label="Address"> <input id="fv" type="number" value="1" aria-label="Value"> <button data-pj="force">Force</button> <button data-pj="mod">Modify once</button> <button data-pj="unall">Stop forcing</button><h3>Organization blocks</h3><button data-pj="ob:OB100">Startup OB100</button> <button data-pj="ob:OB35">Cyclic interrupt OB35 (500 ms)</button>`}
document.addEventListener('click',e=>{const t=e.target.closest('[data-pj]');if(!t)return;const[c,x]=t.dataset.pj.split(':');
if(c=='ob'){if(!find(P,x)){P.blocks.push({name:x,nets:[net('',[[]],[])]});dirty=true;save()}return act('go:'+x)}
if(c=='un')delete force[x];else if(c=='unall')force={};else{const n=$('#fa').value,y=typ(n,{name:''});if(y!='BOOL'&&!isNum(y)){$('#msg').textContent='Enter a BOOL, INT or REAL address or tag.';return}const a=addr(n),v=y=='BOOL'?!!+$('#fv').value:fit(a,+$('#fv').value);mem[a]=v;if(c=='force'){force[a]=v;log('Force '+a)}}render()});
const PRIM=['BOOL','INT','REAL','TIMER','COUNTER'];
const rawVars=(p,d)=>(d?.of?find(p,d.of):d)?.vars||[];
function expand(p,vars,pre='',deep=0,out=[]){for(const[n,s,t,v]of vars){if(out.length>500||deep>4)break;const a=String(t).match(/^ARRAY\s*\[\s*(\d+)\s*\.\.\s*(\d+)\s*\]\s*OF\s+(\w+)$/i),u=(p.udts||[]).find(u=>u.name.toUpperCase()==String(t).toUpperCase());
if(a)for(let i=+a[1];i<=Math.min(+a[2],+a[1]+99);i++)expand(p,[[`${n}[${i}]`,s,a[3],v]],pre,deep+1,out);
else if(u)expand(p,u.text.split('\n').map(l=>l.match(/^\s*(\w+)\s*:\s*([^:]+?)\s*(?::=\s*(\S+))?\s*;?\s*$/)).filter(Boolean).map(m=>[m[1],s,m[2],m[3]||'0']),pre+n+'.',deep+1,out);
else out.push([pre+n,s,PRIM.includes(String(t).toUpperCase())?String(t).toUpperCase():t,v])}return out}
const isNum=t=>t=='INT'||t=='REAL';
const fit=(a,r)=>typ(a,{name:''})=='REAL'?+(+r).toFixed(4):Math.max(-32768,Math.min(32767,Math.round(r)||0));
let wti=0;
const tables=()=>{if(!P.watch?.length)P.watch=[{name:'Watch_1',rows:[['','']]}];return P.watch};
function watchPage(){const w=tables()[wti]||tables()[wti=0];return`<h3>Watch tables</h3><p><select data-wt="sel" aria-label="Table">${P.watch.map((t,i)=>`<option value="${i}"${i==wti?' selected':''}>${esc(t.name)}</option>`).join('')}</select> <input data-wt="name" value="${esc(w.name)}" aria-label="Table name"> <button data-wb="new">+ Table</button> <button data-wb="del">Delete table</button></p><table><tr><th>Name or address<th>Monitor value<th>Modify value<th></tr>${w.rows.map((r,i)=>`<tr><td><input data-wt="${i}.0" list="tl" value="${esc(r[0])}" aria-label="Operand"><td data-mon="${esc(r[0])}"><td><input data-wt="${i}.1" value="${esc(r[1])}" aria-label="Modify value"><td><button data-wb="rm:${i}">×</button>`).join('')}</table><button data-wb="row">+ Row</button> <button data-wb="mod">Modify all now</button>`}
function monitor(){document.querySelectorAll('[data-mon]').forEach(e=>{const x=e.dataset.mon,y=x?typ(x,{name:''}):0;e.textContent=!x?'':!y?'unknown':y=='BOOL'?(mem[addr(x)]?'TRUE':'FALSE'):String(mem[addr(x)]||0)})}
function typesPage(){return`<h3>User data types</h3><p>One member per line: <code>Name : TYPE := start</code>. Types: BOOL, INT, REAL, ARRAY[0..7] OF INT, or another data type. Use a data type name as the type of a DB variable to make a structure.</p>${(P.udts||[]).map((u,i)=>`<p><input data-ud="${i}.name" value="${esc(u.name)}" aria-label="Type name"> <button data-wb="udel:${i}">Delete</button><textarea data-ud="${i}.text" style="min-height:110px">${esc(u.text)}</textarea></p>`).join('')}<button data-wb="unew">+ Data type</button>`}
document.addEventListener('click',e=>{const t=e.target.closest('[data-wb]');if(!t)return;const[c,i]=t.dataset.wb.split(':');
if(c=='unew')(P.udts||(P.udts=[])).push({name:'UDT_'+((P.udts||[]).length+1),text:'Run : BOOL\nSpeed : REAL := 0.0'});else if(c=='udel')P.udts.splice(i,1);
else{const w=tables()[wti];if(c=='new')wti=P.watch.push({name:'Watch_'+(P.watch.length+1),rows:[['','']]})-1;else if(c=='del'){P.watch.splice(wti,1);wti=0}else if(c=='row')w.rows.push(['','']);else if(c=='rm')w.rows.splice(i,1);
else{for(const[x,v]of w.rows){const y=x&&typ(x,{name:''});if(v!==''&&(y=='BOOL'||isNum(y)))mem[addr(x)]=y=='BOOL'?/^(1|true)$/i.test(v):fit(addr(x),v)}return live()}}dirty=true;save();render()});
document.addEventListener('change',e=>{const{wt,ud}=e.target.dataset||{},v=e.target.value.trim();if(wt=='sel'){wti=+v;return render()}if(wt=='name')tables()[wti].name=v;else if(wt){const[i,j]=wt.split('.');tables()[wti].rows[i][j]=v}else if(ud){const[i,k]=ud.split('.');P.udts[i][k]=v;dirty=true}else return;save();render()});
last=JSON.stringify(P);
render();
for(const[a,t]of Object.entries({open:'Open a project file (Ctrl+O)',save:'Save the project to a file (Ctrl+S)',delsel:'Delete the selected element (Delete key)',compile:'Check the program for errors (Ctrl+B)',download:'Compile and load the program into the virtual CPU (Ctrl+L)',online:'Watch live signal states (Ctrl+K)',offline:'Stop monitoring (Ctrl+M)',run:'Put the CPU in RUN',stop:'Put the CPU in STOP. Outputs turn off',step:'Run one cycle while the CPU is stopped',reset:'Stop the CPU and clear memory, counters and inputs'}))document.querySelectorAll('[data-a="'+a+'"]').forEach(b=>b.title=t);
