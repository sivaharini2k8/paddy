
const c = document.getElementById('c');
const x = c.getContext('2d');
const W = 360, H = 600;

// Phase 30 - Final Game Polish
const LV = [
  { n:5, G:[[0,1],[2,3,4],[1,2,3]], rate:.022, surge:0 },
  { n:6, G:[[0,1,4,5],[0,1,2,3],[1,2,3,4,5],[2,3,4]], rate:.03, surge:1 },
  { n:7, G:[[0,2,4],[1,3,5,6],[0,1,3,5],[2,3,4,5,6]], rate:.034, surge:1 },
  { n:8, G:[[0,2,4,6],[1,3,5,7],[0,1,4,5],[2,3,6,7],[0,2,3,5,7]], rate:.038, surge:1 },
  {
    n:9,
    G:[
      [0,2,4,6,8],
      [1,3,5,7],
      [0,1,3,5,7],
      [2,4,6,8],
      [0,2,3,5,6,8],
      [1,2,4,6,7]
    ],
    rate:.042,
    surge:2
  }
];

const F = [262,294,330,392,440,523,587,659,784];

let lv=0, st='title', b=[], g=0, w=.2, ok=0;
let sg=15, note='', nt=0, rot=[], lock=0, aud;
let waterTime=0;
let splashes=[];
let waterRipples=[];

let transitionTime=0;
let transitionActive=false;
let transitionNext='win';

let celebrationParticles=[];
let celebrationActive=false;

let scores=[0,0,0,0,0];
let bestScores=[0,0,0,0,0];
let levelUnlocked=[true,false,false,false,false];

// Phase 24 - Ambient Fireflies
let ambientParticles=[];

function createAmbientParticles() {
  ambientParticles=[];
  for(let i=0;i<28;i++) {
    ambientParticles.push({
      x:Math.random()*W,
      y:100+Math.random()*450,
      size:1.5+Math.random()*2,
      speed:8+Math.random()*15,
      phase:Math.random()*Math.PI*2
    });
  }
}

function updateAmbientParticles(dt) {
  ambientParticles.forEach(p=>{
    p.y-=p.speed*dt;
    p.phase+=dt*2;
    if(p.y<90) {
      p.y=H;
      p.x=Math.random()*W;
    }
  });
}

function drawAmbientParticles() {
  ambientParticles.forEach(p=>{
    const glow=.3+Math.sin(p.phase)*.3;
    x.save();
    x.globalAlpha=glow;
    x.fillStyle='#fff4a8';
    x.shadowColor='#fff0a0';
    x.shadowBlur=12;
    x.beginPath();
    x.arc(p.x,p.y,p.size,0,Math.PI*2);
    x.fill();
    x.restore();
  });
  x.globalAlpha=1;
}

createAmbientParticles();

function loadProgress() {
  try {
    for(let i=1;i<5;i++) {
      levelUnlocked[i]=
        localStorage.getItem('paddyLevel'+(i+1)+'Unlocked')==='true';
    }
    for(let i=0;i<5;i++) {
      scores[i]=0;
      bestScores[i]=Number(
        localStorage.getItem('paddyBestScore'+(i+1))
      )||0;
    }
  } catch(e) {}
}

function unlockLevel(i) {
  if(i<0||i>=5) return;
  levelUnlocked[i]=true;
  try {
    localStorage.setItem('paddyLevel'+(i+1)+'Unlocked','true');
  } catch(e) {}
}

loadProgress();

// Pause / Resume
let paused=false;

function togglePause() {
  if(st!=='play') return;
  paused=!paused;
}

function resumeGame() {
  paused=false;
}

// Game Statistics
let totalGamesPlayed=0;
let totalGatesCompleted=0;
let totalBellsPlayed=0;

function loadGameStats() {
  try {
    totalGamesPlayed=Number(localStorage.getItem('paddyTotalGames'))||0;
    totalGatesCompleted=Number(localStorage.getItem('paddyTotalGates'))||0;
    totalBellsPlayed=Number(localStorage.getItem('paddyTotalBells'))||0;
  } catch(e) {}
}

function saveGameStats() {
  try {
    localStorage.setItem('paddyTotalGames',totalGamesPlayed);
    localStorage.setItem('paddyTotalGates',totalGatesCompleted);
    localStorage.setItem('paddyTotalBells',totalBellsPlayed);
  } catch(e) {}
}

loadGameStats();

// Achievement System
const achievementList = [
  {id:'firstBell',name:'First Bell',desc:'Strike your first bell'},
  {id:'gateOpener',name:'Gate Opener',desc:'Complete your first gate'},
  {id:'bellMaster',name:'Bell Master',desc:'Play 10 bells'},
  {id:'levelChampion',name:'Level 1 Champion',desc:'Complete Level 1'},
  {id:'paddyLegend',name:'Paddy Legend',desc:'Complete original levels'},
  {id:'waterMaster',name:'Water Master',desc:'Complete Level 3'},
  {id:'ancientGuardian',name:'Ancient Guardian',desc:'Complete Level 4'},
  {id:'royalGuardian',name:'Royal Guardian',desc:'Complete Level 5'}
];

let unlockedAchievements=[];
let achievementMessage='';
let achievementTimer=0;

