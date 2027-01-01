const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const KEY='plcstudio1',TYPES=['=','S','R','TON','TOF','TP','CTU','CTD','CTUD','MOVE','ADD','SUB','MUL','DIV','MOD','SHL','SHR','LIMIT','SCALE','PID','CALL'];
const c=(a,n=0)=>[n,a],net=(t,b,o)=>({t,b,o});
function demo(){return{blocks:[
{name:'OB1',nets:[net('Motor start/stop with seal-in',[[c('Start'),c('Stop',1),c('Overload',1)],[c('Motor'),c('Stop',1),c('Overload',1)]],[['=','Motor','']]),
net('Call tank control',[[]],[['CALL','FC1','']]),
net('Conveyor instance',[[]],[['CALL','FB1','DB2',{Start:'Sensor',Stop:'Stop',Run:'Q0.3'}]])]},
{name:'FB1',vars:[['Start','IN','BOOL','0'],['Stop','IN','BOOL','0'],['Run','OUT','BOOL','0'],['Delay','STAT','TIMER',''],['Starts','STAT','COUNTER','']],nets:[net('Seal-in',[[c('#Start'),c('#Stop',1)],[c('#Run'),c('#Stop',1)]],[['=','#Run','']]),net('Count starts',[[c('#Run')]],[['CTU','#Starts','5']]),net('Running for 2 s',[[c('#Run')]],[['TON','#Delay','2000']]),net('Store status',[[c('#Delay')]],[['=','DB1.AtSpeed','']])]},
{name:'DB1',nets:[],vars:[['AtSpeed','VAR','BOOL','0'],['Setpoint','VAR','INT','8000']]},
{name:'DB2',nets:[],of:'FB1'},
{name:'FC1',nets:[net('Pump starts at low level',[[c('Level<8000')]],[['S','Pump','']]),
net('Pump stops at high level',[[c('Level>20000')]],[['R','Pump','']]),
net('Lamp after motor runs 3 s',[[c('Motor')]],[['TON','T1','3000']]),
net('Run lamp',[[c('T1')]],[['=','Lamp','']])]}],
tags:[['Start','I0.0'],['Stop','I0.1'],['Overload','I0.2'],['Sensor','I0.3'],['Motor','Q0.0'],['Pump','Q0.1'],['Lamp','Q0.2'],['Level','IW64'],['Temp','IW66']]}}
let P,cur='OB1',view='LAD',mem={},T={},C={},prog=null,timer=null,trace={},dirty=true,tank=25,speed=0,stl='';
try{P=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!valid(P))P=demo();
function valid(p){return !!p&&Array.isArray(p.tags)&&Array.isArray(p.blocks)&&p.blocks.some(b=>b.name=='OB1')&&p.blocks.every(b=>/^(OB|FC|FB|DB)\d+$/.test(b.name)&&b.nets.every(n=>n.b.every(Array.isArray)&&Array.isArray(n.o)))}
let undo=[],redo=[],last,shut=new Set();
const save=()=>{const s=JSON.stringify(P);if(s!=last){undo.push(last);if(undo.length>50)undo.shift();redo=[];last=s}try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}};
const block=()=>P.blocks.find(b=>b.name==cur);
