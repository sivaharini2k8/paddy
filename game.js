
const c = document.getElementById('c');
const x = c.getContext('2d');
const W = 360, H = 600;

const LV = [
  { n: 5, G: [[0,1],[2,3,4],[1,2,3]], rate: .022, surge: 0 },
  { n: 6, G: [[0,1,4,5],[0,1,2,3],[1,2,3,4,5],[2,3,4]], rate: .03, surge: 1 }
];

const F = [262,294,330,392,440,523];

let lv=0, st='title', b=[], g=0, w=.2, ok=0;
let sg=7, note='', nt=0, rot=[], lock=0, aud;
let waterTime=0;
let splashes=[];
let waterRipples=[];

// Phase 12 - Level Transition Animation
let transitionTime=0;
let transitionActive=false;
let transitionNext='win';

// Phase 13 - Celebration Particles
let celebrationParticles=[];
let celebrationActive=false;

// Phase 14 - Score System
let score1=0;
let score2=0;

// Phase 15 - Best Score Tracking
let bestScore1=0;
let bestScore2=0;

// Phase 16 - Level Unlock System
let level2Unlocked=false;

function loadLevelUnlock() {
  try {
    level2Unlocked=localStorage.getItem('paddyLevel2Unlocked')==='true';
  } catch(e) {
    level2Unlocked=false;
  }
}

function unlockLevel2() {
  level2Unlocked=true;
  try {
    localStorage.setItem('paddyLevel2Unlocked','true');
  } catch(e) {}
}

loadLevelUnlock();

// Phase 17 - Pause / Resume System
let paused=false;

function togglePause() {
  if(st!=='play') return;
  paused=!paused;
}

function resumeGame() {
  paused=false;
}

// Phase 18 - Game Statistics System
let totalGamesPlayed=0;
let totalGatesCompleted=0;
let totalBellsPlayed=0;