function loadAchievements() {
  try {
    unlockedAchievements=
      JSON.parse(localStorage.getItem('paddyAchievements'))||[];
  } catch(e) {
    unlockedAchievements=[];
  }
}

function saveAchievements() {
  try {
    localStorage.setItem(
      'paddyAchievements',
      JSON.stringify(unlockedAchievements)
    );
  } catch(e) {}
}

function unlockAchievement(id) {
  if(unlockedAchievements.includes(id)) return;
  const achievement=achievementList.find(a=>a.id===id);
  if(!achievement) return;
  unlockedAchievements.push(id);
  saveAchievements();
  achievementMessage='Achievement: '+achievement.name;
  achievementTimer=3;
}

loadAchievements();

function currentScore() {
  return scores[lv];
}

function bestScore() {
  return bestScores[lv];
}

function saveBestScores() {
  try {
    for(let i=0;i<5;i++) {
      localStorage.setItem('paddyBestScore'+(i+1),bestScores[i]);
    }
  } catch(e) {}
}

function addScore(points) {
  scores[lv]+=points;
  if(scores[lv]>bestScores[lv]) {
    bestScores[lv]=scores[lv];
    saveBestScores();
  }
}

// Bell Sound
function snd(f,d=1.2,v=.12) {
  try {
    aud=aud||(new (window.AudioContext||window.webkitAudioContext)());
    if(aud.state==='suspended') aud.resume();

    const now=aud.currentTime;
    const o=aud.createOscillator();
    const overtone=aud.createOscillator();
    const n=aud.createGain();
    const filter=aud.createBiquadFilter();

    o.type='sine';
    overtone.type='triangle';
    o.frequency.setValueAtTime(f,now);
    overtone.frequency.setValueAtTime(f*2.01,now);

    filter.type='lowpass';
    filter.frequency.value=2200;

    n.gain.setValueAtTime(.001,now);
    n.gain.exponentialRampToValueAtTime(v,now+.025);
    n.gain.exponentialRampToValueAtTime(.001,now+d);

    const secondGain=aud.createGain();
    secondGain.gain.value=.22;

    o.connect(filter);
    overtone.connect(secondGain);
    secondGain.connect(filter);
    filter.connect(n);
    n.connect(aud.destination);

    o.start(now);
    overtone.start(now);
    o.stop(now+d);
    overtone.stop(now+d);
  } catch(e) {}
}

function gateMelody(sequence) {
  sequence.forEach((f,k)=>{
    setTimeout(()=>snd(f*2,.7,.09),k*150);
  });
}

// Bell Positions
function pos(i) {
  if(b.length===9) {
    return {
      x:60+(i%3)*120,
      y:300+Math.floor(i/3)*65
    };
  }
  return {
    x:32+i*(W-64)/(b.length-1),
    y:340+(i%2)*36
  };
}

// Phase 27 - Enhanced Waterfall Splash
function createSplash(px,py) {
  for(let k=0;k<18;k++) {
    const a=-Math.PI/2+(Math.random()-.5)*Math.PI;
    const speed=45+Math.random()*110;
    const life=.55+Math.random()*.4;

    splashes.push({
      x:px,y:py,
      vx:Math.cos(a)*speed,
      vy:Math.sin(a)*speed,
      life,maxLife:life,
      size:2+Math.random()*3,
      type:'drop'
    });
  }

  for(let k=0;k<10;k++) {
    const a=Math.random()*Math.PI*2;
    const speed=20+Math.random()*65;
    const life=.35+Math.random()*.3;

    splashes.push({
      x:px,y:py,
      vx:Math.cos(a)*speed,
      vy:Math.sin(a)*speed-20,
      life,maxLife:life,
      size:1+Math.random()*2,
      type:'spark'
    });
  }
}

// Phase 25 - Enhanced Double Water Ripple
function createWaterRipple(px,py) {
  waterRipples.push({
    x:px,y:py,radius:2,life:1,maxLife:1,delay:0,width:2
  });
  waterRipples.push({
    x:px,y:py,radius:2,life:.85,maxLife:.85,delay:.18,width:1.5
  });
}

// Celebration
function createCelebration() {
  celebrationParticles=[];
  for(let i=0;i<65;i++) {
    const angle=Math.random()*Math.PI*2;
    const speed=45+Math.random()*145;

    celebrationParticles.push({
      x:W/2,y:H/2,
      vx:Math.cos(angle)*speed,
      vy:Math.sin(angle)*speed-35,
      life:1.8+Math.random()*.8,
      maxLife:2.6,
      size:2+Math.random()*4,
      color:['#ffe08a','#ffffff','#ffd04b','#a8f0c6','#ffb86b'][i%5]
    });
  }
  celebrationActive=true;
}

function updateCelebration(dt) {
  if(!celebrationActive) return;
  celebrationParticles=celebrationParticles.filter(p=>p.life>0);
  celebrationParticles.forEach(p=>{
    p.x+=p.vx*dt;
    p.y+=p.vy*dt;
    p.vy+=65*dt;
    p.vx*=.99;
    p.life-=dt;
  });
  if(celebrationParticles.length===0) celebrationActive=false;
}

