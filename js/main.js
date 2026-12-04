import {createInitialGameState,mergeSavedGameState,normalizeGameState} from './game-state.js';
import {readHashSave,writeHashSave,recoverNormalSaveBeforeBoot,saveGameState} from './save-system.js';
import {items,itemCost as getItemCost,isItemUnlocked,renderShop as renderShopItems} from './shop.js';
import {achievements,checkAchievements as checkAchievementState,renderAchievements as renderAchievementState} from './achievements.js';
import {renderStats,drawGraphs} from './rendering.js';
import {installPauseAwareTimers} from './performance.js';
import {initializeEmployeeSprites,createWalkerElement} from './employee-system.js';
import {BOSS_DURATION,BOSS_UNPROTECTED_FIRE_MS,BOSS_TICK_MS,advanceBossSession,bossProgress} from './boss-system.js';
import {randomEvents} from './event-system.js';
import {renderDebugHud} from './debug.js';
import {createPrestigeState} from './prestige.js';

initializeEmployeeSprites();
// Dauerhafte Offline-Sicherung: Der URL-Hash dient als zweiter Speicherweg.
// Das ist besonders wichtig bei lokalen HTML-Dateien, bei denen localStorage
// je nach Browser/Datei-Viewer gesperrt oder nicht dauerhaft ist.
// Entwickler-Sitzung: Wiederherstellung MUSS vor jeder Spielinitialisierung laufen.
// Der Marker liegt bewusst in localStorage (nicht nur sessionStorage), damit er
// auch nach Tab-Schluss oder Browser-Neustart erhalten bleibt.
recoverNormalSaveBeforeBoot();
document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});
document.addEventListener('gesturechange',e=>e.preventDefault(),{passive:false});
// Kein Touch-Entprellen: Jeder schnelle Fingertipp muss als Klick zählen.
let s=createInitialGameState();
let tab='all',sound=true,gamePaused=false,devSessionActive=false;
const $=id=>document.getElementById(id);
const pauseAwareTimers=installPauseAwareTimers(()=>gamePaused);
function saveGame(){return saveGameState(s,devSessionActive)}
let sessionStartedAt=Date.now(),sessionPausedTotal=0,sessionPauseAt=0;
function togglePause(){
 if(fired)return;
 gamePaused=!gamePaused;
 if(gamePaused){if(dragState){dragState.el.classList.remove('dragging');dragState=null;document.body.classList.remove('objectDragging')}pauseAwareTimers.pauseTimeouts();sessionPauseAt=Date.now();saveGame();$('pauseButton').textContent='▶ FORTSETZEN';document.body.classList.add('gamePaused');log('PAUSE: Spielstand gespeichert. Alle Spielmechaniken angehalten.');}
 else{sessionPausedTotal+=Date.now()-sessionPauseAt;sessionPauseAt=0;$('pauseButton').textContent='Ⅱ PAUSE';document.body.classList.remove('gamePaused');pauseAwareTimers.resumeTimeouts();log('FORTSETZUNG: Die Personalabteilung nimmt ihre Arbeit wieder auf.');}
}
$('pauseButton').addEventListener('click',togglePause);
document.addEventListener('click',e=>{if(gamePaused&&!e.target.closest('#pauseButton')){e.preventDefault();e.stopImmediatePropagation()}},true);
function fmt(n){if(n<1000)return Math.floor(n).toLocaleString('de-DE');let u=['K','M','B','T','Q'];let i=-1;while(n>=1000&&i<u.length-1){n/=1000;i++}return n.toFixed(1)+u[i]}
function log(t){$('log').innerHTML+=`<br>[${new Date().toLocaleTimeString('de-DE')}] ${t}`;$('log').scrollTop=$('log').scrollHeight}
function rank(){return s.level<3?'Unbeschäftigt':s.level<6?'Leerlauf-Praktikant':s.level<10?'Nichts-Manager':s.level<16?'Senior Nichtstuer':s.level<25?'Leere-Legende':'Großmeister der Abwesenheit'}
function need(){return Math.floor(35*Math.pow(s.level,1.72))}
function badMult(){return 1+Math.min(4,s.badStreak*.08)+(s.prestige*.12)}
function unlocked(it){return isItemUnlocked(it,s,achievements)}
function checkAchievements(){checkAchievementState(s,log)}
function levelCheck(){while(s.xp>=need()){s.xp-=need();s.level++;s.power+=Math.max(1,Math.floor(s.level/5));log(['BEFÖRDERUNG! Rang: '+rank()+'. Die Personalabteilung ist verwirrt.','LEVEL AUFGESTIEGEN: '+rank()+'. Mehr Verantwortung für weniger Tätigkeit.','NEUE QUALIFIKATION: '+rank()+'. Du bist jetzt offiziell überbezahlt.'][Math.floor(Math.random()*3)]);}checkAchievements()}
function add(n,x,y){const now=Date.now(),gap=s.lastClick?now-s.lastClick:0;s.lastClick=now;
 // Versteckte Skillregel: Ein absichtlich unregelmäßiger, nicht hektischer Rhythmus bringt den Inkompetenzbonus.
 const bad=gap>650&&gap<2600;if(bad){s.badStreak=Math.min(50,s.badStreak+1);s.badHits++}else{s.badStreak=Math.max(0,s.badStreak-2)}
 const chaosMultiplier=chaosActive?(10+s.level*5):1;const reward=Math.max(1,Math.floor(n*badMult()*chaosMultiplier));s.points+=reward;s.total+=reward;s.xp+=Math.max(1,Math.floor(reward/7));s.clicks++;s.today++;
 // Jeder Klick ist ein weiterer dokumentierter Arbeitszeitbetrug.
 s.fraudGraph=Math.min(100,s.fraudGraph+2.4);
 const f=document.createElement('div');f.className='float';f.textContent='+'+fmt(reward)+' NICHTS'+(chaosActive?' 🚨 CHAOS x'+chaosMultiplier:(bad?' (SCHLECHT!)':''));f.style.left=(x||innerWidth/2)+'px';f.style.top=(y||innerHeight/2)+'px';document.body.appendChild(f);setTimeout(()=>f.remove(),950);
 levelCheck();render();if(s.clicks===100)log(['100 Klicks. Die Maus beantragt Urlaub.','Jubiläum: 100-mal nichts. Die Feier fällt aus.','100 Klicks erreicht. Das hätte auch eine Zimmerpflanze geschafft.'][Math.floor(Math.random()*3)]);}
