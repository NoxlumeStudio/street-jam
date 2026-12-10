import {areas,roles,laneY} from './world.js';
const W=1200,H=675;
const palette=['#ff5ca3','#c9fa57','#75e6eb','#ba9bff','#ffbe65','#f5a5f4'];
const facades=[
 [0,145,140,207,'CUT / UP','#b79ceb'],[145,144,251,208,'MIX SHOP','#ff75af'],
 [396,186,203,166,'POP MART','#79dce5'],[599,119,241,233,'原宿 CLUB','#d5ed89'],
 [840,157,240,195,'LOOP ROOM','#c795ff'],[1080,132,325,220,'BEAT LAB','#76e2db'],
 [1405,173,185,179,'AFTER HOURS','#ff83a7']
];
// Every command keeps the sprite anchor, dimensions, layer and optional production art together.
const graphic=(name,w,h,z,paint,extra={})=>({src:'assets/'+name+'.webp',enabled:false,w,h,z,paint,...extra});
// Optional per-image overrides keyed by the asset path relative to assets/.
export const assetOverrides = {};
const buildingSets=[
 {name:'harajuku',stages:[1,2,3],count:7,roadStart:342},
 {name:'retro',stages:[4,5,6],count:7,roadStart:308},
 {name:'underground',stages:[7,8,9],count:7,roadStart:342},
 {name:'neon',stages:[10,11,12],count:7,roadStart:262}
];
const stagePrefix=number=>number===1?'':'stage-'+String(number).padStart(2,'0')+'/';
assetOverrides.player={enabled:true};
assetOverrides.spark={enabled:true};
for(const {name,stages,count,roadStart} of buildingSets){
 for(const number of stages){
   const prefix=stagePrefix(number);
   assetOverrides[prefix+'sky']={enabled:true,src:'assets/sky-'+name+'.webp'};
   assetOverrides[prefix+'street']={enabled:true,src:'assets/street-'+name+'.webp',roadStart};
   for(let i=1;i<=count;i++){
     assetOverrides[prefix+'building-'+i]={
       enabled:true,src:'assets/building-'+name+'-'+i+'.webp',
       // Align visible bases when the 2× source has transparent bottom padding.
       imageOffsetY:name==='harajuku'&&i===5?7.5:name==='neon'&&i===7?2.5:0,
       // The pop-up shop starts 62 logical pixels below the top of its slot.
       shopPlateY:name==='neon'&&i===3?73:30
     };
   }
 }
}
const doorAssets=[
 ["door-harajuku-1.webp",["door-1","stage-03/door-1","stage-03/door-2","stage-12/door-1"]],
 ["door-harajuku-2.webp",["door-2","stage-02/door-1","stage-02/door-2"]],
 ["door-harajuku-3.webp",["door-3"]],
 ["door-retro-1.webp",["stage-04/door-1","stage-04/door-2"],5.0],
 ["door-retro-2.webp",["stage-05/door-2"]],
 ["door-retro-3.webp",["stage-04/door-3","stage-04/door-4","stage-05/door-1","stage-05/door-3","stage-06/door-1","stage-06/door-2"]],
 ["door-underground-1.webp",["stage-07/door-1"]],
 ["door-underground-2.webp",["stage-07/door-2","stage-08/door-1"]],
 ["door-underground-3.webp",["stage-09/door-1","stage-09/door-2","stage-12/door-2"]],
 ["door-neon-1.webp",["stage-10/door-1","stage-11/door-1"]],
 ["door-neon-2.webp",["stage-10/door-2"]],
 ["door-neon-3.webp",["stage-10/door-3","stage-11/door-2","stage-12/door-3"]],
];
for(const [file,keys,imageOffsetY] of doorAssets){
 for(const key of keys)assetOverrides[key]={enabled:true,src:"assets/"+file,imageOffsetY};
}
const propAssets=[
 ["shutter-pop.webp",["shutter","shutter-east","stage-02/a","stage-03/h"]],
 ["neon-pop.webp",["neon","neon-east","stage-12/b"]],
 ["vending-pop.webp",["machine"]],
 ["manhole-pop.webp",["cover"]],
 ["window-pop.webp",["window","window-east"]],
 ["walker-pop.webp",["walker"]],
 ["accessory-stand.webp",["stage-02/b"]],
 ["percussion-pop.webp",["stage-02/c","stage-03/g"]],
 ["speaker-ribbon.webp",["stage-02/d"]],
 ["musicbox-pop.webp",["stage-02/e"]],
 ["vendor-pop.webp",["stage-02/f","stage-03/f"]],
 ["chorus-pop.webp",["stage-02/g","stage-03/e","stage-12/i"]],
 ["light-market.webp",["stage-02/h"]],
 ["synth-candy.webp",["stage-03/a"]],
 ["bass-candy.webp",["stage-03/b","stage-03/c"]],
 ["keyboard-candy.webp",["stage-03/d"]],
 ["shutter-underground.webp",["stage-07/a","stage-09/c"]],
 ["bass-graffiti.webp",["stage-07/b","stage-08/e"]],
 ["percussion-paint.webp",["stage-07/c"]],
 ["synth-underground.webp",["stage-07/d","stage-09/d"]],
 ["melody-graffiti.webp",["stage-07/e","stage-08/c"]],
 ["mc-underground.webp",["stage-07/f","stage-09/f"]],
 ["light-underground.webp",["stage-07/g","stage-08/g","stage-09/h"]],
 ["skate-ramp.webp",["stage-08/a"]],
 ["synth-skate.webp",["stage-08/b"]],
 ["percussion-metal.webp",["stage-08/d","stage-09/g"]],
 ["pa-underground.webp",["stage-08/f","stage-09/e"]],
 ["subwoofer-a.webp",["stage-09/a"]],
 ["subwoofer-b.webp",["stage-09/b"]],
 ["coin-slot.webp",["stage-04/a"]],
 ["arcade-pixel.webp",["stage-04/b"]],
 ["arcade-boss.webp",["stage-04/c"]],
 ["arcade-sound.webp",["stage-04/d"]],
 ["walker-arcade.webp",["stage-04/e"]],
 ["rhythm-arcade.webp",["stage-04/f"]],
 ["display-retro.webp",["stage-04/g"]],
 ["drum-retro.webp",["stage-05/a","stage-05/c","stage-06/a"]],
 ["bass-retro.webp",["stage-05/b","stage-05/f","stage-06/b"]],
 ["keyboard-disco.webp",["stage-05/d"]],
 ["turntable-retro.webp",["stage-05/e"]],
 ["chorus-retro.webp",["stage-05/g","stage-06/e"]],
 ["synth-funk.webp",["stage-06/c"]],
 ["speaker-retro.webp",["stage-06/d"]],
 ["dance-pad.webp",["stage-06/f"]],
 ["light-disco.webp",["stage-06/g"]],
 ["bass-neon-pink.webp",["stage-10/a"]],
 ["bass-neon-cyan.webp",["stage-10/c"]],
 ["controller-neon.webp",["stage-10/b","stage-11/g","stage-12/g"]],
 ["drum-neon.webp",["stage-10/d","stage-11/a","stage-11/d"]],
 ["synth-neon-pa.webp",["stage-10/e","stage-10/f"]],
 ["harmony-neon.webp",["stage-10/g"]],
 ["display-cyber.webp",["stage-11/b"]],
 ["tower-signal.webp",["stage-11/c"]],
 ["amplifier-cyber.webp",["stage-11/e","stage-12/f"]],
 ["tower-relay.webp",["stage-11/f"]],
 ["shutter-festival.webp",["stage-12/a"]],
 ["arcade-festival.webp",["stage-12/c"]],
 ["rail-festival.webp",["stage-12/d"]],
 ["pa-festival.webp",["stage-12/e"]],
 ["vocalist-festival.webp",["stage-12/h"]],
];
for(const [file,keys] of propAssets){
 for(const key of keys)assetOverrides[key]={enabled:true,src:'assets/'+file};
}
assetOverrides['stage-03/b'].propTag='グミ';
assetOverrides['stage-03/c'].propTag='ソーダ';
assetOverrides['stage-05/a'].propTag='古着屋';
assetOverrides['stage-05/c'].propTag='レコード';
assetOverrides['stage-05/b'].propTag='カフェ';
assetOverrides['stage-05/f'].propTag='アンプ';
assetOverrides['stage-10/e'].propTag='ピンク';
assetOverrides['stage-10/f'].propTag='シアン';
assetOverrides['stage-11/a'].propTag='西電源';
assetOverrides['stage-11/d'].propTag='東電源';