function drawCelebration() {
  celebrationParticles.forEach(p=>{
    x.save();
    x.globalAlpha=Math.max(0,p.life/p.maxLife);
    x.fillStyle=p.color;
    x.shadowColor=p.color;
    x.shadowBlur=10;
    x.beginPath();
    x.arc(p.x,p.y,p.size,0,Math.PI*2);
    x.fill();
    x.restore();
  });
  x.globalAlpha=1;
}

// Phase 30 - Final Background Polish
function drawFinalPolish() {
  x.save();

  // Soft sunlight glow
  const sunlight=x.createRadialGradient(285,90,5,285,90,190);
  sunlight.addColorStop(0,'rgba(255,245,180,.24)');
  sunlight.addColorStop(1,'rgba(255,245,180,0)');

  x.fillStyle=sunlight;
  x.fillRect(80,0,280,280);

  // Gentle paddy field highlights
  for(let i=0;i<9;i++) {
    const px=(i*47+18)%W;
    const py=125+(i%5)*94;
    const shimmer=.08+.06*(.5+.5*Math.sin(waterTime*1.5+i));

    x.globalAlpha=shimmer;
    x.strokeStyle='#fff4bd';
    x.lineWidth=1.5;
    x.beginPath();
    x.moveTo(px-8,py);
    x.quadraticCurveTo(px,py-7,px+8,py);
    x.stroke();
  }

  // Soft edge vignette
  const shade=x.createRadialGradient(
    W/2,H/2,150,
    W/2,H/2,390
  );
  shade.addColorStop(0,'rgba(10,35,20,0)');
  shade.addColorStop(1,'rgba(10,35,20,.17)');

  x.globalAlpha=1;
  x.fillStyle=shade;
  x.fillRect(0,0,W,H);

  x.restore();
  x.globalAlpha=1;
}

// Start Level
function begin(i) {
  if(i<0||i>=LV.length||!levelUnlocked[i]) return;

  if(st==='title'||st==='done'||st==='win') {
    totalGamesPlayed++;
    saveGameStats();
  }

  lv=i;
  b=[];
  for(let k=0;k<LV[i].n;k++) {
    b.push({r:0,p:0,d:0,hit:0});
  }

  g=0;
  w=.2;
  ok=0;
  sg=15;
  note='';
  nt=0;
  st='play';
  lock=Date.now();
  waterTime=0;
  splashes=[];
  waterRipples=[];
  rot=[];

  scores[i]=0;
  transitionTime=0;
  transitionActive=false;
  celebrationParticles=[];
  celebrationActive=false;
  paused=false;
}

// Bell Activation
function ring(i,d) {
  if(!b[i]||b[i].d>0) return;
  const duration=lv===0?d:8;
  b[i].r=Math.max(0,b[i].r,duration);
  b[i].hit=.28;
  snd(F[i],1.5,.11);
}

function hit(i) {
  if(!b[i]||b[i].d>0) return;

  totalBellsPlayed++;
  saveGameStats();
  unlockAchievement('firstBell');

  if(totalBellsPlayed>=10) unlockAchievement('bellMaster');

  ring(i,1.8);

  if(lv===0) {
    for(const j of [i-1,i+1]) {
      if(b[j]&&b[j].d<=0) b[j].p=.2;
    }
  }
}

function on() {
  return b.map((q,i)=>q.r>0?i:-1).filter(i=>i>=0);
}

// Game Update
function tick(dt) {
  updateAmbientParticles(dt);

  if(achievementTimer>0) {
    achievementTimer=Math.max(0,achievementTimer-dt);
  }

  if(st==='transition') {
    transitionTime+=dt;
    updateCelebration(dt);
    if(transitionTime>=1.6) {
      st=transitionNext;
      transitionActive=false;
    }
    return;
  }

  if(paused||st!=='play') return;

  const T=LV[lv];
  waterTime+=dt;
  w+=T.rate*dt;

  // Phase 27 - Splash Particle Physics
  splashes=splashes.filter(p=>p.life>0);
  splashes.forEach(p=>{
    p.x+=p.vx*dt;
    p.y+=p.vy*dt;
    p.vy+=190*dt;
    p.vx*=.985;
    p.life-=dt;
  });

  // Phase 25 - Ripple Animation Update
  waterRipples=waterRipples.filter(r=>r.life>0);
  waterRipples.forEach(r=>{
    if(r.delay>0) {
      r.delay=Math.max(0,r.delay-dt);
      return;
    }
    r.radius+=105*dt;
    r.life-=dt*.85;
  });

  nt-=dt;

  // Monsoon Surge
  if(T.surge&&(sg-=dt)<=0) {
    sg=15;
    for(let k=0;k<T.surge;k++) {
      const i=Math.floor(Math.random()*b.length);
      b[i].d=2.2;
      b[i].r=0;
      b[i].p=0;
    }
    note=T.surge>1?'Double monsoon surge!':'Monsoon surge!';
    nt=1.6;
  }

  b.forEach((q,i)=>{
    q.r=Math.max(0,q.r-dt);
    q.d=Math.max(0,q.d-dt);
    q.hit=Math.max(0,q.hit-dt);

    if(q.p>0) {
      q.p-=dt;
      if(q.p<=0) ring(i,1.4);
    }
  });

  for(let i=0;i<b.length-1;i++) {
    const active=b[i].r>0||b[i+1].r>0;
    rot[i]=(rot[i]||0)+(active?5*dt:1.2*dt);
  }

  const s=on();
  const t=T.G[g];

  if(s.length===t.length&&s.every((v,k)=>v===t[k])) {
    ok+=dt;
  } else {
    ok=0;
  }

  if(ok>.15) {
    ok=0;
    addScore(t.length*10);
    totalGatesCompleted++;
    saveGameStats();
    unlockAchievement('gateOpener');

    g++;
    w=Math.max(0,w-.2);
    gateMelody(t.map(v=>F[v]));

    b.forEach(q=>{
      q.r=0;
      q.p=0;
    });

    note='Gate unlocked!';
    nt=1.2;

    if(g>=T.G.length) {
      if(lv===0) {
        unlockLevel(1);
        unlockAchievement('levelChampion');
      }
      if(lv===1) {
        unlockLevel(2);
        unlockAchievement('paddyLegend');
      }
      if(lv===2) {
        unlockLevel(3);
        unlockAchievement('waterMaster');
      }
      if(lv===3) {
        unlockLevel(4);
        unlockAchievement('ancientGuardian');
      }
      if(lv===4) unlockAchievement('royalGuardian');

      transitionActive=true;
      transitionTime=0;
      transitionNext=lv===0?'win':'done';
      createCelebration();
      st='transition';
    }
  } else if(w>=1) {
    st='lose';
  }
}

