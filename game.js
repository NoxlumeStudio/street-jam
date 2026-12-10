import {areas,stages,roles,laneY} from './world.js';
import {render} from './art.js';
import {Music} from './music.js';
import {isUnlocked,rankFor,ranks,loadProgress,saveProgress} from './progress.js';

const $=id=>document.getElementById(id);
const g=$('street').getContext('2d');
const music=new Music(), keys=new Set(), pointers=new Map();
const mobile=matchMedia('(pointer: coarse)'), portrait=matchMedia('(orientation: portrait)');
const testMode=new URLSearchParams(location.search).get('test')==='1';
const storage=()=>localStorage;
const progress=loadProgress(testMode,storage);
const records=progress.records, allowed=number=>testMode||isUnlocked(number,records);
const persist=()=>saveProgress(testMode,storage,progress);
const finaleLength=4, lookahead=.085, newPartLead=.09;
let selected=stages[0], starting=false, previous=performance.now(), lastUI='', scheduler;
let pausedAt=null, pausing=false, pauseIntent=false;
const newState=(mode,stage)=>({
 stage,mode,x:stage.startX,py:laneY[0],lane:0,camera:0,move:0,phase:0,time:0,
 restored:new Set(),opened:new Set(),live:new Set(),pending:{},audible:{},parts:{},commits:[],
 swaps:new Set(),nextStep:0,counts:{PERFECT:0,GOOD:0,MISS:0},score:0,lastBeat:null,boost:0,
 streak:0,hints:[]
});
let state=newState('title',selected);
const active=()=>state.mode==='play'||state.mode==='finale';
const rotationBlocked=()=>mobile.matches&&portrait.matches;
const clock=()=>music.bus?music.ctx.currentTime:performance.now()/1000;
const show=mode=>{
 for(const id of ['title','select','results','ending'])$(id).hidden=mode!==id;
 $('hud').hidden=mode!=='play'&&mode!=='finale';
 $('district').textContent=mode==='title'?'NOX LUME CITY':areas[state.stage.area].name;
 fit();
};
function fit(){
 const r=$('frame').getBoundingClientRect(), v=window.visualViewport;
 const scale=Math.min(r.width/1200,r.height/675,(v?.width||r.width)/1200,(v?.height||r.height)/675);
 $('stage').style.setProperty('--scale',scale);
 $('touch').hidden=!mobile.matches||state.mode!=='play'||state.finaleAt!==undefined;
 $('footer-help').textContent=mobile.matches?'光が重なる瞬間に JAM':'← → / A D　移動　　↑ ↓ / W S　経路　　SPACE　演奏';
 $('frame').inert=rotationBlocked();
 const shouldPause=active()&&rotationBlocked();
 if(shouldPause!==pauseIntent){
   pauseIntent=shouldPause;
   clearInput();
   syncPause();
 }
}
async function syncPause(){
 if(pausing)return;
 pausing=true;
 try{
   if(pauseIntent&&pausedAt===null){
     pausedAt=clock();
     if(music.bus)await music.ctx.suspend();
   }
   if(!pauseIntent&&pausedAt!==null){
     if(music.bus)await music.ctx.resume();
     else if(active())state.start+=clock()-pausedAt;
     pausedAt=null;
   }
 }catch{
   if(!pauseIntent&&pausedAt!==null){
     const elapsed=pausedAt-state.start;
     music.stop();state.start=clock()-elapsed;
     pausedAt=null;
   }
 }finally{
   pausing=false;
   if(!pauseIntent&&pausedAt!==null||pauseIntent&&pausedAt===null)syncPause();
 }
}
new ResizeObserver(fit).observe($('frame'));
window.visualViewport?.addEventListener('resize',fit);
for(const q of [mobile,portrait])q.addEventListener('change',fit);
$('full').hidden=!document.fullscreenEnabled||!document.documentElement.requestFullscreen;
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
 catch{$('full').hidden=true;}
};
document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'全画面解除':'全画面';fit();});
function muteLabel(){
 $('mute').textContent=progress.muted?'音 OFF':'音 ON';
 $('mute').setAttribute('aria-pressed',String(progress.muted));
}
$('mute').onclick=()=>{progress.muted=!progress.muted;music.mute(progress.muted);muteLabel();persist();};
muteLabel();