const cachedArt=new WeakMap();
const images=new Map();
function stageArt(stage){
 if(cachedArt.has(stage))return cachedArt.get(stage);
 const area=areas[stage.area], prefix=stagePrefix(stage.number);
 const sprite=(name,w,h,z,paint,anchor)=>graphic(prefix+name,w,h,z,paint,{...anchor,...assetOverrides[prefix+name]});
 const sizes={DRUM:[118,96],BASS:[127,57],SYNTH:[62,99],MELODY:[120,80],PERC:[92,31],VOICE:[70,112],HARM:[98,78],AUX:[86,56]};
 const art={
   sky:sprite('sky',1200,675,0,g=>sky(g,area),{x:0,y:0}),
   street:sprite('street',stage.length,323,2,g=>street(g,stage.length),{x:0,y:352}),
   buildings:facades.map(([base,y,baseW,h,,c],i)=>{
     const x=Math.round(base*stage.length/1590), w=Math.round(baseW*stage.length/1590);
     const shopName=(stage.shops??area.shops)[i];
     return sprite('building-'+(i+1),w,h,1,g=>building(g,w,h,shopName,i%2?area.color:c,i),{x,y,shopName});
   }),
   props:Object.fromEntries(stage.objects.map(o=>{
     const [w,h]=sizes[o.role];
     return [o.id,sprite(o.art||o.id,w,h,o.lane===1?6:4,g=>prop(g,o,w,h),
       {ox:-w/2,oy:o.role==='PERC'?-17:o.role==='VOICE'||o.lane===1?-h:-h-7})];
   })),
   doors:stage.links.map((l,i)=>sprite('door-'+(i+1),68,88,3,door,{x:(l.from+l.to)/2-34,y:264})),
   player:graphic('player',82,116,5,person,{ox:-41,oy:-116,...assetOverrides.player}),
   spark:graphic('spark',100,100,8,spark,{ox:-50,oy:-50,...assetOverrides.spark})
 };
 for(const v of [art.sky,art.street,...art.buildings,...Object.values(art.props),...art.doors,art.player,art.spark]){
   if(!v.enabled)continue;
   for(const path of [v.src,v.dullSrc].filter(Boolean)){
     if(!images.has(path)){const im=new Image();im.src=path;images.set(path,im);}
   }
 }
 cachedArt.set(stage,art);
 return art;
}
function box(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
function label(g,s,x,y,size,c,align='left'){g.font='900 '+size+'px system-ui';g.textAlign=align;g.fillStyle=c;g.fillText(s,x,y);}
function oval(g,x,y,rx,ry,c){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=c;g.fill();}
function line(g,x1,y1,x2,y2,color,w=2){g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();}
function sky(g,area){const gradient=g.createLinearGradient(0,45,0,380);gradient.addColorStop(0,area.sky[0]);gradient.addColorStop(1,area.sky[1]);box(g,0,0,W,H,gradient);oval(g,890,170,87,87,area.color);
 for(let i=0;i<30;i++){const x=(i*163+47)%W,y=67+(i*43)%160;label(g,i%3?'·':'✦',x,y,13,'#ffced9');}
 for(let i=0;i<31;i++){const x=i*43,y=227+(i*77)%96;box(g,x,y,37,140,'#312641');if(i%3===0)box(g,x+8,y+9,4,9,'#fdacc2');}}
function building(g,w,h,name,c,i){
 box(g,0,0,w-4,h,'#242032');box(g,5,6,w-14,h-6,c);
 box(g,12,12,w-29,h-12,'#4a354e');box(g,16,22,w-45,37,c);
 label(g,name,w/2,49,w<155?17:23,'#211b31','center');
 for(let x=20;x<w-37;x+=39){box(g,x,69,30,37,'#20192d');box(g,x+3,72,24,29,i%2?'#a46caa':'#6c799f');line(g,x+15,72,x+15,101,c);}
 box(g,7,117,w-18,9,c);box(g,16,132,w-35,h-132,'#30233b');
 for(let x=19;x<w-36;x+=17)box(g,x,132,12,13,c);
 for(let x=22;x<w-40;x+=54){box(g,x,150,40,h-152,'#67546c');line(g,x+4,160,x+31,152,c,3);}
}
function street(g,length){
 box(g,0,0,length,64,'#756382');box(g,0,62,length,9,'#d6b3d5');box(g,0,72,length,192,'#373245');
 box(g,0,177,length,4,'#dfb57a');box(g,0,186,length,2,'#dfb57a');
 for(let x=0;x<length;x+=110){line(g,x,3,x-22,60,'#4b4059');box(g,x,128,57,4,'#a595b0');}
 box(g,0,263,length,61,'#211a2e');for(let x=0;x<length;x+=44)box(g,x,263,22,8,'#bda1bf');
}
function prop(g,{role,variant,appearance},w,h){
 const c=palette[(roles.indexOf(role)+variant)%palette.length];
 if(appearance==='cabinet'){
   box(g,0,0,w,h,'#201a2a');box(g,4,4,w-8,h-8,c);box(g,9,12,w-18,43,'#182632');
   label(g,variant?'BOSS':'PIXEL',w/2,39,13,c,'center');box(g,13,71,12,7,'#27213a');
   oval(g,w-18,75,5,5,'#f63d85');return;
 }
 if(appearance==='vinyl'||appearance==='speaker'){
   box(g,0,0,w,h,'#23202e');box(g,4,4,w-8,h-8,c);
   oval(g,w*.43,h/2,h*.35,h*.35,'#2e2738');oval(g,w*.43,h/2,h*.12,h*.12,c);
   if(appearance==='vinyl')line(g,w*.82,h*.21,w*.63,h*.7,'#d6d3db',5);
   else oval(g,w*.82,h*.25,9,9,'#2e2738');
   return;
 }
 if(appearance==='display'||appearance==='mural'){
   box(g,0,0,w,h,'#242032');box(g,4,4,w-8,h-8,c);
   label(g,appearance==='display'?'広告':'JAM',w/2,h/2+8,18,'#242032','center');
   line(g,8,h-11,w-9,h-11,'#dfb3f1',3);return;
 }
 if(role==='PERC'){oval(g,w/2,h/2,w/2,h/2,'#242032');oval(g,w/2,h/2,w/2-4,h/2-4,c);for(let x=20;x<w-12;x+=12)line(g,x,11,x-5,21,'#242032',3);return;}
 if(role==='VOICE'){person(g,w,h,0,c);label(g,'♪',w-10,27,21,c);return;}
 box(g,0,0,w,h,'#201a2a');box(g,4,4,w-8,h-8,c);
 if(role==='DRUM'){for(let y=11;y<h-8;y+=10)line(g,7,y,w-7,y,'#67465e');label(g,'01 / BEAT',w/2,55,18,'#211a2c','center');}
 if(role==='BASS'){box(g,7,7,w-14,h-14,'#283022');label(g,'BASS ✦',w/2,37,25,c,'center');}
 if(role==='SYNTH'){box(g,9,11,w-19,49,'#253445');for(let j=0;j<12;j++)box(g,13+j%3*12,15+Math.floor(j/3)*11,7,8,palette[j%6]);box(g,13,72,23,10,'#253445');}
 if(role==='HARM'||role==='AUX'){box(g,8,8,w-16,h-16,'#2e2642');label(g,role==='HARM'?'♫':'✦',w/2,h/2+10,28,c,'center');}
 if(role==='MELODY'){for(let j=0;j<3;j++){box(g,8+j*36,8,31,64,'#463658');label(g,['♪','✦','♫'][j],23+j*36,49,22,c,'center');}}
}
function door(g,w,h){box(g,0,0,w,h,'#292138');box(g,3,3,w-6,h-3,'#fca7e5');box(g,11,9,w-22,h-9,'#452b69');label(g,'OPEN',w/2,47,15,'#deff75','center');}
function person(g,w,h,t=0,c='#f86cb1'){
 const x=w/2, stride=Math.sin(t)*10;
 oval(g,x,h-4,32,7,'#1a152674');
 line(g,x-7,h-40,x-14+stride,h-12,'#231a3a',15);line(g,x+7,h-40,x+12-stride,h-12,'#513480',15);
 box(g,x-24+stride,h-14,20,10,'#dcfc67');box(g,x+5-stride,h-14,20,10,'#f5ebfa');
 line(g,x-14,h-65,x-24,h-46,'#77e8e1',11);line(g,x+14,h-65,x+23,h-43,'#77e8e1',11);
 box(g,x-17,h-74,34,37,c);box(g,x-15,h-53,31,7,'#33224d');
 oval(g,x,h-86,15,16,'#fbc8a3');oval(g,x-4,h-99,21,9,'#342650');box(g,x-20,h-98,39,5,'#bc9bff');
 box(g,x-7,h-89,23,6,'#2a2043');box(g,x+6,h-88,7,2,'#adff82');label(g,'✦',x,h-58,17,'#faff89','center');
}
function spark(g,w,h){for(let i=0;i<8;i++){const a=i*Math.PI/4;line(g,w/2+Math.cos(a)*29,h/2+Math.sin(a)*29,w/2+Math.cos(a)*46,h/2+Math.sin(a)*46,palette[i%6],4);}}
function drawStreetTiles(g,im,s){
 const tileWidth=im.naturalWidth/2, sidewalkHeight=70;
 for(let x=0;x<s.w;x+=tileWidth){
   const width=Math.min(tileWidth,s.w-x), sourceWidth=width*2;
   g.drawImage(im,0,0,sourceWidth,s.roadStart,x,0,width,sidewalkHeight);
   g.drawImage(im,0,s.roadStart,sourceWidth,im.naturalHeight-s.roadStart,
     x,sidewalkHeight,width,s.h-sidewalkHeight);
 }
}
function draw(g,s,x,y,sat,phase){
 g.save();g.translate(Math.round(x),Math.round(y));
 const alternate=sat<0.2&&s.dullSrc;
 if(!alternate && sat<0.99)g.filter='saturate('+sat+')';
 const im=images.get(alternate||s.src);
 if(im?.naturalWidth){
   if(s.roadStart)drawStreetTiles(g,im,s);
   else g.drawImage(im,0,s.imageOffsetY??0,s.w,s.h);
   if(s.propTag){
     box(g,s.w/2-24,s.h-14,48,16,'#21192de8');
     label(g,s.propTag,s.w/2,s.h-2,11,'#fff1fa','center');
   }
   if(s.shopName){
     g.font='800 14px system-ui';
     g.textAlign='center';
     const plateWidth=Math.min(s.w-12,g.measureText(s.shopName).width+16);
     const plateY=s.shopPlateY??30;
     box(g,(s.w-plateWidth)/2,plateY,plateWidth,23,'#21192de8');
     g.fillStyle='#fff1fa';
     g.fillText(s.shopName,s.w/2,plateY+16,plateWidth-8);
   }
 }else s.paint(g,s.w,s.h,phase);
 g.restore();
}
export function render(g,state){
 const {x,lane,py,camera,restored,opened,near,guide,hints,phase,time,feedback,move,mode}=state;
 const {objects,links,length,beat}=state.stage, art=stageArt(state.stage);
 const title=mode==='title'||mode==='select', sat=title?1:0.12+0.88*restored.size/objects.length;
 const pulse=Math.pow(1-Math.min(phase,1-phase)*2,3), cam=title?125:camera;
 draw(g,art.sky,art.sky.x,art.sky.y,sat);
 const queue=[...art.buildings,art.street].map(s=>[s,s.x-cam,s.y,sat]);
 art.doors.forEach((s,i)=>{if(title||opened.has(links[i].id))queue.push([s,s.x-cam,s.y,1]);});
 for(const o of objects){
   if(!title&&o.gate!==undefined&&!opened.has(o.gate))continue;
   const s=art.props[o.id],px=o.x-cam, y=laneY[o.lane];
   queue.push([s,px+s.ox,y+s.oy,title||restored.has(o.id)?1:0.11]);
 }
 if(!title){
   const s=art.player;
   queue.push([{...s,z:lane===1?7:5},x-cam+s.ox,py+s.oy-pulse*(state.boost?10:move?5:3),1,move?time*21:0]);
 } else {
   const s=art.player;
   queue.push([s,900+s.ox,506+s.oy-pulse*4,1,time*7]);
 }
 queue.sort((a,b)=>a[0].z-b[0].z);
 for(const args of queue) draw(g,...args);
 if(!title)for(const link of links){
   if(!opened.has(link.id))continue;
   const c=state.live.has(link.id)?'#88fcff':'#c1a6ee';
   const start=link.from-cam,end=link.to-cam;
   line(g,start,352,end,352,c,link.shortcut?5:2);
   line(g,start,352,start,laneY[link.entry]-5,c,2);
   line(g,end,352,end,laneY[link.entry]-5,c,2);
   label(g,link.name+' ✓',(start+end)/2,369,15,c,'center');
 }
 if(!title){
   for(const o of Object.values(state.parts)){
     const sprite=art.props[o.id];
     label(g,'♪',o.x-cam+sprite.ox+sprite.w-6,laneY[o.lane]+sprite.oy+16,17,'#dfff78','right');
   }
   const required=state.goalsGuide?.target;
   if(state.gate&&required?.gate===state.gate.id){
     const px=required.x-cam, y=laneY[2]+6, radius=state.stage.range;
     const left=Math.max(state.gate.from-cam,px-radius), right=Math.min(state.gate.to-cam,px+radius);
     line(g,left,y,right,y,'#ce98fa',3);
     label(g,'◆',px,y+18,14,'#efc5ff','center');
   }
 }
 g.save();g.globalAlpha=0.11+pulse*0.48;
 const wave=phase*188;
 for(let wx=wave-100;wx<length;wx+=188){
   const px=wx-cam;
   if(px< -100||px>W+100)continue;
   box(g,px,400,50,3,'#ddfb81');box(g,px-24,490,55,5,'#83eff7');box(g,px+8,545,37,3,'#ff84bc');
 }
 g.restore();
 if(hints?.length){
   g.save();
   g.setLineDash([5,7]);
   for(const {from,to,link} of hints){
     if(opened.size&&link!==state.goalsGuide?.link)continue;
     const a=art.props[from.id], b=art.props[to.id];
     const y1=laneY[from.lane]+a.oy+a.h/2, y2=laneY[to.lane]+b.oy+b.h/2;
     const x1=from.x-cam, x2=to.x-cam;
     const cyan=pulse>.5?'#a7ffff':'#70dce3bb';
     line(g,x1,y1,x2,y2,cyan,2);
     g.strokeStyle=cyan;g.lineWidth=2;
     g.strokeRect(x2+b.ox-8,y2-b.h/2-8,b.w+16,b.h+16);
   }
   g.restore();
 }
 if(guide){
   const {object,wait}=guide, s=art.props[object.id];
   const cx=object.x-cam, top=laneY[object.lane]+s.oy;
   const glow=1-Math.min(1,wait/(beat*1.6));
   const spread=12+(1-glow)*26;
   g.save();g.globalAlpha=.48+glow*.46;
   g.strokeStyle='#e5ff91';g.lineWidth=2;g.setLineDash([5,6]);
   g.strokeRect(cx+s.ox-4,top-4,s.w+8,s.h+8);
   g.setLineDash([]);
   line(g,cx-spread-9,top-17,cx-spread,top-17,'#e5ff91',3);
   line(g,cx+spread,top-17,cx+spread+9,top-17,'#e5ff91',3);
   oval(g,cx,top-17,2+glow*4,2+glow*4,'#e5ff91');
   g.restore();
 }
 if(near){
   const s=art.props[near.id],cx=near.x-cam,top=laneY[near.lane]+s.oy;
   g.strokeStyle=pulse>.65?'#edff83':'#e9e5f2aa';g.lineWidth=2+pulse*3;
   g.strokeRect(cx+s.ox-4,top-4,s.w+8,s.h+8);
   const spread=14+(1-pulse)*34;
   line(g,cx-spread-12,top-17,cx-spread,top-17,'#dfff78',4);
   line(g,cx+spread,top-17,cx+spread+12,top-17,'#dfff78',4);
   oval(g,cx,top-17,3+pulse*5,3+pulse*5,'#dfff78');
 }
 if(mode==='finale'){g.save();g.globalAlpha=pulse*.13;box(g,0,50,W,575,'#abe9ff');g.restore();}
 if(feedback&&time<feedback.until){
   const px=x-cam,py2=py-133, c=feedback.text==='MISS'?'#ff8db6':'#e9fc72';
   g.strokeStyle='#221833';g.lineWidth=6;g.font='900 31px system-ui';g.textAlign='center';
   g.strokeText(feedback.text,px,py2);label(g,feedback.text,px,py2,31,c,'center');
   if(feedback.detail){
     g.font='900 15px system-ui';g.strokeText(feedback.detail,px,py2+20);
     label(g,feedback.detail,px,py2+20,15,c,'center');
   }
   if(feedback.text!=='MISS'){const s=art.spark;draw(g,s,px+s.ox,py-65+s.oy,1);}
 }
}