// Text Helper
function T(s,px,py,sz=16,col='#fff',al='center') {
  x.fillStyle=col;
  x.font='600 '+sz+'px system-ui,sans-serif';
  x.textAlign=al;
  x.fillText(s,px,py);
}

// Overlay
function ov(a,l) {
  x.save();
  x.fillStyle='rgba(5,20,18,0.65)';
  x.fillRect(0,0,W,H);

  const panel=x.createLinearGradient(20,150,340,450);
  panel.addColorStop(0,'#174b3d');
  panel.addColorStop(1,'#102b32');

  x.fillStyle=panel;
  x.fillRect(20,150,W-40,300);

  x.strokeStyle='#e6c46b';
  x.lineWidth=3;
  x.strokeRect(20,150,W-40,300);

  T(a,W/2,205,25,'#ffe08a');
  x.fillStyle='#e6c46b';
  x.fillRect(55,225,250,2);

  l.forEach((s,i)=>T(s,W/2,255+i*28,14,'#ffffff'));
  x.restore();
}

// Transition Screen
function drawTransition() {
  const progress=Math.min(1,transitionTime/1.6);
  const fade=Math.sin(progress*Math.PI);

  x.save();
  x.fillStyle=`rgba(5,20,18,${.25+fade*.65})`;
  x.fillRect(0,0,W,H);

  const radius=35+progress*100;

  for(let i=0;i<3;i++) {
    x.beginPath();
    x.arc(W/2,H/2,radius+i*22,0,Math.PI*2);
    x.strokeStyle=`rgba(255,220,120,${Math.max(0,fade*(.8-i*.2))})`;
    x.lineWidth=3;
    x.stroke();
  }

  const panel=x.createLinearGradient(20,230,340,370);
  panel.addColorStop(0,'#174b3d');
  panel.addColorStop(1,'#102b32');

  x.globalAlpha=Math.min(1,progress*3);
  x.fillStyle=panel;
  x.fillRect(25,245,310,110);

  x.strokeStyle='#e6c46b';
  x.lineWidth=2;
  x.strokeRect(25,245,310,110);

  T('GATE COMPLETE!',W/2,285,22,'#ffe08a');
  T('Terrace is opening...',W/2,320,15,'#ffffff');
  x.restore();
}

// Gear
function drawGear(mx,my,angle,active) {
  x.save();
  x.translate(mx,my);
  x.rotate(angle);

  const glow=x.createRadialGradient(0,0,4,0,0,26);
  glow.addColorStop(0,active?'rgba(255,225,130,.6)':'rgba(255,220,120,.12)');
  glow.addColorStop(1,'rgba(255,220,120,0)');

  x.fillStyle=glow;
  x.beginPath();
  x.arc(0,0,26,0,Math.PI*2);
  x.fill();

  x.beginPath();
  for(let k=0;k<32;k++) {
    const a=k*Math.PI/16;
    const r=[12,12,16,16][k%4];
    const px=Math.cos(a)*r;
    const py=Math.sin(a)*r;
    if(k===0) x.moveTo(px,py);
    else x.lineTo(px,py);
  }

  x.closePath();

  const metal=x.createLinearGradient(-16,-16,16,16);
  metal.addColorStop(0,'#ffe39a');
  metal.addColorStop(.5,'#b98b4a');
  metal.addColorStop(1,'#68431f');

  x.fillStyle=metal;
  x.fill();
  x.strokeStyle='#68431f';
  x.lineWidth=2;
  x.stroke();

  x.beginPath();
  x.arc(0,0,8,0,Math.PI*2);
  x.fillStyle='#563719';
  x.fill();
  x.strokeStyle='#e6c46b';
  x.lineWidth=2;
  x.stroke();

  x.beginPath();
  x.arc(0,0,4,0,Math.PI*2);
  x.fillStyle=active?'#fff0a0':'#d9b46a';
  x.fill();
  x.restore();
}

