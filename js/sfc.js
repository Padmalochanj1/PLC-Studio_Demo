{const b=document.createElement('button');b.id='newsfc';b.textContent='New sequence (SFC)';$('#bar').append(b);
b.onclick=()=>{const id=newBlock('SCL');find(P,id).scl='SFC\n// Steps list the bits that are on while active\nSTEP Idle;\nSTEP Fill: M10.0;\nSTEP Mix: M10.1;\nSTEP Heat: M10.2;\nTRANS Idle -> Fill WHEN I0.0;\nTRANS Fill -> Mix, Heat WHEN I0.3;\nTRANS Mix, Heat -> Idle WHEN I0.1;\n';
find(P,'OB1').nets.push(net('Call sequence '+id,[[]],[['CALL',id,'']]));cur=id;pick=null;dirty=true;save();render()};
const base=live;live=function(){base();const src=(block()?.scl||'').replace(/\/\/.*/g,'');let el=$('#sfc');
if(!/^\s*SFC\b/i.test(src)){el?.remove();return}
if(!el){el=document.createElement('div');el.id='sfc';$('#ed').append(el)}
const tr=[...src.matchAll(/\bTRANS\s+([\w\s,]+?)->([\w\s,]+?)\s+WHEN\s+([^;]+);/gi)];
const h=[...src.matchAll(/\bSTEP\s+(\w+)\s*(?::([^;]*))?;/gi)].map(([,s,a=''])=>`<div class="st${online&&timer&&mem[(cur+'.@'+s).toUpperCase()]?' on':''}"><b>${esc(s)}</b><small>${esc(a)}</small>${tr.filter(t=>t[1].split(',').some(n=>n.trim().toUpperCase()==s.toUpperCase())).map(t=>`<div>when ${esc(t[3])}, go to ${esc(t[2].trim())}</div>`).join('')}</div>`).join('');
if(el.innerHTML!=h)el.innerHTML=h}}
