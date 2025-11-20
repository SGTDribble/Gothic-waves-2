
// Gothic Blaster - Gothic Spaceship vs Alien Warfleets
// This version focuses on MUCH more gothic visuals using canvas art.

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

// ----- AUDIO -----
const sShoot   = document.getElementById("s-shoot");
const sExplode = document.getElementById("s-explode");
const sPower   = document.getElementById("s-power");

function playSafe(s){
  if(!s) return;
  try { s.currentTime = 0; s.play(); } catch(e){}
}

// ----- SAVE -----
let saveData = JSON.parse(localStorage.getItem("gbGothic") || "null") || {
  highScore: 0,
  bestLevel: 1
};

function persist(){
  localStorage.setItem("gbGothic", JSON.stringify(saveData));
}

// ----- STATE -----
let state = "menu"; // menu, play
let player = {
  x: canvas.width/2,
  y: canvas.height-120,
  hp: 100,
  maxHp: 100,
  score: 0,
  level: 1
};

let bullets = [];
let aliens  = [];
let boss    = null;
let particles = [];
let powerups = [];

let touchX = null;
canvas.addEventListener("touchmove", e => {
  touchX = e.touches[0].clientX;
}, { passive: true });

canvas.addEventListener("touchstart", e => {
  if(state === "menu"){
    startGame();
  }
}, { passive: true });

let shootTimer = null;
let powerTimer = null;

function startGame(){
  state = "play";
  player.hp = player.maxHp;
  player.score = 0;
  player.level = 1;
  bullets = [];
  aliens = [];
  boss = null;
  particles = [];
  powerups = [];
  spawnWave(player.level);
  if(shootTimer) clearInterval(shootTimer);
  if(powerTimer) clearInterval(powerTimer);
  shootTimer = setInterval(shoot, 160);
  powerTimer = setInterval(spawnPowerup, 6000);
}

function shoot(){
  if(state !== "play") return;
  // gothic lance shot - center plus two side shards
  bullets.push({x:player.x,   y:player.y-30, dy:-13});
  bullets.push({x:player.x-10,y:player.y-26, dy:-12});
  bullets.push({x:player.x+10,y:player.y-26, dy:-12});
  playSafe(sShoot);
}

// spawn alien wave
function spawnWave(level){
  aliens = [];
  const count = 6 + level;
  for(let i=0;i<count;i++){
    aliens.push({
      x: 60 + (i*60) % (canvas.width-120),
      y: 80 + (i*22),
      hp: 30 + level*10,
      speed: 0.4 + level*0.07
    });
  }
}

function spawnBoss(level){
  boss = {
    x: canvas.width/2,
    y: 130,
    hp: 300 + level*200,
    maxHp: 300 + level*200
  };
}

function spawnPowerup(){
  if(state!=="play") return;
  powerups.push({
    x: 40 + Math.random()*(canvas.width-80),
    y: -20,
    type: Math.random() < 0.5 ? "heal" : "score"
  });
}

function spawnExplosion(x,y,color){
  for(let i=0;i<28;i++){
    particles.push({
      x,y,
      dx:(Math.random()-0.5)*6,
      dy:(Math.random()-0.5)*6,
      life: 20+Math.random()*10,
      color
    });
  }
  playSafe(sExplode);
}