// Bell Drawing
function drawBell(q,i,p,R,tg) {
  const progress=q.hit>0?(0.28-q.hit)/0.28:1;
  const bounce=q.hit>0?Math.sin(progress*Math.PI):0;
  const scale=1+bounce*.18;
  const tilt=q.hit>0?Math.sin(progress*Math.PI*2)*.10:0;
  const glowStrength=q.hit>0?Math.sin(progress*Math.PI):0;

  x.save();
  x.translate(p.x,p.y);
  x.rotate(tilt);
  x.scale(scale,scale);

  if(glowStrength>0) {
    const glowRadius=R+22+glowStrength*16;
    const glow=x.createRadialGradient(0,0,4,0,0,glowRadius);
    glow.addColorStop(0,`rgba(255,245,160,${.65*glowStrength})`);
    glow.addColorStop(.5,`rgba(255,205,65,${.35*glowStrength})`);
    glow.addColorStop(1,'rgba(255,190,40,0)');

    x.fillStyle=glow;
    x.beginPath();
    x.arc(0,0,glowRadius,0,Math.PI*2);
    x.fill();
  }

  if(q.r>0) {
    const glow=x.createRadialGradient(0,0,5,0,0,R+18);
    glow.addColorStop(0,'rgba(255,245,160,.85)');
    glow.addColorStop(.6,'rgba(255,216,107,.35)');
    glow.addColorStop(1,'rgba(255,216,107,0)');

    x.fillStyle=glow;
    x.beginPath();
    x.arc(0,0,R+18,0,Math.PI*2);
    x.fill();
  }

  const bell=x.createLinearGradient(-R,-R,R,R);
  bell.addColorStop(0,'#ffe58a');
  bell.addColorStop(.5,q.r>0?'#ffcf45':'#c98a3a');
  bell.addColorStop(1,'#80501f');

  x.fillStyle=bell;
  x.beginPath();
  x.arc(0,0,R,0,Math.PI*2);
  x.fill();

  x.strokeStyle=q.hit>0?'#fff0a0':'#5a3a18';
  x.lineWidth=q.hit>0?4:3;
  x.stroke();

  T(i+1,0,6,18,'#3a2410');

  if(tg.includes(i)&&st==='play') {
    T('◆',0,-R-10,18,ok>0?'#fff':'#e0a800');
  }

  if(q.d>0) {
    x.fillStyle='rgba(30,100,200,.7)';
    x.beginPath();
    x.arc(0,0,R,0,Math.PI*2);
    x.fill();
  }
  x.restore();
}

// Achievement Notification
function drawAchievementNotification() {
  if(achievementTimer<=0||!achievementMessage) return;
  x.save();
  x.globalAlpha=Math.min(1,achievementTimer);
  x.fillStyle='#174b3d';
  x.fillRect(25,95,310,48);
  x.strokeStyle='#ffe08a';
  x.lineWidth=2;
  x.strokeRect(25,95,310,48);
  T('🏆 '+achievementMessage,W/2,125,15,'#ffe08a');
  x.restore();
}

// Achievement List
function drawAchievementList() {
  x.save();
  x.fillStyle='rgba(5,20,18,.94)';
  x.fillRect(0,0,W,H);

  x.fillStyle='#174b3d';
  x.fillRect(20,105,320,370);

  x.strokeStyle='#e6c46b';
  x.lineWidth=3;
  x.strokeRect(20,105,320,370);

  T('🏆 ACHIEVEMENTS',W/2,145,21,'#ffe08a');
  T('Unlocked: '+unlockedAchievements.length+'/'+achievementList.length,W/2,178,14,'#ffffff');

  achievementList.forEach((a,i)=>{
    const unlocked=unlockedAchievements.includes(a.id);
    const yy=210+i*34;

    x.fillStyle=unlocked?'rgba(168,240,198,.12)':'rgba(180,180,180,.08)';
    x.fillRect(35,yy-18,290,29);

    T(unlocked?'🏆':'🔒',52,yy,15,unlocked?'#ffe08a':'#aaaaaa');
    T(a.name,78,yy-3,12,unlocked?'#ffffff':'#aaaaaa','left');
    T(unlocked?'UNLOCKED':'LOCKED',78,yy+10,9,unlocked?'#a8f0c6':'#aaaaaa','left');
  });

  x.fillStyle='#e6c46b';
  x.fillRect(90,510,180,48);
  T('BACK TO TITLE',W/2,540,15,'#173c32');
  x.restore();
}

// Achievement Button
function drawAchievementButton() {
  x.save();
  x.fillStyle='#e6c46b';
  x.fillRect(75,510,210,52);
  x.strokeStyle='#80501f';
  x.lineWidth=2;
  x.strokeRect(75,510,210,52);
  T('🏆 VIEW ACHIEVEMENTS',W/2,542,15,'#173c32');
  x.restore();
}

// Level Button
function drawLevelButton(label,y,unlocked) {
  x.save();
  x.fillStyle=unlocked?'#e6c46b':'#777777';
  x.fillRect(55,y,250,38);
  x.strokeStyle='#80501f';
  x.lineWidth=2;
  x.strokeRect(55,y,250,38);
  T(label,W/2,y+25,12,unlocked?'#173c32':'#eeeeee');
  x.restore();
}

