export const roles = ['DRUM','BASS','SYNTH','MELODY','PERC','VOICE','HARM','AUX'];
const fashionStreet = [
 ['shutter','DRUM',190,0,'シャッター'],
 ['neon','BASS',355,0,'ネオン看板'],
 ['machine','SYNTH',535,1,'自動販売機'],
 ['cover','PERC',690,1,'マンホール'],
 ['window','MELODY',285,2,'ショップの窓',0],
 ['walker','VOICE',855,2,'クラブの通行人',2],
 ['shutter-east','DRUM',1200,0,'東側のシャッター'],
 ['neon-east','BASS',1365,0,'東側のネオン看板'],
 ['window-east','MELODY',1290,2,'スタジオの窓',1]
].map(([id,role,x,lane,label,gate],variant)=>({id,role,x,lane,label,gate,variant}));
export const laneY = [411,519,349];

export const areas = [
 {name:'HARAJUKU POP',color:'#ff75af',sky:['#211b37','#bb668b'],shops:['CUT / UP','MIX SHOP','POP MART','原宿 CLUB','LOOP ROOM','BEAT LAB','AFTER HOURS']},
 {name:'RETRO CULTURE',color:'#ffbf73',sky:['#251d46','#ae6d51'],shops:['8-BIT','HI SCORE','VINYL','REWIND','CAFÉ 45','BOOGIE','SIDE B']},
 {name:'UNDERGROUND',color:'#c6ef68',sky:['#202836','#6a7665'],shops:['BACK ALLEY','WALL JAM','RAIL SIDE','SKATE SHOP','B-SIDE','BASEMENT','AFTER DARK']},
 {name:'NEON FUTURE',color:'#73eefa',sky:['#111932','#47479b'],shops:['PIXEL','NEON GRID','SIGNAL','CHROMA','CYBER POP','FUTURE LAB','LIVE DISTRICT']}
];

const makeObjects = rows => rows.map(([id,role,x,lane,label,gate,variant=0,appearance])=>({id,role,x,lane,label,gate,variant,appearance}));
const route = (id,name,pair,from,to,entry=0,shortcut=false)=>({id,name,pair,from,to,entry,shortcut});
const task = (hits=[],opened=[],minRoles=0,minRestored=0)=>({hits,opened,minRoles,minRestored});
const soundtrack=(genre,bpm,key,tonic,chords,kick,hat,bass,lead,wave,extra={})=>({
 genre,bpm,key,tonic,chords,kick,hat,bass,lead,wave,beatsPerBar:4,loopBars:chords.length,beatsPerSwitch:1,...extra
});
const major=[0,4,7], minor=[0,3,7];
const am=[[0,minor],[-4,major],[3,major],[-2,major]];
const dm=[[0,minor],[-2,major],[3,major],[-5,minor]];
const cm=[[0,minor],[3,major],[-4,major],[-2,major]];
const pop=soundtrack('エレクトロポップ',120,'A minor',45,am,[0,4,8,12],[2,6,10,14],[0,3,6,10,12],[1,6,9,14],'triangle');
const stage=(name,seconds,theme,objective,music,objects,links,goals,tuning={})=>({
 name,seconds,theme,objective,music,objects,links,goals,length:1590,startX:126,speed:304,range:78,
 perfect:.055,good:.105,ranks:[2100,1500,1050,550],...tuning
});