const stageNo=n=>String(n).padStart(2,'0');
const scoreText=n=>n.toLocaleString('ja-JP');
function openMap(stage=selected){
 state=newState('select',stage);
 selectStage(stage);show('select');$('stage-list').firstElementChild?.focus({preventScroll:true});
}
const areaTabs=areas.map((area,i)=>{
 const button=document.createElement('button');
 button.textContent=area.name;
 button.style.setProperty('--area-color',area.color);
 button.onclick=()=>selectStage(stages.slice(i*3,i*3+3).find(s=>allowed(s.number))??stages[i*3]);
 $('area-tabs').append(button);return button;
});
const stageButtons=Array.from({length:3},(_,i)=>{
 const button=document.createElement('button'), status=document.createElement('span'), name=document.createElement('strong');
 button.className='stage-choice';button.append(status,name);
 button.onclick=()=>selectStage(stages[selected.area*3+i]);
 $('stage-list').append(button);return {button,status,name};
});
function selectStage(stage){
 selected=stage;state.stage=stage;
 const area=areas[stage.area];
 $('district').textContent=area.name;
 $('select').style.setProperty('--area-color',area.color);
 $('campaign-count').textContent=(testMode?'TEST MODE　／　':'')+Object.values(records).filter(r=>r.clear).length+' / 12 CLEAR';
 areaTabs.forEach((button,i)=>{
   button.setAttribute('aria-pressed',String(i===stage.area));
   button.classList.toggle('area-locked',!stages.slice(i*3,i*3+3).some(s=>allowed(s.number)));
 });
 stageButtons.forEach(({button,status,name},i)=>{
   const item=stages[stage.area*3+i], unlocked=allowed(item.number), record=records[item.number];
   button.setAttribute('aria-pressed',String(item===stage));
   button.classList.toggle('locked',!unlocked);button.classList.toggle('cleared',!!record?.clear);
   status.textContent='STAGE '+stageNo(item.number)+'　'+(record?.clear?'CLEAR':unlocked?'OPEN':'LOCKED')+
     (record?'　'+record.rank+' / '+scoreText(record.score):'');
   name.textContent=item.name;
 });
 $('stage-meta').textContent='STAGE '+stageNo(stage.number)+'　／　'+stage.music.genre+'　／　'+stage.music.bpm+' BPM　／　'+stage.seconds+' 秒';
 $('stage-name').textContent=stage.name;
 $('stage-theme').textContent=stage.theme;
 $('stage-goal').textContent='目標　'+stage.objective;
 const best=records[stage.number];
 $('stage-best').textContent=best?'ベスト '+scoreText(best.score)+'　／　最高ランク '+best.rank:'ベスト —　／　最高ランク —';
 $('play-stage').disabled=!allowed(stage.number);
 $('play-stage').textContent=allowed(stage.number)?'プレイ　✦':'未解放';
}
$('start').onclick=()=>openMap(stages.find(s=>allowed(s.number)&&!records[s.number]?.clear)??selected);
$('back-title').onclick=()=>{state=newState('title',stages[0]);show('title');$('start').focus({preventScroll:true});};
$('play-stage').onclick=()=>start(selected);
$('retry').onclick=()=>start(state.stage);
$('result-map').onclick=()=>openMap(state.stage);
$('ending-map').onclick=()=>openMap(state.stage);

async function start(stage){
 if(starting||!allowed(stage.number)||rotationBlocked())return;
 starting=true;
 try{await music.start(progress.muted);}catch{music.stop();}
 finally{starting=false;}
 clearInterval(scheduler);clearInput();
 selected=stage;state=newState('play',stage);state.start=clock()+.18;lastUI='';
 show('play');
 $('stage').tabIndex=-1;$('stage').focus({preventScroll:true});
 schedule();scheduler=setInterval(schedule,24);
}