// Title Screen
function drawTitleScreen() {
  x.save();
  x.fillStyle='rgba(5,20,18,.88)';
  x.fillRect(0,0,W,H);

  const panel=x.createLinearGradient(20,65,340,510);
  panel.addColorStop(0,'#174b3d');
  panel.addColorStop(1,'#102b32');

  x.fillStyle=panel;
  x.fillRect(20,65,320,455);

  x.strokeStyle='#e6c46b';
  x.lineWidth=3;
  x.strokeRect(20,65,320,455);

  T('PADDY CARILLON',W/2,105,24,'#ffe08a');
  T('Strike bells to open the gates',W/2,135,13,'#ffffff');
  T('Match the exact ◆ bell pattern',W/2,155,13,'#ffffff');

  T('Games: '+totalGamesPlayed+' | Gates: '+totalGatesCompleted,W/2,180,11,'#ffffff');
  T('Bells: '+totalBellsPlayed+' | Achievements: '+unlockedAchievements.length+'/'+achievementList.length,W/2,198,10,'#ffe08a');

  const names=[
    'LEVEL 1 - STARTER TERRACE',
    'LEVEL 2 - ADVANCED TERRACE',
    'LEVEL 3 - EMERALD TERRACES',
    'LEVEL 4 - ANCIENT WATERWAYS',
    'LEVEL 5 - ROYAL PADDY FIELDS'
  ];

  for(let i=0;i<5;i++) {
    drawLevelButton(
      levelUnlocked[i]?names[i]:('LEVEL '+(i+1)+' - LOCKED'),
      210+i*48,
      levelUnlocked[i]
    );
  }

  drawAchievementButton();
  x.restore();
}