function itemCost(it){return getItemCost(it,s)}
 function buy(it){
  if(!unlocked(it)){log('GESPERRT: Für '+it.name+' fehlen noch Voraussetzungen.');return}
  const cost=itemCost(it),balance=Number(s.points)||0;
  if(balance<cost){log('NICHT GEKAUFT: '+it.name+' kostet exakt '+cost.toLocaleString('de-DE')+' N. Es fehlen '+(cost-balance).toLocaleString('de-DE')+' N.');renderShop();return}
  s.points=balance-cost;
  s.owned[it.id]=(Number(s.owned[it.id])||0)+1;
  if(it.kind==='power')s.power+=Number(it.gain);else s.auto+=Number(it.gain);
  log('GEKAUFT: '+it.name+' für '+cost.toLocaleString('de-DE')+' N. Verbleibend: '+s.points.toLocaleString('de-DE')+' N.');
  render();
 }
function unlockText(it){let a=[];if(it.unlock.level&&s.level<it.unlock.level)a.push('Level '+it.unlock.level);if(it.unlock.clicks&&s.clicks<it.unlock.clicks)a.push(fmt(it.unlock.clicks)+' Klicks');return a.length?'Freischaltung: '+a.join(' + '):'Noch nicht verfügbar'}
function renderShop(){renderShopItems({state:s,tab,achievements,format:fmt,element:$('shop')})}
function renderRoom(){
 const room=$('room');let owned=items.filter(i=>(s.owned[i.id]||0)>0);
 owned.forEach((it,index)=>{
  const existing=[...document.querySelectorAll('.roomitem')].filter(e=>e.dataset.item===it.id).length;
  for(let k=existing;k<Math.min(3,s.owned[it.id]);k++){
   let el=document.createElement('div');el.className='roomitem';el.dataset.item=it.id;el.dataset.copy=k;
   el.style.left=(it.pos[0]+(k%2)*5)+'%';el.style.top=(it.pos[1]-(k%2)*6)+'%';el.style.animationDelay=(index*.23)+'s';
   el.innerHTML=it.emoji+'<span>'+it.name+'</span>';el.title=it.name+' • Ziehen, um es herumzuwerfen';
   el.addEventListener('pointerdown',startObjectDrag);room.appendChild(el);
  }
 });
 $('roomhint').textContent=owned.length?owned.length+' verschiedene Gegenstände liegen herum. Ziehe sie aus dem Zimmer und wirf sie durch die Gegend. Auch der Chef ist nicht sicher.':'Dein Zimmer ist leer. Kaufe Dinge, um sie anschließend durch das Büro zu werfen.';
}
let dragState=null;
function startObjectDrag(e){
 if(gamePaused)return;
 if(e.button!==undefined&&e.button!==0)return;
 if(dragState)return;
 const el=e.currentTarget,room=$('room'),rr=room.getBoundingClientRect(),r=el.getBoundingClientRect();
 const roomX=rr.left+room.clientLeft,roomY=rr.top+room.clientTop;
 const startLocalX=r.left+r.width/2-roomX,startLocalY=r.top+r.height/2-roomY;
 dragState={el,room,roomX,roomY,offsetX:e.clientX-(r.left+r.width/2),offsetY:e.clientY-(r.top+r.height/2),lastX:e.clientX,lastY:e.clientY,lastT:performance.now(),vx:0,vy:0,moved:false,startX:r.left+r.width/2,startY:r.top+r.height/2};
 el.classList.remove('thrown');el.classList.add('dragging');
 el.style.left=startLocalX+'px';el.style.top=startLocalY+'px';
 document.body.classList.add('objectDragging');
 e.preventDefault();e.stopPropagation();
}
function moveObjectDrag(ev){
 if(gamePaused)return;
 const d=dragState;if(!d)return;
 ev.preventDefault();
 const now=performance.now(),dt=Math.max(1,now-d.lastT);
 d.vx=(ev.clientX-d.lastX)/dt;d.vy=(ev.clientY-d.lastY)/dt;
 d.lastX=ev.clientX;d.lastY=ev.clientY;d.lastT=now;d.moved=true;
 const maxX=Math.max(22,d.room.clientWidth-22),maxY=Math.max(22,d.room.clientHeight-22);
 const x=Math.max(22,Math.min(maxX,ev.clientX-d.roomX-d.offsetX));
 const y=Math.max(22,Math.min(maxY,ev.clientY-d.roomY-d.offsetY));
 d.el.style.left=x+'px';d.el.style.top=y+'px';
}
function endObjectDrag(ev){
 if(gamePaused||!dragState)return;
 finishObjectDrag(ev||{clientX:dragState.lastX,clientY:dragState.lastY});
}
document.addEventListener('pointermove',moveObjectDrag,{passive:false});
document.addEventListener('pointerup',endObjectDrag,{passive:false});
document.addEventListener('pointercancel',endObjectDrag,{passive:false});
document.addEventListener('touchmove',e=>{if(dragState)e.preventDefault()},{passive:false});
function finishObjectDrag(e){
 const d=dragState;if(!d)return;dragState=null;document.body.classList.remove('objectDragging');
 const el=d.el;el.classList.remove('dragging');
 if(!d.moved)return;
 const maxX=Math.max(22,d.room.clientWidth-22),maxY=Math.max(22,d.room.clientHeight-22);
 const localX=Math.max(22,Math.min(maxX,e.clientX-d.roomX-d.offsetX+d.vx*180));
 const localY=Math.max(22,Math.min(maxY,e.clientY-d.roomY-d.offsetY+d.vy*180));
 el.classList.add('thrown');el.style.left=localX+'px';el.style.top=localY+'px';
 const px=d.roomX+localX,py=d.roomY+localY;
 const boss=document.querySelector('.walker.boss');
 if(boss){
  const b=boss.getBoundingClientRect(),pad=38,left=b.left-pad,right=b.right+pad,top=b.top-pad,bottom=b.bottom+pad;
  const x0=d.startX,y0=d.startY,x1=px,y1=py,dx=x1-x0,dy=y1-y0;let t0=0,t1=1,hit=true;
  const clip=(p,q)=>{if(p===0)return q>=0;const r=q/p;if(p<0){if(r>t1)return false;if(r>t0)t0=r;}else{if(r<t0)return false;if(r<t1)t1=r;}return true;};
  hit=clip(-dx,x0-left)&&clip(dx,right-x0)&&clip(-dy,y0-top)&&clip(dy,bottom-y0);
  if(hit){boss.classList.add('bonked');const it=items.find(i=>i.id===el.dataset.item),reward=it?Math.max(100,Math.floor(it.cost*.08)):100;s.points+=reward;s.total+=reward;s.xp+=20;s.fraudSeconds=Math.max(0,s.fraudSeconds-15);log('TREFFER! Du hast den Chef mit '+(it?.name||'einem Gegenstand')+' beworfen. +'+fmt(reward)+' NICHTS. -15 Sekunden Betrug.');setTimeout(()=>boss.classList.remove('bonked'),650);el.remove();render();return;}
 }
 setTimeout(()=>el.classList.remove('thrown'),300);
}
function renderAchievementList(){renderAchievementState(s,$('achievements'))}
function findBug(id,message){
 if(s.bugs.includes(id)){log('Du hast diesen Fehler bereits gemeldet. Er ist immer noch da.');return}
 s.bugs.push(id);s.points+=2500;s.xp+=35;checkAchievements();levelCheck();
 const t=document.createElement('div');t.className='bug-toast';t.innerHTML='🐛 BUG GEFUNDEN!<br><span style="font-size:12px">'+message+'</span><br><small>+2.500 NICHTS • +35 XP</small>';document.body.appendChild(t);setTimeout(()=>t.remove(),2600);
 log('BUG REPORT: '+message+' // Status: ABSICHTLICH');render();
}
function render(){renderStats(s,{currentDate,fmt,rank,need,badMult,fmtTime,$});renderShop();renderRoom();renderAchievementList();drawGraphs(s,$)}
function fmtTime(sec){sec=Math.floor(sec||0);return String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')}
$('nothing').onclick=$('doNothing').onclick=e=>{add(s.power,e.clientX,e.clientY);if(sound&&Math.random()<.2){try{let a=new AudioContext(),o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);o.frequency.value=110+Math.random()*800;g.gain.value=.02;o.start();o.stop(a.currentTime+.05)}catch(_){}}};
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;renderShop()});
$('shop').addEventListener('click',e=>{const b=e.target.closest('button[data-buy]');if(!b)return;const it=items.find(x=>x.id===b.dataset.buy);if(it)buy(it)});
// Diese Fehler sehen kaputt aus. Das ist die Funktion.
$('roomError').onclick=()=>findBug('wall','Die Wand wurde erfolgreich nicht geladen.');
$('logoGlitch').addEventListener('click',()=>{if(Math.random()<.35)findBug('logo','Das Logo hat kurz seine Existenz vergessen.');else log('Das Logo flackert. Vermutlich normal.');});
$('chart1').addEventListener('click',()=>findBug('chart','Der Produktivitätsgraph hat negative Daten erfunden.'));
$('count').addEventListener('click',e=>{let r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left+8)findBug('pixel','Ein einzelner Pixel war falsch.');});
$('mystery').onclick=()=>{if(s.secrets>=1){log('Das Geheimnis ist bereits gelöst. Die Wand bleibt geheimnislos.');return}s.secrets=1;s.points+=777;checkAchievements();log('GEHEIMNIS: Du hast eine Wand angeklickt. +777 NICHTS.');$('mystery').textContent='✓';$('mystery').title='Bereits entdeckt';render()};
$('prestige').onclick=()=>{if(s.level<20){log('Prestige ab Level 20. Nicht so voreilig.');return}if(!confirm('Alles zurücksetzen für einen Prestige-Punkt?'))return;const p=s.prestige+1;document.querySelectorAll('.roomitem').forEach(el=>el.remove());dragState=null;document.body.classList.remove('objectDragging');s=createPrestigeState(s);$('mystery').textContent='▧';$('mystery').title='Nicht anfassen';log('PRESTIGE '+p+': Du hast nichts erreicht.');render();saveGame()};
$('sound').onclick=()=>{sound=!sound;$('sound').textContent='TON: '+(sound?'AN':'AUS')};
$('wipe').onclick=()=>{if(confirm('Wirklich alles vergessen?')){localStorage.removeItem('nichtsKlicker');location.reload()}};