function matchingLinks(stage,parts){
 return stage.links.filter(link=>link.pair.every(id=>parts[stage.byId[id].role]?.id===id));
}
function schedule(){
 if(!active()||pausedAt!==null)return;
 const now=clock(), s=state, {stage}=s;
 const limit=(s.finaleAt??stage.seconds+stage.music.beatsPerBar*stage.beat)+finaleLength;
 while(s.nextStep*stage.step+s.start<now+lookahead&&s.nextStep*stage.step<limit){
   const i=s.nextStep++, stepTime=s.start+i*stage.step;
   const changes=[];
   for(const role of roles){
     const p=s.pending[role];
     if(p&&p.step<=i){
       s.audible[role]=p.object;delete s.pending[role];changes.push(p.object);
     }
   }
   const live=matchingLinks(stage,s.audible);
   if(changes.length)s.commits.push({time:stepTime,changes,live});
   const t=stepTime+(i%2?(stage.music.swing??0)*stage.step:0);
   if(t>=now-.035)music.schedule(i,Math.max(t,now),s.audible,stage.music,live.length);
 }
}
function settle(s,now){
 while(s.commits[0]?.time<=now){
   const {time,changes,live}=s.commits.shift(), elapsed=time-s.start;
   for(const object of changes){
     const old=s.parts[object.role];
     if(old&&old!==object&&!s.swaps.has(object.id)){
       s.swaps.add(object.id);s.score+=75;
     }
     s.parts[object.role]=object;
   }
   s.live=new Set(live.map(l=>l.id));
   for(const link of live){
     if(s.opened.has(link.id)||elapsed>s.stage.seconds)continue;
     s.opened.add(link.id);s.score+=400;
     s.notice={text:link.name+' 開放！ '+(link.entry?'車道':'歩道')+'から上入力',until:elapsed+3};
   }
   refreshHints(s);
   checkGoal(s,elapsed);
 }
}
function checkGoal(s,elapsed){
 if(s.finaleAt!==undefined||elapsed>s.stage.seconds)return;
 const approved=s.stage.goals.some(goal=>
   goal.hits.every(id=>s.restored.has(id))&&goal.opened.every(id=>s.opened.has(id))&&
   Object.keys(s.parts).length>=goal.minRoles&&s.restored.size>=goal.minRestored);
 if(approved)queueFinale(s,Math.max(0,elapsed),true);
}
function queueFinale(s,elapsed,clear){
 const bar=s.stage.beat*s.stage.music.beatsPerBar;
 s.clear=clear;s.finaleAt=Math.ceil((elapsed+.1)/bar)*bar;
 s.near=null;s.guide=null;s.hints=[];s.goalsGuide=null;s.move=0;
 s.finaleCamera=s.camera;
 clearInput();fit();
}
function refreshHints(s){
 s.hints=s.stage.links.flatMap(link=>{
   if(s.opened.has(link.id))return [];
   const objects=link.pair.map(id=>s.stage.byId[id]);
   const from=objects.find(o=>s.parts[o.role]===o);
   if(!from)return [];
   return objects.filter(o=>s.parts[o.role]!==o&&accessible(o,s)).map(to=>({from,to,link}));
 });
}