// UPDATE
function update(){
  if(state !== "play") return;

  if(touchX !== null){
    player.x += (touchX - player.x)*0.18;
  }
  player.x = Math.max(40, Math.min(canvas.width-40, player.x));

  bullets.forEach(b => b.y += b.dy);
  bullets = bullets.filter(b => b.y > -40);

  aliens.forEach(a => {
    a.y += a.speed;
    if(a.y > canvas.height-130) player.hp = 0;
  });

  bullets.forEach((b,bi) => {
    aliens.forEach((a,ai) => {
      if(Math.abs(b.x-a.x) < 26 && Math.abs(b.y-a.y) < 20){
        a.hp -= 20;
        bullets.splice(bi,1);
        if(a.hp <= 0){
          spawnExplosion(a.x,a.y,"#6CFFB3");
          aliens.splice(ai,1);
          player.score += 100;
        }
      }
    });
    if(boss){
      if(Math.abs(b.x-boss.x) < 90 && Math.abs(b.y-boss.y) < 60){
        boss.hp -= 15;
        bullets.splice(bi,1);
        if(boss.hp <= 0){
          spawnExplosion(boss.x,boss.y,"#FF3B5C");
          player.score += 800;
          boss = null;
          player.level++;
          saveData.bestLevel = Math.max(saveData.bestLevel, player.level);
          persist();
          spawnWave(player.level);
        }
      }
    }
  });

  powerups.forEach((p,pi)=>{
    p.y += 3;
    if(Math.abs(player.x-p.x) < 30 && Math.abs(player.y-p.y) < 35){
      if(p.type === "heal"){
        player.hp = Math.min(player.maxHp, player.hp+25);
      }else{
        player.score += 200;
      }
      playSafe(sPower);
      powerups.splice(pi,1);
    }
  });

  particles.forEach(p => { p.x+=p.dx; p.y+=p.dy; p.life--; });
  particles = particles.filter(p => p.life > 0);

  if(aliens.length===0 && !boss){
    spawnBoss(player.level);
  }

  if(player.hp <= 0){
    saveData.highScore = Math.max(saveData.highScore, player.score);
    persist();
    alert("Game Over!\nScore: "+player.score+"\nHigh Score: "+saveData.highScore);
    state = "menu";
  }
}

// DRAW

function drawBackground(){
  // layered starfield + faint cathedral shapes
  ctx.fillStyle = "#050308";
  ctx.fillRect(0,0,canvas.width,canvas.height);

  // stars
  ctx.fillStyle = "#3b335c";
  for(let i=0;i<80;i++){
    const x = (i*97 + Date.now()*0.03) % canvas.width;
    const y = (i*53) % canvas.height;
    ctx.fillRect(x,y,2,2);
  }

  // faint gothic arches silhouettes
  ctx.strokeStyle = "rgba(90,60,140,0.3)";
  ctx.lineWidth = 2;
  for(let i=0;i<4;i++){
    const cx = (i+0.5)*canvas.width/4;
    const baseY = canvas.height;
    ctx.beginPath();
    ctx.moveTo(cx-40, baseY);
    ctx.quadraticCurveTo(cx, baseY-140, cx+40, baseY);
    ctx.stroke();
  }
}

function drawPlayerGothicShip(){
  // main hull
  ctx.fillStyle = "#b18cff";
  ctx.beginPath();
  ctx.moveTo(player.x, player.y-20);
  ctx.lineTo(player.x-22, player.y+40);
  ctx.lineTo(player.x-10, player.y+56);
  ctx.lineTo(player.x+10, player.y+56);
  ctx.lineTo(player.x+22, player.y+40);
  ctx.closePath();
  ctx.fill();

  // central spine
  ctx.fillStyle = "#f6e6ff";
  ctx.fillRect(player.x-3, player.y-16, 6, 60);

  // side wings
  ctx.fillStyle = "#7a5fd9";
  ctx.beginPath();
  ctx.moveTo(player.x-26, player.y+10);
  ctx.lineTo(player.x-40, player.y+36);
  ctx.lineTo(player.x-20, player.y+42);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(player.x+26, player.y+10);
  ctx.lineTo(player.x+40, player.y+36);
  ctx.lineTo(player.x+20, player.y+42);
  ctx.closePath();
  ctx.fill();

  // glowing engine at back
  ctx.fillStyle = "#5cf2ff";
  ctx.beginPath();
  ctx.arc(player.x, player.y+60, 8, 0, Math.PI*2);
  ctx.fill();
}

function drawAlienShip(a){
  // organic alien hull
  ctx.fillStyle = "#4dffb2";
  ctx.beginPath();
  ctx.ellipse(a.x, a.y, 30, 18, 0, 0, Math.PI*2);
  ctx.fill();

  // dorsal spikes
  ctx.fillStyle = "#d7ffef";
  ctx.beginPath();
  ctx.moveTo(a.x-18, a.y-4);
  ctx.lineTo(a.x-14, a.y-18);
  ctx.lineTo(a.x-10, a.y-4);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(a.x, a.y-6);
  ctx.lineTo(a.x, a.y-22);
  ctx.lineTo(a.x+4, a.y-6);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(a.x+18, a.y-4);
  ctx.lineTo(a.x+14, a.y-18);
  ctx.lineTo(a.x+10, a.y-4);
  ctx.closePath();
  ctx.fill();

  // alien core eye
  ctx.fillStyle = "#102f29";
  ctx.beginPath();
  ctx.arc(a.x, a.y+2, 6, 0, Math.PI*2);
  ctx.fill();

  ctx.fillStyle = "#82ffe0";
  ctx.beginPath();
  ctx.arc(a.x, a.y+2, 3, 0, Math.PI*2);
  ctx.fill();
}

