const PANELS={'KTP400 Basic':[480,272],'KTP700 Basic':[800,480],'KTP900 Basic':[800,480],'KTP1200 Basic':[1280,800],'TP1500 Comfort':[1280,800],Custom:[640,400]};
const LIB={'Basic objects':['Line','Rectangle','Circle','Text field'],Elements:['I/O field','Button','Switch','Bar','Gauge','Slider','Date/time'],Graphics:['Lamp','Motor','Pump','Valve','Tank','Conveyor'],Controls:['Alarm view','Trend view']};
const EVENTS=['none','Set bit while pressed','Set bit','Reset bit','Invert bit','Set value','Activate screen'];
let simOn=false,simScr=0,hs=0,ho=-1,drag=null,hheld=null,htr={};
const dev=()=>P.hmi?.[+cur.slice(3)],scr=()=>dev()?.screens[hs]||dev()?.screens[0];
const hobj=(t,o)=>({t,x:20,y:20,w:{'Alarm view':320,'Trend view':300,'Text field':120,Line:120,Slider:160,Conveyor:160}[t]||80,h:{'Alarm view':120,'Trend view':140,'Text field':28,Line:4,Slider:28,Button:40,'I/O field':30,'Date/time':28}[t]||80,text:t,tag:'',bg:'#d9dee5',fg:'#17293a',on:'#14b861',fs:14,min:0,max:100,unit:'',ev:'none',arg:'',vis:'',blink:'',...o});
const get=t=>t&&!(simOn&&offl)?mem[addr(t)]||0:0,put=(t,v)=>{if(!(simOn&&offl)&&t&&typ(t,{name:''})){mem[addr(t)]=v;live()}};
function draw(o,d){const v=get(o.tag),c=esc(v?o.on:o.bg),k=Math.max(0,Math.min(1,(v-o.min)/((o.max-o.min)||1))),T=esc(o.text),
svg=b=>`<svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" stroke="${esc(o.fg)}" stroke-width="3" fill="${c}">${b}</svg>`,box=(b,s='')=>`<div class="hb" style="background:${esc(o.bg)};${s}">${b}</div>`;
switch(o.t){
case'Line':return`<div style="height:100%;background:${esc(o.fg)}"></div>`;
case'Rectangle':return box('');case'Circle':return box('','border-radius:50%');case'Text field':return box(T,'background:none;border:0');
case'I/O field':return`<input data-sv="1" value="${esc(v===true?1:v)}" aria-label="${T}" style="width:${o.unit?75:100}%;height:100%">${esc(o.unit)}`;
case'Button':return box(T,'box-shadow:inset 0 -3px #0003');
case'Switch':return box(v?'ON':'OFF',`background:${c};border-radius:20px`);
case'Bar':return box(`<i style="position:absolute;bottom:0;left:0;right:0;height:${k*100}%;background:${esc(o.on)}"></i>`);
case'Slider':return`<input data-sv="1" type="range" min="${+o.min}" max="${+o.max}" value="${+v}" aria-label="${T}" style="width:100%">`;
case'Gauge':{const a=Math.PI*(1-k);return svg(`<path d="M10 70A40 40 0 0 1 90 70" fill="none"/><path d="M50 70L${50+34*Math.cos(a)} ${70-34*Math.sin(a)}"/><text x="50" y="92" text-anchor="middle" stroke="none" fill="${esc(o.fg)}">${+v}${esc(o.unit)}</text>`)}
case'Lamp':return svg('<circle cx="50" cy="50" r="42"/>');
case'Motor':return svg(`<circle cx="50" cy="50" r="42"/><text x="50" y="66" font-size="46" text-anchor="middle" stroke="none" fill="${esc(o.fg)}">M</text>`);
case'Pump':return svg('<circle cx="50" cy="50" r="42"/><path d="M30 18L92 50L30 82" fill="none"/>');
case'Valve':return svg('<path d="M8 25L92 75V25L8 75Z"/>');
case'Tank':return svg(`<rect x="10" y="5" width="80" height="90" rx="10" fill="${esc(o.bg)}"/><rect x="12" y="${93-k*86}" width="76" height="${k*86}" fill="${esc(o.on)}" stroke="none"/>`);
case'Conveyor':return svg('<path d="M15 35H85C105 35 105 75 85 75H15C-5 75-5 35 15 35Z"/><path d="M15 55h1M50 55h1M85 55h1" stroke-width="14"/>');
case'Date/time':return box(new Date().toLocaleString());
case'Alarm view':return box('<table><tr><th>Class<th>Alarm text</tr>'+d.alarms.split('\n').map(l=>l.split(';').map(x=>x.trim())).filter(a=>a[1]&&get(a[0])).map(a=>`<tr><td>${esc(a[2]||'Errors')}<td>${esc(a[1])}`).join('')+'</table>','display:block;overflow:auto');
case'Trend view':return svg(`<rect width="100" height="100" fill="${esc(o.bg)}"/><polyline fill="none" stroke="${esc(o.on)}" points="${(htr[o.tag]||[]).map((n,i)=>i+','+(100-Math.max(0,Math.min(1,(n-o.min)/((o.max-o.min)||1)))*100)).join(' ')}"/>`)}return''}
const hstyle=o=>`left:${+o.x}px;top:${+o.y}px;width:${+o.w}px;height:${+o.h}px;color:${esc(o.fg)};font-size:${+o.fs}px`;
function canvas(d,s,sim){const[w,h]=d.panel=='Custom'?[+d.w,+d.h]:PANELS[d.panel]||[800,480];return{w,h,html:`<div id="${sim?'scv':'cv'}" class="cv" style="width:${w}px;height:${h}px;background:${esc(d.bg)}">${s.objs.map((o,i)=>`<div class="ho${!sim&&i==ho?' hsel':''}" data-h="${i}" style="${hstyle(o)}">${draw(o,d)}${!sim&&i==ho?'<b class="rz"></b>':''}</div>`).join('')}</div>`}}
const hb=(a,t)=>`<button data-hm="${a}">${t}</button>`;
function field(l,attr,v,type='text',list){return`<label>${l}${list?`<select ${attr}>${list.map(x=>`<option${x==v?' selected':''}>${esc(x)}</option>`).join('')}</select>`:`<input ${attr} type="${type}" value="${esc(v)}"${/tag|vis|blink/.test(attr)?' list="tl"':''}>`}</label>`}
function hmiEditor(){const d=dev();if(!d)return'<p>This HMI device was removed.</p>';if(!d.screens[hs])hs=0;const s=scr(),o=s.objs[ho],names=d.screens.map(x=>x.name);
const P_=(l,k,type,list)=>field(l,`data-hp="${k}"`,o[k],type,list),C=(l,k,type,list)=>field(l,`data-hc="${k}"`,d[k],type,list),g=(t,h)=>`<details open><summary>${t}</summary>${h}</details>`;
const props=o?g('General',P_('Text','text')+P_('Process tag','tag'))+g('Appearance',P_('Background','bg','color')+P_('Foreground','fg','color')+P_('On / fill colour','on','color')+P_('Font size','fs','number'))+g('Layout',['x','y','w','h'].map(k=>P_(k.toUpperCase(),k,'number')).join(''))+g('Limits',P_('Minimum','min','number')+P_('Maximum','max','number')+P_('Unit','unit'))+g('Animations',P_('Visible when tag','vis')+P_('Flash when tag','blink'))+g('Events',P_('On press','ev','',EVENTS)+P_('Value or screen','arg'))+hb('dup','Duplicate')+hb('front','To front')+hb('back','To back')+hb('del','Delete')
:g('Device configuration',C('Device name','name')+C('Panel type','panel','',Object.keys(PANELS))+(d.panel=='Custom'?C('Width','w','number')+C('Height','h','number'):'')+C('IP address','ip')+C('PLC connection','conn','',['PLC_1'])+C('Start screen','start','',names)+C('Screen background','bg','color'))+g('Screen',field('Screen name','data-hc="screen"',s.name))+g('HMI alarms (tag; text; class)',`<textarea data-hc="alarms" style="min-height:90px">${esc(d.alarms)}</textarea>`);
return`<div class="htb"><select data-hc="hs" aria-label="Screen">${names.map((n,i)=>`<option value="${i}"${i==hs?' selected':''}>${esc(n)}</option>`).join('')}</select>${hb('adds','+ Screen')}${hb('dels','Delete screen')}${hb('cfg','Device settings')}${hb('deld','Remove device')}${hb('sim','▶ SIM View')}</div><div class="hed"><div class="hlib">${Object.entries(LIB).map(([n,l])=>g(n,l.map(t=>`<button draggable="true" data-hm="add" data-lib="${t}">${t}</button>`).join(''))).join('')}</div><div class="hwork">${canvas(d,s).html}</div><div class="hprop">${props}</div></div>`}
function simOpen(){const d=dev();simOn=true;simScr=Math.max(0,d.screens.findIndex(s=>s.name==d.start));const c=canvas(d,d.screens[simScr],1),z=Math.min(1,(innerWidth-40)/c.w,(innerHeight-100)/c.h);
$('#sim').innerHTML=`<div class="htb"><b>${esc(d.name)} simulation</b><span id="scpu"></span>${hb('go','Download and run')}${hb('close','Close SIM View')}</div><div style="zoom:${z}">${c.html}</div>`;$('#sim').hidden=false;hmiLive()}
function hmiLive(){$('main').classList.toggle('hm',/^(hmi\d|dev$)/.test(cur));if(!simOn)return;const d=P.hmi?.[+cur.slice(3)];if(!d)return;const s=d.screens[simScr];$('#scpu').textContent=(offl=!linked(d))?'No connection to PLC: check the network settings':timer?'CPU in RUN':'CPU in STOP';
if(timer)for(const o of s.objs)if(o.t=='Trend view'&&o.tag){const a=htr[o.tag]||(htr[o.tag]=[]);a.push(+get(o.tag));if(a.length>101)a.shift()}
document.querySelectorAll('#scv .ho').forEach(e=>{const o=s.objs[e.dataset.h];e.hidden=!!o.vis&&!get(o.vis);e.classList.toggle('fl',!!o.blink&&!!get(o.blink));const h=draw(o,d);if(e._h!==h&&!e.contains(document.activeElement)){e.innerHTML=e._h=h}})}
function hsave(){save();render()}
function hcmd(c,el){const d=dev(),s=d&&scr(),o=s?.objs[ho];
if(c=='dev'){P.hmi=P.hmi||[];const n=P.hmi.push({name:'HMI_'+(P.hmi.length+1),panel:'KTP700 Basic',w:640,h:400,ip:'192.168.0.2',conn:'PLC_1',start:'Screen_1',bg:'#eef1f5',alarms:'I0.2; Motor overload; Errors',screens:[{name:'Screen_1',objs:[hobj('Button',{text:'Start',tag:'Start',ev:EVENTS[1]}),hobj('Button',{x:120,text:'Stop',tag:'Stop',ev:EVENTS[1]}),hobj('Motor',{y:90,tag:'Motor'}),hobj('Pump',{x:120,y:90,tag:'Pump'}),hobj('Tank',{x:240,y:90,h:160,tag:'Level',max:27648}),hobj('Alarm view',{x:20,y:280})]}]})-1;cur='hmi'+n;hs=0;ho=-1}
else if(c=='add'){s.objs.push(hobj(el.dataset.lib,{x:40,y:40}));ho=s.objs.length-1}
else if(c=='dup'){s.objs.push({...o,x:+o.x+15,y:+o.y+15});ho=s.objs.length-1}
else if(c=='del'){s.objs.splice(ho,1);ho=-1}
else if(c=='front'||c=='back'){s.objs.splice(ho,1);c=='front'?s.objs.push(o):s.objs.unshift(o);ho=c=='front'?s.objs.length-1:0}
else if(c=='adds'){let n=1;while(d.screens.some(x=>x.name=='Screen_'+n))n++;hs=d.screens.push({name:'Screen_'+n,objs:[]})-1;ho=-1}
else if(c=='dels'){if(d.screens.length<2)return;d.screens.splice(hs,1);hs=0;ho=-1}
else if(c=='cfg'){ho=-1;return render()}
else if(c=='deld'){P.hmi.splice(+cur.slice(3),1);cur='OB1'}
else if(c=='sim')return simOpen();
else if(c=='close'){simOn=false;$('#sim').hidden=true;return render()}
else if(c=='go'){if(compile())run();return}
hsave()}
document.addEventListener('click',e=>{const t=e.target.closest('[data-hm]');if(t)hcmd(t.dataset.hm,t)});
document.addEventListener('change',e=>{const t=e.target,{hp,hc,sv}=t.dataset;if(sv){const h=t.closest('.ho');t.blur();return put(dev().screens[simScr].objs[h.dataset.h].tag,+t.value||0)}
if(hp){scr().objs[ho][hp]=t.value;hsave()}else if(hc){if(hc=='hs'){hs=+t.value;ho=-1;return render()}if(hc=='screen'){const s=scr();if(dev().start==s.name)dev().start=t.value;s.name=t.value}else dev()[hc]=t.value;hsave()}});
document.addEventListener('dragstart',e=>{const t=e.target.dataset?.lib;if(t)e.dataTransfer.setData('text/hmi',t)});
document.addEventListener('dragover',e=>{if(e.target.closest('#cv'))e.preventDefault()});
document.addEventListener('drop',e=>{const c=e.target.closest('#cv'),t=e.dataTransfer.getData('text/hmi');if(!c||!t)return;e.preventDefault();const r=c.getBoundingClientRect();ho=scr().objs.push(hobj(t,{x:Math.round(e.clientX-r.left),y:Math.round(e.clientY-r.top)}))-1;hsave()});
document.addEventListener('pointerdown',e=>{const h=e.target.closest('.ho');if(e.target.closest('#cv')){if(!h){if(ho>=0){ho=-1;render()}return}e.preventDefault();ho=+h.dataset.h;const o=scr().objs[ho];drag={o,size:e.target.matches('.rz'),x:e.clientX,y:e.clientY,a:{...o}};return render()}
if(!h||!e.target.closest('#scv'))return;const d=dev(),o=d.screens[simScr].objs[h.dataset.h];if(o.t=='Switch')return put(o.tag,!get(o.tag));const n=EVENTS.indexOf(o.ev);
if(n==1){hheld=o.tag;put(o.tag,true)}else if(n==2||n==3)put(o.tag,n==2);else if(n==4)put(o.tag,!get(o.tag));else if(n==5)put(o.tag,+o.arg||0);else if(n==6){const i=d.screens.findIndex(s=>s.name==o.arg);if(i>=0){simScr=i;$('#scv').outerHTML=canvas(d,d.screens[i],1).html}}});
document.addEventListener('pointermove',e=>{if(!drag)return;const{o,a,size}=drag,snap=v=>Math.max(0,Math.round(v/5)*5),dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!dx&&!dy)return;drag.moved=true;if(size){o.w=Math.max(10,snap(+a.w+dx));o.h=Math.max(5,snap(+a.h+dy))}else{o.x=snap(+a.x+dx);o.y=snap(+a.y+dy)}document.querySelector(`#cv [data-h="${ho}"]`).style.cssText=hstyle(o)});
document.addEventListener('pointerup',()=>{if(drag?.moved)hsave();drag=null;const t=hheld;if(t){hheld=null;setTimeout(()=>put(t,false),150)}});
document.addEventListener('keydown',e=>{if(!/^hmi\d/.test(cur)||simOn||ho<0||e.target.matches('input,select,textarea'))return;const o=scr().objs[ho],m={ArrowLeft:['x',-1],ArrowRight:['x',1],ArrowUp:['y',-1],ArrowDown:['y',1]}[e.key];if(m){e.preventDefault();o[m[0]]=+o[m[0]]+m[1];hsave()}else if(e.key=='Delete')hcmd('del')});