// Main Drawing
function draw() {
  const gd=x.createLinearGradient(0,0,0,H);
  gd.addColorStop(0,'#cfe6d0');
  gd.addColorStop(1,'#8fbf8a');

  x.fillStyle=gd;
  x.fillRect(0,0,W,H);

  for(let k=0;k<5;k++) {
    x.fillStyle=k%2?'#7fb069':'#9ccc7e';
    x.fillRect(0,110+k*100,W,100);
    x.fillStyle='rgba(0,0,0,.15)';
    x.fillRect(0,110+k*100,W,4);
  }

  // Phase 30 - Final Background Polish
  drawFinalPolish();

  // Phase 24 - Firefly Visual Effect
  drawAmbientParticles();

  if(b.length) {
    const Tt=LV[lv];
    const tg=Tt.G[Math.min(g,Tt.G.length-1)];

    for(let i=0;i<b.length-1;i++) {
      const a=pos(i),d=pos(i+1);
      const mx=(a.x+d.x)/2,my=(a.y+d.y)/2;

      x.strokeStyle='#6b4a2a';
      x.lineWidth=4;
      x.beginPath();
      x.moveTo(a.x,a.y);
      x.lineTo(d.x,d.y);
      x.stroke();

      const active=b[i].r>0||b[i+1].r>0;
      drawGear(mx,my,rot[i]||0,active);
    }

    b.forEach((q,i)=>{
      const p=pos(i),R=b.length>5?20:26;
      drawBell(q,i,p,R,tg);
    });

    const top=H-w*(H-110);
    const time=waterTime;

    // Phase 26 - Smooth Multi-Layer Water Flow
    const waveY=(k,offset,amp)=>top+offset+
      Math.sin(k/38+time*1.5)*amp+
      Math.sin(k/19-time*1.1)*amp*.5+
      Math.sin(k/65+time*.8)*amp*.35;

    x.fillStyle='rgba(35,125,205,.62)';
    x.beginPath();
    x.moveTo(0,H);
    x.lineTo(0,waveY(0,0,4));
    for(let k=0;k<=W;k+=6) x.lineTo(k,waveY(k,0,4));
    x.lineTo(W,H);
    x.closePath();
    x.fill();

    x.fillStyle='rgba(15,85,165,.20)';
    x.beginPath();
    x.moveTo(0,H);
    x.lineTo(0,waveY(0,10,3));
    for(let k=0;k<=W;k+=6) x.lineTo(k,waveY(k,10,3));
    x.lineTo(W,H);
    x.closePath();
    x.fill();

    x.strokeStyle='rgba(225,248,255,.82)';
    x.lineWidth=2;
    x.beginPath();
    for(let k=0;k<=W;k+=6) {
      const y=waveY(k,0,4);
      if(k===0) x.moveTo(k,y);
      else x.lineTo(k,y);
    }
    x.stroke();

    // Phase 25 - Enhanced Double Ripple Drawing
    waterRipples.forEach(r=>{
      if(r.delay>0) return;
      const fade=Math.max(0,r.life/r.maxLife);

      x.save();
      x.globalAlpha=fade*.85;
      x.strokeStyle='#d8f5ff';
      x.lineWidth=r.width;
      x.shadowColor='#b9efff';
      x.shadowBlur=8;

      x.beginPath();
      x.ellipse(r.x,r.y,r.radius*1.5,r.radius*.48,0,0,Math.PI*2);
      x.stroke();
      x.restore();
    });

    x.globalAlpha=1;

    // Phase 26 - Smooth Flowing Water Currents
    for(let r=0;r<7;r++) {
      const yy=top+18+r*19+Math.sin(time*1.2+r)*3;
      const shift=(time*(22+r*3)+r*67)%(W+100);

      x.save();
      x.strokeStyle=r%2
        ?'rgba(210,245,255,.20)'
        :'rgba(255,255,255,.32)';
      x.lineWidth=r%2?1:1.5;

      x.beginPath();
      x.moveTo(shift-50,yy);
      x.quadraticCurveTo(
        shift,
        yy+Math.sin(time*1.5+r)*5,
        shift+50,
        yy
      );
      x.stroke();
      x.restore();
    }

    // Phase 28 - Enhanced Water Surface Reflection
    x.save();
    x.beginPath();
    x.moveTo(0,waveY(0,0,4));

    for(let k=0;k<=W;k+=6) {
      x.lineTo(k,waveY(k,0,4));
    }

    x.lineTo(W,H);
    x.lineTo(0,H);
    x.closePath();
    x.clip();

    for(let r=0;r<12;r++) {
      const shift=(time*(16+r*2.5)+r*43)%(W+110)-55;
      const yy=top+13+r*13+Math.sin(time*1.3+r)*4;
      const length=18+(r%4)*9;

      x.globalAlpha=.16+Math.sin(time*2+r)*.08;
      x.strokeStyle=r%3===0?'#ffffff':'#c8f4ff';
      x.lineWidth=r%3===0?2.5:1.5;
      x.shadowColor='#d8f8ff';
      x.shadowBlur=8;

      x.beginPath();
      x.moveTo(shift-length,yy);
      x.quadraticCurveTo(
        shift,
        yy-3-Math.sin(time+r)*3,
        shift+length,
        yy
      );
      x.stroke();
    }

    for(let r=0;r<9;r++) {
      const sx=(time*(11+r*3)+r*47)%(W+30)-15;
      const sy=top+20+(r*29)%(Math.max(30,H-top-25));
      const glow=.25+.35*(.5+.5*Math.sin(time*3+r));

      x.globalAlpha=glow;
      x.fillStyle='#ffffff';
      x.shadowColor='#b9efff';
      x.shadowBlur=10;

      x.beginPath();
      x.ellipse(sx,sy,3.5,1.2,Math.sin(time+r),0,Math.PI*2);
      x.fill();
    }

    x.restore();
    x.globalAlpha=1;

    // Phase 29 - Golden Water Glow Effect
    x.save();
    x.beginPath();
    x.moveTo(0,waveY(0,0,4));

    for(let k=0;k<=W;k+=6) {
      x.lineTo(k,waveY(k,0,4));
    }

    x.lineTo(W,H);
    x.lineTo(0,H);
    x.closePath();
    x.clip();

    const goldGlow=x.createLinearGradient(0,top,0,H);
    goldGlow.addColorStop(0,'rgba(255,215,90,.22)');
    goldGlow.addColorStop(.35,'rgba(255,195,65,.09)');
    goldGlow.addColorStop(1,'rgba(255,195,65,0)');

    x.fillStyle=goldGlow;
    x.fillRect(0,top,W,H-top);

    for(let r=0;r<6;r++) {
      const sx=(time*(13+r*4)+r*71)%(W+100)-50;
      const sy=top+25+r*32+Math.sin(time*1.4+r)*5;
      const pulse=.25+.25*(.5+.5*Math.sin(time*2+r));

      const shimmer=x.createRadialGradient(sx,sy,2,sx,sy,35);
      shimmer.addColorStop(0,`rgba(255,230,140,${pulse})`);
      shimmer.addColorStop(1,'rgba(255,205,80,0)');

      x.fillStyle=shimmer;
      x.beginPath();
      x.arc(sx,sy,35,0,Math.PI*2);
      x.fill();
    }

    x.restore();
    x.globalAlpha=1;

    // Phase 27 - Glowing Waterfall Splash Drawing
    splashes.forEach(p=>{
      const fade=Math.max(0,p.life/p.maxLife);

      x.save();
      x.globalAlpha=fade;
      x.fillStyle=p.type==='spark'?'#ffffff':'#b9efff';
      x.shadowColor='#a8eaff';
      x.shadowBlur=p.type==='spark'?10:6;

      x.beginPath();
      x.ellipse(
        p.x,
        p.y,
        p.size*.7,
        p.size*1.5,
        Math.atan2(p.vy,p.vx),
        0,
        Math.PI*2
      );
      x.fill();
      x.restore();
    });

    x.globalAlpha=1;

    x.fillStyle='rgba(10,20,10,.65)';
    x.fillRect(0,0,W,84);

    T('Level '+(lv+1)+'  ·  Gate '+Math.min(g+1,Tt.G.length)+'/'+Tt.G.length,14,28,16,'#fff','left');
    T('↻',W-26,30,24,'#ffd86b');

    x.fillStyle='rgba(255,216,107,.18)';
    x.beginPath();
    x.arc(W-65,25,17,0,Math.PI*2);
    x.fill();

    T(paused?'▶':'Ⅱ',W-65,32,19,'#ffe08a');
    T('Flood '+Math.round(w*100)+'%',14,54,14,w>.7?'#ff8a7a':'#bfe0ff','left');
    T('Score: '+currentScore(),W-14,48,14,'#ffe08a','right');
    T('Best: '+bestScore(),W-14,68,13,'#ffffff','right');

    if(nt>0) T(note,W/2,74,15,'#ffd86b');

    if(lv===0&&st==='play') {
      const h=b.findIndex((_,i)=>{
        const s=[i-1,i,i+1].filter(j=>j>=0&&j<b.length);
        return s.length===tg.length&&s.every((v,k)=>v===tg[k]);
      });
      if(h>=0) T('Hint: strike bell '+(h+1),W/2,H-24,15,'#fff');
    } else if(st==='play') {
      T('Match the exact ◆ chord.',W/2,H-24,13,'#fff');
    }
  }

  if(st==='title') drawTitleScreen();
  if(st==='achievements') drawAchievementList();

  if(st==='win') {
    ov('Level 1 clear!',[
      'The calm terraces are unlocked.',
      'Level 1 Score: '+scores[0],
      'Level 1 Best: '+bestScores[0],
      'Level 2: UNLOCKED!',
      '',
      'Tap or click to continue to Level 2'
    ]);
  }

  if(st==='lose') {
    ov('Flooded!',[
      'The monsoon runoff overflowed.',
      'Current Score: '+currentScore(),
      'Best Score: '+bestScore(),
      '',
      'Tap or click to restart'
    ]);
  }

  if(st==='done') {
    ov('Terrace complete!',[
      'All 5 levels completed!',
      'Level 1: '+scores[0]+'  Level 2: '+scores[1],
      'Level 3: '+scores[2]+'  Level 4: '+scores[3],
      'Level 5: '+scores[4],
      'Total Score: '+scores.reduce((a,b)=>a+b,0),
      'Royal Paddy Fields mastered!'
    ]);
  }

  if(st==='transition') drawTransition();
  if(celebrationActive||celebrationParticles.length>0) drawCelebration();

  if(paused&&st==='play') {
    ov('Game Paused',[
      'Your game is safely paused.',
      'Tap anywhere to resume.',
      'Press P to resume.',
      '',
      'Water and timer are stopped.'
    ]);
  }

  drawAchievementNotification();
}