function loadGameStats() {
  try {
    totalGamesPlayed=Number(localStorage.getItem('paddyTotalGames')) || 0;
    totalGatesCompleted=Number(localStorage.getItem('paddyTotalGates')) || 0;
    totalBellsPlayed=Number(localStorage.getItem('paddyTotalBells')) || 0;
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

// Phase 19 - Game Achievement System
const achievementList = [
  { id:'firstBell', name:'First Bell', desc:'Strike your first bell' },
  { id:'gateOpener', name:'Gate Opener', desc:'Complete your first gate' },
  { id:'bellMaster', name:'Bell Master', desc:'Play 10 bells' },
  { id:'levelChampion', name:'Level 1 Champion', desc:'Complete Level 1' },
  { id:'paddyLegend', name:'Paddy Legend', desc:'Complete both levels' }
];

let unlockedAchievements=[];
let achievementMessage='';
let achievementTimer=0;

function loadAchievements() {
  try {
    unlockedAchievements=
      JSON.parse(localStorage.getItem('paddyAchievements')) || [];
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

// Load saved best scores
function loadBestScores() {
  try {
    bestScore1=Number(localStorage.getItem('paddyBestScore1')) || 0;
    bestScore2=Number(localStorage.getItem('paddyBestScore2')) || 0;
  } catch(e) {
    bestScore1=0;
    bestScore2=0;
  }
}

loadBestScores();

function currentScore() {
  return lv===0 ? score1 : score2;
}

function bestScore() {
  return lv===0 ? bestScore1 : bestScore2;
}

function saveBestScores() {
  try {
    localStorage.setItem('paddyBestScore1',bestScore1);
    localStorage.setItem('paddyBestScore2',bestScore2);
  } catch(e) {}
}

function updateBestScore() {
  if(lv===0 && score1>bestScore1) {
    bestScore1=score1;
    saveBestScores();
  }

  if(lv===1 && score2>bestScore2) {
    bestScore2=score2;
    saveBestScores();
  }
}

function addScore(points) {
  if(lv===0) score1+=points;
  else score2+=points;

  updateBestScore();
}

// Phase 7 - Improved Bell Sound
function snd(f,d=1.2,v=.12) {
  try {
    aud = aud || new (window.AudioContext || window.webkitAudioContext)();
    if(aud.state === 'suspended') aud.resume();

    const now = aud.currentTime;
    const o = aud.createOscillator();
    const overtone = aud.createOscillator();
    const n = aud.createGain();
    const filter = aud.createBiquadFilter();

    o.type = 'sine';
    overtone.type = 'triangle';
    o.frequency.setValueAtTime(f,now);
    overtone.frequency.setValueAtTime(f*2.01,now);

    filter.type = 'lowpass';
    filter.frequency.value = 2200;

    n.gain.setValueAtTime(.001,now);
    n.gain.exponentialRampToValueAtTime(v,now+.025);
    n.gain.exponentialRampToValueAtTime(.001,now+d);

    const secondGain = aud.createGain();
    secondGain.gain.value = .22;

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

// Phase 7 - Gate Unlock Melody
function gateMelody(sequence) {
  sequence.forEach((f,k)=>{
    setTimeout(()=>snd(f*2,.7,.09),k*150);
  });
}

function pos(i) {
  return {
    x: 32+i*(W-64)/(b.length-1),
    y: 340+(i%2)*36
  };
}

// Phase 9 - Water splash particles
function createSplash(px,py) {
  for(let k=0;k<12;k++) {
    const a=(Math.PI*2*k/12)+(Math.random()-.5)*.35;
    const speed=35+Math.random()*75;

    splashes.push({
      x:px,y:py,
      vx:Math.cos(a)*speed,
      vy:Math.sin(a)*speed-25,
      life:.45+Math.random()*.25,
      maxLife:.7,
      size:2+Math.random()*3
    });
  }
}

// Phase 10 - Water Ripple Effect
function createWaterRipple(px,py) {
  waterRipples.push({
    x:px,y:py,
    radius:2,
    life:1,
    maxLife:1
  });
}

// Phase 13 - Create celebration particles
function createCelebration() {
  celebrationParticles=[];

  for(let i=0;i<65;i++) {
    const angle=Math.random()*Math.PI*2;
    const speed=45+Math.random()*145;

    celebrationParticles.push({
      x:W/2,
      y:H/2,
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

// Phase 13 - Update celebration particles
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

  if(celebrationParticles.length===0) {
    celebrationActive=false;
  }
}

// Phase 13 - Draw celebration particles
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

function begin(i) {
  // Phase 16 - Prevent locked level access
  if(i===1 && !level2Unlocked) {
    st='title';
    return;
  }

  // Phase 18 - Count new games
  if(i===0 && (st==='title' || st==='done')) {
    totalGamesPlayed++;
    saveGameStats();
  }

  lv=i;
  b=[];

  for(let k=0;k<LV[i].n;k++) {
    b.push({r:0,p:0,d:0,hit:0});
  }

  g=0; w=.2; ok=0; sg=7;
  note=''; nt=0; st='play'; lock=Date.now();
  waterTime=0;
  splashes=[];
  waterRipples=[];

  // Phase 14 - Reset selected level score
  if(i===0) {
    score1=0;
    score2=0;
  } else {
    score2=0;
  }

  // Phase 12 - Reset transition
  transitionTime=0;
  transitionActive=false;

  // Phase 13 - Reset celebration
  celebrationParticles=[];
  celebrationActive=false;

  // Phase 17 - Reset pause state
  paused=false;
}

function ring(i,d) {
  if(!b[i] || b[i].d>0) return;

  b[i].r=Math.max(0,b[i].r,d);
  b[i].hit=.28;
  snd(F[i],1.5,.11);
}

function hit(i) {
  if(!b[i] || b[i].d>0) return;

  // Phase 18 - Count successful bell hits
  totalBellsPlayed++;
  saveGameStats();

  // Phase 19 - First Bell Achievement
  unlockAchievement('firstBell');

  // Phase 19 - Bell Master Achievement
  if(totalBellsPlayed>=10) {
    unlockAchievement('bellMaster');
  }

  ring(i,1.8);

  for(const j of [i-1,i+1]) {
    if(b[j] && b[j].d<=0) b[j].p=.2;
  }
}

function on() {
  return b.map((q,i)=>q.r>0?i:-1).filter(i=>i>=0);
}

function tick(dt) {
  // Phase 19 - Achievement notification timer
  if(achievementTimer>0) {
    achievementTimer=Math.max(0,achievementTimer-dt);
  }

  // Phase 12 - Run transition animation
  if(st==='transition') {
    transitionTime+=dt;
    updateCelebration(dt);

    if(transitionTime>=1.6) {
      st=transitionNext;
      transitionActive=false;
    }
    return;
  }

  // Phase 17 - Stop game updates while paused
  if(paused) return;

  if(st!='play') return;

  const T=LV[lv];
  waterTime+=dt;
  w+=T.rate*dt;

  // Update splash particles
  splashes=splashes.filter(p=>p.life>0);
  splashes.forEach(p=>{
    p.x+=p.vx*dt;
    p.y+=p.vy*dt;
    p.vy+=150*dt;
    p.life-=dt;
  });

  // Phase 10 - Update water ripples
  waterRipples=waterRipples.filter(r=>r.life>0);
  waterRipples.forEach(r=>{
    r.radius+=90*dt;
    r.life-=dt*.8;
  });

  nt-=dt;

  if(T.surge && (sg-=dt)<=0) {
    sg=7;
    w+=.05;

    const i=Math.floor(Math.random()*b.length);
    b[i].d=2.2;
    b[i].r=0;
    b[i].p=0;

    note='Monsoon surge!';
    nt=1.6;
  }

  b.forEach((q,i)=>{
    q.r-=dt;
    q.d-=dt;
    q.hit=Math.max(0,q.hit-dt);

    if(q.p>0) {
      q.p-=dt;
      if(q.p<=0) ring(i,1.4);
    }
  });

  for(let i=0;i<b.length-1;i++) {
    const active=b[i].r>0 || b[i+1].r>0;
    rot[i]=(rot[i]||0)+(active?5*dt:1.2*dt);
  }

  const s=on(), t=T.G[g];

  if(s.length==t.length && s.every((v,k)=>v==t[k])) {
    ok+=dt;
  } else {
    ok=0;
  }

  if(ok>.15) {
    ok=0;

    // Phase 14 - Award points for completed gate
    addScore(t.length*10);

    // Phase 18 - Count completed gates
    totalGatesCompleted++;
    saveGameStats();

    // Phase 19 - Gate Opener Achievement
    unlockAchievement('gateOpener');

    g++;
    w=Math.max(0,w-.2);
    gateMelody(t.map(v=>F[v]));
    b.forEach(q=>{q.r=0;q.p=0});

    note='Gate unlocked!';
    nt=1.2;

    if(g>=T.G.length) {
      // Phase 16 - Unlock Level 2 after Level 1 completion
      if(lv===0) {
        unlockLevel2();

        // Phase 19 - Level 1 Champion Achievement
        unlockAchievement('levelChampion');
      }

      // Phase 19 - Paddy Legend Achievement
      if(lv===1) {
        unlockAchievement('paddyLegend');
      }

      // Phase 12 - Start transition
      transitionActive=true;
      transitionTime=0;
      transitionNext=lv<1?'win':'done';

      // Phase 13 - Celebration starts
      createCelebration();

      st='transition';
    }
  } else if(w>=1) {
    st='lose';
  }
}

function T(s,px,py,sz=16,col='#fff',al='center') {
  x.fillStyle=col;
  x.font='600 '+sz+'px system-ui,sans-serif';
  x.textAlign=al;
  x.fillText(s,px,py);
}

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

  x.fillStyle='#e6c46b';
  x.fillRect(55,225,250,2);

  T(a,W/2,205,25,'#ffe08a');
  l.forEach((s,i)=>T(s,W/2,255+i*28,14,'#ffffff'));
  x.restore();
}

// Phase 12 - Animated transition screen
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

// Phase 6 + Phase 11 - Bell Hit and Glow Animation
function drawBell(q,i,p,R,tg) {
  const progress=q.hit>0 ? (0.28-q.hit)/0.28 : 1;
  const bounce=q.hit>0 ? Math.sin(progress*Math.PI) : 0;

  const scale=1+bounce*.18;
  const tilt=q.hit>0 ? Math.sin(progress*Math.PI*2)*.10 : 0;

  const glowStrength=q.hit>0 ? Math.sin(progress*Math.PI) : 0;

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

  x.strokeStyle=(q.hit>0)?'#fff0a0':'#5a3a18';
  x.lineWidth=q.hit>0?4:3;
  x.stroke();

  T(i+1,0,6,18,'#3a2410');

  if(tg.includes(i)&&st=='play') {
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

// Phase 19 - Achievement Notification
function drawAchievementNotification() {
  if(achievementTimer<=0 || !achievementMessage) return;

  x.save();

  const alpha=Math.min(1,achievementTimer);
  x.globalAlpha=alpha;

  x.fillStyle='#174b3d';
  x.fillRect(25,95,310,48);

  x.strokeStyle='#ffe08a';
  x.lineWidth=2;
  x.strokeRect(25,95,310,48);

  T('🏆 '+achievementMessage,W/2,125,15,'#ffe08a');

  x.restore();
}

// Phase 19 - Achievement List
function drawAchievementList() {
  x.save();

  x.fillStyle='rgba(5,20,18,.94)';
  x.fillRect(25,155,310,290);

  x.strokeStyle='#e6c46b';
  x.lineWidth=2;
  x.strokeRect(25,155,310,290);

  T('ACHIEVEMENTS',W/2,183,19,'#ffe08a');

  achievementList.forEach((a,i)=>{
    const unlocked=unlockedAchievements.includes(a.id);
    const yy=220+i*40;

    T(unlocked?'🏆':'🔒',48,yy,16,unlocked?'#ffe08a':'#aaaaaa');
    T(a.name,70,yy,13,unlocked?'#ffffff':'#aaaaaa','left');
    T(unlocked?'UNLOCKED':'LOCKED',315,yy,10,unlocked?'#a8f0c6':'#aaaaaa','right');
  });

  T('Unlocked: '+unlockedAchievements.length+'/'+achievementList.length,W/2,425,13,'#ffe08a');

  x.restore();
}

function draw() {
  let gd=x.createLinearGradient(0,0,0,H);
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

  if(b.length) {
    const Tt=LV[lv];
    const tg=Tt.G[Math.min(g,Tt.G.length-1)];

    for(let i=0;i<b.length-1;i++) {
      const a=pos(i), d=pos(i+1);
      const mx=(a.x+d.x)/2, my=(a.y+d.y)/2;

      x.strokeStyle='#6b4a2a';
      x.lineWidth=4;
      x.beginPath();
      x.moveTo(a.x,a.y);
      x.lineTo(d.x,d.y);
      x.stroke();

      const active=b[i].r>0 || b[i+1].r>0;
      drawGear(mx,my,rot[i]||0,active);
    }

    b.forEach((q,i)=>{
      const p=pos(i), R=b.length>5?23:26;
      drawBell(q,i,p,R,tg);
    });

    // Phase 8 - Layered smooth water animation
    const top=H-w*(H-110);
    const time=waterTime;

    const waveY=(k,offset,amp)=>top+offset+
      Math.sin(k/27+time*1.8)*amp+
      Math.sin(k/15-time*1.25)*amp*.45;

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

    // Phase 10 - Expanding circular water ripples
    waterRipples.forEach(r=>{
      x.save();
      x.globalAlpha=Math.max(0,r.life/r.maxLife);
      x.strokeStyle='#d8f5ff';
      x.lineWidth=2;
      x.beginPath();
      x.arc(r.x,r.y,r.radius,0,Math.PI*2);
      x.stroke();
      x.restore();
    });

    x.globalAlpha=1;

    x.strokeStyle='rgba(210,240,255,.30)';
    x.lineWidth=1;

    for(let r=0;r<3;r++) {
      const yy=top+24+r*22+Math.sin(time*1.5+r)*3;
      const shift=(time*34+r*58)%(W+70);

      x.beginPath();
      x.moveTo(shift-35,yy);
      x.lineTo(shift,yy+Math.sin(time+r)*2);
      x.lineTo(shift+35,yy);
      x.stroke();
    }

    // Phase 9 - Draw water droplets
    splashes.forEach(p=>{
      x.globalAlpha=Math.max(0,p.life/p.maxLife);
      x.fillStyle='#b9efff';
      x.beginPath();
      x.arc(p.x,p.y,p.size,0,Math.PI*2);
      x.fill();
    });

    x.globalAlpha=1;

    x.fillStyle='rgba(10,20,10,.65)';
    x.fillRect(0,0,W,84);

    T('Level '+(lv+1)+'  ·  Gate '+Math.min(g+1,Tt.G.length)+'/'+Tt.G.length,14,28,16,'#fff','left');
    T('↻',W-26,30,24,'#ffd86b');

    // Phase 17 - Pause button
    x.fillStyle='rgba(255,216,107,.18)';
    x.beginPath();
    x.arc(W-65,25,17,0,Math.PI*2);
    x.fill();
    T(paused?'▶':'Ⅱ',W-65,32,19,'#ffe08a');

    T('Flood '+Math.round(w*100)+'%',14,54,14,w>.7?'#ff8a7a':'#bfe0ff','left');

    // Phase 14 - Current score
    T('Score: '+currentScore(),W-14,48,14,'#ffe08a','right');

    // Phase 15 - Best score display
    T('Best: '+bestScore(),W-14,68,13,'#ffffff','right');

    if(nt>0) T(note,W/2,74,15,'#ffd86b');

    if(lv==0&&st=='play') {
      const h=b.findIndex((_,i)=>{
        const s=[i-1,i,i+1].filter(j=>j>=0&&j<b.length);
        return s.length==tg.length&&s.every((v,k)=>v==tg[k]);
      });

      if(h>=0) T('Hint: strike bell '+(h+1),W/2,H-24,15,'#fff');
    } else if(st=='play') {
      T('Match the exact ◆ chord. Links pass momentum.',W/2,H-24,13,'#fff');
    }
  }

  // Phase 16 + Phase 18 - Title screen with statistics
  if(st=='title') ov('Paddy Carillon',[
    'Strike bells to ring the chord marked ◆.',
    'Gears pass momentum to neighbour bells.',
    'Match the chord exactly to open each gate.',
    'Level 2: '+(level2Unlocked?'UNLOCKED':'LOCKED'),
    'Tap upper area: Level 1',
    'Tap lower area: Level 2',
    'Games: '+totalGamesPlayed+' | Gates: '+totalGatesCompleted,
    'Bells played: '+totalBellsPlayed,
    'Achievements: '+unlockedAchievements.length+'/'+achievementList.length
  ]);

  if(st=='win') ov('Level 1 clear!',[
    'The calm terraces are unlocked.',
    'Level 1 Score: '+score1,
    'Level 1 Best: '+bestScore1,
    'Level 2: UNLOCKED!',
    '',
    'Tap or click for Level 2'
  ]);

  if(st=='lose') ov('Flooded!',[
    'The monsoon runoff overflowed.',
    'Current Score: '+currentScore(),
    'Best Score: '+bestScore(),
    '',
    'Tap or click to restart instantly'
  ]);

  if(st=='done') ov('Both stages complete!',[
    'The sluices sing in harmony.',
    'Level 1 Score: '+score1,
    'Level 2 Score: '+score2,
    'Total Score: '+(score1+score2),
    'Best Scores: '+bestScore1+' / '+bestScore2,
    'Achievements: '+unlockedAchievements.length+'/'+achievementList.length,
    'Tap or click to play again'
  ]);

  // Phase 12 - Draw transition animation
  if(st=='transition') {
    drawTransition();
  }

  // Phase 13 - Draw celebration particles
  if(celebrationActive || celebrationParticles.length>0) {
    drawCelebration();
  }

  // Phase 17 - Pause overlay
  if(paused && st==='play') {
    ov('Game Paused',[
      'Your game is safely paused.',
      'Tap anywhere to resume.',
      'Press P to resume.',
      '',
      'Water and timer are stopped.'
    ]);
  }

  // Phase 19 - Achievement notification
  drawAchievementNotification();
}

let last=performance.now();

(function loop(n) {
  const dt=Math.min(.05,(n-last)/1000);
  last=n;
  tick(dt);
  draw();
  requestAnimationFrame(loop);
})(last);

// Pointer controls
c.addEventListener('pointerdown',e=>{
  const r=c.getBoundingClientRect();
  const px=(e.clientX-r.left)*W/r.width;
  const py=(e.clientY-r.top)*H/r.height;

  if(st=='transition') return;

  // Phase 16 - Choose level from title screen
  if(st=='title') {
    if(py>=300 && level2Unlocked) return begin(1);
    return begin(0);
  }

  if(st=='win') return begin(1);
  if(st=='lose') return begin(lv);
  if(st=='done') return begin(0);

  // Phase 17 - Resume when paused
  if(paused) {
    resumeGame();
    return;
  }

  // Phase 17 - Pause button click area
  if(st==='play' && px>=W-90 && px<=W-40 && py>=0 && py<=55) {
    togglePause();
    return;
  }

  if(Date.now()-lock<250) return;
  if(px>W-50&&py<50) return begin(lv);

  let best=-1,bd=40;

  b.forEach((_,i)=>{
    const p=pos(i);
    const d=Math.hypot(p.x-px,p.y-py);
    if(d<bd) {
      bd=d;
      best=i;
    }
  });

  if(best>=0 && b[best] && b[best].d<=0) {
    hit(best);
    const p=pos(best);
    createSplash(p.x,p.y+24);

    const waterY=H-w*(H-110);
    createWaterRipple(p.x,waterY);
  }
});

// Keyboard controls
addEventListener('keydown',e=>{
  if(e.key=='r'||e.key=='R') return begin(lv);

  if(st=='transition') return;

  // Phase 17 - P key toggles pause and resume
  if((e.key=='p'||e.key=='P') && st==='play') {
    togglePause();
    return;
  }

  // Phase 17 - Ignore other keys while paused
  if(paused) return;

  if(st!='play') {
    // Phase 16 - Press 2 to select unlocked Level 2
    if(st==='title' && e.key==='2' && level2Unlocked) {
      begin(1);
    } else if(e.key==' '||e.key=='Enter') {
      st=='win'?begin(1):st=='done'||st=='title'?begin(0):begin(lv);
    }
    return;
  }

  const i=parseInt(e.key)-1;
  if(i>=0&&i<b.length) hit(i);
});