// Pixel-Mitarbeiter und gelegentliche Chefkontrolle
 let bossVisible=false,workBusy=false,fired=false,bossSession=null,chaosActive=false,chaosUntil=0,yellowColleague=null,bossSequence=0,workSequence=0,workTimerHandle=null,bossSpawnTimer=null,goldSpawnTimer=null,cheatMode=false,devGodMode=false,devAutoMoney=false,devNoBoss=false,debugUnlocked=false,debugHudEnabled=false;
 function clearBossSession(reason='Kontrollgang beendet'){
  const session=bossSession;
  if(!session)return;
  session.phase='ended';
  session.endedAt=Date.now();
  if(session.warningTimeout)clearTimeout(session.warningTimeout);
  if(session.notice)session.notice.classList.remove('visible');
  if(session.element)session.element.remove();
  bossSession=null;
  bossVisible=false;
  log('CHEFKONTROLLE BEENDET: '+reason+'.');
  scheduleBossSpawn();
 }
 function restoreLastCheckpoint(){
  let checkpoint=null;
  try{checkpoint=readHashSave()}catch(e){}
  if(!checkpoint){try{const raw=localStorage.getItem('nkPreDevSave');if(raw)checkpoint=JSON.parse(raw)}catch(e){}}
  if(!checkpoint||typeof checkpoint!=='object'){
   log('FEHLER: Der letzte Speicherpunkt konnte nicht gelesen werden.');
   return false;
  }
  // Laufende Entwickler- und Spielzustände vollständig beenden.
  if(bossSpawnTimer)clearTimeout(bossSpawnTimer);
  if(goldSpawnTimer)clearTimeout(goldSpawnTimer);
  if(bossSession){if(bossSession.warningTimeout)clearTimeout(bossSession.warningTimeout);if(bossSession.notice)bossSession.notice.classList.remove('visible');if(bossSession.element)bossSession.element.remove()}
  bossSpawnTimer=null;goldSpawnTimer=null;bossSession=null;bossVisible=false;workBusy=false;
  if(workTimerHandle){clearInterval(workTimerHandle);workTimerHandle=null;}
  document.querySelectorAll('.walker,.yellow-colleague,.roomitem').forEach(el=>el.remove());
  dragState=null;document.body.classList.remove('objectDragging','chaosMode','gamePaused');
  chaosActive=false;yellowColleague=null;gamePaused=false;fired=false;
  // Snapshot vor Eingabe des Entwicklercodes laden, nicht den manipulierten Dev-Spielstand.
  s={...s,...checkpoint,
   unlocked:checkpoint.unlocked||{},badHits:checkpoint.badHits||0,badStreak:checkpoint.badStreak||0,
   bossWarnings:Number(checkpoint.bossWarnings)||0,secrets:checkpoint.secrets||0,bugs:checkpoint.bugs||[],
   fraudHistory:Array.isArray(checkpoint.fraudHistory)?checkpoint.fraudHistory:Array(28).fill(0),
   history:Array.isArray(checkpoint.history)?checkpoint.history:Array(28).fill(0),
   owned:checkpoint.owned&&typeof checkpoint.owned==='object'?checkpoint.owned:{}};
  devSessionActive=false;cheatMode=false;devGodMode=false;devAutoMoney=false;devNoBoss=false;
  devCheatsUnlocked=false;debugUnlocked=false;debugHudEnabled=false;
  try{localStorage.removeItem('nkDevSessionActive');localStorage.removeItem('nkPreDevSave')}catch(e){}
  $('firedOverlay').classList.remove('show');$('firedOverlay').setAttribute('aria-hidden','true');
  $('newJobButton').textContent='NEUEN JOB SUCHEN';
  $('laptopOverlay').classList.remove('show');$('laptopOverlay').setAttribute('aria-hidden','true');
  $('mystery').textContent=s.secrets>=1?'✓':'▧';
  $('mystery').title=s.secrets>=1?'Bereits entdeckt':'Nicht anfassen';
  sessionStartedAt=Date.now();sessionPausedTotal=0;sessionPauseAt=0;
  $('pauseButton').textContent='Ⅱ PAUSE';$('warningCount').textContent=Math.min(3,Number(s.bossWarnings)||0)+'/3';
  refreshDevButtons();render();saveGame();
  log('LETZTER SPEICHERPUNKT GELADEN. Der Entwicklerzustand wurde verworfen.');
  scheduleBossSpawn();scheduleGoldSpawn();
  return true;
 }
 function fireEmployee(reason='Arbeitsverweigerung'){
  if(fired||devGodMode){if(devGodMode)log('CHEAT: Kündigung wurde durch Unverwundbarkeit verhindert.');return;}
  fired=true;
  if(bossSession){
   bossSession.phase='fired';
   if(bossSession.notice)bossSession.notice.classList.remove('visible');
   if(bossSession.element)bossSession.element.remove();
  }
  bossVisible=false;bossSession=null;workBusy=false;workSequence++;if(workTimerHandle){clearInterval(workTimerHandle);workTimerHandle=null;}dragState=null;
  document.body.classList.remove('objectDragging','gamePaused');
  gamePaused=false;
  document.querySelectorAll('.roomitem.dragging').forEach(el=>el.classList.remove('dragging'));
  document.querySelectorAll('.walker,.yellow-colleague').forEach(el=>el.remove());
  document.body.classList.remove('chaosMode');chaosActive=false;yellowColleague=null;
  document.querySelectorAll('.roomitem.dragging').forEach(el=>el.remove());
  $('laptopOverlay').classList.remove('show');
  $('laptopOverlay').setAttribute('aria-hidden','true');
  if(devSessionActive||cheatMode){
   $('newJobButton').textContent='ZUM LETZTEN SPEICHERPUNKT';
  }else{
   try{localStorage.removeItem('nichtsKlicker')}catch(e){}
  }
  $('firedOverlay').classList.add('show');
  $('firedOverlay').setAttribute('aria-hidden','false');
  log('PERSONALABTEILUNG: Kündigung ausgesprochen. Grund: '+reason+'.');
 }
 function bossWarning(){
  const session=bossSession;
  if(!session||session.phase!=='walking'||session.warningIssued||workBusy||!session.element?.isConnected)return;
  session.warningIssued=true;
  s.bossWarnings=(Number(s.bossWarnings)||0)+1;
  if(session.notice){
   session.notice.textContent='VERWARNUNG '+s.bossWarnings+'/3';
   session.notice.classList.add('visible');
  }
  log('CHEFVERWARNUNG '+s.bossWarnings+'/3: Du wurdest beim Nichtstun erwischt.');
  render();saveGame();
  if(s.bossWarnings>=3){fireEmployee('Dritte Chefverwarnung im gesamten Spiel (3/3)');return;}
  const notice=session.notice;
  session.warningTimeout=setTimeout(()=>{
   if(bossSession===session&&session.phase==='walking'&&notice?.isConnected)notice.classList.remove('visible');
  },2600);
 }
 scheduleBossSpawn();scheduleGoldSpawn();
 $('newJobButton').addEventListener('click',()=>{
   if(devSessionActive||cheatMode){restoreLastCheckpoint();return;}
   try{localStorage.removeItem('nichtsKlicker')}catch(e){}
   document.querySelectorAll('.walker,.yellow-colleague,.roomitem').forEach(el=>el.remove());if(bossSession&&bossSession.notice)bossSession.notice.classList.remove('visible');dragState=null;document.body.classList.remove('objectDragging');
   document.body.classList.remove('chaosMode');
   chaosActive=false;fired=false;bossVisible=false;bossSession=null;workBusy=false;if(bossSpawnTimer)clearTimeout(bossSpawnTimer);if(goldSpawnTimer)clearTimeout(goldSpawnTimer);bossSpawnTimer=null;goldSpawnTimer=null;
   s=createInitialGameState();sessionStartedAt=Date.now();sessionPausedTotal=0;sessionPauseAt=0;$('warningCount').textContent='0/3';$('pauseButton').textContent='Ⅱ PAUSE';
   $('firedOverlay').classList.remove('show');$('firedOverlay').setAttribute('aria-hidden','true');
   $('laptopOverlay').classList.remove('show');$('laptopOverlay').setAttribute('aria-hidden','true');
   $('mystery').textContent='▧';$('mystery').title='Nicht anfassen';
   $('log').innerHTML='[BOOT] Neue Personalakte wird angelegt ...<br>[OK] Du bist wieder angestellt. Diesmal wird alles anders. Vermutlich.';
   render();log('Willkommen zurück. Dein Probezeitkonto wurde auf null gesetzt.');
  });
 function applyEmployeeChaos(el){
  const w=Math.max(innerWidth,320),h=Math.max(innerHeight,400);
  const pts=[];
  for(let i=0;i<4;i++){
   pts.push([(Math.random()*1.5-.25)*w,(Math.random()*1.5-.25)*h]);
  }
  ['0','1','2','3'].forEach((n,i)=>{
   el.style.setProperty('--cx'+n,pts[i][0].toFixed(0)+'px');
   el.style.setProperty('--cy'+n,pts[i][1].toFixed(0)+'px');
  });
  el.style.setProperty('--chaosMoveTime',(1.25+Math.random()*3.2).toFixed(2)+'s');
  el.style.setProperty('--chaosSpinTime',(0.22+Math.random()*1.15).toFixed(2)+'s');
 }
 function applyBossChaos(el){
  el.classList.add('chaosRoll','chaosBoss');
  el.style.setProperty('--bossDx',(Math.random()<.5?-1:1)*(18+Math.random()*68)+'vw');
  el.style.setProperty('--bossMoveTime',(1.35+Math.random()*1.5).toFixed(2)+'s');
  el.style.setProperty('--chaosSpinTime',(0.24+Math.random()*1.1).toFixed(2)+'s');
 }
 function updateBossPosition(session=bossSession){
  if(!session||session.phase!=='walking'||!session.element||!session.element.isConnected)return;
  const progress=bossProgress(session);
  const width=Math.max(innerWidth,320);
  const x=session.fromRight
   ?width+90-(width+180)*progress
   :-90+(width+180)*progress;
  const el=session.element;
  el.style.left=x.toFixed(1)+'px';
  el.style.transform='scaleX(1)';
  el.style.animation='none';
  el.style.bottom='7px';
  el.style.top='auto';
 }
 function spawnWalker(isBoss=false){
  if(fired)return;
  if(isBoss&&(bossSession||bossVisible||document.querySelector('.walker.boss')))return;
  const {element:el,notice:bossNotice}=createWalkerElement(isBoss,BOSS_DURATION);
  const fromRight=Math.random()<0.5;
  if(fromRight)el.classList.add('walkFromRight');
  else el.style.left='-90px';
  if(isBoss){
   // Der Boss wird nicht mehr von CSS bewegt. JavaScript steuert Bewegung
   // und Kontrollzustand mit derselben Fortschrittsvariable.
   el.style.animation='none';
  }
  document.body.appendChild(el);
  if(chaosActive){
   if(isBoss){applyBossChaos(el);}
   else{el.classList.add('chaosRoll');applyEmployeeChaos(el);}
  }
  if(isBoss){
   bossSession={
    id:++bossSequence,
    phase:'walking',
    startedAt:Date.now(),
    lastTickAt:Date.now(),
    elapsedMs:0,
    unprotectedMs:0,
    fromRight,
    warningIssued:false,
    warningThresholdPassed:false,
    notice:bossNotice,
    element:el
   };
   bossVisible=true;
   updateBossPosition(bossSession);
   log('CHEFKONTROLLE: Der Chef ist im Büro. Verwarnung ab 25 %, Kündigungsprüfung ab 50 %.');
  }else{
   setTimeout(()=>el.remove(),19000);
  }
 }
 function scheduleBossSpawn(){
  if(bossSpawnTimer)clearTimeout(bossSpawnTimer);
  if(fired)return;
  const delay=27000+Math.random()*30000; // 27–57 Sekunden, Mittelwert 42 Sekunden
  bossSpawnTimer=setTimeout(()=>{
   bossSpawnTimer=null;
   if(fired)return;
   if(gamePaused||chaosActive||devNoBoss||bossSession||bossVisible){
    scheduleBossSpawnRetry();
    return;
   }
   // Entfernt nur verwaiste Boss-Elemente ohne aktive Session.
   document.querySelectorAll('.walker.boss').forEach(el=>el.remove());
   spawnWalker(true);
  },delay);
 }
 function scheduleBossSpawnRetry(){
  if(bossSpawnTimer)clearTimeout(bossSpawnTimer);
  if(fired)return;
  bossSpawnTimer=setTimeout(()=>{
   bossSpawnTimer=null;
   if(fired)return;
   if(gamePaused||chaosActive||devNoBoss||bossSession||bossVisible){
    scheduleBossSpawnRetry();
    return;
   }
   document.querySelectorAll('.walker.boss').forEach(el=>el.remove());
   spawnWalker(true);
  },3000+Math.random()*2000);
 }
 function makeExcel(){const g=$('excelGrid');if(g.dataset.ready)return;g.dataset.ready='1';const rows=[['','A','B','C','D','E','F'],['1','Abteilung','Produktivität','Kosten','Sinn','ROI','Status'],['2','Nichts GmbH','-12%','999 €','0','-300%','OK'],['3','Keller','0,4','42 €','-8','???','OK'],['4','Socke AG','∞','0 €','N/A','9000%','PRÜFEN'],['5','Pappe','-88%','12 €','-1','???','OK'],['6','Mitarbeiter','0','1.200 €','-99','-∞','OK'],['7','Gesamt','=SUMME(B2:B6)','#WERT!','0','???','FERTIG']];
  rows.flat().forEach((v,i)=>{const d=document.createElement('div');d.textContent=v;if(i<7||Math.floor(i/7)===0)d.className='th';else if(i%7===2)d.className='green';g.appendChild(d)})}
 function workBreak(){
  if(workBusy||fired)return;
  workBusy=true;
  // Excel schützt sofort: laufende ungeschützte Zeit wird unmittelbar verworfen.
  if(bossSession){
   bossSession.unprotectedMs=0;
   if(bossSession.notice)bossSession.notice.classList.remove('visible');
  }
  makeExcel();$('laptopOverlay').classList.add('show');$('laptopOverlay').setAttribute('aria-hidden','false');
  s.fraudGraph=Math.max(0,s.fraudGraph-(bossVisible?34:27));
  s.fraudHistory[s.fraudHistory.length-1]=s.fraudGraph;
  const thisWorkId=++workSequence;
  if(workTimerHandle)clearInterval(workTimerHandle);
  let remaining=5;$('workTimer').textContent=remaining;
  $('workStatus').textContent=bossVisible?'Chefkontrolle: Du bearbeitest eine wichtige Tabelle.':'Sehr seriöses Tabellenkalkulieren …';
  if(bossVisible){s.fraudSeconds=Math.max(0,s.fraudSeconds-45);s.xp+=12;log('CHEFKONTROLLE: Du hast rechtzeitig eine Tabelle geöffnet und tust so, als würdest du arbeiten.');}
  else{s.fraudSeconds=Math.max(0,s.fraudSeconds-30);s.xp+=12;log('Arbeitsplatz erfolgreich simuliert. -30 Sekunden Arbeitszeitbetrug.');}
  levelCheck();render();
  workTimerHandle=setInterval(()=>{
   if(thisWorkId!==workSequence){clearInterval(workTimerHandle);return;}
   remaining--;
   s.fraudGraph=Math.max(0,s.fraudGraph-3.5);
   $('workTimer').textContent=remaining;
   if(remaining<=0){
    clearInterval(workTimerHandle);workTimerHandle=null;
    // Excel beendet ausschließlich seine eigene Anzeige. Es greift niemals
    // rückwirkend in einen bereits beendeten Chef-Kontrollgang ein.
    $('laptopOverlay').classList.remove('show');
    $('laptopOverlay').setAttribute('aria-hidden','true');
    workBusy=false;render();
   }
  },1000);
 }
 $('workButton').addEventListener('click',workBreak);
 // Chef-Zustandsautomat:
 // - ein Zeitgeber steuert Laufposition und Kontrolllogik gemeinsam
 // - Excel setzt nur die aktuelle ungeschützte Serie zurück
 // - Verwarnungen bleiben im Spielstand erhalten
 // - Ende/Kündigung schließen den Zustand endgültig
  setInterval(()=>{
  const session=bossSession;
  if(fired||!session||session.phase!=='walking')return;

  const now=Date.now();
  const delta=Math.max(0,now-(session.lastTickAt||now));
  session.lastTickAt=now;

  // Pause und Chaos halten den Kontrollgang an, ohne beim Fortsetzen
  // eine große Zeitlücke nachträglich auf die Kontrolle anzurechnen.
  if(gamePaused||chaosActive)return;

  const result=advanceBossSession(session,delta,workBusy);
  updateBossPosition(session);
  if(result.ended){clearBossSession('Der Chef hat seinen Kontrollgang beendet');return}
  if(result.warningDue)bossWarning();
  if(fired||bossSession!==session||session.phase!=='walking')return;
  if(result.fireDue){fireEmployee('Ungeschützt während der Chefkontrolle: ab 50 % mindestens 4 Sekunden am Stück (4,0 s)');return}
 },BOSS_TICK_MS);
 setInterval(()=>{if(!fired&&!chaosActive&&Math.random()<.72)spawnWalker(false)},14000);
 scheduleBossSpawn();
 // Während des Chaos baut sich eine sichtbare Mitarbeiter-Meute auf, aber es gibt höchstens einen Chef.
 setInterval(()=>{
  if(!fired&&chaosActive&&document.querySelectorAll('.walker:not(.boss)').length<16)spawnWalker(false);
 },620);
 function startChaos(){
  if(fired||chaosActive)return;
  chaosActive=true;chaosUntil=Date.now()+14000;
  document.body.classList.add('chaosMode');
  document.querySelectorAll('.walker').forEach(el=>{
   if(el.classList.contains('boss'))applyBossChaos(el);
   else{el.classList.add('chaosRoll');applyEmployeeChaos(el);}
  });
  if(yellowColleague){yellowColleague.remove();yellowColleague=null;}
  log('NOTFALLPROTOKOLL GELB: Der Kollege hat den Pausenraum-Modus aktiviert. Die Realität wird neu sortiert.');
  log('CHEF-IMMUNITÄT AKTIV: Während des Chaos kann dich niemand kündigen. Auch der Chef nicht.');
  const until=Date.now()+14000;
  const ticker=setInterval(()=>{
   if(Date.now()>=until){
    clearInterval(ticker);chaosActive=false;document.body.classList.remove('chaosMode');
    document.querySelectorAll('.walker.chaosRoll').forEach(el=>el.classList.remove('chaosRoll','chaosBoss'));
    if(bossSession&&bossSession.phase==='walking')updateBossPosition(bossSession);
    if(!yellowColleague)scheduleGoldSpawn();
    log(['Das Chaos ist vorbei. Die Bürostühle stehen wieder ungefähr richtig.','Pausenraum-Modus beendet. Niemand weiß, was gerade passiert ist.','Die Farben normalisieren sich. Der Chef tut so, als hätte er nichts gesehen.'][Math.floor(Math.random()*3)]);
   }
  },150);
 }
 function scheduleGoldSpawn(){
  if(goldSpawnTimer)clearTimeout(goldSpawnTimer);
  if(fired)return;
  const delay=150000+Math.random()*120000; // 2:30–4:30 Minuten, Mittelwert 3:30
  goldSpawnTimer=setTimeout(()=>{
   goldSpawnTimer=null;
   if(fired)return;
   if(gamePaused||chaosActive||yellowColleague||document.querySelector('.yellow-colleague')){
    scheduleGoldSpawnRetry();
    return;
   }
   spawnYellowColleague();
  },delay);
 }
 function scheduleGoldSpawnRetry(){
  if(goldSpawnTimer)clearTimeout(goldSpawnTimer);
  if(fired)return;
  goldSpawnTimer=setTimeout(()=>{
   goldSpawnTimer=null;
   if(fired)return;
   if(gamePaused||chaosActive||yellowColleague||document.querySelector('.yellow-colleague')){
    scheduleGoldSpawnRetry();
    return;
   }
   spawnYellowColleague();
  },5000+Math.random()*5000);
 }
 function spawnYellowColleague(){
  if(fired||chaosActive||yellowColleague||document.querySelector('.yellow-colleague'))return;
  const b=document.createElement('button');b.type='button';b.className='yellow-colleague';
  b.setAttribute('aria-label','Goldener Mitarbeiter: Pausenraum-Chaos aktivieren');
  b.title='Goldener Mitarbeiter – antippen, um den Chaosmodus zu starten';
  const sprite=document.createElement('span');sprite.className='walkerSprite';
  sprite.innerHTML='<div class="pxsprite"></div>';
  b.appendChild(sprite);
  const w=Math.max(320,innerWidth),h=Math.max(400,innerHeight);
  const edge=Math.floor(Math.random()*4),edge2=(edge+2+Math.floor(Math.random()*2))%4;
  const point=(e)=>{
   if(e===0)return [-80-Math.random()*30,Math.random()*(h-90)];
   if(e===1)return [w+20+Math.random()*30,Math.random()*(h-90)];
   if(e===2)return [Math.random()*(w-70),-95-Math.random()*25];
   return [Math.random()*(w-70),h+20+Math.random()*30];
  };
  const p0=point(edge),p1=point(edge2);
  b.style.setProperty('--goldX0',p0[0]+'px');b.style.setProperty('--goldY0',p0[1]+'px');
  b.style.setProperty('--goldX1',p1[0]+'px');b.style.setProperty('--goldY1',p1[1]+'px');
  b.style.setProperty('--goldFlip',p1[0]<p0[0]?'-1':'1');
  b.style.setProperty('--goldWalkTime',(18+Math.random()*9)+'s');
  b.addEventListener('click',startChaos);
  document.body.appendChild(b);yellowColleague=b;
  log(['Ein goldener Mitarbeiter läuft durchs Büro. Er kennt den Notausgang.','Ein Kollege glänzt verdächtig. Die Personalabteilung prüft den Lack.','Goldstatus erkannt. Zuständigkeit weiterhin unbekannt.'][Math.floor(Math.random()*3)]);
  const lifetime=38000;
  setTimeout(()=>{
   if(yellowColleague===b){
    b.remove();yellowColleague=null;
    scheduleGoldSpawn();
   }
  },lifetime);
 }
 // Seltenes Ereignis: im Mittel ungefähr alle 6–7 Minuten statt alle 40 Sekunden.
 scheduleGoldSpawn();

