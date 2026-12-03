const c=document.getElementById('c'),x=c.getContext('2d'),W=360,H=600;
const LV=[
 {n:5,G:[[0,1],[2,3,4],[1,2,3]],rate:.022,surge:0},
 {n:6,G:[[0,1,4,5],[0,1,2,3],[1,2,3,4,5],[2,3,4]],rate:.03,surge:1}
];
const F=[262,294,330,392,440,523];
let lv=0,st='title',b=[],g=0,w=.2,ok=0,sg=7,note='',nt=0,rot=[],lock=0,aud;
function snd(f,d=1.2,v=.12){try{aud=aud||new(window.AudioContext||window.webkitAudioContext)();const o=aud.createOscillator(),n=aud.createGain();o.type='triangle';o.frequency.value=f;n.gain.setValueAtTime(v,aud.currentTime);n.gain.exponentialRampToValueAtTime(.001,aud.currentTime+d);o.connect(n).connect(aud.destination);o.start();o.stop(aud.currentTime+d)}catch(e){}}
function pos(i){return{x:32+i*(W-64)/(b.length-1),y:340+(i%2)*36}}
function begin(i){lv=i;b=[];for(let k=0;k<LV[i].n;k++)b.push({r:0,p:0,d:0});g=0;w=.2;ok=0;sg=7;note='';nt=0;st='play';lock=Date.now()}
function ring(i,d){if(b[i].d>0)return;b[i].r=Math.max(b[i].r,d);snd(F[i])}
function hit(i){if(b[i].d>0)return;ring(i,1.8);for(const j of[i-1,i+1])if(b[j]&&b[j].d<=0)b[j].p=.2}
function on(){return b.map((q,i)=>q.r>0?i:-1).filter(i=>i>=0)}