function drawBossShip(){
  if(!boss) return;
  // massive gothic alien cathedral-ship
  ctx.fillStyle = "#ff395f";
  ctx.beginPath();
  ctx.moveTo(boss.x, boss.y-80);
  ctx.lineTo(boss.x-60, boss.y+70);
  ctx.lineTo(boss.x+60, boss.y+70);
  ctx.closePath();
  ctx.fill();

  // vertical ribs
  ctx.strokeStyle = "#ffc3cf";
  ctx.lineWidth = 3;
  for(let i=-3;i<=3;i++){
    ctx.beginPath();
    ctx.moveTo(boss.x + i*14, boss.y-70);
    ctx.lineTo(boss.x + i*18, boss.y+60);
    ctx.stroke();
  }

  // alien core + halo
  ctx.fillStyle = "#0b0610";
  ctx.beginPath();
  ctx.arc(boss.x, boss.y, 22, 0, Math.PI*2);
  ctx.fill();

  ctx.strokeStyle = "#ff88aa";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(boss.x, boss.y, 30, 0, Math.PI*2);
  ctx.stroke();

  ctx.fillStyle = "#ffddf1";
  ctx.beginPath();
  ctx.arc(boss.x, boss.y, 10, 0, Math.PI*2);
  ctx.fill();

  // boss HP bar
  ctx.fillStyle = "#33101a";
  const barW = 180;
  const barX = canvas.width/2 - barW/2;
  const barY = 24;
  ctx.fillRect(barX, barY, barW, 10);
  ctx.fillStyle = "#ff395f";
  const frac = boss.hp / boss.maxHp;
  ctx.fillRect(barX, barY, barW*frac, 10);
}

function drawBullets(){
  ctx.fillStyle = "#f6f3ff";
  bullets.forEach(b=>{
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x-3, b.y+14);
    ctx.lineTo(b.x+3, b.y+14);
    ctx.closePath();
    ctx.fill();
  });
}

function drawPowerups(){
  powerups.forEach(p=>{
    if(p.type === "heal"){
      ctx.fillStyle = "#73f9ff";
    }else{
      ctx.fillStyle = "#ffe96b";
    }
    ctx.beginPath();
    ctx.arc(p.x,p.y,13,0,Math.PI*2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x,p.y,16,0,Math.PI*2);
    ctx.stroke();
  });
}

function drawParticles(){
  particles.forEach(p=>{
    ctx.globalAlpha = Math.max(0, p.life/30);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, 4, 4);
    ctx.globalAlpha = 1;
  });
}

function drawHUD(){
  ctx.fillStyle = "#f6f3ff";
  ctx.font = "16px system-ui";
  ctx.fillText("HP: "+player.hp+" / "+player.maxHp, 16, 26);
  ctx.fillText("Score: "+player.score, 16, 46);
  ctx.fillText("Level: "+player.level, 16, 66);
  ctx.fillText("High Score: "+saveData.highScore, 16, 86);
}

function drawMenu(){
  drawBackground();
  ctx.fillStyle = "#f6e9ff";
  ctx.font = "34px system-ui";
  ctx.fillText("Gothic Blaster", 40, 120);

  ctx.font = "18px system-ui";
  ctx.fillText("Dark gothic gunship vs alien cathedral fleets.", 40, 160);
  ctx.fillText("High Score: "+saveData.highScore, 40, 200);
  ctx.fillText("Best Level: "+saveData.bestLevel, 40, 230);
  ctx.fillText("Tap to launch the Gothic gunship", 40, 280);
}

function loop(){
  if(state === "menu"){
    drawMenu();
  }else if(state === "play"){
    update();
    drawBackground();
    drawPlayerGothicShip();
    bullets.length && drawBullets();
    aliens.forEach(a=>drawAlienShip(a));
    drawBossShip();
    drawPowerups();
    drawParticles();
    drawHUD();
  }
  requestAnimationFrame(loop);
}
loop();
