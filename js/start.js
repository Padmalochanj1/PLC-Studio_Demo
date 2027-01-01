{const dlg=$('#start'),saved=()=>{try{return !!localStorage.getItem(KEY)}catch(e){return false}};let ask='';
const label={};dlg.querySelectorAll('[data-s] span').forEach(x=>label[x.parentNode.dataset.s]=x.textContent);
const show=()=>{ask='';dlg.querySelectorAll('[data-s] span').forEach(x=>x.textContent=label[x.parentNode.dataset.s]);dlg.querySelector('.cont').hidden=!saved();if(!dlg.open)dlg.showModal()};
document.addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b)return;const k=b.dataset.s;if(k=='show')return show();
if(k=='open'){$('#open').value='';return $('#open').click()}
if((k=='new'||k=='demo')&&saved()&&ask!=k){ask=k;b.querySelector('span').textContent='This replaces your saved project. Click again to confirm.';return}
if(k=='new'||(k=='demo'&&saved())){act(k);act(k);$('#msg').textContent=k=='new'?'New project ready. Click a wire in Network 1, then add an instruction.':'Demo loaded. Follow the three steps above.'}
dlg.close()});
$('#open').addEventListener('change',()=>dlg.close());show()}
{const io=$('#io'),deco=()=>io.querySelectorAll('[data-in]').forEach(c=>{const a=c.dataset.in,l=c.parentNode;let s=l.querySelector('small');if(!s)l.append(s=document.createElement('small'));s.textContent=P.tags.find(t=>t[1]==a)?.[0]||'';l.parentNode.querySelector('button')?.setAttribute('aria-label','Push '+a)});new MutationObserver(deco).observe(io,{childList:true});document.addEventListener('change',deco);deco()}
function askDelete(name){const d=$('#db'),b=find(P,name);d.dataset.name=name;$('#dbh').textContent='Delete block '+name+'?';$('#dbm').textContent=(b.desc?b.desc+'. ':'')+'This removes its logic and variables. Calls to '+name+' will no longer compile.';$('#dbl').textContent='Type '+name+' to confirm';$('#dbn').value='';$('#dbok').disabled=true;d.showModal();$('#dbn').focus()}
{const nb=$('#nb'),del=$('#db'),t=$('#nbt'),n=$('#nbn');
for(const d of[nb,del])for(const ev of['change','input','keydown'])d.addEventListener(ev,e=>e.stopPropagation());
const suggest=()=>{const k=t.value=='SCL'?'FC':t.value;let i=1;while(find(P,k+i))i++;n.value=k=='OB'?(find(P,'OB35')?'OB100':'OB35'):k+i;$('#nbe').textContent=''};
const openNb=e=>{if(!e.target.closest('[data-nb]'))return;t.value='FC';$('#nbd').value='';suggest();nb.showModal();n.select()};
document.addEventListener('click',openNb);
t.addEventListener('change',suggest);$('#nbc').onclick=()=>nb.close();$('#dbc').onclick=()=>del.close();
const add=()=>{const k=t.value,p=k=='SCL'?'FC':k,name=n.value.trim().toUpperCase(),ok=k=='OB'?/^OB(35|100)$/.test(name):new RegExp('^'+p+'[1-9]\\d*$').test(name);
if(!ok){$('#nbe').textContent=k=='OB'?'Use OB35 or OB100.':'Use '+p+' followed by a number, such as '+p+'1.';return}
if(find(P,name)){$('#nbe').textContent=name+' already exists. Choose another number.';return}
const b={name,nets:[],desc:$('#nbd').value.trim()};if(k=='FB'||k=='DB')b.vars=[];if(k=='SCL')b.scl='// Call this block from OB1\n';P.blocks.push(b);nb.close();cur=name;pick=null;dirty=true;save();render()};
$('#nbok').onclick=add;for(const i of[n,$('#nbd')])i.addEventListener('keydown',e=>{if(e.key=='Enter'){e.preventDefault();add()}});
$('#dbn').addEventListener('input',e=>$('#dbok').disabled=e.target.value.trim().toUpperCase()!=del.dataset.name);
$('#dbok').onclick=()=>{P.blocks=P.blocks.filter(b=>b.name!=del.dataset.name);del.close();cur='OB1';pick=null;dirty=true;save();render()}}
