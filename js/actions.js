let armed=false;
function newBlock(k,of){if(k=='SCL'){const id=newBlock('FC');find(P,id).scl='// Call this block from OB1\nIF Level > 15000 THEN\n  M0.7 := TRUE;\nELSE\n  M0.7 := FALSE;\nEND_IF;';return id}let n=1;while(find(P,k+n))n++;P.blocks.push({name:k+n,nets:[],...(k=='FB'||k=='DB'&&!of?{vars:[]}:{}),...(of?{of}:{})});return k+n}
function act(a){const[k,id='']=a.split(':'),[i,j,l]=id.split('.').map(Number),ns=block()?.nets;let edit=true;
if(k=='addv'){block().vars.push(['Var_'+(block().vars.length+1),/^FB/.test(cur)?'STAT':'VAR','BOOL','0']);dirty=true;save();return render()}
if(k=='delv'){block().vars.splice(i,1);dirty=true;save();return render()}
if(k=='delblk'){if(cur!='OB1')askDelete(cur);return}
if(k=='undo'||k=='redo'){pick=null;const from=k=='undo'?undo:redo,to=k=='undo'?redo:undo;if(!from.length)return;to.push(last);last=from.pop();P=JSON.parse(last);try{localStorage.setItem(KEY,last)}catch(e){}if(!find(P,cur)&&/^(OB|FC|FB|DB)/.test(cur))cur='OB1';dirty=true;return render()}
if(k=='fold'){const key=cur+i;shut.has(key)?shut.delete(key):shut.add(key);return render()}
if(k=='dup'){block().nets.splice(i+1,0,structuredClone(block().nets[i]));dirty=true;save();return render()}
if(k=='modify'){const x=$('#mo').value,v=$('#mv').value.trim(),y=x&&typ(x,{name:''});if(y=='BOOL'&&/^(0|1|true|false)$/i.test(v))mem[addr(x)]=/^(1|true)$/i.test(v);else if(y=='INT'&&v!==''&&!isNaN(v))mem[addr(x)]=+v;else{$('#msg').textContent='Modify needs a tag or address and a matching value (0, 1 or a number).';return}return live()}
if(k=='delsel'){if(!pick||pick.gap||!block()){$('#msg').textContent='Click a contact, coil or box first, then delete.';return}const n=block().nets[pick.i];if(pick.path=='o')n.o.splice(pick.k,1);else{const l=series(n,pick.path),[lo,hi]=[pick.k,pick.end??pick.k].sort((a,b)=>a-b);l.splice(lo,hi-lo+1);n.b.forEach(tidy);if(n.b.length>1)n.b=n.b.filter(b=>b.length);if(!n.b.length)n.b=[[]]}pick=null;dirty=true;save();return render()}
if(k=='save'&&window.claude){claude.use('downloads').then(d=>d.save({filename:'project.json',data:JSON.stringify(P,null,1)})).catch(()=>sync('Project was not saved.',true));return}
if(k=='save'){const u=URL.createObjectURL(new Blob([JSON.stringify(P,null,1)],{type:'application/json'}));Object.assign(document.createElement('a'),{href:u,download:'project.pj'}).click();setTimeout(()=>URL.revokeObjectURL(u),1000);return}
if(k=='open'){$('#open').value='';return $('#open').click()}
if(k=='theme')return theme(document.documentElement.dataset.theme=='dark'?'light':'dark');
if(k=='run')return run();if(k=='stop')return stop();
if(k=='compile'){if(view=='STL'&&block()&&block().scl==null&&!applySTL())return;errs=check();sync(errs.length?'':'Compiled with 0 errors.',true);return}
if(k=='download'){if(compile())sync('Download completed.',true);return render()}
if(k=='online'){if(!prog){sync('Nothing to monitor yet.',true);return}online=true;return render()}
if(k=='offline'){online=false;return render()}
if(k=='step'){if(timer||!prog)return;return scan()}
if(k=='reset'){stop();mem={};C={};edge={};tank=25;if(prog)init();document.querySelectorAll('[data-in]').forEach(e=>e.checked=false);$('#temp').value=0;return live()}
if(k=='go'||k=='view'){pick=null;if(view=='STL'&&block()&&block().scl==null&&stl!=toSTL()){if(!applySTL())return;dirty=true}
if(k=='view')view=id;else if(/^add/.test(id)){cur=newBlock(id.slice(3));dirty=true;save()}else cur=id;return render()}
if(k=='demo'){if(armed!='demo'){armed='demo';$('#msg').textContent='This replaces your project. Press Load demo again to confirm.';return}armed=false;stop();P=demo();cur='OB1'}
else if(k=='new'){if(armed!='new'){armed='new';$('#msg').textContent='New project replaces the current one. Save it first, then choose New project again.';return}armed=false;stop();P={blocks:[{name:'OB1',nets:[net('',[[]],[])]}],tags:[]};cur='OB1';pick=null}
else if(k=='up'||k=='dn'){const to=i+(k=='up'?-1:1);if(!ns[to])return;ns.splice(to,0,...ns.splice(i,1));pick=null}
else if(k=='neg'||k=='delc'){const[x,path,y]=id.split('|'),line=series(ns[x],path);if(k=='neg'){const g=line[y][0];line[y][0]=g==='P'?'N':g==='N'?'P':g^1}else{line.splice(+y,1);ns[x].b.forEach(tidy);if(ns[x].b.length>1)ns[x].b=ns[x].b.filter(b=>b.length);if(!ns[x].b.length)ns[x].b=[[]];pick=null}}
else if(k=='addb')ns[i].b.push([c('')]);
else if(k=='addo')ns[i].o.push(['=','','']);else if(k=='delo')ns[i].o.splice(j,1);
else if(k=='addn')ns.push(net('',[[]],[]));else if(k=='deln')ns.splice(i,1);
else if(k=='addt')P.tags.push(['Tag_'+(P.tags.length+1),'M1.0']);else if(k=='delt')P.tags.splice(i,1);
else if(k=='applystl'){if(!applySTL())return;$('#msg').textContent='STL applied. Compile to download.'}
else if(k=='import'){try{const p=JSON.parse($('#json').value);if(!valid(p))throw 0;stop();P=p;cur='OB1';$('#msg').textContent='Project imported.'}catch(e){$('#msg').textContent='Import failed: this is not a PLC Studio project.';return}}
else edit=false;
if(edit){dirty=true;save();render()}}
document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(t)act(t.dataset.a)});
document.addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.matches('nav [data-a]'))act(e.target.dataset.a)});
document.addEventListener('input',e=>{const t=e.target,d=t.dataset;if(d.in)mem[d.in]=t.checked;else if(t.id=='temp')mem.IW66=+t.value;else if(t.id=='scl'){block().scl=t.value;dirty=true}else if(t.id=='stl'){stl=t.value;dirty=true}else return;live()});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset,v=t.value;
if(t.id=='scl'){save();return}if(t.id=='file'){t.files[0]?.text().then(s=>{$('#json').value=s;act('import')});return}
const key=['t','op','ot','ox','op2','tag','var','par'].find(k=>k in d);if(!key)return;const[i,j,l]=d[key].split('.').map(Number),ns=block()?.nets;
if(key=='t')ns[i].t=v;if(key=='op'){const[x,path,y]=d.op.split('|');series(ns[x],path)[y][1]=v.trim()}if(key=='ot')ns[i].o[j][0]=v;if(key=='ox')ns[i].o[j][1]=v.trim();if(key=='op2'){const m=v.trim().match(/^T#(?:(\d+)m(?!s))?(?:(\d+)s)?(?:(\d+)ms)?$/i);ns[i].o[j][2]=m?String((+m[1]||0)*60000+(+m[2]||0)*1000+(+m[3]||0)):v}if(key=='tag')P.tags[i][j]=v.trim();if(key=='var')block().vars[i][j]=v.trim();
if(key=='par'){const o=ns[i].o[j];(o[3]||(o[3]={}))[d.par.split('.')[2]]=v.trim()}
if(key=='ox'){const o=ns[i].o[j],k=o[0]=='CALL'&&find(P,o[1].toUpperCase());if(k&&k.name[1]=='B'&&find(P,String(o[2]).toUpperCase())?.of!=k.name)o[2]=newBlock('DB',k.name)}
dirty=true;save();recheck();if(/^(ot|var)$/.test(key)||(/^(ox|op2)$/.test(key)&&ns[i].o[j][0]=='CALL'))render();else live()});
let open=['OB1'],selNet=null;
function selectNet(el){const n=block()?.nets[[...document.querySelectorAll('.net')].indexOf(el)];if(n!==selNet)pick=null;selNet=n;showSel()}
function showSel(){document.querySelectorAll('.net').forEach((el,i)=>el.classList.toggle('picked',block()?.nets[i]===selNet))}
function chrome(){open=open.filter(id=>!/^(OB|FC|FB|DB)/.test(id)||P.blocks.some(b=>b.name==id));if(!open.includes(cur))open.push(cur);
$('#tabs').innerHTML=open.map(id=>`<span><button data-a="go:${id}" class="${id==cur?'act':''}">${({dev:'Device',tags:'PLC tags',io:'Backup',help:'Help',about:'About',force:'Force table',wt:'Watch tables',types:'Data types'})[id]||(/^hmi\d/.test(id)?esc(P.hmi?.[id.slice(3)]?.name||'HMI'):id)}</button>${id!=cur?`<button data-close="${id}" aria-label="Close tab">×</button>`:''}</span>`).join('');
const use={};P.blocks.forEach(b=>b.nets.forEach((n,i)=>{const add=(x,how)=>{const k=x.replace(CMP,'$1').trim();if(!k)return;(use[k]||(use[k]=[])).push(`${b.name} N${i+1} ${how}`)};n.b.forEach(br=>walk(br,e=>add(e[1],'read')));n.o.forEach(o=>{add(o[1],o[0]);Object.values(o[3]||{}).forEach(a=>a&&add(a,'parameter'))})}));
$('#xref').innerHTML='<tr><th>Operand<th>Address<th>Used in</tr>'+Object.entries(use).map(([k,v])=>`<tr><td>${esc(k)}<td>${esc(addr(k))}<td>${esc(v.join(', '))}`).join('');
$('#tl').innerHTML=P.tags.map(t=>`<option value="${esc(t[0])}">${esc(t[1])}</option>`).join('');$('#pal').innerHTML=palette();filterPal()}
document.addEventListener('focusin',e=>{const n=e.target.closest('.net');if(n)selectNet(n)});
document.addEventListener('pointerdown',e=>{const n=e.target.closest('.net');if(n)selectNet(n)});
document.addEventListener('click',e=>{const t=e.target.closest('[data-ins]')||e.target,d=t.dataset;
document.querySelectorAll('header details').forEach(x=>{if(!x.contains(t)||t.tagName=='BUTTON')x.open=false});
if(d.close){open=open.filter(i=>i!=d.close);chrome()}
const show=d.p||(/^(compile|download|online|run|step|applystl|import|demo)$/.test(d.a)?'msg':'');
if(show){for(const id of['msg','watch','xref','trend','diag'])$('#'+id).hidden=id!=show;document.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('act',b.dataset.p==show))}
if(d.ins)insert(d.ins)});
document.addEventListener('dragstart',e=>{const v=e.target.dataset?.ins;if(v)e.dataTransfer.setData('text/plain',v)});
document.addEventListener('dragover',e=>{if(e.target.closest('.net'))e.preventDefault()});
document.addEventListener('drop',e=>{const n=e.target.closest('.net'),v=e.dataTransfer.getData('text/plain'),b=document.querySelector(`[data-ins="${v}"]`);if(n&&b){e.preventDefault();selNet=block().nets[[...document.querySelectorAll('.net')].indexOf(n)];pick=null;choose(e.target);b.click()}});
document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey))return;const typing=e.target.matches('input,textarea'),a=e.key=='Enter'?'compile':!typing&&e.key=='z'?'undo':!typing&&e.key=='y'?'redo':'';if(a){e.preventDefault();act(a)}});
document.addEventListener('click',e=>choose(e.target,e.shiftKey),true);
document.addEventListener('keydown',e=>{if((e.key=='Delete'||e.key=='Backspace')&&pick&&!pick.gap&&!e.target.matches('input,textarea,select')){e.preventDefault();act('delsel')}});
document.addEventListener('dblclick',e=>{const id=e.target.dataset?.neg;if(!id)return;const[i,path,k]=id.split('|'),el=series(block().nets[i],path)[k],g=el[0];el[0]=g==='P'?'N':g==='N'?'P':g^1;dirty=true;save();render()});
function filterPal(){const q=($('#find').value||'').toLowerCase();if(q==='0')return;document.querySelectorAll('#pal button').forEach(b=>b.hidden=!(b.dataset.ins+b.title).toLowerCase().includes(q))}
function theme(t){if(!document.documentElement)return;document.documentElement.dataset.theme=t;try{localStorage.setItem('plcstudio-theme',t)}catch(e){}}
try{theme(localStorage.getItem('plcstudio-theme')||'light')}catch(e){}
let held=null;
const press=t=>{const b=t.closest?.('[data-push]');if(b){held=b.dataset.push;mem[held]=true;live()}};
const release=()=>{const k=held;if(!k)return;held=null;setTimeout(()=>{mem[k]=!!document.querySelector(`[data-in="${k}"]`)?.checked;live()},150)};
document.addEventListener('pointerdown',e=>press(e.target));
for(const n of['pointerup','pointercancel','keyup'])document.addEventListener(n,release);
document.addEventListener('keydown',e=>{if((e.key==' '||e.key=='Enter')&&e.target.dataset?.push){e.preventDefault();return press(e.target)}
const mod=e.ctrlKey||e.metaKey,a=mod&&e.key.toLowerCase()=='s'?'save':mod&&e.key.toLowerCase()=='o'?'open':e.key=='F5'?(e.shiftKey?'stop':'run'):mod&&{b:'compile',l:'download',k:'online',m:'offline'}[e.key.toLowerCase()]||e.key=='F10'?'step':'';if(a){e.preventDefault();act(a)}});
document.addEventListener('input',e=>{if(e.target.id=='find')filterPal()});
document.addEventListener('change',e=>{if(e.target.id=='open')e.target.files[0]?.text().then(t=>{try{const p=JSON.parse(t);if(!valid(p))throw 0;stop();P=p;cur='OB1';pick=null;dirty=true;save();render();$('#msg').textContent='Project opened.'}catch(x){$('#msg').textContent='Open failed: this is not a PLC Studio project.'}})});
const KEYS={F2:'NO contact',F3:'NC contact',F7:'=',F8:'Parallel branch'};
document.addEventListener('keydown',e=>{if(KEYS[e.key]){e.preventDefault();insert(KEYS[e.key])}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=='r'&&block()){e.preventDefault();act('addn')}});
const hide=()=>{$('#ctx').hidden=true};
document.addEventListener('contextmenu',e=>{const n=e.target.closest('.net');if(!n)return;e.preventDefault();choose(e.target);const i=[...document.querySelectorAll('.net')].indexOf(n),x=e.target.closest('[data-e]')?.querySelector('input')?.value,m=$('#ctx');
m.innerHTML=(x&&online&&typ(x,block())=='BOOL'?[1,0].map(v=>`<button data-mod="${v}|${esc(x)}">Modify to ${v}</button>`).join(''):'')+(x!=null?btn('delsel','Delete element'):'')+btn('addn','Insert network')+btn('dup:'+i,'Duplicate network')+btn('deln:'+i,'Delete network');
m.hidden=false;m.style.left=Math.min(e.clientX,innerWidth-190)+'px';m.style.top=Math.min(e.clientY,innerHeight-180)+'px'});
document.addEventListener('click',e=>{const d=e.target.dataset||{};if(d.mod){const[v,x]=d.mod.split('|');mem[addr(x,P.tags,P.blocks.find(b=>b.of==cur)?.name)]=v=='1';live()}if(d.goto){const[b,n]=d.goto.split('|');if(find(P,b)){act('go:'+b);document.querySelectorAll('.net')[n-1]?.scrollIntoView()}}hide()});