// Main Animation Loop
let last=performance.now();

(function loop(n) {
  const dt=Math.min(.05,(n-last)/1000);
  last=n;
  tick(dt);
  draw();
  requestAnimationFrame(loop);
})(last);

// Pointer Controls
c.addEventListener('pointerdown',e=>{
  const r=c.getBoundingClientRect();
  const px=(e.clientX-r.left)*W/r.width;
  const py=(e.clientY-r.top)*H/r.height;

  if(st==='transition') return;

  if(st==='achievements') {
    st='title';
    return;
  }

  if(st==='title') {
    if(py>=500&&py<=570&&px>=60&&px<=300) {
      st='achievements';
      return;
    }

    if(px>=55&&px<=305) {
      for(let i=0;i<5;i++) {
        const y=210+i*48;
        if(py>=y&&py<=y+38) return begin(i);
      }
    }
    return;
  }

  if(st==='win') return begin(1);
  if(st==='lose') return begin(lv);

  if(st==='done') {
    st='title';
    return;
  }

  if(paused) {
    resumeGame();
    return;
  }

  if(st==='play'&&px>=W-90&&px<=W-40&&py>=0&&py<=55) {
    togglePause();
    return;
  }

  if(Date.now()-lock<250) return;
  if(px>W-50&&py<50) return begin(lv);

  let best=-1,bd=38;

  b.forEach((_,i)=>{
    const p=pos(i);
    const d=Math.hypot(p.x-px,p.y-py);
    if(d<bd) {
      bd=d;
      best=i;
    }
  });

  if(best>=0&&b[best]&&b[best].d<=0) {
    hit(best);

    const p=pos(best);
    createSplash(p.x,p.y+24);

    const waterY=H-w*(H-110);
    createWaterRipple(p.x,waterY);
  }
});

// Keyboard Controls
addEventListener('keydown',e=>{
  if(e.key==='r'||e.key==='R') return begin(lv);
  if(st==='transition') return;

  if(st==='achievements') {
    if(e.key==='Escape'||e.key==='Enter') st='title';
    return;
  }

  if((e.key==='p'||e.key==='P')&&st==='play') {
    togglePause();
    return;
  }

  if(paused) return;

  if(st!=='play') {
    if(st==='title'&&e.key.toLowerCase()==='a') {
      st='achievements';
      return;
    }

    if(st==='title'&&e.key==='1') begin(0);
    else if(st==='title'&&e.key==='2') begin(1);
    else if(st==='title'&&e.key==='3') begin(2);
    else if(st==='title'&&e.key==='4') begin(3);
    else if(st==='title'&&e.key==='5') begin(4);
    else if(e.key===' '||e.key==='Enter') {
      if(st==='win') begin(1);
      else if(st==='done') st='title';
      else if(st==='title') begin(0);
      else begin(lv);
    }
    return;
  }

  const i=parseInt(e.key)-1;
  if(i>=0&&i<b.length) hit(i);
});