export const stages = [
 stage('FASHION STREET',75,'歩道のショップか、車道のクラブか。',
   'MIX SHOPの窓、または原宿 CLUBのボーカルを復活',
   pop,fashionStreet.map(o=>({...o,art:o.id,gate:['mix','lab','club'][o.gate],variant:o.variant<5?0:1})),[
    route('mix','MIX SHOP',['shutter','neon'],165,395),
    route('lab','BEAT LAB',['shutter-east','neon-east'],1170,1405),
    route('club','原宿 CLUB',['machine','cover'],650,960,1)
   ],[task(['window'],['mix']),task(['walker'],['club'])],{
     range:86,
     chart:{style:'electropop',hitReq:3,phraseLen:4,perfectWin:0.135,goodWin:0.25,density:1},
     routeChoices:[
       {
         id:'shop',name:'ショップルート',accent:'#ff4fa8',musicStyle:'pop',
         place:'歩道・MIX SHOP',targetsLabel:'シャッター・ネオン看板・ショップの窓',
         parts:['DRUM','BASS','MELODY'],rhythmStyle:'安定した四つ打ち＋明るいポップ旋律',
         unlockLabel:'MIX SHOP 開放',goalIndex:0,
         sequence:['shutter','neon','window'],
         flowSteps:[{label:'シャッター',obj:'shutter'},{label:'ネオン看板',obj:'neon'},{label:'MIX SHOP開放',link:'mix'},{label:'ショップの窓',obj:'window'}]
       },
       {
         id:'club',name:'クラブルート',accent:'#48f3ff',musicStyle:'club',
         place:'車道・原宿 CLUB',targetsLabel:'自動販売機・マンホール・クラブの通行人',
         parts:['SYNTH','PERC','VOICE'],rhythmStyle:'跳ねる裏拍アクセント＋ダンスビート',
         unlockLabel:'原宿 CLUB 開放',goalIndex:1,
         sequence:['machine','cover','walker'],
         flowSteps:[{label:'自動販売機',obj:'machine'},{label:'マンホール',obj:'cover'},{label:'原宿 CLUB開放',link:'club'},{label:'クラブの通行人',obj:'walker'}]
       }
     ]
   }),
 stage('DECORA MARKET',100,'密集した屋台を走り抜け、どちらかのマーケットを開こう。',
   '市場を1つ開放 ＋ 演奏対象を合計4個復活',
   soundtrack('ダンスポップ',124,'D minor',50,dm,[0,4,8,12],[2,6,10,13,14],[0,2,6,8,14],[0,5,8,10,14],'triangle'),
   makeObjects([
    ['a','DRUM',180,0,'バッジ店のシャッター'],['b','SYNTH',320,0,'アクセサリースタンド'],
    ['c','PERC',460,0,'ビーズドラム'],['d','BASS',265,1,'リボン屋台のスピーカー'],
    ['e','MELODY',407,1,'雑貨店のオルゴール'],['f','VOICE',545,1,'露店の呼び声'],
    ['g','HARM',405,2,'デコラ市場のコーラス','decora'],['h','AUX',680,2,'ナイト市場のライト','night']
   ]),[route('decora','デコラ市場',['a','b'],210,475),route('night','ナイト市場',['d','e'],490,760,1)],
   [task([],['decora'],0,4),task([],['night'],0,4)],{
     speed:314,length:1320,
     chart:{style:'dancepop',hitReq:3,phraseLen:4,perfectWin:0.13,goodWin:0.245,density:1.15},
     routeChoices:[
       {
         id:'decora',name:'デコラ市場ルート',accent:'#ff75af',musicStyle:'pop',
         place:'歩道屋台・デコラ市場',targetsLabel:'バッジ店のシャッター・アクセサリースタンド・デコラ市場のコーラス・ビーズドラム',
         parts:['DRUM','SYNTH','HARM','PERC'],rhythmStyle:'軽快な2連ビートとにぎやかな重なり',
         unlockLabel:'デコラ市場 開放（合計4対象復活）',goalIndex:0,
         sequence:['a','b','g','c'],
         flowSteps:[{label:'バッジ店のシャッター',obj:'a'},{label:'アクセサリースタンド',obj:'b'},{label:'デコラ市場開放',link:'decora'},{label:'合計4対象復活',minRestored:4}]
       },
       {
         id:'night',name:'ナイト市場ルート',accent:'#c27dff',musicStyle:'club',
         place:'車道屋台・ナイト市場',targetsLabel:'リボン屋台のスピーカー・雑貨店のオルゴール・ナイト市場のライト・露店の呼び声',
         parts:['BASS','MELODY','AUX','VOICE'],rhythmStyle:'グルーヴ重視の夜ポップ＆キラキラ連打',
         unlockLabel:'ナイト市場 開放（合計4対象復活）',goalIndex:1,
         sequence:['d','e','h','f'],
         flowSteps:[{label:'リボン屋台のスピーカー',obj:'d'},{label:'雑貨店のオルゴール',obj:'e'},{label:'ナイト市場開放',link:'night'},{label:'合計4対象復活',minRestored:4}]
       }
     ]
   }),
 stage('CANDY SQUARE',125,'ベースを選ぶと、同じシンセから開ける演奏台が変わる。',
   'シュガー台かソーダ台を開放し、台上の対象を復活',
   soundtrack('ハイパーポップ',148,'C minor',48,cm,[0,4,7,8,12],[2,3,6,10,11,14,15],[0,2,5,8,11,14],[1,3,6,8,11,13,15],'square'),
   makeObjects([
    ['a','SYNTH',185,0,'キャンディシンセ'],['b','BASS',355,0,'グミベース'],['c','BASS',525,1,'ソーダベース',undefined,1],
    ['d','MELODY',425,2,'シュガー台の鍵盤','sugar'],['e','HARM',720,2,'ソーダ台のコーラス','soda'],
    ['f','VOICE',810,0,'クレープ屋の掛け声'],['g','PERC',675,1,'スイーツドラム'],['h','DRUM',1030,0,'広場のシャッター']
   ]),[route('sugar','シュガー台',['a','b'],275,470),route('soda','ソーダ台',['a','c'],600,810,1)],
   [task(['d'],['sugar']),task(['e'],['soda'])],{
     speed:337,
     chart:{style:'hyperpop',hitReq:3,phraseLen:4,perfectWin:0.125,goodWin:0.235,density:1.15},
     routeChoices:[
       {
         id:'sugar',name:'シュガー台ルート',accent:'#ff66c4',musicStyle:'pop',
         place:'歩道・シュガー演奏台',targetsLabel:'キャンディシンセ・グミベース・シュガー台の鍵盤',
         parts:['SYNTH','BASS A','MELODY'],rhythmStyle:'速BPMに休符を挟む弾けるポップ連打',
         unlockLabel:'シュガー台 開放＆台上演奏',goalIndex:0,
         sequence:['a','b','d'],
         flowSteps:[{label:'キャンディシンセ',obj:'a'},{label:'グミベース',obj:'b'},{label:'シュガー台開放',link:'sugar'},{label:'シュガー台の鍵盤',obj:'d'}]
       },
       {
         id:'soda',name:'ソーダ台ルート',accent:'#48f3ff',musicStyle:'club',
         place:'車道・ソーダ演奏台',targetsLabel:'キャンディシンセ・ソーダベース・ソーダ台のコーラス',
         parts:['SYNTH','BASS B','HARM'],rhythmStyle:'爽快シンコペベース＋広がりのコーラス',
         unlockLabel:'ソーダ台 開放＆台上演奏',goalIndex:1,
         sequence:['a','c','e'],
         flowSteps:[{label:'キャンディシンセ',obj:'a'},{label:'ソーダベース',obj:'c'},{label:'ソーダ台開放',link:'soda'},{label:'ソーダ台のコーラス',obj:'e'}]
       }
     ]
   }),
 stage('ARCADE STREET',105,'筐体を選び、部屋で得たパートを次の屋外リンクへ引き継ぐ。',
   'PIXEL室→屋外ステージ、またはBOSS室→勝利広場を開放',
   soundtrack('チップチューン',128,'A minor',45,am,[0,4,8,12],[2,5,6,10,13,14],[0,4,7,8,12,15],[0,2,4,6,8,11,12,14],'square'),
   makeObjects([
    ['a','PERC',190,0,'コインスロット'],['b','SYNTH',345,0,'PIXEL筐体',undefined,0,'cabinet'],['c','SYNTH',480,1,'BOSS筐体',undefined,1,'cabinet'],
    ['d','MELODY',510,2,'PIXEL室のサウンド台','pixel'],['e','VOICE',625,2,'BOSS室の勝利コール','boss'],
    ['f','DRUM',770,0,'リズム筐体'],['g','AUX',790,1,'ハイスコア表示機']
   ]),[route('pixel','PIXEL室',['a','b'],390,565),route('boss','BOSS室',['a','c'],545,700,1),
      route('pixel-live','屋外ステージ',['d','f'],850,1020),route('boss-live','勝利広場',['e','g'],870,1040,1)],
   [task(['d'],['pixel','pixel-live']),task(['e'],['boss','boss-live'])],{
     chart:{style:'chiptune',hitReq:4,phraseLen:5,perfectWin:0.125,goodWin:0.23,density:1.3},
     routeChoices:[
       {
         id:'pixel',name:'PIXEL室ルート',accent:'#ffe45e',musicStyle:'chip',
         place:'PIXEL室 → 屋外ステージ',targetsLabel:'コイン・PIXEL筐体・サウンド台・リズム筐体',
         parts:['PERC','SYNTH A','MELODY','DRUM'],rhythmStyle:'王道8bitアルペジオと小気味よい反復フレーズ',
         unlockLabel:'PIXEL室 → 屋外ステージ開放',goalIndex:0,
         sequence:['a','b','d','f'],
         flowSteps:[{label:'コイン',obj:'a'},{label:'PIXEL筐体',obj:'b'},{label:'PIXEL室',link:'pixel'},{label:'サウンド台',obj:'d'},{label:'屋外ステージ',link:'pixel-live'}]
       },
       {
         id:'boss',name:'BOSS室ルート',accent:'#ff52a8',musicStyle:'boss',
         place:'BOSS室 → 勝利広場',targetsLabel:'コイン・BOSS筐体・勝利コール・ハイスコア機',
         parts:['PERC','SYNTH B','VOICE','AUX'],rhythmStyle:'ボス戦風の鋭い連続入力と変則アクセント',
         unlockLabel:'BOSS室 → 勝利広場開放',goalIndex:1,
         sequence:['a','c','e','g'],
         flowSteps:[{label:'コイン',obj:'a'},{label:'BOSS筐体',obj:'c'},{label:'BOSS室',link:'boss'},{label:'勝利コール',obj:'e'},{label:'勝利広場',link:'boss-live'}]
       }
     ]
   }),
 stage('VINTAGE AVENUE',115,'カフェ低音を維持してドラムを選ぶか、低音を切り替えてラウンジへ。',
   'ダンス・レコード・ラウンジのどれかを開き、内部の音を復活',
   soundtrack('ディスコ',116,'D minor',50,dm,[0,4,8,12],[2,6,10,14,15],[0,2,4,6,8,10,12,14],[1,4,7,9,12,15],'triangle',{beatsPerSwitch:2}),
   makeObjects([
    ['a','DRUM',175,0,'古着屋のドラム'],['b','BASS',345,0,'カフェのベース'],['c','DRUM',470,1,'レコードのドラム',undefined,1],
    ['d','MELODY',400,2,'ダンス鍵盤','dance'],['e','MELODY',640,2,'レコードプレーヤー','records',1,'vinyl'],
    ['f','BASS',825,1,'ヴィンテージアンプ',undefined,1],['g','HARM',970,2,'ラウンジのコーラス','lounge']
   ]),[route('dance','ダンスフロア',['a','b'],230,470),route('records','レコード店',['c','b'],520,745,1),
      route('lounge','ラウンジ',['c','f'],865,1050,1)],
   [task(['d'],['dance']),task(['e'],['records']),task(['g'],['lounge'])],{
     chart:{style:'disco',hitReq:4,phraseLen:5,perfectWin:0.125,goodWin:0.235,density:1.2},
     routeChoices:[
       {
         id:'dance',name:'ダンスフロアルート',accent:'#ffbf73',musicStyle:'pop',
         place:'歩道・ダンスフロア',targetsLabel:'古着屋ドラム・カフェベース・ダンス鍵盤',
         parts:['DRUM A','BASS A','MELODY A'],rhythmStyle:'安定したディスコ四つ打ち＆王道グルーヴ',
         unlockLabel:'ダンスフロア 開放',goalIndex:0,
         sequence:['a','b','d'],
         flowSteps:[{label:'古着屋ドラム',obj:'a'},{label:'カフェベース',obj:'b'},{label:'ダンスフロア',link:'dance'},{label:'ダンス鍵盤',obj:'d'}]
       },
       {
         id:'records',name:'レコード店ルート',accent:'#48f3ff',musicStyle:'club',
         place:'車道・レコード店',targetsLabel:'レコードドラム・カフェベース・プレーヤー',
         parts:['DRUM B','BASS A','MELODY B'],rhythmStyle:'裏拍ハイハットとDJスクラッチ風のリズム',
         unlockLabel:'レコード店 開放',goalIndex:1,
         sequence:['c','b','e'],
         flowSteps:[{label:'レコードドラム',obj:'c'},{label:'カフェベース',obj:'b'},{label:'レコード店',link:'records'},{label:'プレーヤー',obj:'e'}]
       },
       {
         id:'lounge',name:'ラウンジルート',accent:'#c27dff',musicStyle:'mellow',
         place:'奥エリア・ラウンジ',targetsLabel:'レコードドラム・アンプ・ラウンジコーラス',
         parts:['DRUM B','BASS B','HARM'],rhythmStyle:'ゆとりある大人のスイング＆厚い和音',
         unlockLabel:'ラウンジ 開放',goalIndex:2,
         sequence:['c','f','g'],
         flowSteps:[{label:'レコードドラム',obj:'c'},{label:'アンプ',obj:'f'},{label:'ラウンジ',link:'lounge'},{label:'コーラス',obj:'g'}]
       }
     ]
   }),
 stage('RETRO MUSIC PLAZA',135,'三つの役割を重ねて音響を開き、住民のコーラスを迎える。',
   '屋外音響とダンス広場を開放 ＋ 住民コーラスを復活',
   soundtrack('フューチャーファンク',122,'C minor',48,cm,[0,4,7,8,12],[2,6,9,10,14],[0,3,5,7,8,11,14],[1,2,6,10,12,14],'triangle'),
   makeObjects([
    ['a','DRUM',180,0,'屋外ドラム'],['b','BASS',345,0,'低音スピーカー'],['c','SYNTH',465,1,'ファンク鍵盤'],
    ['d','MELODY',680,2,'広場のスピーカー','sound',0,'speaker'],['e','HARM',1060,2,'住民コーラス','dance'],
    ['f','PERC',840,1,'ダンスパッド'],['g','AUX',990,0,'DJブースのライト']
   ]),[route('sound','屋外音響',['a','b','c'],550,750),route('dance','ダンス広場',['d','f'],910,1160,1)],
   [task(['e'],['sound','dance'],4)],{
     length:1710,
     chart:{style:'futurefunk',hitReq:4,phraseLen:5,perfectWin:0.125,goodWin:0.23,density:1.25},
     linearSequence:['a','b','c','d','f','e'],
     flowSteps:[{label:'屋外音響開放',link:'sound'},{label:'広場のスピーカー',obj:'d'},{label:'ダンス広場開放',link:'dance'},{label:'住民コーラス',obj:'e'}]
   }),
 stage('GRAFFITI ALLEY',110,'壁画の回廊か、高架下の抜け道を開いて奥の演奏空間へ。',
   '壁画回廊か高架下を開通し、その先の演奏対象を復活',
   soundtrack('ヒップホップ',96,'A minor',45,am,[0,7,10],[2,5,8,12,14],[0,6,10,13],[3,7,11,14],'sine',{swing:.16}),
   makeObjects([
    ['a','DRUM',185,0,'グラフィティシャッター'],['b','BASS',350,0,'壁画アンプ',undefined,0,'mural'],['c','PERC',260,1,'ペイント缶'],
    ['d','SYNTH',435,1,'高架下のキーボード'],['e','MELODY',640,2,'壁画ステージ','mural'],
    ['f','VOICE',860,2,'高架下のMC','under'],['g','AUX',635,2,'高架下の照明','under']
   ]),[route('mural','壁画回廊',['a','b'],390,735,0,true),route('under','高架下',['c','d'],485,940,1,true)],
   [task(['e'],['mural']),task(['f'],['under'])],{
     speed:278,length:1740,
     chart:{style:'hiphop',hitReq:4,phraseLen:5,perfectWin:0.135,goodWin:0.25,density:1.2},
     routeChoices:[
       {
         id:'mural',name:'壁画回廊ルート',accent:'#c6ef68',musicStyle:'mellow',
         place:'壁画回廊',targetsLabel:'シャッター・壁画アンプ・壁画ステージ',
         parts:['DRUM','BASS','MELODY'],rhythmStyle:'休符と溜めが心地よい重低音ブーンバップ',
         unlockLabel:'壁画回廊 開通＆壁画ステージ',goalIndex:0,
         sequence:['a','b','e'],
         flowSteps:[{label:'シャッター',obj:'a'},{label:'壁画アンプ',obj:'b'},{label:'壁画回廊',link:'mural'},{label:'壁画ステージ',obj:'e'}]
       },
       {
         id:'under',name:'高架下ルート',accent:'#ff9248',musicStyle:'club',
         place:'高架下の抜け道',targetsLabel:'ペイント缶・キーボード・高架下のMC',
         parts:['PERC','SYNTH','VOICE'],rhythmStyle:'ラップフロウ風の跳ねるシンコペ連打',
         unlockLabel:'高架下 開通＆MCステージ',goalIndex:1,
         sequence:['c','d','f'],
         flowSteps:[{label:'ペイント缶',obj:'c'},{label:'キーボード',obj:'d'},{label:'高架下',link:'under'},{label:'高架下のMC',obj:'f'}]
       }
     ]
   }),
 stage('SKATE PARK',115,'ランプ側のドラムと、手すり側の打楽器・ベースを組ませる。',
   'ランプ、レール、低音を重ねて中央パークを開放し、PAを復活',
   soundtrack('ブレイクビーツ',136,'D minor',50,dm,[0,3,8,11,14],[2,5,6,9,10,13,15],[0,3,7,10,13],[0,4,7,9,13,15],'triangle'),
   makeObjects([
    ['a','DRUM',185,0,'スケートランプ'],['b','SYNTH',345,0,'階段シンセ'],['c','MELODY',515,0,'ボウルの鍵盤'],
    ['d','PERC',320,1,'レールパーカッション'],['e','BASS',610,1,'手すりの低音'],['f','HARM',775,2,'中央パークのPA','park'],
    ['g','AUX',915,1,'ラインライト']
   ]),[route('park','中央パーク',['a','d','e'],650,875,1)],
   [task(['f'],['park'])],{
     speed:330,
     chart:{style:'breakbeats',hitReq:4,phraseLen:5,perfectWin:0.12,goodWin:0.225,density:1.35},
     linearSequence:['a','d','e','f'],
     flowSteps:[{label:'ランプ',obj:'a'},{label:'レール',obj:'d'},{label:'手すり低音',obj:'e'},{label:'中央パーク',link:'park'},{label:'中央PA',obj:'f'}]
   }),
 stage('UNDERGROUND CLUB',130,'二つの地下フロアから、残り時間と作りたい構成に合わせて選ぶ。',
   'VENUE AのPA、またはVENUE Bのボーカルを復活',
   soundtrack('UKガラージ',132,'C minor',48,cm,[0,6,10,13],[2,5,7,10,14,15],[0,3,6,9,14],[1,5,7,11,14],'triangle',{swing:.14}),
   makeObjects([
    ['a','BASS',170,0,'サブウーファー A'],['b','BASS',290,1,'サブウーファー B',undefined,1],
    ['c','DRUM',435,0,'クラブシャッター'],['d','SYNTH',610,1,'ガラージの鍵盤'],
    ['e','HARM',705,2,'VENUE AのPA','venue-a'],['f','VOICE',1050,2,'VENUE Bのボーカル','venue-b'],
    ['g','PERC',795,1,'地下の金属ドラム'],['h','AUX',1160,0,'サウンドチェック灯']
   ]),[route('venue-a','VENUE A',['a','c'],540,800),route('venue-b','VENUE B',['b','c','d'],880,1175,1)],
   [task(['e'],['venue-a']),task(['f'],['venue-b'])],{
     chart:{style:'ukgarage',hitReq:4,phraseLen:5,perfectWin:0.12,goodWin:0.225,density:1.35},
     routeChoices:[
       {
         id:'venue-a',name:'VENUE A ルート',accent:'#7affc2',musicStyle:'mellow',
         place:'地下フロア VENUE A',targetsLabel:'サブウーファーA・シャッター・VENUE AのPA',
         parts:['BASS A','DRUM','HARM'],rhythmStyle:'深い2ステップ重低音＋安定PAグルーヴ',
         unlockLabel:'VENUE A 開放＆PA復活',goalIndex:0,
         sequence:['a','c','e'],
         flowSteps:[{label:'サブA',obj:'a'},{label:'シャッター',obj:'c'},{label:'VENUE A',link:'venue-a'},{label:'PA復活',obj:'e'}]
       },
       {
         id:'venue-b',name:'VENUE B ルート',accent:'#ff52a8',musicStyle:'club',
         place:'地下奥フロア VENUE B',targetsLabel:'サブB・シャッター・鍵盤・ボーカル',
         parts:['BASS B','DRUM','SYNTH','VOICE'],rhythmStyle:'跳ねるUKガラージ裏拍＋高速ボイスチョップ',
         unlockLabel:'VENUE B 開放＆ボーカル復活',goalIndex:1,
         sequence:['b','c','d','f'],
         flowSteps:[{label:'サブB',obj:'b'},{label:'シャッター',obj:'c'},{label:'鍵盤',obj:'d'},{label:'VENUE B',link:'venue-b'},{label:'ボーカル',obj:'f'}]
       }
     ]
   }),
 stage('NEON STREET',115,'ピンクPAを起動し、シアン低音へ切り替えて音を次の区画へ渡す。',
   'ピンクPA→シアンPAの順でつなぎ、屋上のハーモニーを復活',
   soundtrack('ハウス',126,'A minor',45,am,[0,4,8,12],[2,6,10,14],[0,3,6,8,11,14],[2,6,10,14],'triangle',{beatsPerSwitch:2}),
   makeObjects([
    ['a','BASS',190,0,'ピンクのネオン'],['b','AUX',340,0,'照明コントローラー'],
    ['c','BASS',475,1,'シアンのネオン',undefined,1],['d','DRUM',600,1,'ナイトビート'],
    ['e','SYNTH',495,2,'ピンク区画のPA','pink'],['f','SYNTH',805,2,'シアン区画のPA','cyan',1],
    ['g','HARM',990,2,'屋上のハーモニー','roof']
   ]),[route('pink','ピンク区画',['a','b'],385,580),route('cyan','シアン区画',['c','b','e'],700,890,1),
      route('roof','屋上ステージ',['c','f'],920,1080,1)],
   [task(['e','f','g'],['pink','cyan','roof'])],{
     chart:{style:'house',hitReq:4,phraseLen:5,perfectWin:0.12,goodWin:0.225,density:1.3},
     linearSequence:['a','b','e','c','f','g'],
     flowSteps:[{label:'ピンク区画',link:'pink'},{label:'ピンクPA',obj:'e'},{label:'シアン区画',link:'cyan'},{label:'シアンPA',obj:'f'},{label:'屋上',obj:'g'}]
   }),
 stage('CYBER POP CITY',145,'西の電源パートを維持したまま、広告網と東のアンプを接続。',
   '西地区・地区間リンクを開放し、西地区の信号塔と東地区の中継塔を復活',
   soundtrack('テクノ',140,'D minor',50,dm,[0,4,8,12],[2,6,9,10,14],[0,4,6,8,10,12,14],[0,3,6,9,12,15],'sawtooth'),
   makeObjects([
    ['a','DRUM',175,0,'西地区の電源'],['b','SYNTH',385,1,'デジタル広告',undefined,0,'display'],['c','MELODY',620,2,'西地区の信号塔','west'],
    ['d','DRUM',845,0,'東地区の電源',undefined,1],['e','BASS',1120,1,'東地区のアンプ'],
    ['f','HARM',1420,2,'東地区の中継塔','east'],['g','AUX',1030,0,'都市照明']
   ]),[route('west','西地区',['a','b'],490,725,1),route('east','地区間リンク',['a','c','e'],1250,1520,1)],
   [task(['c','f'],['west','east'],4)],{
     length:1810,speed:318,
     chart:{style:'techno',hitReq:4,phraseLen:5,perfectWin:0.118,goodWin:0.22,density:1.4},
     linearSequence:['a','b','c','e','f'],
     flowSteps:[{label:'西地区開放',link:'west'},{label:'西地区の信号塔',obj:'c'},{label:'東地区のアンプ',obj:'e'},{label:'地区間リンク開放',link:'east'},{label:'東地区の中継塔',obj:'f'}]
   }),
 stage('FINAL FESTIVAL',165,'原宿・レトロ・地下・ネオンからリレー。低音を切り替えて会場をつなぐ。',
   '原宿ゲート・地下ゲート・最終会場を開放し、フェスのボーカルを復活',
   soundtrack('フェスティバル・エレクトロ',134,'A minor',45,[...am,...cm],[0,4,7,8,12],[2,6,9,10,14,15],[0,3,6,8,11,14],[1,4,6,8,11,14],'triangle',{sections:[
      {kick:[0,4,8,12],wave:'triangle'},
      {kick:[0,4,8,12],wave:'square'},
      {kick:[0,6,10,13],wave:'sine'},
      {kick:[0,4,7,8,12],wave:'sawtooth'}
    ]}),
   makeObjects([
    ['a','DRUM',180,0,'原宿シャッター'],['b','BASS',340,0,'原宿ネオン'],['c','SYNTH',495,2,'レトロ筐体','fashion',0,'cabinet'],
    ['d','PERC',780,1,'地下レール'],['e','MELODY',995,2,'地下のPA','street'],
    ['f','BASS',1180,0,'未来の低音',undefined,1],['g','AUX',1370,1,'ネオンの信号灯'],
    ['h','VOICE',1610,2,'フェスのボーカル','final'],['i','HARM',1765,0,'フェスのコーラス']
   ]),[route('fashion','原宿ゲート',['a','b'],380,590),route('street','地下ゲート',['c','d'],860,1080,1),
      route('final','最終会場',['e','f','g'],1495,1720,1)],
   [task(['h'],['fashion','street','final'],5)],{
     length:1980,speed:322,
     shops:['HARAJUKU','MIX SHOP','ARCADE','UNDERGROUND','NIGHT CLUB','NEON GRID','FINAL LIVE'],
     ranks:[3600,2900,2000,900],
     chart:{style:'festival',hitReq:4,phraseLen:5,perfectWin:0.118,goodWin:0.22,density:1.45},
     linearSequence:['a','b','c','d','e','f','g','h'],
     flowSteps:[{label:'原宿ゲート開放',link:'fashion'},{label:'レトロ筐体',obj:'c'},{label:'地下ゲート開放',link:'street'},{label:'最終会場開放',link:'final'},{label:'フェスのボーカル',obj:'h'}]
   })
].map((s,i)=>({...s,number:i+1,area:Math.floor(i/3),byId:Object.fromEntries(s.objects.map(o=>[o.id,o])),
  beat:60/s.music.bpm,step:15/s.music.bpm}));