function randomEvent(){if(fired||Math.random()>.48)return;let e=randomEvents[Math.floor(Math.random()*randomEvents.length)];e[2](s);levelCheck();log('ZUFALLSEREIGNIS: '+e[0]+' – '+e[1]);render()}
setInterval(randomEvent,35000);
 const officeFlavor=[
  'WICHTIGE MITTEILUNG: Die linke Büroklammer ist ab sofort Teamleiterin.',
  'NÜTZLICHES FACHWISSEN: Ein Aktenordner enthält durchschnittlich mehr Akten als ein leerer Teller.',
  'PERSONALINFO: Dein Stuhl hat heute 14% mehr Sitzfläche als gestern. Niemand hat nachgemessen.',
  'SICHERHEITSHINWEIS: Bitte nicht versuchen, den Drucker durch gutes Zureden zu reparieren.',
  'ERINNERUNG: Das Passwort für den Pausenraum ist vermutlich „Passwort“. Bitte nicht ausprobieren.',
  'BETRIEBSKLIMA: Die Zimmerpflanze hat eine Beschwerde wegen zu viel Sauerstoff eingereicht.',
  'KURZINFO: „Prokrastination“ ist ein langes Wort. Die Erklärung folgt nächste Woche.',
  'ORGANISATORISCHES: Das Meeting über die Abschaffung unnötiger Meetings wurde verschoben.',
  'WARNUNG: Der Locher ist nicht für persönliche Krisen geeignet.',
  'NEUE RICHTLINIE: Wer nichts tut, muss dabei professionell aussehen.'
 ];
 setInterval(()=>{if(!fired&&Math.random()<.7)log(officeFlavor[Math.floor(Math.random()*officeFlavor.length)])},52000);
