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
function tick(dt){
 if(st!='play')return;
 const T=LV[lv];w+=T.rate*dt;nt-=dt;
 if(T.surge&&(sg-=dt)<=0){sg=7;w+=.05;const i=Math.floor(Math.random()*b.length);b[i].d=2.2;b[i].r=0;b[i].p=0;note='Monsoon surge!';nt=1.6}
 b.forEach((q,i)=>{q.r-=dt;q.d-=dt;if(q.p>0){q.p-=dt;if(q.p<=0)ring(i,1.4)}});
 for(let i=0;i<b.length-1;i++)rot[i]=(rot[i]||0)+((b[i].r>0||b[i+1].r>0)?5*dt:0);
 const s=on(),t=T.G[g];
 if(s.length==t.length&&s.every((v,k)=>v==t[k]))ok+=dt;else ok=0;
 if(ok>.15){
  ok=0;g++;w=Math.max(0,w-.2);
  t.forEach((v,k)=>setTimeout(()=>snd(F[v]*2,1.4),k*90));
  b.forEach(q=>{q.r=0;q.p=0});note='Gate unlocked!';nt=1.2;
  if(g>=T.G.length)st=lv<1?'win':'done';
 } else if(w>=1)st='lose';
}
function T(s,px,py,sz=16,col='#fff',al='center'){x.fillStyle=col;x.font='600 '+sz+'px system-ui,sans-serif';x.textAlign=al;x.fillText(s,px,py)}
function ov(a,l){x.fillStyle='rgba(10,20,10,.78)';x.fillRect(20,150,W-40,300);T(a,W/2,205,26,'#ffd86b');l.forEach((s,i)=>T(s,W/2,250+i*28,15));}
