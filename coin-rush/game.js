(() => {
  'use strict';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const W = canvas.width, H = canvas.height;
  const keys = new Set();
  const player = {x:W/2,y:H/2,r:13,speed:4.2};
  let coins=[], enemies=[], particles=[], score=0, lives=3, elapsed=0;
  let running=false, paused=false, last=0, spawnClock=0, invulnerable=0, raf=0;
  let best=Number(localStorage.getItem('coinRushBest')||0);
  $('best').textContent=best;

  function reset(){
    score=0;lives=3;elapsed=0;spawnClock=0;invulnerable=0;
    player.x=W/2;player.y=H/2;coins=[];enemies=[];particles=[];
    for(let i=0;i<5;i++) addCoin();
    enemies.push({x:90,y:90,r:15,vx:2,vy:1.6});
    updateHud();
  }
  function rand(min,max){return min+Math.random()*(max-min)}
  function addCoin(){coins.push({x:rand(28,W-28),y:rand(28,H-28),r:9,phase:rand(0,6.28)});}
  function addEnemy(){
    const side=Math.floor(rand(0,4));let x=side===0?0:side===1?W:rand(0,W),y=side===2?0:side===3?H:rand(0,H);
    const a=Math.atan2(player.y-y,player.x-x),v=rand(1.45,2.1)+Math.min(score*.012,1.8);
    enemies.push({x,y,r:14,vx:Math.cos(a)*v,vy:Math.sin(a)*v});
  }
  function updateHud(){
    $('score').textContent=score;$('lives').textContent='♥ '.repeat(lives).trim()||'—';
    $('time').textContent=Math.floor(elapsed/60)+':'+String(Math.floor(elapsed%60)).padStart(2,'0');
  }
  function start(){
    cancelAnimationFrame(raf);reset();running=true;paused=false;last=performance.now();
    $('intro').hidden=true;$('hud').hidden=false;$('overlay').hidden=true;$('pauseBtn').textContent='Ⅱ';
    raf=requestAnimationFrame(loop);
  }
  function end(){
    running=false;cancelAnimationFrame(raf);
    if(score>best){best=score;localStorage.setItem('coinRushBest',String(best));$('best').textContent=best;}
    $('finalScore').textContent=score;$('resultTag').textContent='RUN BE ENDED';$('resultTitle').textContent='Game over!';
    $('overlay').hidden=false;
  }
  function togglePause(){
    if(!running)return;paused=!paused;$('pauseBtn').textContent=paused?'▶':'Ⅱ';
    if(!paused){last=performance.now();raf=requestAnimationFrame(loop);}
  }
  function loop(now){
    if(!running||paused)return;
    const dt=Math.min((now-last)/16.67,2);last=now;
    update(dt);draw();raf=requestAnimationFrame(loop);
  }
  function update(dt){
    elapsed+=dt/60;spawnClock+=dt;
    let dx=0,dy=0;
    if(keys.has('ArrowLeft')||keys.has('a'))dx--;if(keys.has('ArrowRight')||keys.has('d'))dx++;
    if(keys.has('ArrowUp')||keys.has('w'))dy--;if(keys.has('ArrowDown')||keys.has('s'))dy++;
    const len=Math.hypot(dx,dy)||1;player.x=Math.max(player.r,Math.min(W-player.r,player.x+dx/len*player.speed*dt));
    player.y=Math.max(player.r,Math.min(H-player.r,player.y+dy/len*player.speed*dt));
    if(invulnerable>0)invulnerable-=dt;
    for(const c of coins)c.phase+=.08*dt;
    for(let i=coins.length-1;i>=0;i--){
      const c=coins[i];if(Math.hypot(c.x-player.x,c.y-player.y)<c.r+player.r){
        score+=10;particles.push(...Array.from({length:9},()=>({x:c.x,y:c.y,vx:rand(-2,2),vy:rand(-2,2),life:24})));
        coins.splice(i,1);addCoin();if(score%50===0)addEnemy();updateHud();
      }
    }
    if(spawnClock>520){spawnClock=0;if(enemies.length<9)addEnemy();}
    for(const e of enemies){
      e.x+=e.vx*dt;e.y+=e.vy*dt;
      if(e.x<e.r||e.x>W-e.r)e.vx*=-1;if(e.y<e.r||e.y>H-e.r)e.vy*=-1;
      if(invulnerable<=0&&Math.hypot(e.x-player.x,e.y-player.y)<e.r+player.r){
        lives--;invulnerable=95;player.x=W/2;player.y=H/2;updateHud();if(lives<=0){end();return;}
      }
    }
    for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;if(p.life<=0)particles.splice(i,1);}
    updateHud();
  }
  function draw(){
    ctx.clearRect(0,0,W,H);ctx.fillStyle='#0d1627';ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='#1b2a40';ctx.lineWidth=1;
    for(let x=0;x<W;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
    for(let y=0;y<H;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
    for(const c of coins){
      const pulse=Math.sin(c.phase)*2;
      ctx.shadowColor='#ffca55';ctx.shadowBlur=15;ctx.fillStyle='#ffca55';
      ctx.beginPath();ctx.arc(c.x,c.y,c.r+pulse*.25,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
      ctx.fillStyle='#9a641b';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('$',c.x,c.y+1);
    }
    for(const e of enemies){
      ctx.shadowColor='#ff6478';ctx.shadowBlur=16;ctx.fillStyle='#ff6478';ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
      ctx.fillStyle='#541d35';ctx.beginPath();ctx.arc(e.x-5,e.y-2,2.3,0,Math.PI*2);ctx.arc(e.x+5,e.y-2,2.3,0,Math.PI*2);ctx.fill();
    }
    for(const p of particles){ctx.globalAlpha=p.life/24;ctx.fillStyle='#ffca55';ctx.fillRect(p.x,p.y,4,4);ctx.globalAlpha=1;}
    ctx.globalAlpha=invulnerable>0&&Math.floor(invulnerable/7)%2===0?.35:1;
    ctx.shadowColor='#65e4d0';ctx.shadowBlur=20;ctx.fillStyle='#65e4d0';ctx.beginPath();ctx.arc(player.x,player.y,player.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
    ctx.fillStyle='#0d4650';ctx.beginPath();ctx.arc(player.x,player.y,5,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  }
  window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();keys.add(e.key.toLowerCase());});
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  document.querySelectorAll('[data-dir]').forEach(btn=>{
    const dir=btn.dataset.dir;const map={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'};
    const down=e=>{e.preventDefault();keys.add(map[dir]);};const up=e=>{e.preventDefault();keys.delete(map[dir]);};
    btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);btn.addEventListener('pointerleave',up);btn.addEventListener('pointercancel',up);
  });
  $('startBtn').addEventListener('click',start);$('againBtn').addEventListener('click',start);$('pauseBtn').addEventListener('click',togglePause);
  draw();
})();