setInterval(()=>{if(fired)return;if(devAutoMoney)s.points+=500;if(s.auto){let n=s.auto/2;s.points+=n;s.total+=n;s.xp+=Math.max(0,Math.floor(n/25));levelCheck()}
 if(Date.now()-(s.lastClick||s.start)>10000)s.fraudSeconds+=2;
 s.history.push(s.auto+Math.log10(s.clicks+1)*8);s.history.shift();
 s.fraudHistory.push(s.fraudGraph);s.fraudHistory.shift();render();},2000);
setInterval(()=>{const elapsed=Date.now()-sessionStartedAt-sessionPausedTotal-(gamePaused?Date.now()-sessionPauseAt:0);const sec=Math.floor(elapsed/1000);$('session').textContent=String(Math.floor(sec/3600)).padStart(2,'0')+':'+String(Math.floor(sec/60)%60).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')},1000);
setInterval(()=>{if(!fired)saveGame()},5000);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!fired)saveGame()});

// Entwicklerzugang: Build-Nummer fünfmal innerhalb von 2,6 Sekunden anklicken.
let buildClicks=[],devCheatsUnlocked=false;
// Entwicklerfreigaben gelten nur für diese Sitzung und verschwinden beim Neuladen.
try{localStorage.removeItem('nkDevCheatsUnlocked');localStorage.removeItem('nkDebugUnlocked')}catch(e){}
const buildTrigger=$('buildTrigger');
const devCodeModal=$('devCodeModal');
const devCodeInput=$('devCodeInput');
function refreshDevButtons(){
 $('cheatToggleButton').classList.toggle('show',devCheatsUnlocked);
 $('cheatToggleButton').textContent=cheatMode?'⚠ CHEATS AN':'⚠ CHEATS AUS';
 $('cheatPanel').classList.toggle('show',cheatMode);
 document.body.classList.toggle('cheatMode',cheatMode);
 $('cheatGodMode').textContent='UNVERWUNDBAR: '+(devGodMode?'AN':'AUS');
 $('cheatAutoMoney').textContent='AUTO-GELD: '+(devAutoMoney?'AN':'AUS');
 $('cheatNoBoss').textContent='CHEF-SPAWN: '+(devNoBoss?'AUS':'AN');
 $('debugHud').classList.toggle('show',debugUnlocked&&debugHudEnabled);
}
function openDevCode(){
 devCodeModal.classList.add('show');devCodeModal.setAttribute('aria-hidden','false');
 $('devCodeMessage').textContent='';devCodeInput.value='';devCodeInput.focus();
}
function closeDevCode(){
 devCodeModal.classList.remove('show');devCodeModal.setAttribute('aria-hidden','true');
}
buildTrigger.addEventListener('click',()=>{
 const now=Date.now();buildClicks=buildClicks.filter(t=>now-t<2600);buildClicks.push(now);
 if(buildClicks.length>=5){buildClicks=[];openDevCode();}
});
$('devCodeCancel').addEventListener('click',closeDevCode);
$('devCodeModal').addEventListener('click',e=>{if(e.target===devCodeModal)closeDevCode()});
function submitDevCode(){
 const code=devCodeInput.value;
 if(!/^\d{4}$/.test(code)){$('devCodeMessage').textContent='Bitte genau vier Ziffern eingeben.';return;}
 if(!['0000','1337','1111','7777'].includes(code)){$('devCodeMessage').textContent='Code unbekannt. Zugriff verweigert.';devCodeInput.select();return;}
 // Vor dem ersten Entwicklercode den normalen Spielstand sichern.
 // Primär im URL-Hash (unabhängig von localStorage), zusätzlich optional lokal.
 if(!devSessionActive){
  const normalSave=JSON.stringify(s);
  const hashSaved=writeHashSave(s);
  let localSaved=false;
  try{
   localStorage.setItem('nkPreDevSave',normalSave);
   localStorage.setItem('nkDevSessionActive','1');
   localSaved=localStorage.getItem('nkPreDevSave')===normalSave;
  }catch(e){}
  if(!hashSaved&&!localSaved){
   $('devCodeMessage').textContent='Spielstand lässt sich nicht sichern. Dein Browser blockiert sowohl den lokalen Speicher als auch die URL-Sicherung.';
   return;
  }
 }
 devSessionActive=true;
 if(code==='0000'){
  devCheatsUnlocked=true;
  closeDevCode();refreshDevButtons();log('ENTWICKLERZUGANG: Cheat-Konsole freigeschaltet.');
 }else if(code==='1337'){
  debugUnlocked=true;debugHudEnabled=true;
  closeDevCode();refreshDevButtons();log('ENTWICKLERZUGANG: Debug-Anzeige freigeschaltet.');
 }else if(code==='1111'){
  s.points+=10000;levelCheck();render();saveGame();
  $('devCodeMessage').textContent='10.000 NICHTS hinzugefügt.';
 }else if(code==='7777'){
  if(!yellowColleague)spawnYellowColleague();
  $('devCodeMessage').textContent='Goldener Mitarbeiter angefordert.';
 }
}
$('devCodeSubmit').addEventListener('click',submitDevCode);
devCodeInput.addEventListener('keydown',e=>{if(e.key==='Enter')submitDevCode();if(e.key==='Escape')closeDevCode()});
$('cheatToggleButton').addEventListener('click',()=>{
 cheatMode=!cheatMode;refreshDevButtons();
 if(cheatMode)log('CHEAT MODE AKTIV: Die Personalabteilung wurde vorübergehend entmachtet.');
 else log('CHEAT MODE DEAKTIVIERT: Die rote Markierung verschwindet.');
});
$('cheatClose').addEventListener('click',()=>{cheatMode=false;refreshDevButtons()});
$('cheatAddMoney').addEventListener('click',()=>{
 const amount=Math.max(1,Math.floor(Number($('cheatMoneyAmount').value)||0));
 s.points+=amount;levelCheck();render();saveGame();log('CHEAT: +'+fmt(amount)+' NICHTS.');
});
$('cheatAddXP').addEventListener('click',()=>{s.xp+=500;levelCheck();render();saveGame();log('CHEAT: +500 XP.')});
$('cheatAddLevel').addEventListener('click',()=>{s.level++;s.xp=0;render();saveGame();log('CHEAT: Level erhöht.')});
const cheatEventSelect=$('cheatEventSelect');
randomEvents.forEach((ev,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=ev[0];cheatEventSelect.appendChild(o)});
$('cheatTriggerEvent').addEventListener('click',()=>{
 const ev=randomEvents[Number(cheatEventSelect.value)];
 if(!ev)return;ev[2](s);levelCheck();render();saveGame();log('CHEAT-EVENT: '+ev[0]+' – '+ev[1]);
});
$('cheatChaos').addEventListener('click',()=>{if(!chaosActive)startChaos()});
$('cheatBug').addEventListener('click',()=>findBug('dev-manual-bug','Manuell ausgelöster Entwicklerfehler'));
$('cheatSpawnBoss').addEventListener('click',()=>{
 if(bossSession){log('CHEAT: Es läuft bereits eine Chefkontrolle.');return;}
 document.querySelectorAll('.walker.boss').forEach(el=>el.remove());
 spawnWalker(true);
});
$('cheatSpawnWorker').addEventListener('click',()=>spawnWalker(false));
$('cheatSpawnGold').addEventListener('click',()=>{if(!yellowColleague)spawnYellowColleague()});
$('cheatClearEntities').addEventListener('click',()=>{
 if(bossSession)clearBossSession('Entwickler hat den Chef entfernt');
 document.querySelectorAll('.walker,.yellow-colleague').forEach(el=>el.remove());
 yellowColleague=null;bossVisible=false;log('CHEAT: Alle Figuren entfernt.');
});
$('cheatGodMode').addEventListener('click',()=>{devGodMode=!devGodMode;refreshDevButtons();log('CHEAT: Unverwundbarkeit '+(devGodMode?'aktiviert':'deaktiviert')+'.')});
$('cheatAutoMoney').addEventListener('click',()=>{devAutoMoney=!devAutoMoney;refreshDevButtons();log('CHEAT: Auto-Geld '+(devAutoMoney?'aktiviert':'deaktiviert')+'.')});
$('cheatNoBoss').addEventListener('click',()=>{devNoBoss=!devNoBoss;refreshDevButtons();if(!devNoBoss)scheduleBossSpawn();log('CHEAT: Automatischer Chef-Spawn '+(devNoBoss?'deaktiviert':'aktiviert')+'.')});
$('debugHud').textContent='DEBUG';
setInterval(()=>{if(!debugUnlocked||!debugHudEnabled)return;renderDebugHud($('debugHud'),{bossSession,workBusy,chaosActive,warnings:s.bossWarnings,yellowColleague})},300);
refreshDevButtons();

// Der Dev-Recovery-Check wurde bereits ganz oben vor dem Boot ausgeführt.

try{let old=readHashSave();if(!old){try{old=JSON.parse(localStorage.getItem('nichtsKlicker'))}catch(e){}}if(old&&typeof old==='object'&&!Array.isArray(old))s=mergeSavedGameState(s,old)}catch(e){}
const currentDate=()=>new Date().toLocaleDateString('sv-SE');
s=normalizeGameState(s,currentDate());
if(s.secrets>=1){$('mystery').textContent='✓';$('mystery').title='Bereits entdeckt'}checkAchievements();render();refreshDevButtons();saveGame();log('Willkommen zurück. Die Socke ist noch nicht da. Geduld ist eine Kernkompetenz.');
