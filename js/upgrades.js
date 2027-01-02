{let clip=null,zoom=1;const ed=$('#ed'),done=()=>{pick=null;dirty=true;save();render()};
const typing=e=>e.target.matches('input,textarea,select'),listOf=(ns,s)=>{const[i,path,k]=s.split('|');return{n:ns[+i],l:series(ns[+i],path),k:+k}};
document.addEventListener('keydown',e=>{const key=e.key.toLowerCase(),ns=block()?.nets;if(!(e.ctrlKey||e.metaKey)||!'cv'.includes(key)||typing(e)||!ns||view=='STL')return;
if(key=='c'){if(pick&&!pick.gap){const[lo,hi]=[pick.k,pick.end??pick.k].sort((a,b)=>a-b);clip={els:structuredClone(series(ns[pick.i],pick.path).slice(lo,hi+1))}}else if(ns.includes(selNet))clip={net:structuredClone(selNet)};else return}
else if(clip?.net)ns.splice(ns.includes(selNet)?ns.indexOf(selNet)+1:ns.length,0,structuredClone(clip.net));
else if(clip&&pick&&pick.path!='o')series(ns[pick.i],pick.path).splice(pick.gap?pick.k:Math.max(pick.k,pick.end??0)+1,0,...structuredClone(clip.els));
else return;e.preventDefault();if(key=='v')done()});
const mark=()=>ed.querySelectorAll('[data-neg]').forEach(b=>b.draggable=true);new MutationObserver(mark).observe(ed,{childList:true,subtree:true});mark();
document.addEventListener('dragstart',e=>{const s=e.target.dataset?.neg;if(s)e.dataTransfer.setData('text/x-el',s)});
document.addEventListener('drop',e=>{const from=e.dataTransfer.getData('text/x-el'),to=e.target.closest('[data-g],[data-e]');if(!from||!to)return;e.preventDefault();
const ns=block().nets,a=listOf(ns,from),b=listOf(ns,to.dataset.g??to.dataset.e);let k=b.k;const[el]=a.l.splice(a.k,1);if(a.l===b.l&&a.k<k)k--;b.l.splice(k,0,el);
for(const n of new Set([a.n,b.n])){n.b.forEach(tidy);n.b=n.b.filter(x=>x.length);if(!n.b.length)n.b=[[]]}done()});
const setZoom=z=>{zoom=Math.max(.5,Math.min(2,z));document.documentElement.style.setProperty('--z',zoom)};
ed.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();setZoom(zoom-Math.sign(e.deltaY)*.1)}},{passive:false});
const add=(id,text,fn)=>{const b=document.createElement('button');b.id=id;b.textContent=text;b.onclick=fn;$('#bar').append(b)};
add('zout','Zoom out',()=>setZoom(zoom-.1));add('zin','Zoom in',()=>setZoom(zoom+.1));
add('hwtags','Tags from hardware',()=>{let count=0;const put=a=>{const name='HW_'+a.replace('.','_');if(!P.tags.some(t=>t[1].toUpperCase()==a||t[0]==name)){P.tags.push([name,a]);count++}};
for(const s of hw().slots){const[ib,qb,an]=MODS[s.m]||[0,0];for(const[size,start,d]of[[ib,+s.i,'I'],[qb,+s.q,'Q']])for(let B=0;B<size;B+=an?2:1)if(an)put(d+'W'+(start+B));else for(let x=0;x<8;x++)put(`${d}${start+B}.${x}`)}
done();$('#msg').textContent=hw().slots.length?`Added ${count} tags from the configured I/O modules.`:'Add I/O modules in device configuration first.'})}