const inGate=(gate,x)=>x>=gate.from&&x<=gate.to;
const accessible=(o,s)=>o.gate===undefined||s.opened.has(o.gate);
const available=(o,s)=>o.lane===s.lane&&accessible(o,s)&&(s.lane!==2||s.gate?.id===o.gate);
function target(s){
 let best, distance=s.stage.range;
 for(const o of s.stage.objects){
   const dx=Math.abs(o.x-s.x);
   if(available(o,s)&&dx<distance){best=o;distance=dx;}
 }
 return best;
}
function upcoming(s,elapsed){
 if(!s.move)return null;
 const {range,speed,beat}=s.stage;
 const velocity=speed*(s.gate?.shortcut?1.45:1);
 const required=s.goalsGuide?.target;
 let best=null;
 for(const object of s.stage.objects){
   if(object===s.near||!available(object,s))continue;
   if(s.restored.has(object.id)&&!(required===object&&s.parts[object.role]!==object))continue;
   const distance=(object.x-s.x)*s.move;
   if(distance<=0||distance>range+velocity*beat*2)continue;
   let wait=null,gap=range;
   for(let beatIndex=Math.max(0,Math.ceil(elapsed/beat));beatIndex*beat-elapsed<=beat*2.1;beatIndex++){
     const time=beatIndex*beat-elapsed;
     const travel=velocity*time+84*Math.min(s.boost,time);
     const miss=Math.abs(distance-travel);
     if(miss<gap){gap=miss;wait=time;}
   }
   if(wait!==null&&(!best||distance<best.distance))best={object,distance,wait};
 }
 return best;
}
function goalGuide(s){
 const {links,byId,goals,objects}=s.stage;
 const distance=o=>Math.abs(o.x-s.x)+(o.lane===s.lane?0:110);
 const candidates=goals.map(goal=>{
   const missingLinks=goal.opened.filter(id=>!s.opened.has(id));
   const next=links.find(l=>l.id===missingLinks[0]);
   const hits=goal.hits.map(id=>byId[id]).filter(o=>!s.restored.has(o.id));
   const nextParts=(next?.pair??[]).map(id=>byId[id]).filter(o=>s.parts[o.role]!==o);
   const fromOpenGate=hits.find(o=>o.gate&&accessible(o,s));
   const options=next?nextParts.filter(o=>accessible(o,s)):hits;
   const inCurrentGate=s.gate&&[...hits,...nextParts].find(o=>o.gate===s.gate.id);
   const extra=!next&&!hits.length&&objects
     .filter(o=>accessible(o,s)&&!s.restored.has(o.id)).sort((a,b)=>distance(a)-distance(b))[0];
   const target=inCurrentGate||fromOpenGate||options.slice().sort((a,b)=>distance(a)-distance(b))[0]||extra||null;
   const gate=target?.gate&&links.find(l=>l.id===target.gate);
   const latched=goal.opened.length-missingLinks.length;
   const matched=(next?.pair.length??0)-nextParts.length;
   return {link:next,target,gate,selection:latched*3000+matched*360+
     (inCurrentGate?7000:0)-(target?distance(target):0)};
 });
 return candidates.reduce((best,current)=>current.selection>best.selection?current:best);
}
function act(){
 const s=state, now=clock(), t=now-s.start, {stage}=s;
 settle(s,now);
 if(s.finaleAt!==undefined||t< -stage.good||t>=stage.seconds)return;
 const o=target(s), bin=Math.round(t/stage.beat), error=Math.abs(t-bin*stage.beat);
 if(s.lastBeat===bin)return;
 s.lastBeat=bin;
 const result=o&&error<=stage.good?(error<=stage.perfect?'PERFECT':'GOOD'):'MISS';
 s.counts[result]++;
 s.feedback={text:result,until:Math.max(t,0)+.36,detail:result==='MISS'?(o?(t<bin*stage.beat?'EARLY':'LATE'):'範囲外'):''};
 music.feedback(result);
 if(result==='MISS'){s.streak=0;s.lastObject=null;return;}
 if(!s.restored.has(o.id)){
   s.restored.add(o.id);
   s.streak=s.lastObject&&s.lastObject!==o.id&&bin-s.lastHit<=4?s.streak+1:1;
   s.score+=(result==='PERFECT'?100:55)+150+Math.min(3,s.streak-1)*35;
 }
 s.lastObject=o.id;s.lastHit=bin;
 const switchSteps=stage.music.beatsPerSwitch*4;
 const next=Math.ceil((t+newPartLead)/(stage.step*switchSteps))*switchSteps;
 if(s.pending[o.role]?.object!==o){
   if(s.audible[o.role]===o)delete s.pending[o.role];
   else s.pending[o.role]={step:next,object:o};
 }
 if(s.move)s.boost=.16;
 checkGoal(s,t);
}
function openGate(s){
 return s.stage.links.find(link=>s.opened.has(link.id)&&link.entry===s.lane&&inGate(link,s.x));
}
function input(action){
 const s=state;
 if(s.mode!=='play'||s.finaleAt!==undefined||pausedAt!==null||rotationBlocked())return;
 if(action==='play'){act();return;}
 if(action==='up'&&s.lane!==2){
   const gate=openGate(s);
   if(gate){s.gate=gate;s.lane=2;}
   else if(s.lane===1)s.lane=0;
 }
 if(action==='down'){
   s.lane=s.lane===2?s.gate.entry:1;s.gate=null;
 }
}
let playSpaceHeld=false, resultPointerButton=null;
const results=$('results');
results.addEventListener('pointerdown',e=>{resultPointerButton=e.target.closest('button');});
results.addEventListener('pointercancel',()=>{resultPointerButton=null;});
results.addEventListener('click',e=>{
 const button=e.target.closest('button');
 if(e.detail>0&&button&&button!==resultPointerButton){
   e.preventDefault();e.stopImmediatePropagation();
 }
 resultPointerButton=null;
},true);
const mapped={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:'play'};
window.addEventListener('keydown',e=>{
 if(e.code==='Space'&&active())playSpaceHeld=true;
 if(state.mode==='results'&&((e.code==='Space'&&(playSpaceHeld||e.repeat))||(e.code==='Enter'&&e.repeat))){
   e.preventDefault();return;
 }
 if(!mapped[e.code]||state.mode!=='play'||e.target instanceof HTMLButtonElement&&e.code==='Space')return;
 e.preventDefault();
 if(!e.repeat&&!keys.has(e.code))input(mapped[e.code]);
 keys.add(e.code);
},true);
window.addEventListener('keyup',e=>{
 if(e.code==='Space'&&playSpaceHeld){
   if(state.mode==='results')e.preventDefault();
   playSpaceHeld=false;
 }
 keys.delete(e.code);
},true);
for(const button of document.querySelectorAll('[data-key]')){
 button.addEventListener('pointerdown',e=>{
   e.preventDefault();button.setPointerCapture(e.pointerId);
   pointers.set(e.pointerId,button.dataset.key);input(button.dataset.key);
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,e=>pointers.delete(e.pointerId));
}
function clearInput(){keys.clear();pointers.clear();}
window.addEventListener('blur',()=>{playSpaceHeld=false;clearInput();});
const held=action=>[...keys].some(k=>mapped[k]===action)||[...pointers.values()].includes(action);
function result(){
 const s=state, {stage}=s;
 s.mode='results';music.stop();clearInterval(scheduler);clearInput();
 const rank=rankFor(s.score,stage.ranks), prior=records[stage.number];
 records[stage.number]={
   clear:s.clear||!!prior?.clear,score:Math.max(s.score,prior?.score??0),
   rank:prior&&ranks.indexOf(prior.rank)<ranks.indexOf(rank)?prior.rank:rank
 };
 persist();
 $('result-stage').textContent='STAGE '+stageNo(stage.number)+'　／　'+stage.name;
 $('result-status').textContent=s.clear?'ステージクリア ✦':'目標未達成';
 $('total').textContent=scoreText(s.score)+'　'+rank;
 const c=s.counts, attempts=c.PERFECT+c.GOOD+c.MISS;
 const accuracy=attempts?Math.round((c.PERFECT+c.GOOD*.65)/attempts*100):0;
 $('breakdown').textContent='精度 '+accuracy+'%　／　復活 '+s.restored.size+' / '+stage.objects.length+'　／　リンク '+s.opened.size+' / '+stage.links.length;
 $('breakdown').append(document.createElement('br'),'PERFECT '+c.PERFECT+'　 GOOD '+c.GOOD+'　 MISS '+c.MISS);
 if(s.opened.size)$('breakdown').append(document.createElement('br'),
   stage.links.filter(l=>s.opened.has(l.id)).map(l=>l.name).join('　／　'));
 $('result-goal').textContent='目標　'+stage.objective;
 const next=stages.find(item=>item.number>stage.number&&item.area===stage.area&&allowed(item.number)&&!records[item.number]?.clear)
   ??stages.find(item=>item.number!==stage.number&&item.area===stage.area&&allowed(item.number)&&!records[item.number]?.clear)
   ??stages.find(item=>item.area===stage.area+1&&allowed(item.number)&&!records[item.number]?.clear);
 const button=$('next-stage'), final=s.clear&&stage.number===12;
 button.hidden=!s.clear||(!final&&!next);
 button.textContent=final?'エンディング':'次：'+(next?.name??'');
 button.onclick=final?ending:next?()=>openMap(next):null;
 resultPointerButton=null;
 show('results');
 $('result-status').focus({preventScroll:true});
}
function ending(){
 state.mode='ending';
 $('ending-progress').textContent='復活したステージ　'+Object.values(records).filter(r=>r.clear).length+' / 12';
 show('ending');$('ending-map').focus({preventScroll:true});
}

const chips=Object.fromEntries(roles.map(role=>{
 const el=document.createElement('span');el.textContent=role;$('tracks').append(el);return [role,el];
}));
function updateUI(s){
 const {stage}=s, time=Math.max(0,Math.ceil(stage.seconds-s.time)), count=s.restored.size;
 const plan=s.goalsGuide, target=plan?.target;
 const direction=x=>Math.abs(x-s.x)<24?'すぐ近く':x>s.x?'右':'左';
 const up=mobile.matches?'▲':'↑ / W', down=mobile.matches?'▼':'↓ / S';
 const laneName=lane=>lane===1?'車道':'歩道';
 let cue=s.lane===2?'通路内　'+down+' で外へ':'演奏できる物に近づこう';
 if(s.guide)cue='予告　'+s.guide.object.label+'　点灯で演奏';
 if(s.near)cue=s.near.label+' / '+s.near.role+'　点灯で演奏';
 if(s.guide&&s.near)cue+='　／　次 '+s.guide.object.label;
 let link='';
 const gate=plan?.gate;
 if(gate){
   if(s.gate===gate){
     link=gate.name+' 内　目標 '+target.label+'：'+(s.near===target?'演奏範囲内':direction(target.x));
   }else{
     const approach=inGate(gate,s.x)?'ここ':direction((gate.from+gate.to)/2);
     link=gate.name+' ✓開放　'+laneName(gate.entry)+'の'+approach+'で '+up+'　→ '+target.label;
     if(s.lane===2)link=down+' で外へ　→ '+gate.name+' ('+laneName(gate.entry)+')';
   }
 }else if(plan?.link){
   const conditions=plan.link.pair.map(id=>{
     const o=stage.byId[id];
     return o.label+(s.parts[o.role]===o?' ✓':s.pending[o.role]?.object===o?' ⏳':s.restored.has(id)?' ↻':'');
   });
   link=plan.link.name+'　'+conditions.join(' ＋ ');
   if(target)cue=(s.lane===2&&target.gate!==s.gate?.id?down+' で外へ　／　':'')+'目標 '+target.label+' ('+
     (target.lane===2?'室内':laneName(target.lane))+'・'+direction(target.x)+')'+
     (s.restored.has(target.id)&&s.parts[target.role]!==target?' 再演奏':'');
 }else if(target){
   link='次の目標　'+target.label+' ('+laneName(target.lane)+'・'+direction(target.x)+')';
 }
 if(s.notice&&s.time<s.notice.until&&!gate&&!link)link=s.notice.text;
 if(s.finaleAt!==undefined){
   cue=s.mode==='finale'?'FINALE　街の演奏を聴こう':s.clear?'目標達成　次の小節でフィナーレ':'TIME UP　次の小節でフィナーレ';
   link='';
 }
 const value=[time,s.score,count,cue,link].join('|');
 if(lastUI!==value){
   lastUI=value;$('time').textContent=time;$('score').textContent=s.score;
   $('color').textContent=count+'/'+stage.objects.length;$('cue').textContent=cue;$('link').textContent=link;
   $('objective').textContent='STAGE '+stageNo(stage.number)+'　目標　'+stage.objective;
 }
 for(const role of roles){
   const part=s.parts[role], pending=s.pending[role]?.object;
   const chip=chips[role];
   chip.className=part?'playing':pending?'queued':'';
   chip.title=part?.label??pending?.label??'';
   chip.textContent=role+(part?.variant?' B':part&&stage.objects.some(o=>o.role===role&&o.variant)?' A':'');
 }
}
function frame(now){
 const dt=Math.max(0,Math.min(.05,(now-previous)/1000));previous=now;
 const s=state, {stage}=s;
 if(s.mode==='title'||s.mode==='select'){s.time=now/1000;s.phase=s.time/stage.beat%1;}
 if(active()&&pausedAt===null){
   const current=clock();
   s.time=Math.max(0,current-s.start);s.phase=s.time/stage.beat%1;
   settle(s,current);
   if(s.mode==='play'&&s.time>=stage.seconds&&s.finaleAt===undefined)queueFinale(s,stage.seconds,false);
   if(s.mode==='play'&&s.finaleAt!==undefined&&s.time>=s.finaleAt){s.mode='finale';fit();}
   if(s.mode==='play'&&s.finaleAt===undefined){
     s.move=(held('right')?1:0)-(held('left')?1:0);
     const speed=stage.speed*(s.gate?.shortcut?1.45:1)+(s.boost>0?84:0)+Math.cos(s.phase*2*Math.PI)*12;
     s.boost=Math.max(0,s.boost-dt);
     s.x=Math.max(s.gate?.from??30,Math.min(s.gate?.to??stage.length-30,s.x+s.move*speed*dt));
     s.py+=(laneY[s.lane]-s.py)*Math.min(1,dt*15);
     s.camera+=(Math.max(0,Math.min(stage.length-1200,s.x-495))-s.camera)*Math.min(1,dt*8);
     s.near=target(s);
     s.goalsGuide=goalGuide(s);
     s.guide=upcoming(s,current-s.start);
   }
   if(s.mode==='finale'){
     const progress=Math.min(1,(s.time-s.finaleAt)/finaleLength);
     const pan=Math.sin(progress*Math.PI/2);
     const end=s.finaleCamera>(stage.length-1200)/2?0:stage.length-1200;
     s.camera=s.finaleCamera+(end-s.finaleCamera)*pan*.78;
   }
   updateUI(s);
   if(s.mode==='finale'&&s.time>=s.finaleAt+finaleLength)result();
 }
 render(g,state);requestAnimationFrame(frame);
}
fit();requestAnimationFrame(frame);
